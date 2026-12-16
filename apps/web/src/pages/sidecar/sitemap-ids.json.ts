/** 构建期写出 sitemap 分片元数据（分片 id + 各自真实 lastmod），供按需渲染的 /sitemap.xml 读取。 */
import type { APIRoute } from "astro";

import { shardMetas } from "@/lib/sitemap-shards";

export const GET: APIRoute = async () => Response.json(await shardMetas());
