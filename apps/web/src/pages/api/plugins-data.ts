/**
 * GET /api/plugins-data —— 插件超市的全量数据（懒加载第二段），与老站同一路径、同一形状。
 * 构建期直接生成静态 JSON：请求由静态资源返回，不跑 Worker、不查数据库。
 * 静态文件无扩展名，Content-Type 由 public/_headers 指定为 application/json。
 *
 * 为控住 Cloudflare Workers 25 MiB 单静态资源上限并加速客户端下载：
 * - 省略默认 false / null / 标准 GitHub url 等可推导字段（前端按 falsy 判断）
 * - 九语言全量描述拆至 /api/plugins-i18n/{locale}.json 按需加载，此处仅留首屏 50 条兜底兼容。
 */
import type { APIRoute } from "astro";

import { getPluginsPageData } from "@/lib/plugins-page-data";

export const GET: APIRoute = () => {
  const { plugins, i18nDescriptions } = getPluginsPageData();
  const compact = plugins.map((p) => {
    const row: Record<string, unknown> = {
      name: p.name,
      owner: p.owner,
      fullName: p.fullName,
      description: p.description,
      tags: p.tags,
      language: p.language,
      stars: p.stars,
      contributors: p.contributors,
      starGrowth: p.starGrowth,
      contributorGrowth: p.contributorGrowth,
      pushedAt: p.pushedAt ? p.pushedAt.slice(0, 10) : "",
      category: p.category,
    };
    if (p.url && p.url !== `https://github.com/${p.fullName}`) row.url = p.url;
    if (p.archived) row.archived = true;
    if (p.score != null) row.score = p.score;
    if (p.isFeatured) row.isFeatured = true;
    if (p.featuredBoost === false) row.featuredBoost = false;
    if (p.isInsider) row.isInsider = true;
    if (p.isOfficial) row.isOfficial = true;
    if (p.isRisky) row.isRisky = true;
    if (p.riskNote) row.riskNote = p.riskNote;
    if (p.downloads) row.downloads = p.downloads;
    return row;
  });
  const sampleI18n: Record<string, Record<string, string>> = {};
  for (const [k, v] of Object.entries(i18nDescriptions).slice(0, 50)) {
    const slim: Record<string, string> = {};
    if (v.en) slim.en = v.en;
    if (v.zh) slim.zh = v.zh;
    if (Object.keys(slim).length > 0) sampleI18n[k] = slim;
  }
  return new Response(JSON.stringify({ plugins: compact, i18nDescriptions: sampleI18n }), {
    headers: { "content-type": "application/json" },
  });
};
