import type { T } from "./i18n.ts";
import type { Version } from "./library.ts";

/** 把宿主安装接口的返回值归成界面要展示的几种结果（纯函数）。 */
export type InstallAnswer = { ok: false; error?: { message?: string } } | {
  ok: true;
  value: { application: "applied" | "restart-required" | "overridden" | "failed" | "cancelled"; error?: { code: string; diagnostic?: string }; pendingBuilds?: string[] };
};
/** 宿主插件管理器里用到的部分。 */
export interface Manager {
  installBundle(spec: string, options: { enabled: boolean; expected: { name: string; version: string }; approvedBuilds?: string[] }): Promise<InstallAnswer>;
  setBundleEnabled(name: string, enabled: boolean): Promise<InstallAnswer>;
  removeBundle(name: string): Promise<InstallAnswer>;
  /** 宿主远程调用按参数个数校验，没有选项也要传 {}。 */
  listVersions(name: string, options: object): Promise<{ ok: false } | { ok: true; value: { status: "listed"; installed: string; versions: Version[] } | { status: "refused" } }>;
  updateBundle(name: string, version: string, options: object): Promise<{ ok: false } | { ok: true; value: { result: Extract<InstallAnswer, { ok: true }>["value"] } }>;
}
export type Outcome =
  | { kind: "applied" | "restart" | "inactive" | "unconfirmed" }
  | { kind: "builds"; names: string[] }
  | { kind: "failed"; reason?: string };

export function outcomeOf(answer: InstallAnswer): Outcome {
  // 调用本身断了：宿主可能仍在装，不能说成失败
  if (!answer.ok) return { kind: "unconfirmed" };
  const { application, error, pendingBuilds } = answer.value;
  if (application === "applied") return { kind: "applied" };
  if (application === "restart-required") return { kind: "restart" };
  if (application === "overridden") return { kind: "inactive" };
  if (pendingBuilds?.length) return { kind: "builds", names: pendingBuilds };
  return { kind: "failed", reason: error?.diagnostic ?? error?.code };
}

/** 启用、停用、更新、卸载的结果：是否已生效，以及要告诉用户的话。 */
export function explain(t: T, answer: InstallAnswer, name: string): { done: boolean; note?: string } {
  const outcome = outcomeOf(answer);
  if (outcome.kind === "applied") return { done: true };
  if (outcome.kind === "restart") return { done: true, note: t("needsRestart", { name }) };
  if (outcome.kind === "builds") return { done: false, note: t("needsApproval", { name }) };
  if (outcome.kind === "unconfirmed") return { done: false, note: t("actionUnknown") };
  return { done: false, note: t("actionFailed", { name, why: outcome.kind === "failed" ? outcome.reason ?? "" : "" }) };
}
