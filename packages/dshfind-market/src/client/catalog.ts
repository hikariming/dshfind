/** 目录、搜索与替代品推荐（纯函数，不碰网络和界面）。 */
import { judgeRange } from "./compat.ts";

export interface Plugin {
  name: string;
  title?: string;
  description?: string;
  icon?: string;
  author?: string;
  homepage?: string;
  repository?: { url: string };
  metadata?: { category?: string; labels?: string[]; sortKeys?: { stars?: number | null; score?: number | null } };
  versions: { version: string; publishTimestamp: number; engines?: { dsh?: string } }[];
}
export type Text = Record<string, string>;
export interface Index {
  metadata: { categories: Record<string, { title: Text }> };
  plugins: Plugin[];
}
export type Sort = "recommended" | "stars" | "updated";
export interface Query { text: string; category: string; sort: Sort; compatibleOnly: boolean }

export const titleOf = (p: Plugin): string => p.title || p.name;
export const starsOf = (p: Plugin): number => p.metadata?.sortKeys?.stars ?? 0;
export const rangeOf = (p: Plugin): string | undefined => p.versions[0]?.engines?.dsh;
/** dshfind 目录里的 owner/repo，用来取详情。 */
export const repoOf = (p: Plugin): string | undefined =>
  /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(p.repository?.url ?? "")?.[1];

function relevance(p: Plugin, words: string[], whole: string): number {
  const name = `${p.name} ${p.title ?? ""}`.toLowerCase();
  const rest = `${p.description ?? ""} ${p.author ?? ""}`.toLowerCase();
  let score = p.name.toLowerCase() === whole || p.title?.toLowerCase() === whole ? 100 : 0;
  for (const word of words) {
    if (name.includes(word)) score += 10;
    else if (rest.includes(word)) score += 1;
    else return 0;
  }
  return score;
}

export function search(plugins: Plugin[], query: Query, host: string | undefined): Plugin[] {
  const whole = query.text.trim().toLowerCase();
  const words = whole.split(/\s+/).filter(Boolean);
  const scores = new Map<Plugin, number>();
  const hits = plugins.filter((p) => {
    if (query.category && p.metadata?.category !== query.category) return false;
    if (query.compatibleOnly && host && judgeRange(rangeOf(p), host) === "incompatible") return false;
    if (words.length === 0) return true;
    const score = relevance(p, words, whole);
    if (score > 0) scores.set(p, score);
    return score > 0;
  });
  if (query.sort === "stars") return hits.sort((a, b) => starsOf(b) - starsOf(a));
  if (query.sort === "updated") return hits.sort((a, b) => b.versions[0].publishTimestamp - a.versions[0].publishTimestamp);
  // 没有关键词时保留 dshfind 索引自己的顺序
  return words.length === 0 ? hits : hits.sort((a, b) => scores.get(b)! - scores.get(a)! || starsOf(b) - starsOf(a));
}

const STOP = new Set(
  "the and for with from your you that this are can into via not all any use using based support plugin plugins dsh deepseek harness web gui one app tool tools agent agents community github npm open source free local long term cross model models data code coding session sessions chat 中文".split(" "),
);
/** 英文按词、中文按相邻两字切。 */
export function tokens(p: Plugin): Set<string> {
  const text = `${p.name.replace(/^@[^/]+\//, "")} ${p.title ?? ""} ${p.description ?? ""}`.toLowerCase().replace(/https?:\/\/\S+/g, " ");
  const out = new Set<string>();
  for (const word of text.match(/[a-z][a-z0-9]{2,}/g) ?? []) if (!STOP.has(word)) out.add(word);
  for (const run of text.match(/[\u4e00-\u9fff]{2,}/g) ?? [])
    for (let i = 0; i < run.length - 1; i++) out.add(run.slice(i, i + 2));
  for (const noise of ["插件", "支持", "一个", "可以", "使用", "提供", "会话", "话内", "对话", "一键", "本地", "自动", "模型", "智能", "能体"]) out.delete(noise);
  return out;
}

export interface Alternative { plugin: Plugin; shared: string[] }

/** 生成推荐器：词频只算一次，之后每个插件逐个比对。 */
export function recommender(plugins: Plugin[]): (target: Plugin, host: string, limit?: number) => Alternative[] {
  const bags = new Map(plugins.map((p) => [p, tokens(p)]));
  const frequency = new Map<string, number>();
  for (const bag of bags.values()) for (const t of bag) frequency.set(t, (frequency.get(t) ?? 0) + 1);
  const weight = (t: string): number => Math.log(plugins.length / (frequency.get(t) ?? 1)) ** 2;
  const norms = new Map([...bags].map(([p, bag]) => [p, Math.sqrt([...bag].reduce((n, t) => n + weight(t), 0))]));
  /** 作者已声明合并或弃用的包不推荐。 */
  const retired = (p: Plugin): boolean => /\b(merged into|deprecated|superseded|no longer maintained)\b|已(弃用|废弃|合并到)/i.test(p.description ?? "");
  return (target, host, limit = 3) => {
    const mine = bags.get(target) ?? tokens(target);
    const norm = norms.get(target) ?? 1;
    return plugins
      .filter((p) => p.name !== target.name && p.repository?.url !== target.repository?.url
        && p.metadata?.category === target.metadata?.category && judgeRange(rangeOf(p), host) === "ok" && !retired(p))
      .map((plugin) => {
        const shared = [...bags.get(plugin)!].filter((t) => mine.has(t)).sort((a, b) => weight(b) - weight(a));
        const similarity = shared.reduce((n, t) => n + weight(t), 0) / (norm * norms.get(plugin)! || 1);
        return { plugin, shared: shared.slice(0, 4), similarity };
      })
      // 只像一个词不算替代品，宁可不推荐
      .filter((c) => c.shared.length >= 2 && c.similarity >= 0.16)
      .sort((a, b) => b.similarity * (1 + Math.log10(1 + starsOf(b.plugin)) / 4) - a.similarity * (1 + Math.log10(1 + starsOf(a.plugin)) / 4))
      .slice(0, limit)
      // 中文是两字切片，单独展示读不通，只用于打分
      .map(({ plugin, shared }) => ({ plugin, shared: shared.filter((t) => /^[a-z]/.test(t)) }));
  };
}
