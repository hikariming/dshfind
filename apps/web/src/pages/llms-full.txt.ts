/**
 * /llms-full.txt —— 构建期预渲染的全站结构化 AI 事实手册。
 * 收录 9 大分类各自 Top 20 插件对比表、Top 30 标签、73 篇官方文档目录（EN/ZH）与 37 篇课程摘要，
 * 产物进 CF Assets，体积 ~150KB，供大模型与 RAG 系统一次抓取建立完整的 DSH 生态认知。
 */
import type { APIRoute } from "astro";

import { docManifest } from "@/lib/docs-manifest";
import { lessonManifest } from "@/lib/lessons-manifest";
import { categoryHub, listCategories, listTags } from "@/lib/plugin-hubs";
import { getPluginEditorial, localizePluginDescription } from "@/lib/plugin-i18n";
import { isIndexablePlugin } from "@/lib/plugin-indexing";
import { realPlugins } from "@/lib/plugins-real";
import { SITE_URL } from "@/lib/site";

function cell(text: string | null | undefined, max = 140): string {
  const s = (text ?? "").replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

export const GET: APIRoute = () => {
  const indexableCount = realPlugins.filter((p) =>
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
  ).length;

  const byFullName = new Map(realPlugins.map((p) => [p.fullName, p]));
  const categories = listCategories();

  const lines: string[] = [
    "# dshfind — DeepSeek Harness (DSH) Complete Knowledge Pack",
    "",
    `Source: ${SITE_URL}`,
    `Tracked repositories: ${realPlugins.length.toLocaleString("en-US")} (quality-indexed: ${indexableCount.toLocaleString("en-US")})`,
    "Sync cadence: Twice daily from GitHub topic `dsh-plugin` + npm/GitHub Release download probes + automated installability verification.",
    "Quality scoring: Composite 0–100 score across Activity (45), Stars (30), Engineering (25), Maintainer (20), plus AI engineering review.",
    "Clean Markdown mirrors: `/md/plugins/{owner}/{repo}.md` and `/md/docs/{locale}/{section}/{slug}.md`.",
    `Curated guides & comparisons: ${SITE_URL}/en/best | ${SITE_URL}/en/compare | ${SITE_URL}/en/stats`,
    "",
    "---",
    "",
    "## 1. Top DeepSeek Harness Plugins by Category",
    "",
  ];

  for (const cat of categories) {
    const hub = categoryHub(cat.slug);
    if (!hub) continue;
    const top = hub.plugins.slice(0, 20);
    lines.push(`### Category: ${cat.name} (${hub.total.toLocaleString("en-US")} total)`);
    lines.push(`Browse all: ${SITE_URL}/en/plugins/c/${cat.slug} | 中文: ${SITE_URL}/zh/plugins/c/${cat.slug}`);
    lines.push("");
    lines.push("| Plugin | Stars | Downloads | Score | Lang | Summary (EN / ZH) | Links |");
    lines.push("| --- | ---: | ---: | ---: | --- | --- | --- |");
    for (const item of top) {
      const full = byFullName.get(item.fullName);
      const dl = full?.downloads?.total ? full.downloads.total.toLocaleString("en-US") : "-";
      const enDesc = cell(item.description || "-");
      const zhRaw = localizePluginDescription(item.fullName, "zh", "");
      const zhDesc = zhRaw && zhRaw !== item.description ? ` / ${cell(zhRaw, 90)}` : "";
      const links = `[Page](${SITE_URL}/en/plugins/${item.fullName}) · [MD](${SITE_URL}/md/plugins/${item.fullName}.md)`;
      lines.push(
        `| ${item.fullName} | ${item.stars.toLocaleString("en-US")} | ${dl} | ${item.score ?? "-"} | ${item.language || "-"} | ${enDesc}${zhDesc} | ${links} |`,
      );
    }
    lines.push("");
  }

  lines.push("---", "", "## 2. High-Signal Plugin Tags (Top 30)", "");
  for (const t of listTags().slice(0, 30)) {
    lines.push(`- #${t.name} (${t.count} plugins): ${SITE_URL}/en/plugins/t/${t.slug}`);
  }

  lines.push("", "---", "", "## 3. DeepSeek Harness Documentation Directory (EN / ZH / JA / KO)", "");
  const sections = ["guide", "develop", "subsystems", "cookbook", "postmortem"] as const;
  for (const sec of sections) {
    const docs = docManifest.filter((d) => d.section === sec);
    if (docs.length === 0) continue;
    lines.push(`### Section: ${sec} (${docs.length})`);
    for (const d of docs) {
      const path = d.slug === "index" ? `/docs/${d.section}` : `/docs/${d.section}/${d.slug}`;
      const mdSlug = d.slug === "index" ? "index" : d.slug;
      const enTitle = cell(d.titles.en ?? d.titles.zh ?? d.slug, 120);
      const zhTitle = d.titles.zh && d.titles.zh !== d.titles.en ? ` / ${cell(d.titles.zh, 120)}` : "";
      lines.push(
        `- ${enTitle}${zhTitle} — [EN](${SITE_URL}/en${path}) | [ZH](${SITE_URL}/zh${path}) | [JA](${SITE_URL}/ja${path}) | [KO](${SITE_URL}/ko${path}) | [MD](${SITE_URL}/md/docs/en/${d.section}/${mdSlug}.md)`,
      );
    }
    lines.push("");
  }

  lines.push("---", "", "## 4. Free DSH & Cordis Architecture Courses", "");
  for (const l of lessonManifest) {
    const href = l.chapter === "cordis" ? `/learn/cordis/lessons/${l.slug}` : `/learn/${l.chapter}/${l.slug}`;
    const enTitle = cell(l.titles.en ?? l.titles.zh ?? l.slug, 120);
    const zhTitle = l.titles.zh && l.titles.zh !== l.titles.en ? ` (${cell(l.titles.zh, 100)})` : "";
    const summary = cell(l.summaries.en ?? l.summaries.zh ?? "", 260);
    lines.push(`- **${enTitle}${zhTitle}**: ${summary} — [EN](${SITE_URL}/en${href}) | [ZH](${SITE_URL}/zh${href})`);
  }
  lines.push("");

  return new Response(lines.join("\n"), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
};
