import { PLUGIN_CATEGORIES } from "./categories";
import { getPluginEditorial } from "./plugin-i18n";
import { isIndexablePlugin, violatesPublisherPolicy } from "./plugin-indexing";
import { realPlugins } from "./plugins-real";
import type { RealPlugin } from "./types";

/**
 * 插件聚合页（hub）的数据层。
 *
 * 存在的理由是内链：详情页此前只有首页 63 条 + 目录页 24 条 SSR 链接指进去，
 * 其余 9,500+ 个 URL 只能靠 sitemap 被发现，等于孤儿页——拿不到站内权重传递，
 * 抓取优先级被压到最低。分类/标签/语言 hub 负责「可排名」，
 * /plugins/all/[page] 全量分页索引负责「100% 可达」，两者分工不重叠。
 *
 * 数据源刻意用构建期快照 realPlugins 而不是 D1：
 * hub 页因此零数据库查询、可全量预渲染，产物进 CF assets 不占 Worker 体积。
 * 代价是数据新鲜度等于部署频率——每日同步本来就会触发部署，与 sitemap 口径一致。
 */

/**
 * hub 路由占用的 /plugins/<seg>/... 前缀。
 *
 * 这些静态段在 Next 的路由优先级里高于 /plugins/[owner]/[repo]，所以一旦
 * 出现同名的 GitHub 账号（如 owner 叫 `all`），那个账号下的插件详情页
 * 会被 hub 页静默遮蔽。当前 5,659 个 owner 中无冲突（2026-08-22 核过），
 * 每日同步若新增冲突 owner 需要在这里改前缀或给 hub 换命名空间。
 */
export const RESERVED_PLUGIN_SEGMENTS = ["c", "t", "lang", "all", "browse"] as const;

/** 标签开 hub 页的最低插件总数。低于此数的页面太薄，不值得单开一个可索引 URL。 */
export const MIN_TAG_PLUGINS = 10;
/** 标签开 hub 页的最低可索引插件数（stars≥10 / downloads≥100 / 精选等），避免 0-star 凑数垃圾标签稀释抓取预算。 */
export const MIN_TAG_INDEXABLE_PLUGINS = 5;
/** 语言开 hub 页的最低插件数。 */
export const MIN_LANGUAGE_PLUGINS = 3;
/** 单个 hub 页最多列出的插件数；超出部分由 /plugins/all 全量索引兜底。 */
export const HUB_LIST_LIMIT = 200;
/** 全量索引每页条数。 */
export const ALL_INDEX_PAGE_SIZE = 200;
/** 详情页「相关插件」条数。 */
export const RELATED_LIMIT = 12;

/**
 * hub 列表用的精简插件形态。
 * 不直接传 RealPlugin：description/tags 这些字段会让 RSC 载荷白白翻几倍，
 * 而 hub 卡片只露出这几项。
 */
export interface HubPlugin {
  fullName: string;
  name: string;
  owner: string;
  description: string;
  stars: number;
  score: number | null;
  language: string;
  isFeatured: boolean;
  isOfficial: boolean;
  archived: boolean;
}

function toHubPlugin(p: RealPlugin): HubPlugin {
  return {
    fullName: p.fullName,
    name: p.name,
    owner: p.owner,
    description: p.description,
    stars: p.stars,
    score: p.score,
    language: p.language,
    isFeatured: p.isFeatured,
    isOfficial: p.isOfficial,
    archived: p.archived,
  };
}

/**
 * 风险仓库（假冒官方等）不进任何 hub。
 * 与 sitemap 同一口径：详情页 noindex，站内也不给它们导权重。
 */
const indexable: RealPlugin[] = realPlugins.filter((p) => !p.isRisky);

// slug 规则在零依赖模块里（Astro 新站的 Worker 只要它们，不能带上快照）；这里转出，既有调用方不变
import { languageSlug, tagSlug } from "./plugin-hubs-slug";
export { languageSlug, tagSlug };

export interface HubFacet {
  /** URL 片段。 */
  slug: string;
  /** 展示用原名（分类是 slug 本身，文案走 i18n）。 */
  name: string;
  count: number;
}

interface HubIndex {
  categories: HubFacet[];
  languages: HubFacet[];
  tags: HubFacet[];
  byCategory: Map<string, RealPlugin[]>;
  byLanguage: Map<string, RealPlugin[]>;
  byTag: Map<string, RealPlugin[]>;
  byFullName: Map<string, RealPlugin>;
  /**
   * 「相关插件」打分用的行号视图。行号 = 插件在 indexable 里的位置（featured 优先、star 降序），
   * 同分时就按它排；分类 / 标签下的插件存成行号数组，打分直接在一个按行号索引的计分数组上累加——
   * 全站 3.7 万个插件各算一次，用 Map 逐个记分要慢一个数量级。
   */
  rank: Map<RealPlugin, number>;
  categoryRanks: Map<string, number[]>;
  tagRanks: Map<string, number[]>;
  /** 行号 → 语言 slug（没有为空串） */
  langOf: string[];
  /** 计分数组，每次打分后清回 0 复用 */
  scores: Int32Array;
  /** 开了 hub 页的标签 slug */
  tagSlugs: Set<string>;
}

let cached: HubIndex | null = null;

/**
 * 惰性建索引：Worker 冷启动时不为没用到 hub 的路由付这份遍历成本。
 * 全部 hub 页都预渲染的情况下，这段在运行时基本不会执行。
 */
function index(): HubIndex {
  if (cached) return cached;

  const byCategory = new Map<string, RealPlugin[]>();
  const byLanguage = new Map<string, RealPlugin[]>();
  const byTag = new Map<string, RealPlugin[]>();
  const byFullName = new Map<string, RealPlugin>();
  // slug → 原始名，用于展示（语言/标签的大小写按数据里第一次出现的为准）
  const languageNames = new Map<string, string>();
  const tagNames = new Map<string, string>();
  const rank = new Map<RealPlugin, number>();
  const langOf: string[] = [];

  const push = (m: Map<string, RealPlugin[]>, key: string, p: RealPlugin) => {
    const list = m.get(key);
    if (list) list.push(p);
    else m.set(key, [p]);
  };

  // realPlugins 行序已经是 featured 优先、star 降序，顺序遍历即得确定性排序
  for (const p of indexable) {
    byFullName.set(p.fullName, p);
    rank.set(p, rank.size);
    langOf.push("");
    // 越狱 / NSFW 类不进聚合页与相关推荐；全量索引 /plugins/all 仍可到达
    if (violatesPublisherPolicy(p)) continue;
    if (p.category) push(byCategory, p.category, p);
    if (p.language) {
      const slug = languageSlug(p.language);
      if (slug) {
        langOf[langOf.length - 1] = slug;
        if (!languageNames.has(slug)) languageNames.set(slug, p.language);
        push(byLanguage, slug, p);
      }
    }
    for (const tag of p.tags) {
      const slug = tagSlug(tag);
      if (!slug) continue;
      if (!tagNames.has(slug)) tagNames.set(slug, tag);
      push(byTag, slug, p);
    }
  }

  const categories: HubFacet[] = PLUGIN_CATEGORIES.map((slug) => ({
    slug,
    name: slug,
    count: byCategory.get(slug)?.length ?? 0,
  })).filter((c) => c.count > 0);

  const languages: HubFacet[] = [...byLanguage.entries()]
    .filter(([, list]) => list.length >= MIN_LANGUAGE_PLUGINS)
    .map(([slug, list]) => ({
      slug,
      name: languageNames.get(slug) ?? slug,
      count: list.length,
    }))
    .sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));

  const toRanks = (m: Map<string, RealPlugin[]>) =>
    new Map([...m].map(([key, list]) => [key, list.map((p) => rank.get(p)!)]));

  const isQualityPlugin = (p: RealPlugin) =>
    isIndexablePlugin({
      fullName: p.fullName,
      name: p.name,
      description: p.description,
      tags: p.tags,
      isRisky: p.isRisky,
      isFeatured: p.isFeatured,
      isOfficial: p.isOfficial,
      stars: p.stars,
      hasIntro: Object.values(getPluginEditorial(p.fullName)?.intro ?? {}).some(Boolean),
      downloads: p.downloads?.total ?? 0,
    });

  const tags: HubFacet[] = [...byTag.entries()]
    .filter(([, list]) => {
      if (list.length < MIN_TAG_PLUGINS) return false;
      let quality = 0;
      for (const p of list) {
        if (isQualityPlugin(p)) {
          quality++;
          if (quality >= MIN_TAG_INDEXABLE_PLUGINS) return true;
        }
      }
      return false;
    })
    .map(([slug, list]) => ({
      slug,
      name: tagNames.get(slug) ?? slug,
      count: list.length,
    }))
    .sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));

  cached = {
    categories,
    languages,
    tags,
    byCategory,
    byLanguage,
    byTag,
    byFullName,
    rank,
    categoryRanks: toRanks(byCategory),
    tagRanks: toRanks(byTag),
    langOf,
    scores: new Int32Array(indexable.length),
    tagSlugs: new Set(tags.map((t) => t.slug)),
  };
  return cached;
}

export function listCategories(): HubFacet[] {
  return index().categories;
}

export function listLanguages(): HubFacet[] {
  return index().languages;
}

export function listTags(): HubFacet[] {
  return index().tags;
}

export interface HubResult {
  /** 该 facet 下插件总数。 */
  total: number;
  /** 实际渲染的前 HUB_LIST_LIMIT 条。 */
  plugins: HubPlugin[];
  /** 展示用原名。 */
  name: string;
}

function build(list: RealPlugin[] | undefined, name: string): HubResult | null {
  if (!list || list.length === 0) return null;
  return {
    total: list.length,
    plugins: list.slice(0, HUB_LIST_LIMIT).map(toHubPlugin),
    name,
  };
}

export function categoryHub(slug: string): HubResult | null {
  if (!(PLUGIN_CATEGORIES as readonly string[]).includes(slug)) return null;
  return build(index().byCategory.get(slug), slug);
}

export function languageHub(slug: string): HubResult | null {
  const idx = index();
  const facet = idx.languages.find((l) => l.slug === slug);
  if (!facet) return null;
  return build(idx.byLanguage.get(slug), facet.name);
}

export function tagHub(slug: string): HubResult | null {
  const idx = index();
  const facet = idx.tags.find((t) => t.slug === slug);
  if (!facet) return null;
  return build(idx.byTag.get(slug), facet.name);
}

/** 全量索引的总页数。 */
export function allIndexPageCount(): number {
  return Math.max(1, Math.ceil(indexable.length / ALL_INDEX_PAGE_SIZE));
}

export interface AllIndexPage {
  plugins: HubPlugin[];
  page: number;
  pageCount: number;
  total: number;
}

/** 全量分页索引。page 从 1 开始；越界返回 null 交给页面 404。 */
export function allIndexPage(page: number): AllIndexPage | null {
  const pageCount = allIndexPageCount();
  if (!Number.isInteger(page) || page < 1 || page > pageCount) return null;
  const start = (page - 1) * ALL_INDEX_PAGE_SIZE;
  return {
    plugins: indexable
      .slice(start, start + ALL_INDEX_PAGE_SIZE)
      .map(toHubPlugin),
    page,
    pageCount,
    total: indexable.length,
  };
}

/**
 * 详情页的「相关插件」。
 *
 * 打分规则：同分类 +3，每个共享标签 +2，同语言 +1。得分相同时保持 realPlugins
 * 的原始行序（featured 优先、star 降序），因此结果完全确定——
 * ISR 每次重验证都拿到同一份列表，链接图不会无谓抖动。
 */
export function relatedPlugins(
  fullName: string,
  limit = RELATED_LIMIT,
): HubPlugin[] {
  const idx = index();
  const self = idx.byFullName.get(fullName);
  if (!self) return [];

  const selfRank = idx.rank.get(self)!;
  const selfTags = new Set(self.tags.map(tagSlug).filter(Boolean));
  const { scores, langOf } = idx;
  /** 本次被加过分的行号 */
  const touched: number[] = [];

  const bump = (ranks: number[] | undefined, by: number) => {
    if (!ranks) return;
    for (const r of ranks) {
      if (scores[r] === 0) touched.push(r);
      scores[r] += by;
    }
  };

  if (self.category) bump(idx.categoryRanks.get(self.category), 3);
  for (const slug of selfTags) bump(idx.tagRanks.get(slug), 2);

  // 只留前 limit 名（分数降序，同分行号小的在前），不必把上千个候选整体排序。
  // 仅同语言（+1）不足以称为「相关」，所以语言分只加给已经靠分类/标签入围的候选——
  // 不必为此把同语言的上万个插件全扫一遍再丢掉
  const selfLang = langOf[selfRank];
  const top: number[] = [];
  const topScore: number[] = [];
  for (const r of touched) {
    const score = scores[r] + (selfLang !== "" && langOf[r] === selfLang ? 1 : 0);
    scores[r] = 0;
    if (r === selfRank) continue;
    let at = top.length;
    while (at > 0 && (score > topScore[at - 1] || (score === topScore[at - 1] && r < top[at - 1]))) at--;
    if (at >= limit) continue;
    top.splice(at, 0, r);
    topScore.splice(at, 0, score);
    if (top.length > limit) {
      top.pop();
      topScore.pop();
    }
  }

  return top.map((r) => toHubPlugin(indexable[r]));
}

/** 某插件在站内有 hub 页的标签（用于详情页把标签链到站内而不是 GitHub）。 */
export function internalTagSlugs(tags: string[]): Set<string> {
  const known = index().tagSlugs;
  const out = new Set<string>();
  for (const tag of tags) {
    const slug = tagSlug(tag);
    if (slug && known.has(slug)) out.add(slug);
  }
  return out;
}
