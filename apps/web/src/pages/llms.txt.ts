/**
 * /llms.txt —— 构建期预渲染的站点 AI 导航索引（遵循 llmstxt.org 规范）。
 * 产物进 CF Assets，零 Worker CPU 开销，供 ChatGPT / Claude / Perplexity / DeepSeek / Coding Agent 快速理解全站权威内容。
 */
import type { APIRoute } from "astro";

import { listBestCollections } from "@/lib/best-collections";
import { docManifest } from "@/lib/docs-manifest";
import { lessonManifest } from "@/lib/lessons-manifest";
import { listCategories, listTags } from "@/lib/plugin-hubs";
import { getPluginEditorial } from "@/lib/plugin-i18n";
import { isIndexablePlugin } from "@/lib/plugin-indexing";
import { realPlugins } from "@/lib/plugins-real";
import { SITE_URL } from "@/lib/site";

function clean(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export const GET: APIRoute = () => {
  const indexable = realPlugins.filter((p) =>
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
    }),
  );

  const categories = listCategories();
  const bestList = listBestCollections();
  const topTags = listTags().slice(0, 30);
  const topPlugins = indexable.slice(0, 30);
  const sections = ["guide", "develop", "subsystems", "cookbook", "postmortem"] as const;

  const lines: string[] = [
    "# dshfind",
    "",
    "> dshfind (https://dshfind.com) is the community plugin marketplace, quality benchmark, four-language documentation hub, and Cordis architecture learning platform for DeepSeek Harness (DSH).",
    "",
    `- Live catalog: ${realPlugins.length.toLocaleString("en-US")} GitHub \`dsh-plugin\` repositories tracked daily (${indexable.length.toLocaleString("en-US")} quality-indexed plugins with >=10 stars, >=100 downloads, editorial reviews, or official/featured status).`,
    `- Languages: English (/en), Simplified Chinese (/zh), Japanese (/ja), Korean (/ko), Spanish (/es), German (/de), Portuguese (/pt), French (/fr), Russian (/ru).`,
    `- Machine-readable full catalog & top plugin comparison tables: ${SITE_URL}/llms-full.txt`,
    `- Per-plugin clean Markdown mirror: ${SITE_URL}/md/plugins/{owner}/{repo}.md`,
    `- Per-doc clean Markdown mirror: ${SITE_URL}/md/docs/{locale}/{section}/{slug}.md`,
    `- Public JSON API: https://api.dshfind.com/v1/plugins`,
    `- Trending & Alternatives JSON feeds: ${SITE_URL}/api/trending.json | ${SITE_URL}/api/alternatives.json | ${SITE_URL}/rss.xml`,
    `- MCP Server for AI Agents (run from source, not published to npm): https://github.com/hikariming/dshfind/tree/main/packages/dshfind-mcp`,
    "",
    "## Core Entry Points",
    "",
    `- [Homepage (EN)](${SITE_URL}/en): Featured, trending, and newcomer DeepSeek Harness plugins`,
    `- [Homepage (ZH)](${SITE_URL}/zh): DeepSeek Harness (DSH) 插件市场与学习社区`,
    `- [Plugin Marketplace](${SITE_URL}/en/plugins): Browse and filter all DSH plugins by category, stars, weekly growth, downloads, and quality score`,
    `- [Trending & Weekly Rising Stars](${SITE_URL}/en/trending): Fastest-growing DSH plugins, verified newcomers, and active high-score hidden gems ([RSS](${SITE_URL}/rss.xml))`,
    `- [Plugin Alternatives Directory](${SITE_URL}/en/alternatives): Actively maintained alternatives for the top 120 popular and archived DSH plugins`,
    `- [Plugin Index (Categories / Languages / Tags)](${SITE_URL}/en/plugins/browse): Full taxonomy hub`,
    `- [Best Plugin Guides (${bestList.length} Use-Case Leaderboards)](${SITE_URL}/en/best): Curated rankings for MCP, memory, multi-agent, IM channels, desktop pets, downloads, and S/A quality ratings`,
    `- [Side-by-Side Plugin Comparisons](${SITE_URL}/en/compare): Head-to-head A vs B comparisons of top DSH plugins across all 9 categories`,
    `- [DSH Ecosystem Statistics Report](${SITE_URL}/en/stats): Live first-party counts, category & language shares, download & growth leaderboards`,
    `- [Official Docs — Nine-Language Community Edition](${SITE_URL}/en/docs): ${docManifest.length} documentation topics translated across EN, ZH, JA, KO, ES, DE, PT, FR, and RU`,
    `- [Learn DSH & Cordis Paper Walkthrough](${SITE_URL}/en/learn/cordis): ${lessonManifest.length} structured lessons covering DSH basics, plugin development, and the Cordis architecture paper`,
    `- [Community Forum](${SITE_URL}/zh/bbs): Developer discussions, plugin showcases, and troubleshooting`,
    `- [Full LLM Knowledge Pack](${SITE_URL}/llms-full.txt): Structured top-20 plugin tables per category, docs index, and lesson summaries`,
    "",
    "## Plugin Categories",
    "",
    ...categories.map(
      (c) =>
        `- [${c.name} plugins (${c.count.toLocaleString("en-US")})](${SITE_URL}/en/plugins/c/${c.slug}): Browse top DeepSeek Harness ${c.name} plugins ([中文](${SITE_URL}/zh/plugins/c/${c.slug}) | [日本語](${SITE_URL}/ja/plugins/c/${c.slug}) | [한국어](${SITE_URL}/ko/plugins/c/${c.slug}))`,
    ),
    "",
    "## Curated Best Plugin Guides (2026)",
    "",
    ...bestList.map(
      (b) =>
        `- [${b.spec.copy.en.title}](${SITE_URL}/en/best/${b.spec.slug}) (${b.total.toLocaleString("en-US")} plugins) — [中文](${SITE_URL}/zh/best/${b.spec.slug}) | [日本語](${SITE_URL}/ja/best/${b.spec.slug}) | [한국어](${SITE_URL}/ko/best/${b.spec.slug})`,
    ),
    "",
    "## Top Featured & Popular DSH Plugins",
    "",
    ...topPlugins.map((p) => {
      const desc = clean(p.description || "DeepSeek Harness plugin");
      const meta = [
        `${p.stars.toLocaleString("en-US")} stars`,
        p.downloads?.total ? `${p.downloads.total.toLocaleString("en-US")} downloads` : null,
        p.score != null ? `score ${p.score}` : null,
        p.category ? `category: ${p.category}` : null,
      ]
        .filter(Boolean)
        .join(", ");
      return `- [${p.fullName}](${SITE_URL}/en/plugins/${p.fullName}) ([md](${SITE_URL}/md/plugins/${p.fullName}.md)): ${desc} (${meta})`;
    }),
    "",
    "## Popular Plugin Tags",
    "",
    ...topTags.map(
      (t) => `- [#${t.name} (${t.count})](${SITE_URL}/en/plugins/t/${t.slug})`,
    ),
    "",
    "## Documentation Sections",
    "",
    ...sections.map((sec) => {
      const docs = docManifest.filter((d) => d.section === sec);
      return `- [${sec} (${docs.length} topics)](${SITE_URL}/en/docs/${sec}): EN / ZH / JA / KO / ES / DE / PT / FR / RU`;
    }),
    "",
    "## Free Courses & Cordis Paper Walkthrough",
    "",
    ...lessonManifest.map((l) => {
      const href =
        l.chapter === "cordis" ? `/learn/cordis/lessons/${l.slug}` : `/learn/${l.chapter}/${l.slug}`;
      const title = clean(l.titles.en ?? l.titles.zh ?? l.slug);
      const summary = clean(l.summaries.en ?? l.summaries.zh ?? "");
      return `- [${title}](${SITE_URL}/en${href})${summary ? `: ${summary}` : ""}`;
    }),
    "",
    "## Optional",
    "",
    `- [Sitemap Index](${SITE_URL}/sitemap.xml)`,
    `- [About dshfind](${SITE_URL}/en/about)`,
    `- [Privacy Policy](${SITE_URL}/en/privacy)`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
};
