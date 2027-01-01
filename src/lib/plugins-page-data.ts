import { realPlugins, pluginLanguages, pluginAuthorCount } from './plugins-real';
import { pluginDescriptions } from './plugin-i18n';
import { violatesPublisherPolicy } from './plugin-indexing';
import type { PluginWithGrowth } from './types';

export interface PluginsPageData {
  plugins: PluginWithGrowth[];
  languages: string[];
  authorCount: number;
  i18nDescriptions: Record<string, Record<string, string>>;
}

// Public, immutable build data. This module intentionally has no database import
// or database fallback: even cache bypasses must cost zero D1 reads.
const data: PluginsPageData = {
  // 越狱 / NSFW 类不在目录里露出；详情页仍可直接访问（noindex、无广告）
  plugins: realPlugins.filter((p) => !violatesPublisherPolicy(p)),
  languages: pluginLanguages,
  authorCount: pluginAuthorCount,
  i18nDescriptions: pluginDescriptions,
};

export function getPluginsPageData(): PluginsPageData {
  return data;
}
