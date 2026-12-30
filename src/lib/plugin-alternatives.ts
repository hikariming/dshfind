/**
 * 插件替代品专题数据引擎（/[locale]/alternatives/[slug] 与 /api/alternatives.json 共用）。
 *
 * 从可索引核心插件中选取 Top 120 个高关注/高星/已归档热门插件，
 * 为每个插件按分类、标签重合度、活跃度与增速算出 Top 8 客观替代方案。
 */
import { isOffTopicForGuides } from "./best-matchers";
import { assessPluginHealth, type HealthStatus } from "./plugin-health";
import { isIndexablePlugin } from "./plugin-indexing";
import { realPlugins } from "./plugins-real";
import type { PluginWithGrowth } from "./types";

export const ALTERNATIVE_TARGET_LIMIT = 120;
export const ALTERNATIVE_ITEMS_PER_PAGE = 8;

export type AlternativeReason =
  | "activeMaintained"
  | "fasterGrowth"
  | "higherScore"
  | "moreStars"
  | "sharedTags"
  | "sameCategory";

export interface AlternativeCandidate {
  plugin: PluginWithGrowth;
  health: HealthStatus;
  reasons: AlternativeReason[];
  similarity: number;
}

export interface AlternativePageData {
  slug: string;
  target: PluginWithGrowth;
  targetHealth: HealthStatus;
  alternatives: AlternativeCandidate[];
}

function slugifyPart(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildAlternativePages(): AlternativePageData[] {
  const pool = realPlugins.filter(
    (p) =>
      !p.isRisky &&
      !isOffTopicForGuides(p) && // 越狱 / 破限类与宿主仓库：既不做目标，也不当替代品
      Boolean(p.category) &&
      isIndexablePlugin({
        fullName: p.fullName,
        name: p.name,
        description: p.description,
        tags: p.tags,
        isRisky: p.isRisky,
        isFeatured: p.isFeatured,
        isOfficial: p.isOfficial,
        stars: p.stars,
        hasIntro: false,
        downloads: p.downloads?.total ?? 0,
      }),
  );

  // 目标插件：按星标优先，同时把 >=30 星的已归档/停更插件提权进 Top 120（极高“寻找替代品”搜索意图）
  const targets = [...pool]
    .sort((a, b) => {
      const aBoost = a.archived && a.stars >= 30 ? a.stars * 3 : a.stars;
      const bBoost = b.archived && b.stars >= 30 ? b.stars * 3 : b.stars;
      return bBoost - aBoost || (b.score ?? 0) - (a.score ?? 0) || a.fullName.localeCompare(b.fullName);
    })
    .slice(0, ALTERNATIVE_TARGET_LIMIT);

  // 生成唯一 slug（优先用 repo 名，撞名时带 owner 前缀）
  const repoCounts = new Map<string, number>();
  for (const t of targets) {
    const key = slugifyPart(t.name);
    repoCounts.set(key, (repoCounts.get(key) ?? 0) + 1);
  }

  // 候选替代池：排除 risky 与 archived
  const candidatePool = pool.filter((p) => !p.archived);
  const byCategory = new Map<string, PluginWithGrowth[]>();
  for (const p of candidatePool) {
    let list = byCategory.get(p.category);
    if (!list) {
      list = [];
      byCategory.set(p.category, list);
    }
    list.push(p);
  }

  const usedSlugs = new Set<string>();
  const pages: AlternativePageData[] = [];

  for (const target of targets) {
    const base = slugifyPart(target.name) || slugifyPart(target.fullName);
    let slug = (repoCounts.get(base) ?? 0) > 1 ? slugifyPart(`${target.owner}-${target.name}`) : base;
    if (usedSlugs.has(slug)) slug = slugifyPart(target.fullName);
    usedSlugs.add(slug);

    const targetHealth = assessPluginHealth({
      pushedAt: target.pushedAt,
      archived: target.archived,
      isRisky: target.isRisky,
    }).status;

    const targetTags = new Set(target.tags.map((t) => t.toLowerCase()));
    const sameCat = byCategory.get(target.category) ?? [];

    const scored: AlternativeCandidate[] = [];
    for (const c of sameCat) {
      if (c.fullName.toLowerCase() === target.fullName.toLowerCase()) continue;
      const health = assessPluginHealth({ pushedAt: c.pushedAt, archived: c.archived, isRisky: c.isRisky }).status;
      if (health !== "active") continue; // 页面文案承诺「活跃维护」

      let sharedTags = 0;
      for (const tag of c.tags) {
        if (targetTags.has(tag.toLowerCase())) sharedTags++;
      }

      const similarity =
        30 +
        sharedTags * 14 +
        Math.min(25, Math.log10(c.stars + 1) * 7) +
        Math.min(15, (c.score ?? 50) / 7) +
        Math.min(12, Math.log10(Math.max(0, c.starGrowth) + 1) * 5);

      const reasons: AlternativeReason[] = [];
      if (targetHealth !== "active") reasons.push("activeMaintained");
      if (c.starGrowth > Math.max(3, target.starGrowth)) reasons.push("fasterGrowth");
      if (c.score != null && target.score != null && c.score > target.score) reasons.push("higherScore");
      if (c.stars > target.stars) reasons.push("moreStars");
      if (sharedTags >= 2) reasons.push("sharedTags");
      if (reasons.length === 0) reasons.push("sameCategory");

      scored.push({ plugin: c, health, reasons: reasons.slice(0, 3), similarity });
    }

    scored.sort((a, b) => b.similarity - a.similarity || b.plugin.stars - a.plugin.stars);
    const alternatives = scored.slice(0, ALTERNATIVE_ITEMS_PER_PAGE);
    if (alternatives.length >= 3) {
      pages.push({ slug, target, targetHealth, alternatives });
    }
  }

  return pages;
}

let cachedPages: AlternativePageData[] | null = null;
let cachedBySlug: Map<string, AlternativePageData> | null = null;
let cachedByFullName: Map<string, string> | null = null;

export function getAlternativePages(): AlternativePageData[] {
  if (!cachedPages) {
    cachedPages = buildAlternativePages();
    cachedBySlug = new Map(cachedPages.map((p) => [p.slug, p]));
    cachedByFullName = new Map(cachedPages.map((p) => [p.target.fullName.toLowerCase(), p.slug]));
  }
  return cachedPages;
}

export function getAlternativePage(slug: string): AlternativePageData | null {
  getAlternativePages();
  return cachedBySlug?.get(slug) ?? null;
}

export function alternativeSlugForPlugin(fullName: string): string | undefined {
  getAlternativePages();
  return cachedByFullName?.get(fullName.toLowerCase());
}
