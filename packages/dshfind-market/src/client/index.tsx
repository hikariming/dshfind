/** 在 DSH「插件」页注册 dshfind 标签页。安装、更新、卸载全部交给宿主的插件管理器。 */
import { useEffect, useState, useSyncExternalStore, type ComponentType } from "react";
import type { Bundle } from "./checkup.ts";
import { translator } from "./i18n.ts";
import { Market, type MarketProps } from "./Market.tsx";
import { css } from "./style.ts";

/** 只声明用到的宿主接口；宿主类型包依赖太多，不值得为此引入。 */
interface HostContext {
  effect(run: () => () => void, label?: string): void;
  locale: { getSnapshot(): { active: string }; subscribe(listener: () => void): () => void };
  remote: {
    pluginManager: { listBundles(options: object): Promise<{ ok: true; value: Bundle[] } | { ok: false }> };
    $on(event: string, listener: () => void): () => void;
  };
  slots: {
    inject(name: string, run: () => unknown): void;
    register(options: { name: string; id: string; label: () => string }, component: ComponentType<TabProps>): unknown;
  };
}
type TabProps = Pick<MarketProps, "install" | "openPackage" | "page" | "openPage">;

// 0.4 起分隔符改为冒号，但仍接受点号；0.3 只认点号，所以用点号。
export const inject = ["slots", "locale", "remote", "remote.pluginManager"];

export function apply(ctx: HostContext): void {
  ctx.effect(() => {
    const style = document.createElement("style");
    style.textContent = css;
    document.head.append(style);
    return () => style.remove();
  }, "dshfind-market: style");

  const subscribe = (listener: () => void): (() => void) => ctx.locale.subscribe(listener);
  const language = (): string => ctx.locale.getSnapshot().active;

  function Tab({ install, openPackage, page, openPage }: TabProps) {
    const active = useSyncExternalStore(subscribe, language);
    const [bundles, setBundles] = useState<Bundle[]>();
    const [failed, setFailed] = useState(false);
    useEffect(() => {
      let live = true;
      const read = async (): Promise<void> => {
        const answer = await ctx.remote.pluginManager.listBundles({}).catch(() => ({ ok: false as const }));
        if (!live) return;
        setFailed(!answer.ok);
        // 市场自己不参与体检
        if (answer.ok) setBundles(answer.value.filter((b) => b.name !== "dshfind-market"));
      };
      void read();
      const off = ctx.remote.$on("plugin-manager/changed", () => void read());
      return () => { live = false; off(); };
    }, []);
    return <Market language={active} bundles={bundles} bundlesFailed={failed} install={install} openPackage={openPackage} page={page} openPage={openPage} />;
  }

  ctx.slots.inject("plugins.tab", () => ctx.slots.register({ name: "plugins.tab", id: "dshfind", label: () => translator(language())("tab") }, Tab));
}
