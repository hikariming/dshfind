/**
 * 轻量 SEO & GEO 流量来源识别器（纯函数，零依赖、零 IO）。
 * 供 middleware.ts 打结构化观察日志，方便在 Cloudflare Workers Observability 中直接统计：
 *   - AI 爬虫抓取量（ai_bot）
 *   - 搜索引擎爬虫抓取量（se_bot）
 *   - AI 答案引擎引荐的人类访问（ai_ref）
 *   - 传统搜索引擎自然点击（se_ref）
 */

const AI_BOTS = [
  ["oai-searchbot", "oai-searchbot"],
  ["chatgpt-user", "chatgpt-user"],
  ["gptbot", "gptbot"],
  ["claude-searchbot", "claude-searchbot"],
  ["claude-user", "claude-user"],
  ["claude-web", "claude-web"],
  ["claudebot", "claudebot"],
  ["perplexity-user", "perplexity-user"],
  ["perplexitybot", "perplexitybot"],
  ["google-extended", "google-extended"],
  ["bytespider", "bytespider"],
  ["kimibot", "kimibot"],
  ["ccbot", "ccbot"],
  ["meta-externalagent", "meta-externalagent"],
  ["applebot-extended", "applebot-extended"],
];

const SE_BOTS = [
  ["googlebot", "googlebot"],
  ["bingbot", "bingbot"],
  ["baiduspider", "baiduspider"],
  ["yandexbot", "yandexbot"],
  ["applebot", "applebot"],
  ["duckduckbot", "duckduckbot"],
  ["sogou", "sogou"],
  ["petalbot", "petalbot"],
];

const AI_REF_HOSTS = [
  ["chatgpt.com", "chatgpt"],
  ["chat.openai.com", "chatgpt"],
  ["perplexity.ai", "perplexity"],
  ["claude.ai", "claude"],
  ["chat.deepseek.com", "deepseek"],
  ["kimi.moonshot.cn", "kimi"],
  ["kimi.com", "kimi"],
  ["doubao.com", "doubao"],
  ["metaso.cn", "metaso"],
  ["copilot.microsoft.com", "copilot"],
  ["gemini.google.com", "gemini"],
  ["phind.com", "phind"],
  ["you.com", "you"],
];

const SE_REF_PATTERNS = [
  [/(?:^|\.)google\.[a-z.]+$/, "google"],
  [/(?:^|\.)bing\.com$/, "bing"],
  [/(?:^|\.)baidu\.com$/, "baidu"],
  [/(?:^|\.)duckduckgo\.com$/, "duckduckgo"],
  [/(?:^|\.)yandex\.[a-z]+$/, "yandex"],
  [/(?:^|\.)search\.yahoo\.com$/, "yahoo"],
  [/(?:^|\.)search\.brave\.com$/, "brave"],
  [/(?:^|\.)so\.com$/, "360"],
  [/(?:^|\.)sogou\.com$/, "sogou"],
];

function hostOf(referer) {
  if (!referer) return "";
  try {
    return new URL(referer).hostname.toLowerCase();
  } catch {
    return "";
  }
}

/**
 * 识别值得追踪的 SEO / GEO 来源；普通直接访问或站内跳转返回 null（避免日志噪音）。
 * @returns {{ kind: 'ai_bot' | 'se_bot' | 'ai_ref' | 'se_ref', source: string } | null}
 */
export function classifyTrafficSource(userAgent, referer) {
  const ua = (userAgent ?? "").toLowerCase();
  if (ua) {
    for (const [needle, label] of AI_BOTS) {
      if (ua.includes(needle)) return { kind: "ai_bot", source: label };
    }
    for (const [needle, label] of SE_BOTS) {
      if (ua.includes(needle)) return { kind: "se_bot", source: label };
    }
  }
  const host = hostOf(referer);
  if (!host || host === "dshfind.com" || host === "www.dshfind.com") return null;

  for (const [suffix, label] of AI_REF_HOSTS) {
    if (host === suffix || host.endsWith(`.${suffix}`)) {
      return { kind: "ai_ref", source: label };
    }
  }
  for (const [re, label] of SE_REF_PATTERNS) {
    if (re.test(host)) return { kind: "se_ref", source: label };
  }
  return null;
}
