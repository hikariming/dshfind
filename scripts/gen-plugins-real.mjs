#!/usr/bin/env node
/**
 * 由 D1 生成三份静态数据（纯 JSON；类型与读取逻辑在同名的 .ts 里，手写、不随数据变）：
 *   src/lib/plugins-real.json  插件全量快照：聚合页 / 目录 / sitemap 的数据源（plugins 表）
 *   src/lib/plugin-i18n.json   多语言文案与详情富文案（plugin_i18n 表 + plugins.install_cmd）
 *   src/lib/home-picks.json    首页三条 rail 的候选池（编辑推荐 / 本周飙升 / 新面孔）
 *
 * 用法：
 *   pnpm gen:plugins    # 内部 D1 通道（CI / 运维）
 *   CLOUDFLARE_ACCOUNT_ID=... pnpm gen:plugins --wrangler # 复用 Wrangler OAuth
 *
 * 文案的唯一事实源是 D1（scripts/set-plugin-i18n.mjs 维护）；
 * 目录与首页使用本次生成物，运营更新需生成并部署；详情仍做有界实时查库。
 * 蹭热度（is_offtopic=1）和已摘 topic（is_present=0）的仓库不会进静态数据。
 */
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { openDb } from "./lib/db.mjs";
import { openWranglerDb } from "./lib/wrangler-db.mjs";
import { isOffTopicForGuides } from "../src/lib/best-matchers.ts";
import { isHousePlugin } from "../src/lib/house-plugin.ts";
import { isPolicyExcluded } from "../src/lib/plugin-indexing.ts";
import { PLUGIN_GROWTH_JOIN_SQL } from "./lib/plugin-queries.mjs";
import { compareCatalogOrder, readAllByFullName } from "./lib/paged-read.mjs";
import { serializeSnapshot } from "./lib/plugin-snapshot.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, "src/lib/plugins-real.json");
const outI18n = resolve(root, "src/lib/plugin-i18n.json");
const outPicks = resolve(root, "src/lib/home-picks.json");

const client = process.argv.includes("--wrangler") ? openWranglerDb() : openDb();

const pluginRows = await readAllByFullName(
  client,
  (cursor) => `SELECT p.full_name, p.name, p.owner, p.url, p.description, p.tags, p.language,
          p.stars, p.contributors, p.pushed_at, p.archived, p.category, p.score,
          p.is_featured, p.featured_boost, p.is_insider, p.is_official, p.is_risky, p.risk_note,
          p.first_seen_at, p.is_plugin,
          p.dl_pkg, p.dl_npm_total, p.dl_mirror_total, p.dl_release_total,
          p.dl_manual_total, p.dl_manual_note,
          COALESCE(p.stars - bs.stars, 0) AS star_growth,
          CASE WHEN p.contributors IS NOT NULL AND bs.contributors IS NOT NULL
               THEN p.contributors - bs.contributors END AS contributor_growth
   FROM plugins p
   ${PLUGIN_GROWTH_JOIN_SQL}
   WHERE p.is_present = 1 AND p.is_offtopic = 0 AND ${cursor}`,
  { key: "p.full_name" },
);
pluginRows.sort(compareCatalogOrder);

const plugins = pluginRows.map((r) => ({
  name: String(r.name),
  owner: String(r.owner),
  fullName: String(r.full_name),
  url: String(r.url),
  description: String(r.description ?? ""),
  tags: JSON.parse(String(r.tags ?? "[]")),
  language: String(r.language ?? ""),
  stars: Number(r.stars ?? 0),
  contributors: r.contributors == null ? null : Number(r.contributors),
  starGrowth: Number(r.star_growth ?? 0),
  contributorGrowth: r.contributor_growth == null ? null : Number(r.contributor_growth),
  pushedAt: String(r.pushed_at ?? ""),
  archived: Boolean(r.archived),
  category: String(r.category ?? ""),
  score: r.score == null ? null : Number(r.score),
  isFeatured: Boolean(r.is_featured),
  // 只在被运营降权时写 false（置顶规则见 PluginsBrowser 的 pinned），其余不落盘
  featuredBoost: r.featured_boost ? undefined : false,
  isInsider: Boolean(r.is_insider),
  isOfficial: Boolean(r.is_official),
  isRisky: Boolean(r.is_risky),
  riskNote: r.risk_note == null ? null : String(r.risk_note),
  /** 累计下载量：只带「有数可报」的那一档进快照，口径与 src/lib/downloads.ts 一致。 */
  downloads: downloadsOf(r),
}));

/** 与 primaryDownloads 同口径的构建期版本；没数可报返回 null（不写进快照）。 */
function downloadsOf(r) {
  // 运营手工填的全渠道数优先（官网自建分发那部分探测不到），并带上出处
  if (r.dl_manual_total != null && Number(r.dl_manual_total) > 0) {
    return {
      channel: "manual",
      total: Number(r.dl_manual_total),
      ...(r.dl_manual_note ? { note: String(r.dl_manual_note) } : {}),
    };
  }
  const npm = r.dl_pkg != null && r.dl_npm_total != null ? Number(r.dl_npm_total) : null;
  if (npm != null) {
    return { channel: "npm", total: npm + Number(r.dl_mirror_total ?? 0) };
  }
  const release = r.dl_release_total == null ? 0 : Number(r.dl_release_total);
  return release > 0 ? { channel: "release", total: release } : null;
}

const owners = new Set(plugins.map((p) => p.owner));
const languageCounts = new Map();
for (const p of plugins) {
  if (p.language) languageCounts.set(p.language, (languageCounts.get(p.language) ?? 0) + 1);
}
const languages = [...languageCounts]
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "en"))
  .map(([lang]) => lang);

// 没有「生成时间」：数据没变时文件逐字节不变，同步流程据此判断要不要提交与重新部署
writeFileSync(out, serializeSnapshot({ languages, authorCount: owners.size, plugins }));
console.log(
  `wrote ${out}: ${plugins.length} plugins, ${owners.size} authors, ${languages.length} languages`,
);

// ---------- plugin-i18n.json ----------

const i18nRows = (
  await client.execute(
    `SELECT full_name, locale, description, intro, highlights FROM plugin_i18n ORDER BY full_name, locale`,
  )
).rows;
// is_present 过滤不能省：仓库改名后旧行是软删状态（见 scripts/rename-plugin.mjs），
// 少了它就会把旧名的安装命令也烤进生成物——没人读，纯粹是误导后来人的死键。
const cmdRows = (
  await client.execute(
    `SELECT full_name, install_cmd FROM plugins
     WHERE install_cmd IS NOT NULL AND is_present = 1 AND is_offtopic = 0`,
  )
).rows;

const descriptions = {};
const editorial = {};
for (const r of i18nRows) {
  const full = String(r.full_name);
  const loc = String(r.locale);
  if (r.description) (descriptions[full] ??= {})[loc] = String(r.description);
  if (r.intro) ((editorial[full] ??= {}).intro ??= {})[loc] = String(r.intro);
  if (r.highlights) {
    ((editorial[full] ??= {}).highlights ??= {})[loc] = JSON.parse(String(r.highlights));
  }
}
for (const r of cmdRows) {
  (editorial[String(r.full_name)] ??= {}).installCmd = String(r.install_cmd);
}

writeFileSync(outI18n, `${JSON.stringify({ descriptions, editorial }, null, 1)}\n`);
console.log(
  `wrote ${outI18n}: ${Object.keys(descriptions).length} descriptions, ${Object.keys(editorial).length} editorial entries`,
);

// ---------- home-picks.json ----------

/**
 * 首页三条 rail 的候选池。刻意不复用 realPlugins 的行序：
 * 那个序是「featured 优先 + star 降序」，头部几个几万 star 的仓库几个月都不动，
 * 首页照抄就永远是同一批。这里改用两个会自己走的维度——7 天增长与收录时间。
 */
// Reuse the same generation snapshot; never GROUP BY the whole history again.
const railRows = pluginRows.filter((r) => !r.is_risky && !r.archived);

const railAll = railRows.map((r) => ({
  fullName: String(r.full_name),
  name: String(r.name),
  owner: String(r.owner),
  stars: Number(r.stars ?? 0),
  score: r.score == null ? null : Number(r.score),
  isFeatured: Boolean(r.is_featured),
  isOfficial: Boolean(r.is_official),
  isInsider: Boolean(r.is_insider),
  // 置顶推荐 = 有推荐标记且没被运营降权，与列表排序同一口径
  pinned: Boolean(r.is_featured) && Boolean(r.featured_boost),
  isPlugin: Number(r.is_plugin) === 1,
  starGrowth: Number(r.star_growth ?? 0),
  firstSeenAt: String(r.first_seen_at ?? "").slice(0, 10),
}));

/** 编辑推荐池上限；6 张一批，60 个正好翻 10 批，再多用户也翻不到。 */
const EDITOR_POOL = 60;
const RAIL_SIZE = 6;

/**
 * 插件市场 / 插件索引类仓库不进编辑推荐与本周飙升（运营决定，置顶也已用 --boost=0 摘掉）。
 * 短评保留，详情页照常展示。
 */
const EDITOR_EXCLUDE = new Set([
  "dsh-market/dsh-market",
  "LivXue/dsh-plugin-shop",
  "0xsline/awesome-deepseek-harness",
  "AdamPlatin123/awesome-dsh-plugins",
  "Alex-Yanggg/awesome-DSH-plugin",
  "libukai/awesome-deepseek-harness",
  "awesome-dsh-plugin/awesome-dsh-plugin",
  "bruc3van/awesome-dsh-plugin",
  // 停更的编辑推荐：短评与详情页保留，只撤首页曝光（2026-11-15 运营审查）
  "Nagi-ovo/dsh-find-plugins",
  "LaplaceYoung/oh-my-dsh",
  "bocha-ai/dsh-web-search-bocha",
  "omdsh-dev/dsh-open-in-vscode",
  "PlutoKeating/dsh-lark-bot",
  "omdsh-dev/dsh-lark",
]);

// 编辑推荐：只收有编辑短评的——「编辑推荐」四个字得对得上有人写过点评这件事。
// 池内置顶推荐排前面，所以第 0 批（也是 Google 抓到的那批）永远是最硬的几个；自家插件排第一。
const housePinned = (p) => Number(p.pinned && isHousePlugin(p.fullName));
const editorPool = railAll
  .filter((p) => editorial[p.fullName]?.intro && !EDITOR_EXCLUDE.has(p.fullName))
  .sort((a, b) => Number(b.pinned) - Number(a.pinned) || housePinned(b) - housePinned(a) || b.stars - a.stars)
  .slice(0, EDITOR_POOL);

// 越狱 / 破限类不上首页自动榜：与 /best 剔除、详情页 noindex 同一口径。
const railBlocked = new Set(
  plugins.filter((p) => isPolicyExcluded(p.fullName) || isOffTopicForGuides(p)).map((p) => p.fullName),
);

// 本周飙升：排除所有会出现在编辑推荐里的候选。剩下的才是「没人背书但在涨」的，
// 这正是飙升该有的意义；顺带也让生态本体（deepseek-harness，有短评）不霸榜。
const editorNames = new Set(editorPool.map((p) => p.fullName));
const trendingPicks = railAll
  .filter((p) => !railBlocked.has(p.fullName) && !editorNames.has(p.fullName) && !EDITOR_EXCLUDE.has(p.fullName) && !p.pinned && p.starGrowth > 0)
  .sort((a, b) => b.starGrowth - a.starGrowth || b.stars - a.stars)
  .slice(0, RAIL_SIZE);

// 新面孔：必须 is_plugin=1（探测确认过是 DSH 插件）。当天新收录的还没跑探测管道，
// 所以这条 rail 会滞后一两天——首页放没验过的仓库风险更大，宁可慢。
const taken = new Set([...editorNames, ...trendingPicks.map((p) => p.fullName)]);
const newcomerPicks = railAll
  .filter((p) => !railBlocked.has(p.fullName) && !taken.has(p.fullName) && p.isPlugin && p.stars >= 3)
  .sort(
    (a, b) => b.firstSeenAt.localeCompare(a.firstSeenAt) || b.stars - a.stars,
  )
  .slice(0, RAIL_SIZE);

/** 只写 HomePick 声明过的字段，extra 里的按需追加（增长量 / 收录日期）。 */
const pick = (p, extra = {}) => ({
  fullName: p.fullName,
  name: p.name,
  owner: p.owner,
  stars: p.stars,
  score: p.score,
  isFeatured: p.isFeatured,
  isOfficial: p.isOfficial,
  isInsider: p.isInsider,
  ...extra,
});
/** 一行一张卡片，git diff 里一眼看出首页换了谁 */
const rows = (items) => `[\n${items.map((x) => JSON.stringify(x)).join(",\n")}\n]`;

writeFileSync(
  outPicks,
  `{"railSize":${RAIL_SIZE},
"editorPool":${rows(editorPool.map((p) => pick(p)))},
"trendingPicks":${rows(trendingPicks.map((p) => pick(p, { starGrowth: p.starGrowth })))},
"newcomerPicks":${rows(newcomerPicks.map((p) => pick(p, { firstSeenAt: p.firstSeenAt })))}}
`,
);
console.log(
  `wrote ${outPicks}: editor pool ${editorPool.length}, trending ${trendingPicks.length}, newcomers ${newcomerPicks.length}`,
);
