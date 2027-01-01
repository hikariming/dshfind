/** 升级体检：已装插件在目标 DSH 版本上的结论。 */
import { bestVersion, isNewer, judge, type Manifest } from "./compat.ts";
import type { Plugin } from "./catalog.ts";

export interface Bundle { name: string; version?: string; official: boolean; installed: boolean; source?: string; enabled?: boolean; removable?: boolean; description?: string; update?: "registry" | "git"; readOnlyReason?: string }
export type Status = "ok" | "update" | "breaks" | "unknown";
export type Reason = "unlisted" | "local" | "undeclared" | "unreadable";
export interface Result { name: string; version?: string; status: Status; to?: string; reason?: Reason; plugin?: Plugin }

export async function checkup(
  bundles: Bundle[],
  plugins: Plugin[],
  target: string,
  readVersions: (name: string) => Promise<Manifest[]>,
): Promise<Result[]> {
  const listed = new Map(plugins.map((p) => [p.name, p]));
  const queue = bundles.filter((b) => b.installed && !b.official);
  const results: Result[] = new Array(queue.length);
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < queue.length) {
      const at = next++;
      results[at] = await check(queue[at]);
    }
  };
  const check = async ({ name, version, source }: Bundle): Promise<Result> => {
    const plugin = listed.get(name);
    const base = { name, version, plugin };
    // 目录里没有的包可能是公司内部包：包名不能发给公共 npm。
    if (!plugin) return { ...base, status: "unknown", reason: "unlisted" };
    if (source && /^(file:|link:|git|https?:|github:|\/|[a-z]:\\)/i.test(source)) return { ...base, status: "unknown", reason: "local" };
    let versions: Manifest[];
    try { versions = await readVersions(name); } catch { return { ...base, status: "unknown", reason: "unreadable" }; }
    const current = versions.find((v) => v.version === version);
    if (!current) return { ...base, status: "unknown", reason: "unreadable" };
    const verdict = judge(current, target);
    if (verdict === "ok") return { ...base, status: "ok" };
    if (verdict === "unknown") return { ...base, status: "unknown", reason: "undeclared" };
    const to = bestVersion(versions, target);
    return to && isNewer(to, current.version) ? { ...base, status: "update", to } : { ...base, status: "breaks" };
  };
  await Promise.all(Array.from({ length: Math.min(6, queue.length) }, worker));
  const order: Record<Status, number> = { breaks: 0, update: 1, unknown: 2, ok: 3 };
  return results.sort((a, b) => order[a.status] - order[b.status] || a.name.localeCompare(b.name));
}
