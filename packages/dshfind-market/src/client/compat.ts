/** DSH 兼容判断。规则与宿主 app-boot/plugin-compatibility.ts 一致：engines.dsh 优先，否则看 dsh peer。 */
import semver from "semver";

export interface Manifest {
  version: string;
  deprecated?: string | boolean;
  engines?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

/** unknown = 没有声明任何 DSH 版本要求；宿主会放行，但不代表能用。 */
export type Verdict = "ok" | "incompatible" | "unknown";

export function satisfies(host: string, range: string): boolean {
  return range.trim() !== "" && semver.satisfies(host, range, { includePrerelease: true });
}

export function judgeRange(range: string | undefined, host: string): Verdict {
  if (range === undefined) return "unknown";
  return satisfies(host, range) ? "ok" : "incompatible";
}

export function judge(manifest: Manifest, host: string): Verdict {
  const own = manifest.engines?.dsh;
  if (own !== undefined) return judgeRange(own, host);
  const peers = Object.entries(manifest.peerDependencies ?? {}).filter(
    ([name]) => name === "@deepseek-ai/dsh" || name.startsWith("@deepseek-ai/dsh-"),
  );
  if (peers.length === 0) return "unknown";
  return peers.every(([, range]) => /^workspace:[\^~*]$/.test(range) || satisfies(host, range)) ? "ok" : "incompatible";
}

/** 明确声明兼容的最高版本：先稳定版，没有再看预发布；弃用的不要。 */
export function bestVersion(versions: Manifest[], host: string): string | undefined {
  const ok = versions
    .filter((v) => !v.deprecated && semver.valid(v.version) && judge(v, host) === "ok")
    .map((v) => v.version)
    .sort(semver.rcompare);
  return ok.find((v) => semver.prerelease(v) === null) ?? ok[0];
}

export const isNewer = (a: string, b: string): boolean => !!semver.valid(a) && !!semver.valid(b) && semver.gt(a, b);
export const sortVersions = (versions: string[]): string[] => versions.filter((v) => semver.valid(v)).sort(semver.rcompare);
