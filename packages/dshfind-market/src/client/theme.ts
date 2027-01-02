/** 主题识别与切换顺序（纯函数）。 */
import { titleOf, type Plugin } from "./catalog.ts";
import type { Bundle } from "./checkup.ts";

/** 皮肤管理器、皮肤商店本身不是主题：切换时停掉它们，用户就没法再管理自己的皮肤了。 */
const TOOL = /manager|market|center|centre|store|suite|管理|市场|中心|商店/i;
export const isTheme = (name: string, plugin: Plugin | undefined): boolean =>
  (plugin ? plugin.metadata?.category === "skin" : /(^|[-_/])(theme|skin)s?([-_]|$)/i.test(name)) && !TOOL.test(`${name} ${plugin ? titleOf(plugin) : ""}`);

export function installedThemes(bundles: Bundle[], plugins: Plugin[]): Bundle[] {
  const byName = new Map(plugins.map((p) => [p.name, p]));
  return bundles.filter((b) => b.installed && !b.official && !b.readOnlyReason && isTheme(b.name, byName.get(b.name)));
}
