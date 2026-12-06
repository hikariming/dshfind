/**
 * API 服务（api.dshfind.com）的服务端调用助手：论坛帖子列表与帖子详情。
 * 后端不可用时列表返回 null、详情抛错，调用方各自处理。
 */
import type { Thread, ThreadPage } from "@/lib/forum";

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");
// 仅由 Vercel server runtime 读取，绝不使用 NEXT_PUBLIC_ 前缀。设置后让
// 服务器端搜索使用 Turso 中持久化的专属 API-key 配额，而不会把大量用户
// 汇聚到 Vercel 出口 IP 的匿名限额。
const BACKEND_API_KEY = process.env.BACKEND_API_KEY ?? "";

function backendHeaders(userAgent: string): Record<string, string> {
  const headers: Record<string, string> = { "User-Agent": userAgent };
  if (BACKEND_API_KEY) headers["X-Api-Key"] = BACKEND_API_KEY;
  return headers;
}

/** BBS 在页面缓存未命中时取实时数据，不再写入 Next 持久 fetch 缓存。 */
async function forumGET<T>(path: string): Promise<T | null> {
  if (!API_BASE) return null;
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      cache: "no-store",
      headers: backendHeaders("dshfind-next/bbs"),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** null = 后端不可用；调用方渲染空壳，浏览器侧会再拉一次。 */
export function threadPageFromBackend(
  params: { board?: string; locale?: string; page?: number; perPage?: number }
): Promise<ThreadPage | null> {
  const query = new URLSearchParams();
  if (params.board) query.set("board", params.board);
  if (params.locale) query.set("locale", params.locale);
  if (params.page && params.page > 1) query.set("page", String(params.page));
  if (params.perPage) query.set("per_page", String(params.perPage));
  return forumGET<ThreadPage>(`/v1/forum/threads?${query}`);
}

/**
 * null = 帖子确实不存在（调用方 notFound()）；后端不可用则抛错。
 *
 * 后端抖动不能伪装成 404；错误响应不进入边缘缓存，下次请求可重试。
 */
export async function threadFromBackend(
  slug: string
): Promise<Thread | null> {
  // 本地开发没配后端时不抛错，直接当作没有这个帖子。
  if (!API_BASE) return null;
  const res = await fetch(
    `${API_BASE}/v1/forum/threads/${encodeURIComponent(slug)}`,
    { cache: "no-store", headers: backendHeaders("dshfind-next/bbs") }
  );
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`forum thread ${slug}: HTTP ${res.status}`);
  }
  return (await res.json()) as Thread;
}
