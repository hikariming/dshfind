/** 截图：从仓库 README 里挑。规则与网站配图共用 scripts/lib/plugin-images.mjs。 */
// @ts-expect-error 共用脚本是纯 JS
import { extractImageCandidates, isBadge, resolveImageUrl } from "../../../../scripts/lib/plugin-images.mjs";

/** 图片地址来自作者的 README，等于让别人决定你的浏览器去连谁，所以只放行 GitHub 自己的图床。 */
const HOSTS = new Set(["raw.githubusercontent.com", "user-images.githubusercontent.com", "github.com"]);
/** 不是界面截图的图。 */
const NOISE = /logo|icon|avatar|favicon|wordmark|badge|qr-?code|donat|sponsor|wechat|weixin|alipay|contributors|star-?history|二维码|赞赏|打赏|微信|支付宝|交流群|qq群/i;

export function shotsOf(markdown: string, repo: string, limit = 8): string[] {
  const out: string[] = [];
  for (const { url, alt } of extractImageCandidates(markdown) as { url: string; alt: string }[]) {
    const src: string | null = isBadge(url) ? null : resolveImageUrl(url, repo);
    if (!src || isBadge(src) || out.includes(src)) continue;
    let parsed: URL;
    try { parsed = new URL(src); } catch { continue; }
    if (parsed.protocol !== "https:" || !HOSTS.has(parsed.hostname) || NOISE.test(`${alt} ${parsed.pathname.split("/").slice(4).join("/")}`)) continue;
    if (/\.(mp4|mov|webm)$/i.test(parsed.pathname)) continue;
    out.push(src);
  }
  return out.slice(0, limit);
}

/** raw.githubusercontent.com 连不上时的替代地址。 */
export function mirror(url: string): string | undefined {
  const m = /^https:\/\/raw\.githubusercontent\.com\/([^/]+\/[^/]+)\/(?:refs\/heads\/)?([^/]+)\/(.+)$/.exec(url);
  return m ? `https://cdn.jsdelivr.net/gh/${m[1]}@${m[2]}/${m[3]}` : undefined;
}
