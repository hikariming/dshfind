/** 注册两个入口：侧边栏「插件市场」整页，和「插件」页的 dshfind 标签。安装、更新、卸载全部由宿主的插件管理器执行。 */
import { useEffect, useState, useSyncExternalStore, type ComponentType } from "react";
import type { Bundle } from "./checkup.ts";
import { translator } from "./i18n.ts";
import type { InstallAnswer } from "./install.ts";
import { Market, type MarketProps } from "./Market.tsx";
import { Panel, PanelIcon } from "./Panel.tsx";
import { css } from "./style.ts";

/** 只声明用到的宿主接口；宿主类型包依赖太多，不值得为此引入。 */
interface HostContext {
  effect(run: () => () => void, label?: string): void;
  locale: { getSnapshot(): { active: string }; subscribe(listener: () => void): () => void };
  remote: {
    pluginManager: { 
      listBundles(options: object): Promise<{ ok: true; value: Bundle[] } | { ok: false }>;
      installBundle(spec: string, options: { enabled: boolean; expected: { name: string; version: string }; approvedBuilds?: string[] }): Promise<InstallAnswer>;
    };
    $on(event: string, listener: () => void): () => void;
  };
  slots: {
    inject(name: string, run: () => unknown): void;
    register<P>(options: { name: string; id?: string; key?: string; order?: number; label?: () => string }, component: ComponentType<P>): unknown;
  };
  layout: { selectPanel(id: string | null): void; panelInfo: { getSnapshot(): { activePanelId: string | null } } };
  get(name: "pluginNavigation"): { openBundle(name: string): void } | undefined;
}
type TabProps = Pick<MarketProps, "install" | "openPackage" | "page" | "openPage">;

// 0.4 起分隔符改为冒号，但仍接受点号；0.3 只认点号，所以用点号。
export const inject = ["slots", "locale", "layout", "remote", "remote.pluginManager"];

/** 侧边栏条目与它打开的主面板共用这个 id。 */
const PANEL_ID = "dshfind-market";

export function apply(ctx: HostContext): void {
  ctx.effect(() => {
    const style = document.createElement("style");
    style.textContent = css;
    document.head.append(style);
    return () => style.remove();
  }, "dshfind-market: style");

  const subscribe = (listener: () => void): (() => void) => ctx.locale.subscribe(listener);
  const language = (): string => ctx.locale.getSnapshot().active;

  /** 已装清单：宿主通知变化时重读。 */
  function useBundles(): { language: string; bundles: Bundle[] | undefined; bundlesFailed: boolean } {
    const active = useSyncExternalStore(subscribe, language);
    const [bundles, setBundles] = useState<Bundle[]>();
    const [failed, setFailed] = useState(false);
    useEffect(() => {
      let live = true;
      const read = async (): Promise<void> => {
        const answer = await ctx.remote.pluginManager.listBundles({}).catch(() => ({ ok: false as const }));
        if (!live) return;
        setFailed(!answer.ok);
        if (answer.ok) setBundles(answer.value);
      };
      void read();
      const off = ctx.remote.$on("plugin-manager/changed", () => void read());
      return () => { live = false; off(); };
    }, []);
    return { language: active, bundles, bundlesFailed: failed };
  }

  function Tab({ install, openPackage, page, openPage }: TabProps) {
    return <Market {...useBundles()} install={install} openPackage={openPackage} page={page} openPage={openPage} />;
  }

  function MarketPanel() {
    return <Panel {...useBundles()} openPackage={(name) => ctx.get("pluginNavigation")?.openBundle(name)}
      run={({ spec, version }, approvedBuilds) => ctx.remote.pluginManager.installBundle(spec, {
        enabled: true, expected: { name: spec.slice(0, spec.lastIndexOf("@")), version }, ...(approvedBuilds ? { approvedBuilds } : {}),
      })} />;
  }

  ctx.slots.inject("plugins.tab", () => ctx.slots.register({ name: "plugins.tab", id: "dshfind", label: () => translator(language())("tab") }, Tab));
  ctx.slots.inject("main", () => ctx.slots.register({ name: "main", key: PANEL_ID }, MarketPanel));
  // 排在「自动化任务」（10）之后、「更多」之前
  ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 20, label: () => translator(language())("nav") }, PanelIcon));
  // 停用或更新插件时，正停在本页就退回对话，避免留下空白页
  ctx.effect(() => () => { if (ctx.layout.panelInfo.getSnapshot().activePanelId === PANEL_ID) ctx.layout.selectPanel(null); }, "dshfind-market: leave panel");
}
