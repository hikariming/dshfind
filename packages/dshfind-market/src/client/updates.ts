/** 更新检查的结果：侧边栏角标和「我的插件」共用一份，刷新页面后还在。 */
import type { Bundle } from "./checkup.ts";
import type { Manager } from "./install.ts";
import { updateTarget } from "./library.ts";

export interface Found { at: number; items: Record<string, { from: string; to: string }> }
const KEY = "dshfind-market:updates";
/** 后台多久查一次。 */
export const EVERY = 12 * 3_600_000;

/** 已更新、已卸载的不再提醒。 */
export function prune(items: Found["items"], bundles: Bundle[]): Found["items"] {
  return Object.fromEntries(Object.entries(items).filter(([name, { from }]) => bundles.some((b) => b.name === name && b.installed && b.version === from)));
}

function load(): Found {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "") as Found;
    if (typeof value.at === "number" && value.items && Object.values(value.items).every((i) => typeof i.from === "string" && typeof i.to === "string")) return value;
  } catch { /* 没存过或存坏了 */ }
  return { at: 0, items: {} };
}
let found: Found | undefined;
const listeners = new Set<() => void>();
export const updates = {
  get: (): Found => (found ??= load()),
  subscribe(listener: () => void): () => void { listeners.add(listener); return () => { listeners.delete(listener); }; },
  set(next: Found): void {
    found = next;
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* 存不下就只在本页有效 */ }
    for (const l of listeners) l();
  },
  keep(bundles: Bundle[]): void {
    const { at, items } = updates.get();
    const next = prune(items, bundles);
    if (Object.keys(next).length !== Object.keys(items).length) updates.set({ at, items: next });
  },
};

/** 通过宿主的插件管理器查 npm；返回没查到的个数。 */
export async function checkUpdates(manager: Manager, bundles: Bundle[]): Promise<number> {
  const items: Found["items"] = {};
  let failed = 0;
  const queue = bundles.filter((b) => b.installed && !b.official && b.update === "registry" && b.version);
  const total = queue.length;
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let b = queue.shift(); b; b = queue.shift()) {
      const answer = await manager.listVersions(b.name, {}).catch(() => undefined);
      if (!answer?.ok || answer.value.status !== "listed") {
        failed++;
        const old = updates.get().items[b.name];
        if (old) items[b.name] = old;
        continue;
      }
      const to = updateTarget(answer.value.installed, answer.value.versions);
      if (to) items[b.name] = { from: answer.value.installed, to };
    }
  }));
  // 全都没查到多半是断网：不记时间，下次接着查
  updates.set({ at: total > 0 && failed === total ? updates.get().at : Date.now(), items });
  return failed;
}
