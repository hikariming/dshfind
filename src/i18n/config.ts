export const locales = ["zh", "en", "ja", "ko", "es", "de", "pt", "fr", "ru"] as const;
export type Locale = (typeof locales)[number];
export type ExtraLocale = "es" | "de" | "pt" | "fr" | "ru";

export const defaultLocale: Locale = "zh";

export const localeLabels: Record<Locale, string> = {
  zh: "中文",
  en: "EN",
  ja: "日本語",
  ko: "한국어",
  es: "Español",
  de: "Deutsch",
  pt: "Português",
  fr: "Français",
  ru: "Русский",
};

export const LOCALE_PREFIX_RE = /^\/(?:zh|en|ja|ko|es|de|pt|fr|ru)(?:\/|$)/;
export const LOCALE_STRIP_RE = /^\/(?:zh|en|ja|ko|es|de|pt|fr|ru)(?=\/|$)/;

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
