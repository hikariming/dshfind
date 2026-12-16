/**
 * /sitemap.xml —— sitemap 索引（robots.txt 指向它、Google 已收录这个入口，URL 必须原地保住）。
 * 按需渲染：静态分片使用构建期记录的真实 lastmod（不再全站一起刷当前时间，避免 Google 忽略 lastmod），
 * 仅 threads 分片实时取最新一篇可索引帖子的更新时间。
 */
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

import { buildThreads, renderSitemapIndexFor, XML_HEADERS, type SitemapIndexItem } from "@/lib/sitemap-xml";

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const assets = (env as unknown as { ASSETS: { fetch(u: URL): Promise<Response> } }).ASSETS;
  const raw = (await (await assets.fetch(new URL("/sidecar/sitemap-ids.json", url))).json()) as (string | SitemapIndexItem)[];
  const items: SitemapIndexItem[] = raw.map((x) => (typeof x === "string" ? { id: x } : x));

  // 仅动态回填 threads 分片的真实最新发帖时间
  const threadsItem = items.find((x) => x.id === "threads");
  if (threadsItem) {
    const threads = await buildThreads();
    const latest = threads.reduce((acc, t) => (t.lastModified && t.lastModified > acc ? t.lastModified : acc), "");
    if (latest) threadsItem.lastmod = latest;
  }

  return new Response(renderSitemapIndexFor(items), { headers: XML_HEADERS });
};
