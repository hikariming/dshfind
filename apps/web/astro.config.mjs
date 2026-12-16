// @ts-check
import { fileURLToPath } from "node:url";

import cloudflare from "@astrojs/cloudflare";
import { satteri } from "@astrojs/markdown-satteri";
import mdx from "@astrojs/mdx";
import preact from "@astrojs/preact";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, fontProviders } from "astro/config";

/** 迁移期与老 Next 站共用 src/（课程 MDX、图示、lib）；迁完后再搬进本目录。 */
const legacySrc = fileURLToPath(new URL("../../src", import.meta.url));
const local = (/** @type {string} */ p) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  site: "https://dshfind.com",
  // 老站 URL 无尾斜杠，canonical / sitemap 都按此口径
  trailingSlash: "never",
  build: { format: "file" },
  // 老站 MDX 不做排版替换；开着会把课程里的直引号改成弯引号（标题、代码味的正文都会变）。
  // Sätteri 默认开 GFM（课程表格依赖它）
  markdown: { processor: satteri({ features: { smartPunctuation: false } }) },
  // 适配器默认启用 Astro sessions 并在部署时自动建 KV 命名空间；登录态沿用 dshfind_session cookie，用不上
  session: false,
  // 与老站 next/font 同款字体与变量名；构建期下载、随站自托管（国内访问不依赖 Google Fonts）
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: "Geist",
      cssVariable: "--font-geist-sans",
      weights: ["100 900"],
      subsets: ["latin"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "Geist Mono",
      cssVariable: "--font-geist-mono",
      weights: ["100 900"],
      subsets: ["latin"],
    },
  ],
  i18n: {
    locales: ["zh", "en", "ja", "ko", "es", "de", "pt", "fr", "ru"],
    defaultLocale: "zh",
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },
  adapter: cloudflare({
    // 默认 cloudflare-binding 会按次计 Cloudflare Images 费用；插图都是现成文件，直接透传
    imageService: "passthrough",
    // 构建期预渲染不查 D1，不必为 wrangler.jsonc 里的 "remote": true 建远程会话——
    // 那条连接一抖整个构建就失败（CI 发布也跟着挂）。本地 wrangler dev 仍按 wrangler.jsonc 连线上库
    remoteBindings: false,
  }),
  integrations: [
    // compat：复用老站的 React 图示组件（纯 SVG，服务端渲染、零 JS）
    preact({ compat: true }),
    // 老站代码块没有语法高亮，先保持一致
    mdx({ syntaxHighlight: false }),
  ],
  vite: {
    plugins: [tailwindcss()],
    // 复用的老站模块在模块顶层读这两个变量（lib/backend.ts、lib/forum.ts、lib/auth-api.ts）
    define: {
      "process.env.NEXT_PUBLIC_API_BASE_URL": JSON.stringify("https://api.dshfind.com"),
      "process.env.BACKEND_API_KEY": JSON.stringify(""),
    },
    resolve: {
      // 顺序敏感：具体路径的替身必须排在通配的 @ 之前
      alias: [
        { find: "@/components/quiz", replacement: local("./src/components/quiz.ts") },
        // 论坛 / 登录面板原样复用老站的 React 组件：Next 专属依赖换成 ~/compat 下的最小替身
        { find: /^next-intl$/, replacement: local("./src/compat/next-intl.tsx") },
        { find: /^next\/navigation$/, replacement: local("./src/compat/navigation.tsx") },
        { find: "@/i18n/navigation", replacement: local("./src/compat/navigation.tsx") },
        { find: /^@\//, replacement: `${legacySrc}/` },
      ],
    },
  },
});
