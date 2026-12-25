/** GET /api/badge/[owner]/[repo] —— 分享小标。逻辑在 @/lib/share-render（与老站同一份，默认 URL 出图字节完全不变）。 */
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

import { badgeSvg, SHARE_CACHE, SHARE_CACHE_SHORT } from "@/lib/share-render";
import { getPluginDetail } from "~/detail/data";
import { shardOf, shardPath, type SidecarShard } from "~/detail/sidecar";

export const prerender = false;

export const GET: APIRoute = async ({ params, url }) => {
  const getRank = async (fullName: string): Promise<[number, number] | null> => {
    try {
      const assets = (env as unknown as { ASSETS?: { fetch(u: URL): Promise<Response> } }).ASSETS;
      if (!assets) return null;
      const res = await assets.fetch(new URL(shardPath(shardOf(fullName)), url));
      if (!res.ok) return null;
      const shard = (await res.json()) as SidecarShard;
      return shard[fullName.toLowerCase()]?.rk ?? null;
    } catch {
      return null;
    }
  };
  const { svg, cacheable } = await badgeSvg(params.owner ?? "", params.repo ?? "", url.searchParams, getPluginDetail, getRank);
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": cacheable ? SHARE_CACHE : SHARE_CACHE_SHORT,
      "X-Robots-Tag": "noindex",
    },
  });
};
