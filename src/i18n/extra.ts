/**
 * 新增 5 语种（es / de / pt / fr / ru）的页面导购、24 专题、对比、统计与法律文案封装。
 * 数据源在同目录 extra-locales.json（由 Sonnet 翻译并全键树校验），零 Worker 运行负担。
 */
import type { ExtraLocale, Locale } from "./config";
import extraData from "./extra-locales.json";

export interface ExtraLocaleBundle {
  footer: {
    best: string;
    compare: string;
    stats: string;
    about: string;
    contact: string;
    privacy: string;
    updated: string;
  };
  legal: Record<
    "about" | "contact" | "privacy",
    { title: string; description: string; sections: { heading: string; paragraphs: string[] }[] }
  >;
  categoryGuides: Record<
    string,
    { summary: string; selectionTip: string; useCaseQ: string; useCaseA: string }
  >;
  bestCollections: Record<
    string,
    { title: string; shortTitle: string; description: string; intro: string; pickTip: string }
  >;
  ui: Record<string, string>;
}

export const extraLocales = extraData as Record<ExtraLocale, ExtraLocaleBundle>;

export function isExtraLocale(locale: Locale): locale is ExtraLocale {
  return locale in extraLocales;
}

export function getExtraLocale(locale: Locale): ExtraLocaleBundle | null {
  return isExtraLocale(locale) ? extraLocales[locale] : null;
}

export function fmtTpl(tpl: string, vars: Record<string, string | number>): string {
  return tpl.replace(/\{([a-zA-Z0-9_]+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}
