/** 云备份面板：存到用户自己的 WebDAV 或 GitHub Gist。 */
import { useEffect, useState, type ReactNode } from "react";
import { api, ApiError } from "./library.ts";
import type { Key, T } from "./i18n.ts";

interface Config { kind?: "webdav" | "gist"; url?: string; username?: string; remembered: boolean }
const ERRORS: Record<string, Key> = { auth: "cloudAuth", network: "cloudNetwork", empty: "cloudEmpty", foreign: "cloudForeign", "no-secret": "cloudNoSecret", "bad-url": "cloudBadUrl", "too-big": "cloudTooBig" };
/** 没勾「记住」时，密码只留在本页内存里，刷新就没了。 */
const typed = { webdav: "", gist: "" };

export function Cloud({ t, content, restore, disabled }: { t: T; content: () => string; restore: (text: string) => void; disabled: boolean }): ReactNode {
  const [config, setConfig] = useState<Config>();
  const [kind, setKind] = useState<"webdav" | "gist">("webdav");
  const [url, setUrl] = useState("");
  const [username, setUsername] = useState("");
  const [secret, setSecret] = useState(typed.webdav);
  const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();
  const [smaller, setSmaller] = useState<{ createdAt?: string; plugins?: number; mine: number }>();
  const pick = (next: "webdav" | "gist"): void => { setKind(next); setSecret(typed[next]); setSmaller(undefined); setMessage(undefined); };
  useEffect(() => {
    api<Config>("cloud").then((c) => { setConfig(c); setRemember(c.remembered); if (c.kind) pick(c.kind); if (c.url) setUrl(c.url); if (c.username) setUsername(c.username); }, () => setConfig({ remembered: false }));
  }, []);
  if (!config) return <p role="status">{t("working")}</p>;
  const kept = config.remembered && config.kind === kind && (kind === "gist" || (config.url === url.trim() && config.username === username.trim()));
  const run = async (action: "save" | "load", force = false): Promise<void> => {
    setBusy(true); setMessage(undefined); setSmaller(undefined);
    try {
      const answer = await api<{ content?: string }>("cloud", { action, kind, url, username, secret, remember, force, ...(action === "save" ? { content: content() } : {}) });
      setConfig(remember ? { kind, url: url.trim(), username: username.trim(), remembered: true } : kept ? { remembered: false } : config);
      if (answer.content !== undefined) restore(answer.content); else setMessage(t("cloudSaved"));
    } catch (error) {
      const { message: code, extra } = error as ApiError;
      if (code === "smaller") setSmaller(extra as typeof smaller);
      else setMessage(ERRORS[code] ? t(ERRORS[code]) : t("cloudFailed", { code: typeof extra === "number" ? `HTTP ${extra}` : code }));
    } finally { setBusy(false); }
  };
  const forget = async (): Promise<void> => {
    typed.webdav = typed.gist = "";
    try { await api("cloud", { action: "forget" }); setConfig({ remembered: false }); setRemember(false); setSecret(""); setMessage(t("cloudForgotten")); } catch { setMessage(t("saveFailed")); }
  };
  const ready = (secret.trim() || kept) && (kind === "gist" || url.trim()) && !busy && !disabled;
  return (
    <form className="dshf-note dshf-cloud" onSubmit={(e) => { e.preventDefault(); if (ready) void run("save"); }}>
      <div className="dshf-row">{(["webdav", "gist"] as const).map((id) => <button key={id} type="button" className="dshf-btn" aria-pressed={kind === id} onClick={() => pick(id)}>{t(id)}</button>)}</div>
      <p>{t(kind === "gist" ? "gistHint" : "webdavHint")} {kind === "gist" && <a href="https://github.com/settings/tokens/new?scopes=gist&description=dshfind-market" target="_blank" rel="noopener noreferrer">{t("gistToken")}</a>}</p>
      <div className="dshf-row">
        {kind === "webdav" && <><input type="url" className="dshf-grow" value={url} placeholder="https://dav.jianguoyun.com/dav/dsh" aria-label={t("webdavUrl")} onChange={(e) => setUrl(e.target.value)} />
          <input type="text" value={username} placeholder={t("username")} aria-label={t("username")} autoComplete="off" onChange={(e) => setUsername(e.target.value)} /></>}
        <input type="password" className={kind === "gist" ? "dshf-grow" : ""} value={secret} placeholder={kept ? t("secretKept") : t(kind === "gist" ? "token" : "password")} aria-label={t(kind === "gist" ? "token" : "password")} autoComplete="new-password"
          onChange={(e) => { typed[kind] = e.target.value; setSecret(e.target.value); }} />
      </div>
      {kind === "webdav" && /^http:/i.test(url.trim()) && <p className="dshf-warn">{t("plainHttp")}</p>}
      <label className="dshf-row"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />{t("remember")}</label>
      {(busy || message) && <p role="status">{busy ? t("working") : message}</p>}
      {smaller && <div role="alert"><p className="dshf-warn">{t("cloudSmaller", { theirs: smaller.plugins ?? "?", date: smaller.createdAt?.slice(0, 10) || "?", mine: smaller.mine })}</p>
        <button type="button" className="dshf-btn dshf-bad" onClick={() => void run("save", true)}>{t("overwrite")}</button></div>}
      <div className="dshf-row dshf-end">
        {config.remembered && <button type="button" className="dshf-btn" disabled={busy} onClick={() => void forget()}>{t("forget")}</button>}
        <button type="button" className="dshf-btn" disabled={!ready} onClick={() => void run("load")}>{t("cloudLoad")}</button>
        <button className="dshf-btn dshf-main" disabled={!ready}>{t("cloudSave")}</button>
      </div>
    </form>
  );
}
