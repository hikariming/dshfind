import { locales, type Locale } from "@/i18n/config";
import { BEST_COLLECTIONS } from "@/lib/best-collections";
import { docManifest } from "@/lib/docs-manifest";
import { INDEX_TRANSLATED_DOCS, isIndexable, sectionById } from "@/lib/docs-sections";
import { lessonFromHref } from "@/lib/lessons-manifest";
import { learnChapters } from "@/lib/nav";
import { getAlternativePages } from "@/lib/plugin-alternatives";
import { listComparePairs } from "@/lib/plugin-compare";
import {
  listCategories,
  listLanguages,
  listTags,
} from "@/lib/plugin-hubs";
import { getPluginEditorial } from "@/lib/plugin-i18n";
import { INDEX_GENERATED_PAGES, isIndexablePluginPage } from "@/lib/plugin-indexing";
import { hasCuratedIntro } from "@/lib/plugin-seo-curated";
import { realPlugins } from "@/lib/plugins-real";
import { languageAlternates, localeUrl } from "@/lib/site";
import {
  buildThreads,
  renderUrlset,
  shardUrl,
  XML_HEADERS,
  type SitemapEntry,
  type SitemapIndexItem,
} from "@/lib/sitemap-xml";

export { renderUrlset, shardUrl, XML_HEADERS, type SitemapEntry, type SitemapIndexItem };

/**
 * 分片 sitemap 的共用逻辑。
 *
 * 为什么拆：单文件已到 40,264 条 URL / 28.1MB，用掉 Google 上限（50,000 / 50MB）
 * 的 80%，而插件库每天还在涨。**撞线后 Google 是拒收整份文件而不是截断**，
 * 等于全站 URL 一次性掉出索引——这不是慢慢劣化，是断崖。
 *
 * 为什么手写而不用 Next 的 generateSitemaps()：那个组合只产出 /sitemap/N.xml
 * 分片、**不生成索引文件**，且 `/sitemap.xml` 会随之消失——而那正是 robots.txt
 * 指向、Google 已经收录的入口 URL。丢掉它等于让 Google 重新发现整个站点。
 * （2026-08-21 踩过一次，见 docs/seo-plan.md。）
 */

/**
 * 每个插件分片装多少个插件（× 4 语言 = 实际 URL 数）。
 *
 * 800 → 每片 3,200 条 URL、约 2.4MB，远低于 Workers 单个静态资源 25 MiB 的上限。
 * 上次拆分尝试用的是 2500（每片 7.4MB）且 CF 构建失败、原因未查明，
 * 这里刻意取一个有数量级余量的值。
 */
/** 500 插件 × 9 语言 = 4,500 URL/片（约 3.2MB），远低于 Google 50,000/50MB 与 CF 25MiB 上限 */
export const PLUGINS_PER_SHARD = 500;

/**
 * 页面模板最近一次实质变更的日期。**手工常量，不要改成构建时间。**
 *
 * 为什么需要它：插件详情页的 `<lastmod>` 用的是仓库 `pushedAt`，那是"上游仓库
 * 什么时候推送"，不是"我们这张页面什么时候变了"。2026-08-22 的内链改造给全部
 * 3.8 万个详情页加了相关插件、面包屑、分类链接——页面真的变了，但 pushedAt
 * 还停在几天前，Google 看了会认为"没变，不用重爬"，于是改造要等它自己排到。
 * 取 max(pushedAt, 本常量) 才如实描述"这页最后一次变化"。
 *
 * 为什么必须是钉死的常量：若改成 `new Date()` 或构建时间，每次部署全站 lastmod
 * 都跳到今天。Google 会发现这个字段与实际变更无关，进而**整体忽略**本站的
 * lastmod——比不填更糟。只有页面结构或内容真的全站性变了才手工上调。
 */
const TEMPLATE_REVISION = "2026-12-29T00:00:00.000Z";

/** 取较晚的一个时间；两个都空则返回 undefined（宁可不发 lastmod 也不瞎填）。 */
function laterOf(a: string | undefined, b: string | undefined) {
  const x = a || "";
  const y = b || "";
  const r = x > y ? x : y;
  return r || undefined;
}

/**
 * 全站插件里最近一次推送时间——列表类页面（首页、/plugins、hub、全量索引）
 * 的内容就是这些插件的集合，集合里最新的一次变动即这些页面的最后变动。
 */
const newestPluginPush = realPlugins.reduce(
  (acc, p) => (p.pushedAt > acc ? p.pushedAt : acc),
  "",
);

// 收录口径见 plugin-indexing.ts：详情页按同一规则输出 noindex，两边不一致会让 sitemap 里全是 noindex 页
const indexablePlugins = realPlugins.flatMap((p) => {
  const intro = getPluginEditorial(p.fullName)?.intro ?? {};
  const signals = {
    fullName: p.fullName,
    name: p.name,
    description: p.description,
    tags: p.tags,
    isRisky: p.isRisky,
    isFeatured: p.isFeatured,
    isOfficial: p.isOfficial,
    stars: p.stars,
    hasIntro: true, // 只有该语言有介绍时才会走到这一项，见 isIndexablePluginPage
    downloads: p.downloads?.total ?? 0,
  };
  const only = locales.filter((l) => isIndexablePluginPage(signals, Boolean(intro[l]) || hasCuratedIntro(p.fullName, l)));
  return only.length > 0 ? [{ plugin: p, only }] : [];
});

export function pluginShardCount(): number {
  return Math.max(1, Math.ceil(indexablePlugins.length / PLUGINS_PER_SHARD));
}

/** 全部分片 id，顺序即索引文件里的列出顺序。all-index 已设为 noindex, follow，不再提交进 sitemap 消耗抓取预算。 */
export function shardIds(): string[] {
  return [
    "pages",
    "best",
    ...(INDEX_GENERATED_PAGES ? ["compare", "alternatives"] : []),
    "hubs",
    ...(INDEX_TRANSLATED_DOCS ? ["docs"] : []),
    "threads",
    ...Array.from({ length: pluginShardCount() }, (_, i) => `plugins-${i}`),
  ];
}

/** 计算每个分片的元数据（真实 lastmod）；threads 留空由 /sitemap.xml 运行时动态回填。 */
export async function shardMetas(): Promise<SitemapIndexItem[]> {
  const metas: SitemapIndexItem[] = [];
  for (const id of shardIds()) {
    if (id === "threads") {
      metas.push({ id });
      continue;
    }
    const entries = (await buildShard(id)) ?? [];
    const lastmod = entries.reduce((acc, e) => laterOf(acc, e.lastModified) ?? "", "") || undefined;
    metas.push(lastmod ? { id, lastmod } : { id });
  }
  return metas;
}

function forAllLocales(
  path: string,
  opts: {
    priority: number;
    changeFrequency: SitemapEntry["changeFrequency"];
    lastModified?: string;
  },
  only: readonly Locale[] = locales,
): SitemapEntry[] {
  const alternates = languageAlternates(path, only);
  return only.map((locale) => ({
    url: localeUrl(locale, path),
    lastModified: opts.lastModified,
    changeFrequency: opts.changeFrequency,
    priority: opts.priority,
    alternates,
  }));
}

async function buildPages(): Promise<SitemapEntry[]> {
  const out: SitemapEntry[] = [];
  // 列表类页面的内容就是插件集合；课程与 BBS 页则随本站模板改造而变。
  const listLastMod = laterOf(newestPluginPush, TEMPLATE_REVISION);
  out.push(
    ...forAllLocales("", {
      priority: 1,
      changeFrequency: "daily",
      lastModified: listLastMod,
    }),
  );
  out.push(
    ...forAllLocales("/plugins", {
      priority: 0.9,
      changeFrequency: "daily",
      lastModified: listLastMod,
    }),
  );
  out.push(
    ...forAllLocales("/plugins/browse", {
      priority: 0.8,
      changeFrequency: "weekly",
      lastModified: listLastMod,
    }),
  );
  out.push(
    ...forAllLocales("/best", {
      priority: 0.9,
      changeFrequency: "daily",
      lastModified: listLastMod,
    }),
  );
  if (INDEX_GENERATED_PAGES) {
    out.push(
      ...forAllLocales("/compare", {
        priority: 0.8,
        changeFrequency: "weekly",
        lastModified: listLastMod,
      }),
      ...forAllLocales("/alternatives", {
        priority: 0.85,
        changeFrequency: "weekly",
        lastModified: listLastMod,
      }),
    );
  }
  out.push(
    ...forAllLocales("/trending", {
      priority: 0.9,
      changeFrequency: "daily",
      lastModified: listLastMod,
    }),
  );
  out.push(
    ...forAllLocales("/stats", {
      priority: 0.8,
      changeFrequency: "daily",
      lastModified: listLastMod,
    }),
  );
  // 关于 / 联系 / 隐私政策：AdSense 审核会找这几页，进 sitemap 让它们尽快被抓到
  for (const p of ["/about", "/contact", "/privacy"]) {
    out.push(
      ...forAllLocales(p, {
        priority: 0.3,
        changeFrequency: "monthly",
        lastModified: "2026-10-16T00:00:00.000Z", // 与 apps/web/src/legal.ts 的 LEGAL_UPDATED 同步
      }),
    );
  }
  out.push(
    ...forAllLocales("/learn/cordis", {
      priority: 0.8,
      changeFrequency: "weekly",
      lastModified: TEMPLATE_REVISION,
    }),
  );
  out.push(
    ...forAllLocales("/bbs", {
      priority: 0.7,
      changeFrequency: "daily",
      lastModified: TEMPLATE_REVISION,
    }),
  );

  // 课程页：导航结构里所有已上线的课时。
  // 只登记**确实有该语言正文**的语言：registry 的 getLessonContent 缺语言时
  // 回落到中文，于是 /ja/learn/plugin/01-* 是日文 URL 配中文正文。照发那种 URL
  // 就是自造重复内容 + 给 Google 一个错误的语言信号，页面那边同时 noindex。
  for (const chapter of learnChapters) {
    for (const item of chapter.items) {
      if (!item.href) continue;
      const lesson = lessonFromHref(item.href);
      const alternates = languageAlternates(item.href);
      for (const locale of locales) {
        // 非课时页（章节概览等）manifest 里查不到，按全语言登记
        if (lesson && !lesson.titles[locale]) continue;
        out.push({
          url: localeUrl(locale, item.href),
          changeFrequency: "monthly",
          priority: 0.7,
          alternates,
          // 课时正文没有逐篇时间戳；2026-08-22 给全部课时加了面包屑与
          // LearningResource JSON-LD，页面确实在那天变过。
          lastModified: TEMPLATE_REVISION,
        });
      }
    }
  }
  return out;
}

async function buildBest(): Promise<SitemapEntry[]> {
  const out: SitemapEntry[] = [];
  const lastModified = laterOf(newestPluginPush, TEMPLATE_REVISION);
  for (const spec of BEST_COLLECTIONS) {
    out.push(
      ...forAllLocales(`/best/${spec.slug}`, {
        priority: 0.85,
        changeFrequency: "daily",
        lastModified,
      }),
    );
  }
  return out;
}

async function buildCompare(): Promise<SitemapEntry[]> {
  const out: SitemapEntry[] = [];
  const lastModified = laterOf(newestPluginPush, TEMPLATE_REVISION);
  for (const pair of listComparePairs()) {
    out.push(
      ...forAllLocales(`/compare/${pair.slug}`, {
        priority: 0.75,
        changeFrequency: "weekly",
        lastModified,
      }),
    );
  }
  return out;
}

async function buildHubs(): Promise<SitemapEntry[]> {
  const out: SitemapEntry[] = [];
  // 聚合页内容 = 该分类下的插件列表，随集合变动而变；模板改造同样影响它们。
  const hubLastMod = laterOf(newestPluginPush, TEMPLATE_REVISION);
  // 聚合页优先级高于插件详情页（0.6）：hub 才是去竞争「DSH memory 插件」
  // 这类中长尾词的页面，详情页内容极薄、只适合承接品牌词与仓库名。
  for (const c of listCategories()) {
    out.push(
      ...forAllLocales(`/plugins/c/${c.slug}`, {
        priority: 0.8,
        changeFrequency: "weekly",
        lastModified: hubLastMod,
      }),
    );
  }
  if (!INDEX_GENERATED_PAGES) return out;
  for (const l of listLanguages()) {
    out.push(
      ...forAllLocales(`/plugins/lang/${l.slug}`, {
        priority: 0.7,
        changeFrequency: "weekly",
        lastModified: hubLastMod,
      }),
    );
  }
  for (const tag of listTags()) {
    out.push(
      ...forAllLocales(`/plugins/t/${tag.slug}`, {
        priority: 0.7,
        changeFrequency: "weekly",
        lastModified: hubLastMod,
      }),
    );
  }
  return out;
}

async function buildDocs(): Promise<SitemapEntry[]> {
  const out: SitemapEntry[] = [];
  // 用构建期快照而不是查库：CF 构建机拿不到 Worker 的运行时 secret
  // （两套东西——secret 注入部署后的 Worker，构建过程要 dashboard 里单独配的
  // build variables），构建期查库会返回空，docs 的 URL 会整批从 sitemap 缺席。
  // 与 plugins-real.ts 同一路子：烤进仓库、零依赖、部署即生效。
  if (docManifest.length === 0) return out;

  // 索引页随任意一篇文档更新而变。
  const docsIndexLastMod = docManifest.reduce(
    (acc, d) => (d.updatedAt > acc ? d.updatedAt : acc),
    "",
  );
  out.push(
    ...forAllLocales("/docs", {
      priority: 0.8,
      changeFrequency: "weekly",
      lastModified: docsIndexLastMod || undefined,
    }),
  );

  for (const d of docManifest) {
    const cfg = sectionById(d.section);
    if (!cfg) continue;
    const path =
      d.slug === "index" ? `/docs/${d.section}` : `/docs/${d.section}/${d.slug}`;
    const alternates = languageAlternates(path);
    for (const locale of locales) {
      // 两道门缺一不可：
      // 1. isIndexable —— 官方已发布板块的 zh/en 与官方逐字相同，收录只会稀释
      //    自己的抓取预算；ja/ko 全网独有，必须收。
      // 2. 该语言确实入库了 —— 同步了 en/zh 但还没翻 ja/ko 时，若照发 URL，
      //    sitemap 里就是一批 404，比不收录更糟。
      //    manifest 不带 isTranslated：en 永远是上游原文，按未翻译处理；
      //    zh 若是上游自带的 .zh.md，详情页自己会 noindex。
      if (!isIndexable(cfg, locale, locale !== "en")) continue;
      if (!d.titles[locale]) continue;
      out.push({
        url: localeUrl(locale, path),
        changeFrequency: "monthly",
        priority: 0.8,
        alternates,
        // 每篇文档自己的入库时间——docs 是逐篇翻译的，全站盖一个时间会丢信息。
        lastModified: d.updatedAt || undefined,
      });
    }
  }
  return out;
}


async function buildPluginShard(index: number): Promise<SitemapEntry[]> {
  const start = index * PLUGINS_PER_SHARD;
  const slice = indexablePlugins.slice(start, start + PLUGINS_PER_SHARD);
  const out: SitemapEntry[] = [];
  for (const { plugin, only } of slice) {
    out.push(
      ...forAllLocales(`/plugins/${plugin.fullName}`, {
        priority: 0.6,
        changeFrequency: "weekly",
        // 仓库推送时间与本站模板变更时间取较晚者——见 TEMPLATE_REVISION。
        // 只用 pushedAt 会漏掉"页面模板变了但上游仓库没动"这种情况。
        lastModified: laterOf(plugin.pushedAt, TEMPLATE_REVISION),
      }, only),
    );
  }
  return out;
}

function buildAlternatives(): SitemapEntry[] {
  const out: SitemapEntry[] = [];
  const lastMod = laterOf(newestPluginPush, TEMPLATE_REVISION);
  for (const page of getAlternativePages()) {
    out.push(
      ...forAllLocales(`/alternatives/${page.slug}`, {
        priority: 0.75,
        changeFrequency: "weekly",
        lastModified: laterOf(page.target.pushedAt, lastMod),
      }),
    );
  }
  return out;
}

/** 取某个分片的条目；未知 id 返回 null（route handler 走 404）。 */
export async function buildShard(id: string): Promise<SitemapEntry[] | null> {
  if (id === "pages") return buildPages();
  if (id === "best") return buildBest();
  if (id === "compare") return buildCompare();
  if (id === "alternatives") return buildAlternatives();
  if (id === "hubs") return buildHubs();
  if (id === "docs") return buildDocs();
  if (id === "threads") return buildThreads();

  const m = /^plugins-(\d+)$/.exec(id);
  if (m) {
    const n = Number(m[1]);
    if (n >= 0 && n < pluginShardCount()) return buildPluginShard(n);
  }
  return null;
}

