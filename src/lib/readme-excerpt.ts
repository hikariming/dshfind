/**
 * 从已净化的 README HTML 截取开头一段，标签保持闭合。
 *
 * 输入来自 scripts/lib/readme-render.mjs（rehype-stringify 输出：属性带引号、不省略闭合标签），
 * 所以一趟正则扫描就够，不必在 Worker 里跑 HTML 解析器。
 */
const VOID = new Set(["br", "hr", "img", "input", "source", "wbr", "col"]);
const BLOCK = new Set(["p", "li", "ul", "ol", "h1", "h2", "h3", "h4", "h5", "h6", "pre", "blockquote", "table", "tr", "div", "details"]);

/** 节选目标长度（可见字符）。够看出插件做什么，又不构成全文转载。 */
export const README_EXCERPT_CHARS = 500;

export function excerptHtml(html: string, limit = README_EXCERPT_CHARS): { html: string; truncated: boolean } {
  const open: string[] = [];
  const cut = (end: number, suffix = "") => ({
    html: html.slice(0, end) + suffix + open.reverse().map((t) => `</${t}>`).join(""),
    truncated: true,
  });
  const re = /<(\/?)([a-z][a-z0-9]*)((?:"[^"]*"|'[^']*'|[^'">])*)>|[^<]+|</gi;
  let chars = 0;
  for (const m of html.matchAll(re)) {
    const end = m.index + m[0].length;
    if (m[2]) {
      const tag = m[2].toLowerCase();
      if (VOID.has(tag)) continue;
      if (!m[1]) {
        open.push(tag);
        continue;
      }
      if (open.at(-1) === tag) open.pop();
      // 够长后在最近的块级边界收尾
      if (chars >= limit && BLOCK.has(tag) && html.slice(end).trim()) return cut(end);
      continue;
    }
    const len = m[0].replace(/\s+/g, " ").trim().length;
    // 单段特别长（超长段落 / 代码块）：在文字中间截断，别切开 &amp; 这类实体
    if (chars + len > limit * 2) {
      const piece = m[0].slice(0, Math.max(0, limit * 2 - chars)).replace(/&[^;\s]*$/, "");
      return cut(m.index + piece.length, "…");
    }
    chars += len;
  }
  return { html, truncated: false };
}
