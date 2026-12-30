import { defaultLocale, locales, type Locale } from "@/i18n/config";

/** 站点正式域名，sitemap / canonical / OG 全部以它为准。 */
export const SITE_URL = "https://dshfind.com";

/** OpenGraph 用的地区化 locale 标识。 */
export const ogLocales: Record<Locale, string> = {
  zh: "zh_CN",
  en: "en_US",
  ja: "ja_JP",
  ko: "ko_KR",
  es: "es_ES",
  de: "de_DE",
  pt: "pt_BR",
  fr: "fr_FR",
  ru: "ru_RU",
};

/** 拼出某语言下某路径的完整 URL；path 需以 / 开头或为空。 */
export function localeUrl(locale: Locale, path = ""): string {
  return `${SITE_URL}/${locale}${path}`;
}

/**
 * 同一路径的 hreflang 映射，默认全部语言；x-default 指向默认语言（/ 会重定向过去）。
 * 只有部分语言进索引的页面传 only，避免把 hreflang 指向 noindex 页。
 */
export function languageAlternates(path = "", only: readonly Locale[] = locales): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of only) {
    languages[locale] = localeUrl(locale, path);
  }
  const fallback = only.includes(defaultLocale) ? defaultLocale : only[0];
  if (fallback) languages["x-default"] = localeUrl(fallback, path);
  return languages;
}
