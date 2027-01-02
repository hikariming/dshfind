/** 我的插件：本机数据、更新选择、备份格式（除 api 外都是纯函数）。 */
import type { Bundle } from "./checkup.ts";
import { isNewer } from "./compat.ts";
import semver from "semver";

export interface Saved { favorites: string[]; notes: Record<string, string>; groups: Record<string, string>; remind: boolean }
export type Op = { kind: "favorite"; name: string; on: boolean } | { kind: "note" | "group"; name: string; text: string } | { kind: "merge"; state: unknown } | { kind: "remind"; on: boolean };
export interface Pick { name: string; title: string; why: string }

export class ApiError extends Error { extra?: unknown }
export async function api<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(new URL(`api/dshfind-market/${path}`, document.baseURI), body === undefined ? { cache: "no-store" }
    : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({})) as T & { error?: string; extra?: unknown };
  if (!response.ok) throw Object.assign(new ApiError(data.error ?? "failed"), { extra: data.extra });
  return data;
}

export interface Version { version: string; tags: readonly string[]; prerelease: boolean; deprecated?: string; bundle: boolean; incompatible?: unknown }
/** 该更新到哪版：能在当前 DSH 上运行的最新版；装的是正式版就不推预发布版。 */
export function updateTarget(installed: string, versions: readonly Version[]): string | undefined {
  const pre = semver.prerelease(installed) !== null;
  return versions.filter((v) => v.bundle && !v.deprecated && !v.incompatible && isNewer(v.version, installed) && (pre || !v.prerelease))
    .map((v) => v.version).sort(semver.rcompare)[0];
}

/** 第三方插件，按分组归拢；没分组的排最后。 */
export function grouped(bundles: Bundle[], groups: Record<string, string>): [string, Bundle[]][] {
  const map = new Map<string, Bundle[]>();
  for (const b of bundles.filter((x) => x.installed && !x.official)) map.set(groups[b.name] ?? "", [...(map.get(groups[b.name] ?? "") ?? []), b]);
  return [...map].sort(([a], [b]) => (a === "" ? 1 : b === "" ? -1 : a.localeCompare(b)));
}

const FORMAT = "dshfind-market-backup/1";
export interface Backup { format: string; createdAt: string; dsh?: string; plugins: { name: string; version: string; enabled: boolean }[]; manual: string[]; state: Saved }
const registry = (b: Bundle): boolean => !!b.version && !(b.source && /^(file:|link:|git|https?:|github:|\.|\/|[a-z]:\\)/i.test(b.source.replace(`${b.name}@`, "")));
/** 不含 DSH 配置，所以不会带出密钥；本地和 Git 安装的只记名字。 */
export function makeBackup(bundles: Bundle[], state: Saved, dsh: string | undefined, now: Date): Backup {
  const mine = bundles.filter((b) => b.installed && !b.official && b.name !== "dshfind-market");
  return { format: FORMAT, createdAt: now.toISOString(), dsh, state, manual: mine.filter((b) => !registry(b)).map((b) => b.name),
    plugins: mine.filter(registry).map((b) => ({ name: b.name, version: b.version!, enabled: b.enabled !== false })) };
}
export function readBackup(text: string): Backup {
  const value = JSON.parse(text) as Backup;
  const ok = (p: { name?: unknown; version?: unknown } | null): boolean => !!p && typeof p.name === "string" && /^(@[\w.~-]+\/)?[\w.~-]+$/.test(p.name) && typeof p.version === "string" && semver.valid(p.version) !== null;
  if (value?.format !== FORMAT || !Array.isArray(value.plugins) || !value.plugins.every(ok)) throw new Error("invalid backup");
  return { ...value, manual: Array.isArray(value.manual) ? value.manual.filter((n) => typeof n === "string") : [] };
}
