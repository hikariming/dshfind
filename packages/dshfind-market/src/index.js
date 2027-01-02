/** Host 侧只做浏览器做不了的事：把收藏、备注、分组存到本机，调用用户自己的模型找插件，连接用户自己的云备份。安装仍走 DSH 自带的插件管理器。 */
import { openCloud } from "./cloud.js";
import { find } from "./find.js";
import { openState } from "./state.js";

export const name = "dshfind-market";

const reply = (body, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
const MESSAGES = {
  "no-model": "还没有可用的模型，请先在「设置 → 模型」里配置。 / No model is configured. Set one up under Settings → Models.",
  catalog: "读不到 dshfind 目录，请检查网络。 / Could not load the dshfind directory.",
  "model-failed": "模型这次没有给出可用的结果，请重试或换一个模型。 / The model did not return a usable answer. Try again or switch models.",
};
const usage = "用法：/find-plugin 想要的功能，例如：任务完成时发通知 / Usage: /find-plugin what you need, e.g. notify me when a task finishes";

export function apply(ctx) {
  const state = openState();
  const cloud = openCloud();
  /** 最近一次 /find-plugin 的结果：市场页据此显示可安装的卡片（首页未开始对话时 DSH 不显示命令结果）。 */
  let latest = null;
  const model = (selection = ctx.get("agentDefaultModel")?.currentSelection()) => ({ llm: ctx.get("llm"), selection });

  // connection.fetch 的路由只有通过 DSH 登录校验的本人能访问
  ctx.inject(["connection"], (scope) => {
    const route = (path, methods, handle) => scope.effect(() => scope.connection.fetch.register({
      path: `/api/dshfind-market/${path}`, methods, requestBody: "buffered",
      fetch: (request) => handle(request).catch((error) => reply({ error: error.code ?? "failed", extra: error.extra }, 400)),
    }), `dshfind-market: ${path}`);
    route("state", ["GET", "POST"], async (request) => reply(request.method === "GET" ? await state.read() : await state.update(await request.json())));
    route("cloud", ["GET", "POST"], async (request) => reply(request.method === "GET" ? await cloud.config() : await cloud.run(await request.json(), request.signal)));
    route("find", ["GET", "POST"], async (request) => {
      if (request.method === "GET") return reply({ latest });
      const body = await request.json();
      const names = (value) => (Array.isArray(value) ? value.filter((v) => typeof v === "string").slice(0, 500) : []);
      return reply({ picks: await find(model(), {
        request: String(body.request ?? "").trim().slice(0, 500), installed: names(body.installed), exclude: names(body.exclude), zh: body.zh === true,
      }, AbortSignal.any([request.signal, AbortSignal.timeout(120_000)])) });
    });
  });

  ctx.inject(["commands"], (scope) => {
    const handler = async ({ agent, rawInput, signal }) => {
      const request = rawInput.trim().slice(0, 500);
      if (!request) return { kind: "error", text: usage };
      try {
        const { provider, model: id } = agent.options ?? {};
        const picks = await find(model(provider && id ? { provider, model: id } : undefined), { request, zh: /[\u4e00-\u9fff]/.test(request) }, signal);
        latest = { request, picks, at: Date.now() };
        if (picks.length === 0) return { kind: "success", text: "没有找到合适的插件，换个说法试试。 / Nothing fits. Try describing it differently." };
        return { kind: "success", text: [...picks.map((p, i) => `${i + 1}. ${p.title}（${p.name}）\n   ${p.why}`), "", "打开侧边栏「插件市场」就能看到这些结果并安装。 / Open Plugin Market in the sidebar to see and install these."].join("\n") };
      } catch (error) { return { kind: "error", text: MESSAGES[error.code] ?? MESSAGES["model-failed"] }; }
    };
    const register = (command) => scope.commands.register({ name: command, description: "用一句话找插件，由你的模型挑选 / Describe what you need and your model picks plugins", input: { hint: "例如：任务完成时发通知 · e.g. notifications" }, handler });
    // dsh-market 也叫 /find-plugin；两个市场同时装时换个名字
    scope.effect(() => { try { return register("find-plugin"); } catch { return register("dshfind"); } }, "dshfind-market: find command");
  });
}
