/**
 * /md/plugins/{owner}/{repo}.md —— 面向 AI 检索、RAG 与 Coding Agent 的纯净 Markdown 插件事实页。
 * 按需渲染（复走 ~/detail/data），由 page-cache-policy 套 12h 边缘缓存，不增 Worker 体积。
 */
import type { APIRoute } from "astro";

import { locales } from "@/i18n/config";
import { formatDownloads } from "@/lib/downloads";
import { assessPluginHealth, healthLabel, topPercent } from "@/lib/plugin-health";
import { renamedTo } from "@/lib/plugin-renames";
import { SITE_URL } from "@/lib/site";
import { getPluginPage } from "~/detail/data";

export const prerender = false;

export const GET: APIRoute = async ({ params, url }) => {
  const owner = params.owner ?? "";
  const repo = params.repo ?? "";
  if (!owner || !repo) {
    return new Response("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  }

  const page = await getPluginPage(`${owner}/${repo}`, "en", url);
  if (!page) {
    const moved = renamedTo(`${owner}/${repo}`);
    if (moved) {
      return new Response(null, {
        status: 301,
        headers: { Location: `${SITE_URL}/md/plugins/${moved}.md` },
      });
    }
    return new Response("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  }

  const { plugin, sidecar, related } = page;
  const curatedCmd = plugin.installCmd ?? sidecar.c ?? null;
  const installCmd = curatedCmd ?? plugin.installCmdAuto;
  const enI18n = plugin.i18n.en;
  const zhI18n = plugin.i18n.zh;
  const aiComment = plugin.scoreDetail?.ai?.comment;
  const downloads = plugin.downloadSummary;
  const health = assessPluginHealth({ pushedAt: plugin.pushedAt, archived: plugin.archived, isRisky: plugin.isRisky });

  const lines: string[] = [
    `# ${plugin.name} (${plugin.fullName})`,
    "",
    `- Canonical: ${SITE_URL}/en/plugins/${plugin.fullName}`,
    `- Localized pages: ${locales.map((l) => `[${l.toUpperCase()}](${SITE_URL}/${l}/plugins/${plugin.fullName})`).join(" | ")}`,
    `- GitHub Repository: ${plugin.url}`,
    `- Author: @${plugin.owner}`,
    `- Category: ${plugin.category || "uncategorized"}`,
    ...(sidecar.rk && plugin.category
      ? [`- Category Rank: #${sidecar.rk[0]} of ${sidecar.rk[1]} in ${plugin.category} (Top ${topPercent(sidecar.rk[0], sidecar.rk[1])}%)`]
      : []),
    `- Maintenance Health: ${healthLabel(health.status, "en")}${health.daysSincePush != null ? ` (${health.daysSincePush}d since last push)` : ""}`,
    ...(sidecar.alt ? [`- Alternatives: ${SITE_URL}/en/alternatives/${sidecar.alt}`] : []),
    `- Language: ${plugin.language || "unknown"}`,
    `- Stars: ${plugin.stars.toLocaleString("en-US")}${plugin.starGrowth > 0 ? ` (+${plugin.starGrowth} weekly)` : ""}`,
    ...(downloads ? [`- Downloads: ${formatDownloads(downloads.total)} (${downloads.channel})`] : []),
    ...(plugin.score != null ? [`- dshfind Quality Score: ${plugin.score}/100`] : []),
    ...(plugin.pushedAt ? [`- Last Updated: ${plugin.pushedAt.slice(0, 10)}`] : []),
    ...(plugin.archived ? [`- Status: Archived`] : []),
    ...(plugin.isOfficial ? [`- Badge: Official DeepSeek Harness Plugin`] : []),
    ...(plugin.isFeatured ? [`- Badge: dshfind Featured Plugin`] : []),
    ...(plugin.isRisky ? [`- WARNING: Flagged as risky / unofficial impersonation. ${plugin.riskNote ?? ""}`] : []),
    ...(plugin.tags.length > 0 ? [`- Tags: ${plugin.tags.join(", ")}`] : []),
    "",
    "## Summary",
    "",
    enI18n?.description || plugin.description || "No description provided.",
  ];

  if (zhI18n?.description && zhI18n.description !== plugin.description) {
    lines.push("", `中文简介：${zhI18n.description}`);
  }

  if (installCmd) {
    lines.push(
      "",
      "## Installation",
      "",
      ...(plugin.installVersion ? [`Version: ${plugin.installVersion}`, ""] : []),
      "```bash",
      installCmd,
      "```",
    );
  }

  if (enI18n?.intro || zhI18n?.intro) {
    lines.push("", "## Editorial Overview", "");
    if (enI18n?.intro) lines.push(enI18n.intro);
    if (enI18n?.highlights?.length) {
      lines.push("", ...enI18n.highlights.map((h) => `- ${h}`));
    }
    if (zhI18n?.intro) {
      lines.push("", zhI18n.intro);
      if (zhI18n.highlights?.length) {
        lines.push("", ...zhI18n.highlights.map((h) => `- ${h}`));
      }
    }
  }

  if (plugin.score != null && aiComment) {
    lines.push("", "## Quality Review", "", aiComment);
  }

  if (sidecar.d.length > 0) {
    lines.push("", "## Related Documentation", "");
    for (const [section, slug] of sidecar.d) {
      const p = slug === "index" ? `/docs/${section}` : `/docs/${section}/${slug}`;
      lines.push(`- [${section} / ${slug}](${SITE_URL}/en${p})`);
    }
  }

  if (related.length > 0) {
    lines.push("", "## Related Plugins", "");
    for (const r of related) {
      const desc = r.description ? ` — ${r.description.replace(/\s+/g, " ").trim()}` : "";
      lines.push(`- [${r.fullName}](${SITE_URL}/en/plugins/${r.fullName}) (${r.stars} stars)${desc}`);
    }
  }

  lines.push("");

  return new Response(lines.join("\n"), {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "x-robots-tag": "noindex, follow",
    },
  });
};
