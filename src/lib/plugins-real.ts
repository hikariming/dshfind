/**
 * 插件全量快照：聚合页 / 目录 / sitemap 在构建期的数据源。
 *
 * 数据在同目录的 plugins-real.json（scripts/gen-plugins-real.mjs 从 D1 生成，请勿手改），
 * 行序 featured 优先、风险项目沉底。按原始文本引入再 JSON.parse：1 万多 KB 的数据
 * 不必被当成代码去解析、类型检查和 lint。
 */
import { unpackPlugin } from "../../scripts/lib/plugin-snapshot.mjs";
import raw from "./plugins-real.json?raw";
import type { RealPlugin } from "./types";

const data = JSON.parse(raw) as { languages: string[]; authorCount: number; plugins: { fullName: string }[] };

/** 出现过的语言，按仓库数降序——插件页的语言筛选直接用这个顺序。 */
export const pluginLanguages: string[] = data.languages;

/** 发布过插件的作者数（GitHub 账号去重）。 */
export const pluginAuthorCount: number = data.authorCount;

export const realPlugins = data.plugins.map(unpackPlugin) as RealPlugin[];
