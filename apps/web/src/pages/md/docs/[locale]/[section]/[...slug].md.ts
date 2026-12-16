/**
 * /md/docs/{locale}/{section}/{slug...}.md —— 面向 AI 检索与 Coding Agent 的纯净 Markdown 文档镜像。
 * 直接返回 D1 docs_pages 的原始 Markdown 正文 + 出处元数据 + 关联插件与课程，12h 边缘缓存。
 */
import type { APIRoute } from "astro";

import { isLocale, type Locale } from "@/i18n/config";
import { rewriteDocLinks } from "@/lib/docs-links";
import { sectionById, sourceUrl, UPSTREAM_REPO } from "@/lib/docs-sections";
import { SITE_URL } from "@/lib/site";
import { getDocPage, getDocRelated } from "~/detail/docs";

export const prerender = false;

export const GET: APIRoute = async ({ params, url }) => {
  const rawLocale = params.locale ?? "";
  const section = params.section ?? "";
  const rawSlug = params.slug ?? "";

  if (!isLocale(rawLocale) || !sectionById(section)) {
    return new Response("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
  const locale = rawLocale as Locale;
  const key = rawSlug || "index";
  const pagePath = key === "index" ? `/docs/${section}` : `/docs/${section}/${key}`;

  const [doc, related] = await Promise.all([
    getDocPage(section, key, locale),
    getDocRelated(locale, section, key, url),
  ]);
  if (!doc) {
    return new Response("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  }

  const lines: string[] = [
    `# ${doc.title}`,
    "",
    `- Canonical: ${SITE_URL}/${locale}${pagePath}`,
    `- Language: ${locale}`,
    `- Upstream Source: ${sourceUrl(doc.sourcePath)} (${UPSTREAM_REPO}, MIT License)`,
    `- Updated: ${doc.updatedAt.slice(0, 10)}`,
    ...(doc.summary ? [`- Summary: ${doc.summary.replace(/\s+/g, " ").trim()}`] : []),
    "",
    "---",
    "",
    rewriteDocLinks(doc.body, locale, doc.sourcePath),
  ];

  if (related.p.length > 0) {
    lines.push("", "---", "", "## Related DSH Plugins", "");
    for (const p of related.p) {
      const desc = p.description ? ` — ${p.description.replace(/\s+/g, " ").trim()}` : "";
      lines.push(`- [${p.fullName}](${SITE_URL}/${locale}/plugins/${p.fullName}) (${p.stars} stars)${desc}`);
    }
  }

  if (related.l.length > 0) {
    lines.push("", "## Related Lessons", "");
    for (const l of related.l) {
      lines.push(`- [${l.title}](${SITE_URL}/${locale}${l.href})`);
    }
  }

  lines.push("");

  return new Response(lines.join("\n"), {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "x-robots-tag": "noindex, follow",
    },
  });
};
