/**
 * GET /api/alternatives.json —— 面向 dshfind-mcp 与外部工具的静态替代品索引（零 D1 读取）。
 */
import type { APIRoute } from "astro";

import { getAlternativePages } from "@/lib/plugin-alternatives";

export const GET: APIRoute = () => {
  const pages = getAlternativePages();
  const byRepo: Record<
    string,
    {
      slug: string;
      name: string;
      category: string;
      health: string;
      url: string;
      alternatives: Array<{
        fullName: string;
        name: string;
        stars: number;
        starGrowth: number;
        score: number | null;
        health: string;
        reasons: string[];
        url: string;
      }>;
    }
  > = {};

  for (const p of pages) {
    byRepo[p.target.fullName.toLowerCase()] = {
      slug: p.slug,
      name: p.target.name,
      category: p.target.category,
      health: p.targetHealth,
      url: `https://dshfind.com/en/alternatives/${p.slug}`,
      alternatives: p.alternatives.map((a) => ({
        fullName: a.plugin.fullName,
        name: a.plugin.name,
        stars: a.plugin.stars,
        starGrowth: a.plugin.starGrowth,
        score: a.plugin.score,
        health: a.health,
        reasons: a.reasons,
        url: `https://dshfind.com/en/plugins/${a.plugin.fullName}`,
      })),
    };
  }

  return new Response(JSON.stringify({ count: pages.length, byRepo }), {
    headers: { "content-type": "application/json; charset=utf-8" },
  });
};
