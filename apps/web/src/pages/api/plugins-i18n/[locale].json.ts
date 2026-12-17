/**
 * GET /api/plugins-i18n/{locale}.json —— 按单语言切分的插件多语描述字典（构建期静态生成，单语约 450 KiB）。
 * 拆分出 /api/plugins-data，既避免单文件触及 Cloudflare 25 MiB 静态资源上限，又免得浏览器下载 8 份用不到的语言。
 */
import type { APIRoute, GetStaticPaths } from "astro";

import { locales } from "@/i18n/config";
import { getPluginsPageData } from "@/lib/plugins-page-data";

export const getStaticPaths: GetStaticPaths = () =>
  locales.map((locale) => ({ params: { locale } }));

export const GET: APIRoute = ({ params }) => {
  const locale = params.locale ?? "en";
  const { i18nDescriptions } = getPluginsPageData();
  const out: Record<string, string> = {};
  for (const [fullName, map] of Object.entries(i18nDescriptions)) {
    const text = map[locale];
    if (text) out[fullName] = text;
  }
  return new Response(JSON.stringify(out), {
    headers: { "content-type": "application/json; charset=utf-8" },
  });
};
