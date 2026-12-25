/**
 * 野生黑马榜与 30 天新星榜数据源（/[locale]/trending、/rss.xml、/api/trending.json 共用）。
 */
import { newcomerPicks } from "./home-picks";
import { assessPluginHealth } from "./plugin-health";
import { realPlugins } from "./plugins-real";
import type { PluginWithGrowth } from "./types";

export interface TrendingData {
  /** 本周 Star 增速 Top 30（排除风险与归档） */
  weeklyRising: PluginWithGrowth[];
  /** 近期活跃的高分黑马（近 30 天内活跃、评分 >= 75、非官方精选、成长中） */
  hiddenGems: PluginWithGrowth[];
  /** 首页新面孔池（已验证 DSH 插件的新星） */
  newcomers: PluginWithGrowth[];
}

let cached: TrendingData | null = null;

export function getTrendingData(): TrendingData {
  if (cached) return cached;

  const clean = realPlugins.filter((p) => !p.isRisky && !p.archived);
  const weeklyRising = [...clean]
    .filter((p) => p.starGrowth > 0)
    .sort((a, b) => b.starGrowth - a.starGrowth || b.stars - a.stars)
    .slice(0, 30);

  const hiddenGems = [...clean]
    .filter((p) => {
      if (p.isOfficial || p.stars > 500 || p.stars < 10) return false;
      const h = assessPluginHealth({ pushedAt: p.pushedAt, archived: p.archived, isRisky: p.isRisky });
      return h.status === "active" && (p.score ?? 0) >= 70;
    })
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || b.starGrowth - a.starGrowth || b.stars - a.stars)
    .slice(0, 20);

  const byName = new Map(clean.map((p) => [p.fullName.toLowerCase(), p]));
  const newcomers = newcomerPicks
    .map((pick) => byName.get(pick.fullName.toLowerCase()))
    .filter((p): p is PluginWithGrowth => Boolean(p));

  cached = { weeklyRising, hiddenGems, newcomers };
  return cached;
}
