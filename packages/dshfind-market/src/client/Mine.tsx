/** 我的插件：开关、更新、卸载、分组、备注、备份。所有改动都交给宿主的插件管理器。 */
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { repoOf, titleOf } from "./catalog.ts";
import type { Bundle } from "./checkup.ts";
import { Cloud } from "./Cloud.tsx";
import { explain, type InstallAnswer } from "./install.ts";
import { grouped, makeBackup, readBackup, type Backup } from "./library.ts";
import type { Shared } from "./Market.tsx";
import { Notes } from "./Notes.tsx";
import { checkUpdates, updates } from "./updates.ts";

const SELF = "dshfind-market";

export function Mine(props: Shared): ReactNode {
  const { t, bundles, bundlesFailed, saved, change, manager, index, openPackage, openPage, host } = props;
  const [busy, setBusy] = useState<string>();
  const [message, setMessage] = useState<string>();
  const { items } = useSyncExternalStore(updates.subscribe, updates.get);
  const [reading, setReading] = useState<string>();
  const [cloud, setCloud] = useState(false);
  const [filter, setFilter] = useState("");
  const [editing, setEditing] = useState<string>();
  const [removing, setRemoving] = useState<string>();
  const [backup, setBackup] = useState<Backup>();
  if (!bundles) return <p role={bundlesFailed ? "alert" : "status"}>{t(bundlesFailed ? "bundlesFailed" : "loadingMine")}</p>;
  const mine = bundles.filter((b) => b.installed && !b.official);
  /** 一次只做一件事：宿主的包操作本来就是串行的。 */
  const act = async (label: string, run: () => Promise<string | undefined>): Promise<void> => {
    setBusy(label); setMessage(undefined);
    try { setMessage(await run()); } catch { setMessage(t("actionUnknown")); } finally { setBusy(undefined); }
  };
  const settle = (answer: InstallAnswer, name: string): string | undefined => explain(t, answer, name).note;
  const toggle = (list: Bundle[], on: boolean): Promise<void> => act(t("working"), async () => {
    const notes: string[] = [];
    for (const b of list) { const note = settle(await manager.setBundleEnabled(b.name, on), b.name); if (note) notes.push(note); }
    return notes.join("\n") || undefined;
  });
  const check = (): Promise<void> => act(t("checkingUpdates"), async () => {
    const failed = await checkUpdates(manager, mine);
    const count = Object.keys(updates.get().items).length;
    return [count ? t("updatesFound", { n: count }) : t("allCurrent"), failed ? t("updatesUnread", { n: failed }) : ""].filter(Boolean).join(" ");
  });
  const update = (names: string[]): Promise<void> => act(t("updating"), async () => {
    const notes: string[] = [];
    for (const name of names) {
      const answer = await manager.updateBundle(name, items[name].to, {});
      const note = settle(answer.ok ? { ok: true, value: answer.value.result } : answer, name);
      if (note) notes.push(note);
      if (answer.ok && ["applied", "restart-required", "overridden"].includes(answer.value.result.application)) {
        const { at, items: { [name]: _, ...left } } = updates.get();
        updates.set({ at, items: left });
      }
    }
    return notes.join("\n") || t("updateDone");
  });
  const remove = (name: string): Promise<void> => act(t("working"), async () => { setRemoving(undefined); return settle(await manager.removeBundle(name), name) ?? t("removed", { name }); });
  const backupText = (): string => JSON.stringify(makeBackup(bundles, saved, host, new Date()), null, 2);
  const download = (): void => {
    const url = URL.createObjectURL(new Blob([backupText()], { type: "application/json" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: `dshfind-backup-${new Date().toISOString().slice(0, 10)}.json` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const choose = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    try { if (file.size > 2_000_000) throw new Error("too big"); setBackup(readBackup(await file.text())); setMessage(undefined); } catch { setMessage(t("badBackup")); }
  };
  const missing = backup?.plugins.filter((p) => !mine.some((b) => b.name === p.name)) ?? [];
  const restore = (): Promise<void> => act(t("restoring"), async () => {
    await change({ kind: "merge", state: backup!.state });
    const notes: string[] = [];
    for (const p of missing) {
      const note = settle(await manager.installBundle(`${p.name}@${p.version}`, { enabled: p.enabled, expected: { name: p.name, version: p.version } }), p.name);
      if (note) notes.push(note);
    }
    setBackup(undefined);
    return [t("restored"), ...notes].join("\n");
  });

  const updatable = Object.keys(items).filter((n) => n !== SELF && mine.some((b) => b.name === n));
  const word = filter.trim().toLowerCase();
  const groupNames = [...new Set(Object.values(saved.groups))].sort();
  return (
    <>
      <div className="dshf-row">
        <input type="search" value={filter} placeholder={t("filterMine")} aria-label={t("filterMine")} onChange={(e) => setFilter(e.target.value)} />
        <button type="button" className="dshf-btn" disabled={!!busy} onClick={() => void check()}>{t("checkUpdates")}</button>
        {updatable.length > 0 && <button type="button" className="dshf-btn dshf-main" disabled={!!busy} onClick={() => void update(updatable)}>{t("updateAll", { n: updatable.length })}</button>}
        <button type="button" className="dshf-btn" onClick={download}>{t("export")}</button>
        <button type="button" className="dshf-btn" aria-expanded={cloud} onClick={() => setCloud(!cloud)}>{t("cloud")}</button>
        <label className="dshf-btn dshf-file">{t("import")}<input type="file" accept=".json,application/json" disabled={!!busy} onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ""; }} /></label>
      </div>
      <label className="dshf-row dshf-muted"><input type="checkbox" checked={saved.remind} onChange={(e) => void change({ kind: "remind", on: e.target.checked }).catch(() => { /* 顶部已提示 */ })} />{t("remind")}</label>
      {cloud && <Cloud t={t} content={backupText} disabled={!!busy} restore={(text) => { try { setBackup(readBackup(text)); setMessage(undefined); } catch { setMessage(t("badBackup")); } }} />}
      {(busy || message) && <p className="dshf-note dshf-reason" role="status">{busy ?? message}</p>}
      {backup && <div className="dshf-note">
        <p>{t("restorePlan", { n: missing.length })} {t("trust")}</p>
        <p>{missing.map((p) => `${p.name}@${p.version}`).join(", ")}</p>
        {backup.manual.length > 0 && <p>{t("restoreManual", { names: backup.manual.join(", ") })}</p>}
        <div className="dshf-row dshf-end"><button type="button" className="dshf-btn" disabled={!!busy} onClick={() => setBackup(undefined)}>{t("cancel")}</button>
          <button type="button" className="dshf-btn dshf-main" disabled={!!busy} onClick={() => void restore()}>{t("restore")}</button></div>
      </div>}
      {mine.length === 0 && <p>{t("none")}</p>}
      <datalist id="dshf-groups">{groupNames.map((g) => <option key={g} value={g} />)}</datalist>
      {grouped(mine, saved.groups).map(([group, all]) => {
        const list = all.filter((b) => !word || `${b.name} ${saved.notes[b.name] ?? ""} ${group}`.toLowerCase().includes(word));
        const others = list.filter((b) => b.name !== SELF);
        return list.length === 0 ? null : (
          <section key={group} aria-label={group || t("ungrouped")}>
            {groupNames.length > 0 && <div className="dshf-row"><h4 className="dshf-grow">{group || t("ungrouped")} · {list.length}</h4>
              {group && others.length > 0 && <><button type="button" className="dshf-btn" disabled={!!busy} onClick={() => void toggle(others.filter((b) => !b.enabled), true)}>{t("allOn")}</button>
                <button type="button" className="dshf-btn" disabled={!!busy} onClick={() => void toggle(others.filter((b) => b.enabled), false)}>{t("allOff")}</button></>}</div>}
            <ul>{list.map((b) => {
              const plugin = index.plugins.find((p) => p.name === b.name);
              const repo = plugin && repoOf(plugin);
              const to = items[b.name]?.to;
              return <li key={b.name} className="dshf-item">
                <div className="dshf-card">
                  {plugin?.icon ? <img className="dshf-icon" src={plugin.icon} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="dshf-icon" />}
                  <div className="dshf-grow">
                    <button type="button" className="dshf-name" onClick={() => (plugin ? openPage(b.name) : openPackage(b.name))}>{plugin ? titleOf(plugin) : b.name}</button>
                    <p className="dshf-desc">{saved.notes[b.name] ?? plugin?.description ?? b.description}</p>
                    <p className="dshf-muted">{b.name} · {b.version}{to ? ` → ${to}` : ""}{to && plugin ? <> · <button type="button" className="dshf-link" aria-expanded={reading === b.name} onClick={() => setReading(reading === b.name ? undefined : b.name)}>{t("changes")}</button></> : null}</p>
                  </div>
                  {to && b.name !== SELF && <button type="button" className="dshf-btn dshf-main" disabled={!!busy} onClick={() => void update([b.name])}>{t("updateOne")}</button>}
                  <button type="button" className="dshf-btn" aria-expanded={editing === b.name} onClick={() => { setEditing(editing === b.name ? undefined : b.name); setRemoving(undefined); }}>{t("edit")}</button>
                  {b.name === SELF ? <button type="button" className="dshf-btn" onClick={() => openPackage(b.name)}>{t("manage")}</button>
                    : <button type="button" role="switch" className="dshf-switch" aria-checked={!!b.enabled} aria-label={`${t("enabled")} ${b.name}`} disabled={!!busy || !!b.readOnlyReason} onClick={() => void toggle([b], !b.enabled)} />}
                </div>
                {reading === b.name && to && b.version && <Notes name={b.name} repo={repo} from={b.version} to={to} t={t} />}
                {editing === b.name && <form className="dshf-row dshf-edit" onSubmit={(e) => {
                  e.preventDefault();
                  const data = new FormData(e.currentTarget);
                  void (async () => {
                    try { await change({ kind: "note", name: b.name, text: String(data.get("note")) }); await change({ kind: "group", name: b.name, text: String(data.get("group")) }); setEditing(undefined); } catch { setMessage(t("saveFailed")); }
                  })();
                }}>
                  <input name="note" maxLength={300} defaultValue={saved.notes[b.name] ?? ""} placeholder={t("note")} aria-label={t("note")} className="dshf-grow" />
                  <input name="group" maxLength={40} list="dshf-groups" defaultValue={group} placeholder={t("group")} aria-label={t("group")} />
                  <button className="dshf-btn dshf-main">{t("save")}</button>
                  {b.removable && b.name !== SELF && (removing === b.name
                    ? <button type="button" className="dshf-btn dshf-bad" disabled={!!busy} onClick={() => void remove(b.name)}>{t("removeSure")}</button>
                    : <button type="button" className="dshf-btn" disabled={!!busy} onClick={() => setRemoving(b.name)}>{t("remove")}</button>)}
                </form>}
              </li>;
            })}</ul>
          </section>);
      })}
    </>
  );
}
