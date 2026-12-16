/**
 * 论坛帖子 SEO / 反寄生虫垃圾帖（Parasite SEO）判定逻辑。
 * 与 sitemap/threads.xml 与帖子详情页 robots 共用，确保两边口径一致。
 */

const TRUSTED_LINK_HOSTS = new Set([
  "dshfind.com",
  "www.dshfind.com",
  "api.dshfind.com",
  "github.com",
  "gist.github.com",
  "raw.githubusercontent.com",
  "npmjs.com",
  "www.npmjs.com",
  "deepseek.com",
  "www.deepseek.com",
  "api-docs.deepseek.com",
]);

/** 生态相关性信号：真实发帖几乎必然命中至少一项 */
const ECOSYSTEM_RE =
  /\b(?:dsh|dshfind|deepseek|harness|cordis|mcp|plugin|plugins|agent|agents|llm|skill|skills|coeffect)\b|插件|社区|源码|开源|仓库|安装|配置|提示词|记忆|模型|プラグイン|플러그인/i;

/** 已观测到的外链垃圾发帖机标题模板 */
const SPAM_TITLE_PATTERNS = [
  /^Browser Architecture\s*&\s*Practical Guide:/i,
];

/** 统计非生态可信域名的外部链接数量（去重前按出现次数计） */
export function countExternalCommercialLinks(text) {
  if (!text) return 0;
  const matches = text.match(/https?:\/\/[^\s)>"'\]}]+/gi);
  if (!matches) return 0;
  let count = 0;
  for (const raw of matches) {
    try {
      const host = new URL(raw).hostname.toLowerCase();
      if (!TRUSTED_LINK_HOSTS.has(host)) count++;
    } catch {
      count++;
    }
  }
  return count;
}

/** 判定独立帖是否疑似外链垃圾/无关寄生虫帖 */
export function isSuspectedSpamThread({ title = "", text = "", board = "" }) {
  if (board === "announce") return false;
  if (SPAM_TITLE_PATTERNS.some((re) => re.test(title))) return true;
  const combined = `${title}\n${text}`;
  const commercialLinks = countExternalCommercialLinks(combined);
  if (commercialLinks >= 3 && !ECOSYSTEM_RE.test(combined)) return true;
  if (commercialLinks >= 6) return true;
  return false;
}

/** 帖子是否允许被搜索引擎索引并进入 /sitemap/threads.xml */
export function isIndexableThread(thread) {
  if (!thread || thread.plugin_full_name) return false;
  const text = thread.body_md ?? thread.excerpt ?? "";
  if (isSuspectedSpamThread({ title: thread.title ?? "", text, board: thread.board ?? "" })) {
    return false;
  }
  return true;
}
