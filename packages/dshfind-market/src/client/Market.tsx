import { useEffect, useMemo, useState, type ReactNode } from "react";
import { rangeOf, recommender, repoOf, search, starsOf, titleOf, type Index, type Plugin, type Query, type Sort } from "./catalog.ts";
import { checkup, type Bundle, type Result, type Status } from "./checkup.ts";
import { bestVersion, judge, judgeRange, type Manifest, type Verdict } from "./compat.ts";
import { translator, type Key, type T } from "./i18n.ts";
import { loadDetail, loadDshVersions, loadIndex, readVersions, type Detail } from "./net.ts";

export interface MarketProps {
  language: string;
  bundles: Bundle[] | undefined;
  bundlesFailed: boolean;
  install: (target: { spec: string; title: string; version: string }) => void;
  openPackage: (name: string) => void;
  page: string | undefined;
  openPage: (page: string) => void;
}
type Recommend = ReturnType<typeof recommender>;
interface Shared extends MarketProps { t: T; index: Index; host: string | undefined; recommend: Recommend }

const PAGE = 30;
/** 离开标签页再回来时保留搜索与体检结果。 */
const memory: { view: "browse" | "checkup"; query: Query; shown: number; target?: string; results?: Result[]; checked?: string } = {
  view: "browse", query: { text: "", category: "", sort: "recommended", compatibleOnly: false }, shown: PAGE,
};
function useMemory<K extends keyof typeof memory>(key: K): [(typeof memory)[K], (value: (typeof memory)[K]) => void] {
  const [value, set] = useState(memory[key]);
  return [value, (next) => { memory[key] = next; set(next); }];
}

/** 当前 DSH 版本：随安装提供的 base 组合包与宿主同版本发布。 */
const hostOf = (bundles: Bundle[] | undefined): string | undefined =>
  bundles?.find((b) => b.name === "@deepseek-ai/dsh-base")?.version ?? bundles?.find((b) => b.name === "@deepseek-ai/dsh-web-app")?.version;

export function Market(props: MarketProps): ReactNode {
  const t = useMemo(() => translator(props.language), [props.language]);
  const [index, setIndex] = useState<Index>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [view, setView] = useMemory("view");
  useEffect(() => {
    let live = true;
    setFailed(false);
    loadIndex().then((value) => { if (live) setIndex(value); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [attempt]);
  const recommend = useMemo<Recommend>(() => {
    let ready: Recommend | undefined;
    return (...args) => (ready ??= recommender(index?.plugins ?? []))(...args);
  }, [index]);
  if (!index) {
    return <div className="dshf">{failed
      ? <p role="alert">{t("failed")} <button type="button" className="dshf-btn" onClick={() => setAttempt(attempt + 1)}>{t("retry")}</button></p>
      : <p role="status">{t("loading")}</p>}</div>;
  }
  const shared: Shared = { ...props, t, index, recommend, host: hostOf(props.bundles) };
  const open = props.page === undefined ? undefined : index.plugins.find((p) => p.name === props.page);
  if (open) return <div className="dshf"><DetailPage key={open.name} {...shared} plugin={open} /></div>;
  return (
    <div className="dshf">
      <div className="dshf-row">
        {(["browse", "checkup"] as const).map((id) =>
          <button key={id} type="button" className="dshf-btn" aria-pressed={view === id} onClick={() => setView(id)}>{t(id)}</button>)}
      </div>
      {view === "browse" ? <Browse {...shared} /> : <Checkup {...shared} />}
    </div>
  );
}

function CompatTag({ verdict, t }: { verdict: Verdict; t: T }): ReactNode {
  return <span className={`dshf-tag ${verdict === "ok" ? "dshf-ok" : verdict === "incompatible" ? "dshf-bad" : ""}`}>{t(verdict)}</span>;
}

function Card({ plugin, note, t, host, bundles, openPage, openPackage }: Shared & { plugin: Plugin; note?: string }): ReactNode {
  const installed = bundles?.some((b) => b.name === plugin.name && b.installed);
  return (
    <li className="dshf-card">
      <img className="dshf-icon" src={plugin.icon} alt="" loading="lazy" referrerPolicy="no-referrer" />
      <div className="dshf-grow">
        <div className="dshf-row">
          <button type="button" className="dshf-name" onClick={() => openPage(plugin.name)}>{titleOf(plugin)}</button>
          {host && <CompatTag verdict={judgeRange(rangeOf(plugin), host)} t={t} />}
        </div>
        <p className="dshf-desc">{plugin.description}</p>
        <p className="dshf-muted">{[plugin.author, `★ ${starsOf(plugin).toLocaleString()}`, plugin.versions[0].version, note].filter(Boolean).join(" · ")}</p>
      </div>
      {installed
        ? <button type="button" className="dshf-btn" onClick={() => openPackage(plugin.name)}>{t("installed")}</button>
        : <button type="button" className="dshf-btn" aria-label={`${t("view")} ${titleOf(plugin)}`} onClick={() => openPage(plugin.name)}>{t("view")}</button>}
    </li>
  );
}

function Browse(shared: Shared): ReactNode {
  const { t, index, host, language } = shared;
  const [query, setQuery] = useMemory("query");
  const [shown, setShown] = useMemory("shown");
  const change = (patch: Partial<Query>): void => { setQuery({ ...query, ...patch }); setShown(PAGE); };
  const hits = useMemo(() => search(index.plugins, query, host), [index, query, host]);
  const lang = language.toLowerCase().split("-")[0];
  return (
    <>
      <div className="dshf-row">
        <input type="search" value={query.text} placeholder={t("search")} aria-label={t("search")} onChange={(e) => change({ text: e.target.value })} />
        <select aria-label={t("category")} value={query.category} onChange={(e) => change({ category: e.target.value })}>
          <option value="">{t("all")}</option>
          {Object.entries(index.metadata.categories).map(([id, c]) => <option key={id} value={id}>{c.title[lang] ?? c.title.en}</option>)}
        </select>
        <select aria-label={t("sort")} value={query.sort} onChange={(e) => change({ sort: e.target.value as Sort })}>
          {(["recommended", "stars", "updated"] as const).map((id) => <option key={id} value={id}>{t(id)}</option>)}
        </select>
        <label className="dshf-row"><input type="checkbox" checked={query.compatibleOnly} disabled={!host} onChange={(e) => change({ compatibleOnly: e.target.checked })} />{t("compatibleOnly")}</label>
      </div>
      <p className="dshf-muted" role="status">{t("count", { n: hits.length.toLocaleString() })}</p>
      {hits.length === 0 && <p>{t("empty")}</p>}
      <ul>{hits.slice(0, shown).map((p) => <Card key={p.name} {...shared} plugin={p} />)}</ul>
      {hits.length > shown && <button type="button" className="dshf-btn" onClick={() => setShown(shown + PAGE)}>{t("more")}</button>}
    </>
  );
}

function Alternatives({ plugin, target, ...shared }: Shared & { plugin: Plugin; target: string }): ReactNode {
  const { t, recommend } = shared;
  const found = useMemo(() => recommend(plugin, target), [recommend, plugin, target]);
  if (found.length === 0) return <p className="dshf-muted">{t("noAlternatives")}</p>;
  return (
    <>
      <h4>{t("alternatives")}</h4>
      <p className="dshf-muted">{t("alternativesNote", { host: target })}</p>
      {/* 卡片上的兼容标签按体检的目标版本显示 */}
      <ul>{found.map((a) => <Card key={a.plugin.name} {...shared} host={target} plugin={a.plugin} note={a.shared.length ? t("shared", { words: a.shared.join(" / ") }) : undefined} />)}</ul>
    </>
  );
}

function DetailPage({ plugin, ...shared }: Shared & { plugin: Plugin }): ReactNode {
  const { t, host, language, install, openPackage, bundles } = shared;
  const [versions, setVersions] = useState<Manifest[] | null>();
  const [detail, setDetail] = useState<Detail>();
  const repo = repoOf(plugin);
  useEffect(() => {
    let live = true;
    readVersions(plugin.name).then((v) => { if (live) setVersions(v); }, () => { if (live) setVersions(null); });
    if (repo) loadDetail(repo).then((d) => { if (live) setDetail(d); }, () => { /* 详情只是补充，读不到就用目录里的描述 */ });
    return () => { live = false; };
  }, [plugin.name, repo]);

  const latest = plugin.versions[0].version;
  const manifest = versions?.find((v) => v.version === latest);
  const verdict: Verdict = !host ? "unknown" : manifest ? judge(manifest, host) : judgeRange(rangeOf(plugin), host);
  const older = host && versions && verdict === "incompatible" ? bestVersion(versions, host) : undefined;
  const version = older ?? latest;
  const installed = bundles?.some((b) => b.name === plugin.name && b.installed);
  const copy = detail?.i18n?.[language.toLowerCase().split("-")[0]];
  const notice: [Key, Record<string, string>] | undefined = !host ? ["hostUnknown", {}]
    : older ? ["older", { latest, host, v: older }]
      : verdict === "incompatible" ? ["noVersion", { host }]
        : verdict === "unknown" ? ["undeclared", {}] : undefined;
  return (
    <>
      <div className="dshf-row">
        <img className="dshf-icon" src={plugin.icon} alt="" referrerPolicy="no-referrer" />
        <div className="dshf-grow"><h3>{titleOf(plugin)}</h3><p className="dshf-muted">{plugin.name} · ★ {starsOf(plugin).toLocaleString()}</p></div>
        {installed
          ? <button type="button" className="dshf-btn" onClick={() => openPackage(plugin.name)}>{t("manage")}</button>
          : <button type="button" className={`dshf-btn ${verdict === "incompatible" && !older ? "" : "dshf-main"}`} disabled={versions === undefined}
            onClick={() => install({ spec: `${plugin.name}@${version}`, title: titleOf(plugin), version })}>
            {versions === undefined ? t("reading") : t(verdict === "incompatible" && !older ? "installRisk" : "install", { v: version })}
          </button>}
      </div>
      {detail?.is_risky && <p className="dshf-note dshf-bad" role="note">{t("risky")}{detail.risk_note ? `: ${detail.risk_note}` : ""}</p>}
      {detail?.archived && <p className="dshf-note dshf-warn" role="note">{t("archived")}</p>}
      {versions !== undefined && notice && <p className="dshf-note" role="note">{t(...notice)}</p>}
      {versions === null && <p className="dshf-muted">{t("versionFailed")}</p>}
      <p className="dshf-intro">{copy?.intro || copy?.description || plugin.description}</p>
      {copy?.highlights?.length ? <ul>{copy.highlights.map((h) => <li key={h}>• {h}</li>)}</ul> : null}
      <p className="dshf-muted">{t("source")}: npm <code>{plugin.name}@{version}</code>{plugin.author ? ` · ${t("author")}: ${plugin.author}` : ""}</p>
      <div className="dshf-row">
        {plugin.repository && <a href={plugin.repository.url} target="_blank" rel="noopener noreferrer">{t("code")}</a>}
        {plugin.homepage && <a href={plugin.homepage} target="_blank" rel="noopener noreferrer">{t("page")}</a>}
      </div>
      <p className="dshf-muted">{t("trust")}</p>
      {host && versions !== undefined && ((verdict === "incompatible" && !older) || detail?.archived || detail?.is_risky)
        ? <Alternatives {...shared} plugin={plugin} target={host} /> : null}
    </>
  );
}

const LABEL: Record<Status, [Key, string]> = { breaks: ["breaks", "dshf-bad"], update: ["update", "dshf-warn"], unknown: ["unsure", ""], ok: ["fine", "dshf-ok"] };

function Checkup(shared: Shared): ReactNode {
  const { t, host, bundles, bundlesFailed, index, openPackage } = shared;
  const [options, setOptions] = useState<string[]>([]);
  const [target, setTarget] = useMemory("target");
  const [results, setResults] = useMemory("results");
  const [checked, setChecked] = useMemory("checked");
  const [running, setRunning] = useState(false);
  useEffect(() => {
    let live = true;
    loadDshVersions().then((v) => { if (live) setOptions(v); }, () => { /* 读不到就只提供当前版本 */ });
    return () => { live = false; };
  }, []);
  const choices = [...new Set([...options, ...(host ? [host] : [])])];
  // 默认看最新的候选或正式版，alpha 要用户自己选
  const chosen = target ?? choices.find((v) => !v.includes("-alpha")) ?? choices[0];
  const run = async (): Promise<void> => {
    if (!bundles || !chosen) return;
    setRunning(true);
    try {
      // 市场自己不参与体检
      setResults(await checkup(bundles.filter((b) => b.name !== "dshfind-market"), index.plugins, chosen, readVersions));
      setChecked(chosen);
    } finally { setRunning(false); }
  };
  const count = (status: Status): number => results?.filter((r) => r.status === status).length ?? 0;
  const why = (r: Result): string => r.status === "update" ? t("to", { v: r.to ?? "" })
    : r.reason === "undeclared" ? t("undeclaredShort") : r.reason ? t(r.reason) : "";
  return (
    <>
      <p>{t("intro")}</p>
      <div className="dshf-row">
        <label>{t("target")} <select value={chosen ?? ""} onChange={(e) => setTarget(e.target.value)}>
          {choices.map((v) => <option key={v} value={v}>{v === host ? t("current", { v }) : v}</option>)}
        </select></label>
        <button type="button" className="dshf-btn dshf-main" disabled={running || !bundles || !chosen} onClick={() => void run()}>{t(running ? "running" : "run")}</button>
      </div>
      <p className="dshf-muted">{t("privacy")} {t("basis")}</p>
      {bundlesFailed && !bundles && <p role="alert">{t("bundlesFailed")}</p>}
      {results && checked && (results.length === 0 ? <p role="status">{t("none")}</p> : (
        <>
          <p className="dshf-note" role="status">{t("summary", { host: checked, breaks: count("breaks"), update: count("update"), unknown: count("unknown"), ok: count("ok") })}</p>
          <ul>{results.map((r) => (
            <li key={r.name}>
              <div className="dshf-card">
                <span className={`dshf-tag ${LABEL[r.status][1]}`}>{t(LABEL[r.status][0])}</span>
                <div className="dshf-grow"><strong>{r.plugin ? titleOf(r.plugin) : r.name}</strong><p className="dshf-muted">{[r.name, r.version, why(r)].filter(Boolean).join(" · ")}</p></div>
                <button type="button" className="dshf-btn" onClick={() => openPackage(r.name)}>{t(r.status === "update" ? "openUpdate" : "manage")}</button>
              </div>
              {r.status === "breaks" && r.plugin && <div className="dshf-alts"><Alternatives {...shared} plugin={r.plugin} target={checked} /></div>}
            </li>
          ))}</ul>
        </>
      ))}
    </>
  );
}
