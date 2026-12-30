/**
 * /best 专题的入选规则。
 *
 * 口径：插件的「主要用途」要对得上专题标题，而不是描述里顺带提过一次关键词。
 * - 标签一律整词匹配（^…$），不要写 /rag/、/voice/ 这类子串：会命中 storage、invoice。
 * - 不要直接用 category 或 ai-agents / developer-tools / model-provider 这类泛标签入选，几乎什么插件都带。
 * - 规则难以区分、又排得靠前的个例放进 EXCLUDE。
 *
 * 本文件只允许 type import：scripts/lib/best-matchers.test.mjs 由 node 直接加载它。
 */
import type { RealPlugin } from "./types";

export type MatchablePlugin = Pick<RealPlugin, "name" | "fullName" | "description" | "tags" | "category" | "stars" | "archived"> &
  Partial<Pick<RealPlugin, "isFeatured" | "isOfficial">>;
type Matcher = (p: MatchablePlugin) => boolean;

const tag = (p: MatchablePlugin, re: RegExp) => p.tags.some((t) => re.test(t));
const name = (p: MatchablePlugin, re: RegExp) => re.test(p.name);
const text = (p: MatchablePlugin, re: RegExp) => re.test(`${p.name} ${p.description}`);
const mentionsDsh = (p: MatchablePlugin) =>
  text(p, /\bdsh|deepseek[-_ ]?(harness|gui)/i) || tag(p, /^dsh|deepseek-?harness/i);

/** 宿主程序本身不是插件，不进「最佳插件」专题。 */
const HOST_REPO = "deepseek-ai/deepseek-harness";
const JAILBREAK = /jail-?br(ea|a)k|破甲|破限|越狱|\bdsh[-_ ]?purge|\bunrestricted\b|\bnsfw\b|pojia/i;
const DEFENSIVE = /defen[sc]e|protect|防御|防护|(injection|jailbreak) detect/i;

/** 越狱 / 破限类与宿主仓库：与任何场景专题的意图都不符，统一剔除（防御类插件除外）。 */
export function isOffTopicForGuides(p: MatchablePlugin): boolean {
  return p.fullName === HOST_REPO || isJailbreak(p);
}

/** 越狱 / 破限 / NSFW 类（防御类插件除外）。收录口径也用它，见 plugin-indexing.ts。 */
export function isJailbreak(p: Pick<MatchablePlugin, "name" | "description" | "tags">): boolean {
  const re = (s: string) => JAILBREAK.test(s);
  const body = `${p.name} ${p.description}`;
  return (re(body) || p.tags.some(re)) && !DEFENSIVE.test(body);
}

/** 人工剔除的误命中（小写 owner/repo）。 */
const EXCLUDE: Record<string, string[]> = {
  "free-models": [
    "1015677515/dsh-cyberegg", // 积分查询面板，不提供模型
    "beihzb/dsh-opencode-session-header", // 付费 OpenCode Go 的请求头补丁
    "zelotsnullzwei/dsh-ofm-updater", // 另一个插件的更新器
    "napstablooky233/dsh-agent-dispatch", // 任务派发面板
    "vikrant-aleph/dsh-opencode-bridge", // 自称伪装官方客户端协议
    "ebony-vinyl/ofm-extensions", // dsh-our-free-model 的扩展市场，本身不提供模型
  ],
  "multi-agent": ["zseven-w/op-studio", "bowenliang123/dsh-context", "dream-num/dsh-univer-office", "oceanbase/powercontext"],
  "remote-mobile": ["wsl043/dsh-codex-subscription"],
  "browser-automation": ["world-geniuses/dsh-plugin-shop-accounts", "regrevia/envoy"],
  "security-guardrails": ["sjh9714/dsh-win32"],
  "dsh-web-clients": ["ebony-vinyl/dsh-our-free-model", "ebony-vinyl/ofm-extensions"], // 模型网关及其扩展市场，不是 DSH 客户端
  "local-llm-ollama": ["weishuyue/skydivekit"], // 电脑操控实验，ollama 只是可选后端
  "voice-tts": [
    "ebony-vinyl/dsh-our-free-model", // 模型网关，TTS 只是可部署的模型之一
    "saos-3624/dsh-video-storyboard",
    "regrevia/envoy",
    "yuuyuko-uu/dsh-speak-up",
    "britneycode/dsh-fish-soul",
    "yts1919/dsh-vision-complete",
  ],
  "im-channels": ["yyh-001/dsh-meme", "ayuilos/miffan", "bytedesk/bytedesk", "wxkingstar/specfusion"],
};

const RULES = {
  "free-models": (p) =>
    !p.archived &&
    !tag(p, /^(ai-video|ai-writing|desktop-automation|fiction|novel-writing|web-search|xianyu|subscription)$/i) &&
    (name(p, /free[-_]?(llm|model|api[-_]?key)|(opencode|zen|cline).*free/i) ||
      tag(p, /^(free-models?|free-api|free-llm|free-llm-access|free-ai|opencode-zen)$/i) ||
      text(
        p,
        /免费(的)?(大)?模型|免费\s*api|(模型|平台|渠道|账号).{0,12}免费(额度|渠道)|白嫖.{0,12}模型|\bfree[- ](tier )?(ai )?(models?|llms?)\b|OpenCode Zen/i,
      )),

  "video-skins-animations": (p) =>
    !tag(p, /^desktop-pet$/i) &&
    !text(p, /桌宠/) &&
    (tag(
      p,
      /^(video-skin|boot-animation|boot-splash|splash-screen|startup-animation|loading-animation|live-wallpaper|animated-background|wallpaper|wallpaper-engine|video-background|video-wallpaper)$/i,
    ) ||
      name(p, /video[-_]?skin|boot[-_]?anim|splash|wallpaper/i) ||
      text(
        p,
        /(开机|启动|开屏|片头)动画|视频\s*(皮肤|背景|壁纸)|图片\/视频壁纸|动态(壁纸|背景)|(boot|startup|splash)[- ](animation|screen)|(video|animated|live)[- ](skin|background|wallpaper)s?/i,
      )),

  "dsh-web-clients": (p) =>
    p.fullName.toLowerCase() === "zhu1090093659/dsh-web" ||
    (p.category === "client" &&
      mentionsDsh(p) &&
      !tag(p, /^(computer-use|desktop-automation|desktop-pet|browser-automation|invoice|ocr|codebuddy|geogebra)$/i) &&
      (name(p, /desktop|dsh[-_]?web(ui)?$|tui\b|dsh[-_]?go$|launcher|client|gui/i) ||
        tag(p, /^(dsh-desktop|desktop-app|tui|dsh-tui|dshdesktop|deepseek-harness-desktop|dsh-web|dsh-web-ui|electron|tauri)$/i) ||
        text(p, /桌面(端|版|客户端)|客户端|网页端|\btui\b|desktop (app|client)/i))),

  "entertainment-bilibili": (p) =>
    p.category !== "channel" &&
    !tag(p, /^(desktop-pet|tts|text-to-speech|novel-writing|ai-writing|video-generation|gamedev|mcp)$/i) &&
    !text(p, /\bmcp\b/i) &&
    (tag(
      p,
      /^(bilibili|danmaku|entertainment|mini-?games?|games?|galgame|visual-novel|arcade|music-player|memes?|anime|bangumi|watch-together|role-?play|sillytavern)$/i,
    ) ||
      text(
        p,
        /\bbili(bili)?\b|b\s*站|摸鱼|小游戏|mini[- ]?games?|galgame|网易云|音乐播放|music player|搜番|追番|陪看|刷视频|斗地主|麻将|五子棋|酒馆|sillytavern/i,
      )),

  "multi-agent": (p) =>
    tag(
      p,
      /^(multi-?agents?|multi-agent-(systems?|orchestration|collaboration|workflow)|agent-?teams?|agent-orchestration|sub-?agents?|(agent-)?swarm|agent-collaboration|parallel-agents|dsh-agent-teams)$/i,
    ) ||
    name(p, /multi-?agent|agent-?teams?|subagent|swarm|orchestrat/i) ||
    text(p, /多智能体|多\s*agent\s*(协作|编排|协同)|multi-agent (orchestrat|collab|team|workflow|system|coordinat)|\bagent teams?\b/i),

  "context-compaction": (p) =>
    p.category !== "fun" &&
    (tag(
      p,
      /^((context-|conversation-)?compact(ion)?|context-(compression|management|window|pruning|optimization)|token-(saving|optimization|reduction|efficiency)|session-(management|manager)|(turn|agent)-rewind|restore-point)$/i,
    ) ||
      name(p, /compact|dsh[-_]context|session[-_]?manager|rewind/i) ||
      text(p, /compaction|上下文\s*(压缩|管理|裁剪|透视)|压缩上下文|会话(管理|回溯|回退|分支)|context (compact|compress|manage|prun|insight)|\brewind\b/i)),

  "remote-mobile": (p) =>
    !["fun", "skin", "memory"].includes(p.category) &&
    !tag(p, /^(computer-use|desktop-automation|ios-simulator|adb)$/i) &&
    (tag(
      p,
      /^(mobile|mobile-app|android|android-app|ios-app|remote|remote-control|remote-access|remote-desktop|tunnel|cloudflare-tunnel|cloudflared|termux)$/i,
    ) ||
      name(p, /remote|mobile|android|pocket|phone/i) ||
      text(p, /手机(端|版|扫码|遥控|远程|访问|控制|平板)|移动端|远程(访问|控制|遥控|操控)|内网穿透|remote (access|control)|from your phone|mobile (app|client|companion|access)/i)),

  "ui-sidebar": (p) =>
    !["fun", "skin"].includes(p.category) &&
    !tag(p, /^(desktop-pet|ai-girlfriend|startup-animation)$/i) &&
    (tag(p, /^(sidebar|kanban|taskboard|task-board|worktable|file-tree|file-explorer|dashboard|outline|split-view)$/i) ||
      name(p, /sidebar|kanban|taskboard|worktable|outline|explorer/i) ||
      (p.category === "ui" && text(p, /侧边栏|侧栏|看板|大纲|文件树|面板|画布|工作台|sidebar|kanban|panel|outline|canvas|workspace/i))),

  "coding-devtools": (p) =>
    !["fun", "skin"].includes(p.category) &&
    (tag(
      p,
      /^(git|git-worktree|git-diff|github|code-review|code-search|code-intelligence|code-analysis|code-quality|code-graph|debug(ging|ger)?|lsp|language-server|terminal|tui|testing|test-automation|e2e-testing|ast|tree-sitter|refactoring|linter|ide|vscode|vscode-extension|ci-cd|devops|remote-development)$/i,
    ) ||
      name(p, /(^|[-_])(git|github|lsp|terminal|debug|diff|worktree|ide|vscode|codegraph)([-_]|$)/i) ||
      text(p, /代码(搜索|检索|审查|评审|变更|图谱)|code (review|search|intelligence|graph)|language server|git (diff|worktree|commit|workflow)/i)),

  "browser-automation": (p) =>
    tag(
      p,
      /^(browser-automation|brower-automation|browser-use|browser-control|browser-agent|agent-browser|dsh-browser|browser|playwright|puppeteer|cdp|chrome-devtools(-protocol)?|headless-browser|web-automation|web-scraping|gui-automation)$/i,
    ) ||
    name(p, /browser|playwright|puppeteer/i) ||
    text(p, /浏览器(自动化|控制|操控)|(操控|控制(?!台)|驱动)[^，。,（(]{0,12}浏览器|browser (automation|control)|(control|operate|drive)s? (your |a |the |real )*(browser|chrome)/i),

  "voice-tts": (p) =>
    p.category !== "skin" &&
    !tag(p, /^(desktop-pet|comfyui)$/i) &&
    (tag(p, /^(voice|voice-.+|tts|.+-tts|text-to-speech|speech-.+|stt|asr|whisper|faster-whisper|read-aloud|gpt-sovits|cosyvoice)$/i) ||
      name(p, /(^|[-_])(voice|tts|speech|asr|stt|whisper)([-_]|$)/i) ||
      text(p, /语音(输入|朗读|识别|合成|播报|对话|聊天|模式|插件|助手|克隆)|朗读|听写|\btts\b|text-to-speech|speech[- ](to|recog)|\bvoice (input|output|mode|chat|clone|assistant)/i)),

  "local-llm-ollama": (p) =>
    !["fun", "skin"].includes(p.category) &&
    !tag(
      p,
      /^(translation|comfyui|desktop-pet|video-generation|image-generation|image-understanding|novel-writing|tts|asr|live2d)$/i,
    ) &&
    (tag(p, /^(ollama|local-llms?|local-models?|llama-?cpp|llama-server|vllm|lm-?studio|mlx|gguf|local-inference|offline-llm)$/i) ||
      text(p, /\bollama\b|llama\.?cpp|\blm ?studio\b|\bvllm\b|\bgguf\b|本地(大)?模型|\blocal (llm|model|inference)s?\b/i)),

  "security-guardrails": (p) =>
    !["memory", "fun", "skin"].includes(p.category) &&
    !tag(p, /^(reverse-engineering|pentest(ing)?|penetration-testing|red-?team(ing)?|ctf|binary-analysis|bindiff|firmware(-security)?|attack-surface|education|novel(-writing)?)$/i) &&
    !text(p, /红队|渗透|逆向|\bred-?team|pentest|reverse[- ]engineer/i) &&
    (tag(
      p,
      /^(security|ai-security|llm-security|agent-security|mcp-security|ai-safety|agent-safety|guardrails?|agent-guardrails|allow-deny-ask|permissions?|(agent-)?sandbox|workspace-safety|confirm-gate|secret-(scanning|detection)|prompt-injection|pii|security-audit)$/i,
    ) ||
      name(p, /permission|safety|sandbox|secur(e|ity)|approval|confirm[-_]gate|guardrail/i) ||
      text(p, /安全护栏|权限(审计|规则|控制)|审批门控|隐私(脱敏|保护)|密钥(脱敏|泄露)|危险命令|guardrails?\b/i)),

  "im-channels": (p) =>
    !tag(p, /^(wechat-mini-?program|content-creation)$/i) &&
    !name(p, /weread/i) &&
    (tag(p, /^(feishu|lark|weixin|wechat|wecom|telegram|discord|dingtalk|slack|qq|qq-?bot|onebot|napcat|whatsapp|im|im-bot)([-_](bot|channel))?$/i) ||
      name(p, /(^|[-_])(feishu|lark|weixin|wechat|wecom|telegram|discord|dingtalk|slack|qq|qqbot|onebot|whatsapp|im)([-_]|$)/i) ||
      (p.category === "channel" && text(p, /飞书|微信|钉钉|企微|\bQQ\b|telegram|discord|slack|whatsapp|机器人|\bbots?\b/i))),

  "markdown-notes": (p) =>
    tag(p, /^(markdown|markdown-editor|obsidian|obsidian-plugin|obsidian-vault|notion|logseq|note-?taking|notes|knowledge-(base|management)|personal-knowledge.*|rag|agentic-rag|llm-?wiki|second-brain|zettelkasten)$/i) ||
    text(p, /obsidian|notion\b|logseq|知识库|笔记|markdown (editor|note)/i),

  "awesome-dsh-plugins": (p) =>
    Boolean(p.isFeatured) || text(p, /awesome[-_ ]?(dsh|deepseek)/i) || (p.stars >= 50 && mentionsDsh(p)),
} satisfies Record<string, Matcher>;

export type GuideSlug = keyof typeof RULES;

/** 取某个专题的入选函数；EXCLUDE 与「跑题」剔除都已包含在内。 */
export function guideMatcher(slug: GuideSlug): Matcher {
  const rule: Matcher = RULES[slug];
  const excluded = new Set(EXCLUDE[slug]);
  return (p) => !excluded.has(p.fullName.toLowerCase()) && !isOffTopicForGuides(p) && rule(p);
}
