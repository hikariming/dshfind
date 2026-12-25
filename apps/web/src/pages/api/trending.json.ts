/**
 * GET /api/trending.json —— 面向 dshfind-mcp 与外部工具的轻量静态黑马榜 JSON（零 D1 读取）。
 */
import type { APIRoute } from "astro";

import { assessPluginHealth } from "@/lib/plugin-health";
import { getTrendingData } from "@/lib/plugin-trending";
import type { PluginWithGrowth } from "@/lib/types";

const slim = (p: PluginWithGrowth) => ({
  fullName: p.fullName,
  name: p.name,
  category: p.category,
  stars: p.stars,
  starGrowth: p.starGrowth,
  score: p.score,
  language: p.language,
  pushedAt: p.pushedAt ? p.pushedAt.slice(0, 10) : "",
  health: assessPluginHealth({ pushedAt: p.pushedAt, archived: p.archived, isRisky: p.isRisky }).status,
  description: p.description,
  url: `https://dshfind.com/en/plugins/${p.fullName}`,
});

export const GET: APIRoute = () => {
  const { weeklyRising, newcomers, hiddenGems } = getTrendingData();
  return new Response(
    JSON.stringify({
      generatedAt: new Date().toISOString().slice(0, 10),
      weeklyRising: weeklyRising.map(slim),
      newcomers: newcomers.map(slim),
      hiddenGems: hiddenGems.map(slim),
    }),
    { headers: { "content-type": "application/json; charset=utf-8" } },
  );
};
