/** 主题页：看图挑主题，一键切换。切换只用宿主的启用和停用，不改任何主题文件。 */
import { useMemo, useState, type ReactNode } from "react";
import { rangeOf, repoOf, search, starsOf, titleOf } from "./catalog.ts";
import type { Bundle } from "./checkup.ts";
import { judgeRange } from "./compat.ts";
import { explain } from "./install.ts";
import type { Shared } from "./Market.tsx";
import { Cover } from "./Shots.tsx";
import { installedThemes, isTheme } from "./theme.ts";

const PAGE = 24;
let shownBefore = PAGE;
/** 上一次切换前开着的主题，供撤销。 */
let before: string[] | undefined;

export function Themes({ t, index, bundles, host, manager, openPage }: Shared): ReactNode {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();
  const [text, setText] = useState("");
  const [shown, setShown] = useState(shownBefore);
  const byName = useMemo(() => new Map(index.plugins.map((p) => [p.name, p])), [index]);
  const mine = useMemo(() => installedThemes(bundles ?? [], index.plugins), [bundles, index]);
  const all = useMemo(() => index.plugins.filter((p) => isTheme(p.name, p)).sort((a, b) => starsOf(b) - starsOf(a)), [index]);
  const hits = useMemo(() => search(all, { text, category: "", sort: "stars", compatibleOnly: false }, host), [all, text, host]);
  const on = mine.filter((b) => b.enabled);
  const nameOf = (b: Bundle): string => { const p = byName.get(b.name); return p ? titleOf(p) : b.name; };

  /** 先开新的，成功了再关旧的：新主题起不来时，原来的还在。 */
  const use = async (wanted: string[], undoing = false): Promise<void> => {
    setBusy(true); setMessage(undefined);
    const previous = on.map((b) => b.name);
    const notes: string[] = [];
    const off: string[] = [];
    try {
      for (const b of mine.filter((x) => wanted.includes(x.name) && !x.enabled)) {
        const { done, note } = explain(t, await manager.setBundleEnabled(b.name, true), b.name);
        if (note) notes.push(note);
        if (!done) { setMessage([t("themeKept"), ...notes].join("\n")); return; }
      }
      for (const b of on.filter((x) => !wanted.includes(x.name))) {
        const { done, note } = explain(t, await manager.setBundleEnabled(b.name, false), b.name);
        if (done) off.push(nameOf(b));
        if (note) notes.push(note);
      }
      before = undoing ? undefined : previous;
      setMessage([t(wanted.length ? "themeDone" : "themeDefault"), ...(off.length ? [t("turnedOff", { names: off.join(", ") })] : []), ...notes].join("\n"));
    } catch { setMessage(t("actionUnknown")); } finally { setBusy(false); }
  };

  return (
    <>
      <p>{t("themesIntro")}</p>
      {(busy || message) && <div className="dshf-note dshf-row"><p className="dshf-grow dshf-reason" role="status">{busy ? t("working") : message}</p>
        {!busy && before && <button type="button" className="dshf-btn" onClick={() => void use(before!, true)}>{t("undo")}</button>}</div>}
      {mine.length > 0 && <section className="dshf-stack" aria-label={t("myThemes")}>
        <div className="dshf-row"><h4 className="dshf-grow">{t("myThemes")} · {mine.length}</h4>
          <button type="button" className="dshf-btn" disabled={busy || on.length === 0} onClick={() => void use([])}>{t("defaultLook")}</button></div>
        {on.length > 1 && <p className="dshf-note dshf-warn">{t("manyThemes", { n: on.length })}</p>}
        <ul className="dshf-grid">{mine.map((b) => {
          const plugin = byName.get(b.name);
          const only = b.enabled && on.length === 1;
          return <li key={b.name} className="dshf-theme" data-on={b.enabled || undefined}>
            <Cover repo={plugin && repoOf(plugin)} name={nameOf(b)} />
            <div className="dshf-row"><strong className="dshf-grow">{nameOf(b)}</strong>
              <button type="button" className={`dshf-btn ${only ? "" : "dshf-main"}`} disabled={busy || only} aria-label={`${t(only ? "using" : "use")} ${nameOf(b)}`} onClick={() => void use([b.name])}>{t(only ? "using" : "use")}</button></div>
          </li>;
        })}</ul>
      </section>}
      <div className="dshf-row"><h4 className="dshf-grow">{t("moreThemes")} · {hits.length}</h4>
        <input type="search" value={text} placeholder={t("searchThemes")} aria-label={t("searchThemes")} onChange={(e) => { setText(e.target.value); setShown(shownBefore = PAGE); }} /></div>
      {hits.length === 0 && <p>{t("empty")}</p>}
      <ul className="dshf-grid">{hits.slice(0, shown).map((p) => {
        const verdict = host ? judgeRange(rangeOf(p), host) : "unknown";
        return <li key={p.name} className="dshf-theme"><button type="button" className="dshf-open" onClick={() => openPage(p.name)}>
          <Cover repo={repoOf(p)} name={titleOf(p)} /><strong>{titleOf(p)}</strong>
          <span className="dshf-muted">{p.author} · ★ {starsOf(p).toLocaleString()} {host && <span className={`dshf-tag ${verdict === "ok" ? "dshf-ok" : verdict === "incompatible" ? "dshf-bad" : ""}`}>{t(verdict)}</span>}</span>
        </button></li>;
      })}</ul>
      {hits.length > shown && <button type="button" className="dshf-btn" onClick={() => setShown(shownBefore = shown + PAGE)}>{t("moreThemesButton")}</button>}
    </>
  );
}
