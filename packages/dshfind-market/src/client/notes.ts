/** 更新说明：从 GitHub Releases 或 CHANGELOG 里截出「装的版本」到「要更新到的版本」之间的部分（纯函数）。 */
import semver from "semver";

export interface Note { version: string; text: string }
export interface Release { tag_name: string; body?: string | null; draft?: boolean }

const between = (v: string, from: string, to: string): boolean => semver.gt(v, from) && semver.lte(v, to);

/** 标签里的版本号；一个仓库发多个包时，别的包的标签不算。 */
export function versionOf(tag: string, name: string): string | undefined {
  const m = /^(?:(.+?)[@/_-])?v?(\d+\.\d+\.\d+(?:[-+][\w.+-]+)?)$/.exec(tag.trim());
  if (!m || !semver.valid(m[2])) return undefined;
  const own = [name, name.split("/").pop()!, "release", "version"].map((s) => s.toLowerCase());
  return !m[1] || own.includes(m[1].toLowerCase()) ? m[2] : undefined;
}

/** 只按纯文本显示，去掉标签、图片和链接地址。 */
export function plain(markdown: string): string {
  return markdown.replace(/<!--[\s\S]*?-->/g, "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/(\*\*|__)(.+?)\1/g, "$2").replace(/^#{1,6}\s+/gm, "").replace(/^(\s*)[*-]\s+/gm, "$1• ")
    .replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 4000);
}
const tidy = (notes: Note[]): Note[] => notes.filter((n) => n.text).sort((a, b) => semver.rcompare(a.version, b.version)).slice(0, 10);

export function fromReleases(releases: Release[], name: string, from: string, to: string): Note[] {
  return tidy(releases.filter((r) => !r.draft).flatMap((r) => {
    const version = versionOf(r.tag_name, name);
    return version && between(version, from, to) ? [{ version, text: plain(r.body ?? "") }] : [];
  }));
}

export function fromChangelog(markdown: string, from: string, to: string): Note[] {
  const notes: Note[] = [];
  let current: { version: string; lines: string[] } | undefined;
  const close = (): void => { if (current && between(current.version, from, to)) notes.push({ version: current.version, text: plain(current.lines.join("\n")) }); };
  for (const line of markdown.split(/\r?\n/)) {
    const version = /^#{1,4}\s+\D*?(\d+\.\d+\.\d+(?:-[\w.]+)?)/.exec(line)?.[1];
    if (version && semver.valid(version)) { close(); current = { version, lines: [] }; } else current?.lines.push(line);
  }
  close();
  return tidy(notes);
}
