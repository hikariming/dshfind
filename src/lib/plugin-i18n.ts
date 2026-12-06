/**
 * 插件的多语言文案与详情富文案。数据在同目录的 plugin-i18n.json
 * （scripts/gen-plugins-real.mjs 从 D1 plugin_i18n 表生成，请勿手改）；
 * 文案唯一事实源在 D1，用 scripts/set-plugin-i18n.mjs 维护，改完跑 pnpm gen:plugins 刷新。
 */
import type { Locale } from "@/i18n/config";
import raw from "./plugin-i18n.json?raw";

/** 详情页富文案：intro 长介绍 / highlights 亮点 / installCmd 安装命令覆盖。 */
export interface PluginEditorial {
  intro?: Partial<Record<Locale, string>>;
  highlights?: Partial<Record<Locale, string[]>>;
  installCmd?: string;
}

const data = JSON.parse(raw) as {
  descriptions: Record<string, Partial<Record<Locale, string>>>;
  editorial: Record<string, PluginEditorial>;
};

export const pluginDescriptions = data.descriptions;

/** 取某插件在当前语言下的描述；没有人工翻译时回退 GitHub 原文。 */
export function localizePluginDescription(
  fullName: string,
  locale: string,
  fallback: string,
): string {
  return pluginDescriptions[fullName]?.[locale as Locale] ?? fallback;
}

/** 详情页富文案；没有的插件返回 undefined，页面自动降级为基础形态。 */
export function getPluginEditorial(fullName: string): PluginEditorial | undefined {
  return data.editorial[fullName];
}
