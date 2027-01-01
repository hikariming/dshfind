/** 网络读取。只读 dshfind 公开接口与公共 npm，不带 Cookie，不上传已装清单。 */
import type { Index } from "./catalog.ts";
import { sortVersions, type Manifest } from "./compat.ts";

async function json<T>(url: string, timeout = 20_000, accept?: string): Promise<T> {
  const response = await fetch(url, {
    credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(timeout), ...(accept ? { headers: { accept } } : {}),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as T;
}
function once<T>(load: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | undefined;
  return () => (pending ??= load().catch((error: unknown) => { pending = undefined; throw error; }));
}

export const loadIndex = once(async () => {
  const index = await json<Index>("https://api.dshfind.com/market/dsh-index.json", 60_000);
  if (!Array.isArray(index.plugins)) throw new Error("invalid index");
  return index;
});

const packuments = new Map<string, () => Promise<Manifest[]>>();
/** npm 官方源优先，不通时换 npmmirror。 */
export function readVersions(name: string): Promise<Manifest[]> {
  let read = packuments.get(name);
  if (!read) {
    read = once(async () => {
      const path = name.replace("/", "%2f");
      const accept = "application/vnd.npm.install-v1+json";
      const doc = await json<{ versions: Record<string, Manifest> }>(`https://registry.npmjs.org/${path}`, 8_000, accept)
        .catch(() => json<{ versions: Record<string, Manifest> }>(`https://registry.npmmirror.com/${path}`, 12_000, accept));
      return Object.values(doc.versions);
    });
    packuments.set(name, read);
  }
  return read();
}

/** 可选的 DSH 目标版本（npm 官方源的 dist-tags 接口不支持跨域，用镜像）。 */
export const loadDshVersions = once(async () => {
  const tags = await json<Record<string, string>>("https://registry.npmmirror.com/-/package/@deepseek-ai%2fdsh/dist-tags");
  return sortVersions([...new Set([tags.latest, tags.next, tags.alpha].filter(Boolean))]);
});

export interface Detail {
  archived: boolean; is_risky: boolean; risk_note: string | null; pushed_at: string | null; stars: number;
  i18n?: Record<string, { description?: string | null; intro?: string | null; highlights?: string[] | null }>;
}
export const loadDetail = (repo: string): Promise<Detail> => json<Detail>(`https://api.dshfind.com/v1/plugins/${repo}`);
