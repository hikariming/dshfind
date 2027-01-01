/** 把宿主安装接口的返回值归成界面要展示的几种结果（纯函数）。 */
export type InstallAnswer = { ok: false; error?: { message?: string } } | {
  ok: true;
  value: { application: "applied" | "restart-required" | "overridden" | "failed" | "cancelled"; error?: { code: string; diagnostic?: string }; pendingBuilds?: string[] };
};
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
