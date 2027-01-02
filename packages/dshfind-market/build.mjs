import { build } from "esbuild";
import { copyFile, mkdir } from "node:fs/promises";

// DSH 的浏览器模块加载器格式：window.__ModuleLoader__.load({ id, factory })；
// react 由宿主提供，必须 external，否则会出现两份 React。
await mkdir("lib", { recursive: true });
await build({
  entryPoints: ["src/client/index.tsx"],
  outfile: "lib/client.js",
  bundle: true,
  minify: true,
  format: "cjs",
  platform: "browser",
  target: "es2022",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"', "process.env.NODE_DEBUG": '""', "process.env": "{}" },
  external: ["react", "react/jsx-runtime"],
  banner: { js: 'window.__ModuleLoader__.load({ id: "dshfind-market", factory: (require) => { var module = { exports: {} }; var exports = module.exports;' },
  footer: { js: "return module.exports; } });" },
});
for (const file of ["index.js", "cloud.js", "find.js", "state.js"]) await copyFile(`src/${file}`, `lib/${file}`);
