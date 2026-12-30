/**
 * 插件与聚合页的收录口径（sitemap 与页面 robots 共用，两边必须一致）。
 *
 * 分两层：
 * - isIndexablePlugin：插件本身够不够「优质」（star / 下载 / 精选），用于榜单、标签门槛、统计；
 * - isIndexablePluginPage：某个语言的详情页能不能进索引，还要求**该语言有本站撰写的介绍**。
 *
 * 为什么 star 不够：详情页其余内容是仓库描述、作者的 README 和自动生成的指标。按 star 收录时
 * 2,600 个插件 × 9 语言 = 2.3 万个 URL，只有几十个插件有自己写的内容——正是 Google 说的
 * 「规模化内容滥用」/ AdSense 的「复制内容、低价值内容」（2026-11-16 审核被拒）。
 * 不收录的页面照常可访问、可从站内到达，只是 noindex 且不进 sitemap。
 */
import { isJailbreak } from "./best-matchers.ts"; // 带扩展名：scripts/ 由 node 直接加载本文件

/**
 * 模板 + 指标自动生成、没有逐页人工内容的页面类型是否进索引：
 * 插件对比、替代品、标签页、编程语言页。写了逐页的人工点评之后再改成 true。
 */
export const INDEX_GENERATED_PAGES = false;

/** 收录门槛：star 数 */
export const INDEX_MIN_STARS = 10;
/** 收录门槛：累计下载量 */
export const INDEX_MIN_DOWNLOADS = 100;

/**
 * 内容本身踩 Google 发布商政策（越狱、逆向破解第三方接口等「助长不诚实行为」）的仓库：
 * 不收录、不投广告。不等同 isRisky（那是假冒官方，会挂警示条）。
 */
export const POLICY_EXCLUDED = new Set([
  "YuJunZhiXue/dsh-purge",
  "kingcharleslzy-ai/dsh-purge",
  "HitMargin/ai-proxy",
  "ma-pony/deepspider",
]);

export interface IndexSignals {
  fullName: string;
  name: string;
  description: string;
  tags: string[];
  isRisky: boolean;
  isFeatured: boolean;
  isOfficial: boolean;
  stars: number;
  /** 任一语言有编辑撰写的长介绍 */
  hasIntro: boolean;
  /** 累计下载量，未知传 0 */
  downloads: number;
}

export function isPolicyExcluded(fullName: string): boolean {
  return POLICY_EXCLUDED.has(fullName);
}

/** 人工名单之外，再按名称 / 描述 / 标签拦越狱、NSFW 类：dsh-purge 的分支每天都有新的，名单追不上。 */
export function violatesPublisherPolicy(p: Pick<IndexSignals, "fullName" | "name" | "description" | "tags">): boolean {
  return isPolicyExcluded(p.fullName) || isJailbreak(p);
}

/** 某语言的插件详情页是否进索引；hasLocalIntro = 该语言有本站撰写的介绍（回落到别的语言不算）。 */
export function isIndexablePluginPage(p: IndexSignals, hasLocalIntro: boolean): boolean {
  return hasLocalIntro && isIndexablePlugin(p);
}

export function isIndexablePlugin(p: IndexSignals): boolean {
  if (p.isRisky || violatesPublisherPolicy(p)) return false;
  return (
    p.isFeatured ||
    p.isOfficial ||
    p.hasIntro ||
    p.stars >= INDEX_MIN_STARS ||
    p.downloads >= INDEX_MIN_DOWNLOADS
  );
}
