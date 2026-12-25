/**
 * GET /rss.xml —— 本周飙升与新星 DSH 插件 RSS 2.0 订阅源（构建期静态生成，零 D1 读取）。
 */
import type { APIRoute } from "astro";

import { pluginDescriptions } from "@/lib/plugin-i18n";
import { getTrendingData } from "@/lib/plugin-trending";
import { SITE_URL } from "@/lib/site";

const escXml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export const GET: APIRoute = () => {
  const { weeklyRising } = getTrendingData();
  const buildDate = new Date().toUTCString();

  const items = weeklyRising
    .map((p) => {
      const link = `${SITE_URL}/en/plugins/${p.fullName}`;
      const desc = pluginDescriptions[p.fullName]?.en ?? p.description ?? "";
      const pubDate = p.pushedAt ? new Date(p.pushedAt).toUTCString() : buildDate;
      return `  <item>
    <title>${escXml(`${p.name} (+${p.starGrowth}★/w · ${p.stars}★)`)}</title>
    <link>${escXml(link)}</link>
    <guid isPermaLink="true">${escXml(link)}</guid>
    <pubDate>${escXml(pubDate)}</pubDate>
    <description>${escXml(`${desc} (${p.fullName}, category: ${p.category || "plugin"}, score: ${p.score ?? "N/A"})`)}</description>
  </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>dshfind — Trending DeepSeek Harness (DSH) Plugins</title>
  <link>${SITE_URL}/en/trending</link>
  <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
  <description>Daily-updated radar of the fastest-growing DeepSeek Harness (DSH) plugins on GitHub.</description>
  <language>en</language>
  <lastBuildDate>${escXml(buildDate)}</lastBuildDate>
${items}
</channel>
</rss>
`;

  return new Response(xml, {
    headers: { "content-type": "application/rss+xml; charset=utf-8" },
  });
};
