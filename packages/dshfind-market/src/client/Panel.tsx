/** 侧边栏「插件市场」打开的整页。官方安装弹窗只给「插件」页的标签用，这里自己确认后调用宿主的安装接口。 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { translator } from "./i18n.ts";
import { outcomeOf, type InstallAnswer, type Outcome } from "./install.ts";
import { Market, type MarketProps } from "./Market.tsx";

type Target = Parameters<MarketProps["install"]>[0];
export interface PanelProps extends Pick<MarketProps, "language" | "bundles" | "bundlesFailed" | "manager" | "openPackage"> {
  run: (target: Target, approvedBuilds?: string[]) => Promise<InstallAnswer>;
}
type Job = { target: Target; phase: "confirm" | "running" } | { target: Target; phase: "done"; outcome: Outcome };

/** 切到别的页面时安装仍在宿主里继续，回来要看得到结果。 */
let job: Job | undefined;
let page: string | undefined;
const watchers = new Set<() => void>();
const setJob = (next: Job | undefined): void => { job = next; for (const w of watchers) w(); };

export function Panel({ run, ...props }: PanelProps): ReactNode {
  const t = translator(props.language);
  const [, redraw] = useState(0);
  const [open, setOpen] = useState(page);
  const top = useRef<HTMLDivElement>(null);
  const openPage = (next: string | undefined): void => { page = next; setOpen(next); top.current?.scrollTo(0, 0); };
  useEffect(() => {
    const watch = (): void => redraw((n) => n + 1);
    watchers.add(watch);
    return () => { watchers.delete(watch); };
  }, []);
  const start = async (target: Target, approvedBuilds?: string[]): Promise<void> => {
    setJob({ target, phase: "running" });
    const answer = await run(target, approvedBuilds).catch((): InstallAnswer => ({ ok: false }));
    setJob({ target, phase: "done", outcome: outcomeOf(answer) });
  };
  return (
    <div className="dshf-panel" ref={top}>
      <div className="dshf-page">
        {open === undefined
          ? <h1>{t("title")}</h1>
          : <div><button type="button" className="dshf-btn" onClick={() => openPage(undefined)}>← {t("back")}</button></div>}
        <Market {...props} page={open} openPage={openPage} install={(target) => { if (job?.phase !== "running") setJob({ target, phase: "confirm" }); }} />
      </div>
      {job && <InstallDialog job={job} language={props.language} start={start} openPackage={props.openPackage} />}
    </div>
  );
}

function InstallDialog({ job: { target, ...state }, language, start, openPackage }: {
  job: Job; language: string; start: (target: Target, approvedBuilds?: string[]) => Promise<void>; openPackage: (name: string) => void;
}): ReactNode {
  const t = translator(language);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const close = (): void => setJob(undefined);
  const outcome = state.phase === "done" ? state.outcome : undefined;
  const pending = outcome?.kind === "builds" ? outcome.names : undefined;
  return (
    <dialog ref={ref} className="dshf dshf-dialog" aria-labelledby="dshf-dialog-title"
      onCancel={(e) => { e.preventDefault(); if (state.phase !== "running") close(); }}>
      <h3 id="dshf-dialog-title">{t("confirmTitle", { name: target.title })}</h3>
      <p className="dshf-muted">npm <code>{target.spec}</code></p>
      {state.phase === "confirm" && <p>{t("trust")}</p>}
      {state.phase === "running" && <p role="status">{t("installing")}</p>}
      {outcome && <p role="status" className={outcome.kind === "failed" ? "dshf-bad" : ""}>{t(outcome.kind === "failed" ? "notInstalled" : outcome.kind)}</p>}
      {pending && <ul>{pending.map((name) => <li key={name}><code>{name}</code></li>)}</ul>}
      {outcome?.kind === "failed" && outcome.reason && <p className="dshf-note dshf-reason">{outcome.reason}</p>}
      <div className="dshf-row dshf-end">
        {state.phase !== "running" && <button type="button" className="dshf-btn" onClick={close}>{t(state.phase === "confirm" || pending ? "cancel" : "close")}</button>}
        {state.phase === "confirm" && <button type="button" className="dshf-btn dshf-main" autoFocus onClick={() => void start(target)}>{t("install", { v: target.version })}</button>}
        {pending && <button type="button" className="dshf-btn dshf-main" onClick={() => void start(target, pending)}>{t("allowBuilds")}</button>}
        {outcome?.kind === "failed" && <button type="button" className="dshf-btn dshf-main" onClick={() => void start(target)}>{t("retry")}</button>}
        {outcome && !pending && outcome.kind !== "failed" &&
          <button type="button" className="dshf-btn dshf-main" onClick={() => { close(); openPackage(target.spec.slice(0, target.spec.lastIndexOf("@"))); }}>{t("manage")}</button>}
      </div>
    </dialog>
  );
}

/** 与宿主侧边栏图标同风格：单色描边，尺寸由侧边栏给。 */
export function PanelIcon({ size = 16 }: { size?: number }): ReactNode {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9" /><path d="M5 4h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z" /><path d="M10 20v-5h4v5" />
    </svg>
  );
}
