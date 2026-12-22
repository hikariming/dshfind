/**
 * 程序化高意图专题榜单（/[locale]/best/[slug]）的数据与四语言文案定义。
 * 入选规则见 best-matchers.ts：标题承诺什么，就只收主要用途是它的插件。
 * 全部构建期静态预渲染进 CF Assets，零 Worker CPU 开销。
 */
import type { Locale } from "@/i18n/config";
import { fmtTpl, getExtraLocale } from "@/i18n/extra";
import type { PluginCategory } from "./categories";
import { guideMatcher, isOffTopicForGuides } from "./best-matchers";
import { formatDownloads } from "./downloads";
import { isPolicyExcluded } from "./plugin-indexing";
import { realPlugins } from "./plugins-real";
import type { FaqItem } from "./structured-data";
import type { RealPlugin } from "./types";

export interface BestLocaleCopy {
  title: string;
  shortTitle: string;
  description: string;
  intro: string;
  pickTip: string;
}

type CoreLocale = "zh" | "en" | "ja" | "ko";

export interface BestCollectionSpec {
  slug: string;
  group: "core" | "workflow" | "ranking" | "stack";
  category?: PluginCategory;
  relatedTags: string[];
  relatedDocs?: [string, string][];
  sortBy?: "default" | "downloads" | "growth" | "score";
  match: (p: RealPlugin) => boolean;
  copy: Record<CoreLocale, BestLocaleCopy>;
}

export function getBestCopy(spec: BestCollectionSpec, locale: Locale): BestLocaleCopy {
  const extra = getExtraLocale(locale);
  if (extra?.bestCollections[spec.slug]) return extra.bestCollections[spec.slug];
  return spec.copy[locale as CoreLocale] ?? spec.copy.en;
}

const matchText = (p: RealPlugin, re: RegExp) => re.test(`${p.name} ${p.description}`);

export const BEST_COLLECTIONS: BestCollectionSpec[] = [
  {
    slug: "mcp",
    group: "core",
    category: "tools",
    relatedTags: ["mcp", "developer-tools", "ai-agent"],
    relatedDocs: [["subsystems", "mcp"]],
    match: (p) => p.tags.includes("mcp") || matchText(p, /\bmcp\b/i),
    copy: {
      zh: {
        title: "2026 最好用的 DeepSeek Harness (DSH) MCP 插件推荐",
        shortTitle: "MCP 协议与工具桥接",
        description: "精选最受欢迎的 DeepSeek Harness MCP 插件与服务器管理工具，按 Star、周增速、下载量与 dshfind 质量评分实时排名。",
        intro: "Model Context Protocol (MCP) 是连接外部数据库、浏览器、文件系统与第三方 API 的标准桥梁。本榜汇总 DSH 生态中维护最活跃的 MCP 管理器、桥接插件与开箱即用 MCP 集成。",
        pickTip: "选型建议：需要统一管理多个外部 MCP Server 优先选带配置界面与热重载的 MCP 管理器；单一高频工具（如数据库/代码检索）优先选轻量原生适配器。",
      },
      en: {
        title: "Best DeepSeek Harness (DSH) MCP Plugins (2026)",
        shortTitle: "MCP & Tool Bridges",
        description: "Top Model Context Protocol (MCP) plugins and server managers for DeepSeek Harness, ranked by stars, weekly growth, downloads, and dshfind quality scores.",
        intro: "Model Context Protocol (MCP) bridges DeepSeek Harness to external databases, browsers, APIs, and local tools. This guide highlights the highest-signal MCP managers and native bridges tracked daily by dshfind.",
        pickTip: "Pick a dedicated MCP manager if you juggle multiple external servers; choose a focused single-purpose bridge for lower overhead and tighter permissions.",
      },
      ja: {
        title: "2026年おすすめ DeepSeek Harness (DSH) MCP プラグイン厳選",
        shortTitle: "MCP 連携・ブリッジ",
        description: "DeepSeek Harness 向けの人気 MCP プラグイン・サーバー管理ツールをスター数・週間成長・品質スコアで厳選比較。",
        intro: "Model Context Protocol (MCP) は外部 DB・ブラウザ・API を DSH へ安全に接続する標準規格です。本ページでは更新が活発で評価の高い MCP プラグインをまとめています。",
        pickTip: "複数の MCP サーバーを併用するなら統合マネージャー系、単一用途なら軽量専用ブリッジがおすすめです。",
      },
      ko: {
        title: "2026년 추천 DeepSeek Harness (DSH) MCP 플러그인 베스트",
        shortTitle: "MCP 연동 및 브리지",
        description: "DeepSeek Harness용 인기 MCP 플러그인과 서버 관리 도구를 스타, 주간 성장, 다운로드, dshfind 품질 점수 기준으로 비교합니다.",
        intro: "Model Context Protocol(MCP)은 외부 DB, 브라우저, API를 DSH와 연결하는 표준 인터페이스입니다. dshfind에서 매일 추적하는 상위 MCP 플러그인을 엄선했습니다.",
        pickTip: "여러 MCP 서버를 함께 쓴다면 통합 매니저를, 단일 기능이라면 가벼운 전용 브리지 플러그인을 선택하세요.",
      },
    },
  },
  {
    slug: "memory",
    group: "core",
    category: "memory",
    relatedTags: ["memory", "agent-memory", "local-first"],
    relatedDocs: [["subsystems", "memory"]],
    match: (p) => p.category === "memory" || p.tags.includes("memory") || p.tags.includes("agent-memory"),
    copy: {
      zh: {
        title: "2026 最好用的 DeepSeek Harness (DSH) 长期记忆插件推荐",
        shortTitle: "长期记忆与知识库",
        description: "对比 DeepSeek Harness 跨会话记忆、本地知识图谱与 RAG/FTS5 检索插件，附 Star、下载量与选型对比表。",
        intro: "长期记忆插件能帮 DeepSeek Harness 记住你的代码风格、项目架构决策与历史偏好，避免每次开新会话都重复交代背景。",
        pickTip: "选型建议：看重隐私与零外部依赖优先选基于 SQLite / FTS5 / Markdown 的 local-first 记忆插件；跨项目复杂语义检索可优先考虑带向量索引的方案。",
      },
      en: {
        title: "Best DeepSeek Harness (DSH) Memory Plugins (2026)",
        shortTitle: "Long-Term Memory & RAG",
        description: "Compare the top cross-session memory, local-first knowledge graph, and RAG/FTS5 plugins for DeepSeek Harness with live stars and scores.",
        intro: "Memory plugins let DeepSeek Harness retain project conventions, architectural decisions, and user preferences across sessions without repeating context.",
        pickTip: "Choose local-first SQLite/Markdown memory plugins for privacy and zero external keys, or vector-backed memory engines for large multi-repository workspaces.",
      },
      ja: {
        title: "2026年おすすめ DeepSeek Harness (DSH) メモリ・長期記憶プラグイン",
        shortTitle: "長期記憶・ナレッジ検索",
        description: "セッション横断の長期記憶・ローカル知識グラフ・RAG/FTS5 検索を実現する DSH メモリプラグインを徹底比較。",
        intro: "メモリプラグインを導入すると、コーディング規約やプロジェクト設計判断をセッションを超えて記憶させ、毎回の前提説明を省けます。",
        pickTip: "機密コードを扱うならローカル完結の SQLite/Markdown 型、大規模プロジェクト横断ならベクトル検索対応型が有力です。",
      },
      ko: {
        title: "2026년 추천 DeepSeek Harness (DSH) 장기 기억(Memory) 플러그인",
        shortTitle: "장기 기억 및 지식 그래프",
        description: "세션 간 장기 기억, 로컬 지식 그래프, RAG/FTS5 검색을 지원하는 DeepSeek Harness 메모리 플러그인을 한눈에 비교합니다.",
        intro: "메모리 플러그인은 프로젝트 규칙과 아키텍처 결정을 세션이 바뀌어도 유지해 매번 배경을 다시 설명하는 번거로움을 줄여줍니다.",
        pickTip: "프라이버시가 중요하면 로컬 SQLite/Markdown 기반을, 여러 저장소를 넘나드는 검색에는 벡터 색인 지원 플러그인을 추천합니다.",
      },
    },
  },
  {
    slug: "multi-agent",
    group: "core",
    category: "agent",
    relatedTags: ["multi-agent", "ai-agents", "ai-agent"],
    match: guideMatcher("multi-agent"),
    copy: {
      zh: {
        title: "2026 最好用的 DeepSeek Harness (DSH) 多智能体协作插件",
        shortTitle: "多智能体与任务编排",
        description: "精选 DeepSeek Harness Multi-Agent 编排、子代理并行执行与团队工作流插件，实时同步 Star 与评分。",
        intro: "多智能体（Multi-Agent）插件允许在 DSH 中将复杂需求拆分为调研、编码、评审、测试等多个子角色并行推进，显著缩短长任务交付时间。",
        pickTip: "选型建议：优先关注是否支持独立工作区/分支隔离、清晰的 token 预算控制以及可中断回滚机制。",
      },
      en: {
        title: "Best DeepSeek Harness (DSH) Multi-Agent Plugins (2026)",
        shortTitle: "Multi-Agent Orchestration",
        description: "Top multi-agent orchestration, sub-agent teams, and autonomous workflow plugins for DeepSeek Harness, ranked daily.",
        intro: "Multi-agent plugins let DeepSeek Harness split complex engineering goals across specialized planner, coder, reviewer, and verifier sub-agents in parallel.",
        pickTip: "Favor orchestrators with clean workspace isolation, explicit token/cost limits, and deterministic handoffs.",
      },
      ja: {
        title: "2026年おすすめ DeepSeek Harness (DSH) マルチエージェントプラグイン",
        shortTitle: "マルチエージェント協調",
        description: "調査・実装・レビューを並列化する DeepSeek Harness 向けマルチエージェント編成プラグインを厳選比較。",
        intro: "マルチエージェントプラグインは複雑な開発タスクを専門ロールのサブエージェントに分割し、並列協調で高速に完遂します。",
        pickTip: "ワークスペース分離、トークン上限管理、安全なロールバック機能を備えるプラグインを優先すると実運用で安定します。",
      },
      ko: {
        title: "2026년 추천 DeepSeek Harness (DSH) 멀티 에이전트 플러그인",
        shortTitle: "멀티 에이전트 오케스트레이션",
        description: "리서치·코딩·리뷰를 병렬로 처리하는 DeepSeek Harness 멀티 에이전트 협업 플러그인을 비교합니다.",
        intro: "멀티 에이전트 플러그인은 복잡한 작업을 역할별 서브 에이전트로 나누어 병렬 실행함으로써 개발 속도를 크게 높여줍니다.",
        pickTip: "작업 공간 격리, 토큰 비용 가드레일, 명확한 상태 복구 기능을 지원하는 프로젝트를 우선 살펴보세요.",
      },
    },
  },
  {
    slug: "context-compaction",
    group: "core",
    category: "memory",
    relatedTags: ["session", "memory", "context-compression"],
    relatedDocs: [["subsystems", "compaction"]],
    match: guideMatcher("context-compaction"),
    copy: {
      zh: {
        title: "2026 DeepSeek Harness (DSH) 上下文压缩与会话管理插件推荐",
        shortTitle: "上下文压缩与会话回溯",
        description: "解决长对话上下文爆仓与 token 消耗过快：精选 DSH 上下文压缩、会话大纲、回溯（Rewind）与快照插件。",
        intro: "长链路编码最容易遇到上下文膨胀、注意力衰减与费用飙升。本榜汇总专为 DSH 打造的上下文压缩、会话分支、回溯与断点恢复插件。",
        pickTip: "选型建议：配合 DSH 原生 Compaction 子系统使用时，优先挑支持结构化摘要保留关键文件路径与错误栈的压缩插件。",
      },
      en: {
        title: "Best DeepSeek Harness Context Compaction & Session Plugins (2026)",
        shortTitle: "Context Compaction & Sessions",
        description: "Keep long DSH sessions sharp and affordable with top context compression, session rewind, branching, and outline plugins.",
        intro: "Long agent sessions suffer from context bloat, drift, and token costs. These plugins add smart compaction, turn rewind, session outlines, and recovery to DeepSeek Harness.",
        pickTip: "Look for plugins that preserve exact file paths, test outputs, and architectural constraints during compaction.",
      },
      ja: {
        title: "2026年 DeepSeek Harness コンテキスト圧縮・セッション管理プラグイン",
        shortTitle: "コンテキスト圧縮・巻き戻し",
        description: "長時間の開発セッションでのトークン膨張を防ぐ DSH コンテキスト圧縮・会話巻き戻し・セッション管理プラグイン厳選。",
        intro: "長大な会話ではコンテキスト肥大化による精度低下とコスト増が課題になります。圧縮・分岐・巻き戻しに特化した上位プラグインを紹介します。",
        pickTip: "圧縮時にファイルパスやエラーログを落とさず保持できる構造化サマリー対応プラグインが実用向きです。",
      },
      ko: {
        title: "2026년 DeepSeek Harness 컨텍스트 압축·세션 관리 플러그인 추천",
        shortTitle: "컨텍스트 압축 및 세션 관리",
        description: "긴 대화의 토큰 증가와 품질 저하를 막아주는 DSH 컨텍스트 압축, 대화 되감기(Rewind), 세션 아웃라인 플러그인 모음.",
        intro: "장기 코딩 세션에서는 컨텍스트 비대화로 인한 비용 증가와 정확도 저하가 흔합니다. 압축·되감기·복구 기능이 뛰어난 플러그인을 모았습니다.",
        pickTip: "압축 과정에서도 핵심 파일 경로와 테스트 결과를 유지해 주는 구조화 요약 지원 플러그인을 추천합니다.",
      },
    },
  },
  {
    slug: "claude-code",
    group: "workflow",
    category: "tools",
    relatedTags: ["claude-code", "codex", "coding-agent"],
    match: (p) => p.tags.includes("claude-code") || p.tags.includes("codex") || matchText(p, /claude.?code|codex/i),
    copy: {
      zh: {
        title: "2026 兼容 Claude Code / Codex 工作流的 DSH 插件精选",
        shortTitle: "Claude Code / Codex 生态互通",
        description: "从 Claude Code 或 Codex 迁移到 DeepSeek Harness？精选兼容 Skills、规则、TUI 与命令流的高星 DSH 插件。",
        intro: "很多开发者同时使用 DeepSeek Harness、Claude Code 和 Codex。本榜聚合打通多端 Skills、规则配置、终端 TUI 与多模型路由的跨生态热门插件。",
        pickTip: "选型建议：如果已有成熟 `.claude` / Skills 资产，优先选支持自动导入和同步的兼容层插件，减少重复维护。",
      },
      en: {
        title: "Best DeepSeek Harness Plugins for Claude Code & Codex Users (2026)",
        shortTitle: "Claude Code & Codex Bridge",
        description: "Migrating from Claude Code or Codex to DeepSeek Harness? Top DSH plugins for compatible skills, TUIs, model routers, and rule sync.",
        intro: "Developers frequently run DeepSeek Harness alongside Claude Code and Codex. These plugins bridge skills, project rules, terminal UX, and multi-model workflows.",
        pickTip: "Choose adapters that reuse your existing project rules and skills directories without duplicating configuration.",
      },
      ja: {
        title: "Claude Code / Codex ユーザー向け DeepSeek Harness プラグイン厳選 (2026)",
        shortTitle: "Claude Code / Codex 互換",
        description: "Claude Code や Codex から DSH へ移行・併用するためのスキル互換、TUI、モデルルーター系プラグインを比較。",
        intro: "Claude Code・Codex と DSH を併用する開発者向けに、スキル資産やルール設定・TUI 操作感をシームレスにつなぐ人気プラグインを集めました。",
        pickTip: "既存の設定ファイルやスキル定義をそのまま流用できる互換ブリッジを選ぶと導入コストを最小化できます。",
      },
      ko: {
        title: "Claude Code / Codex 사용자를 위한 DSH 플러그인 베스트 (2026)",
        shortTitle: "Claude Code / Codex 호환",
        description: "Claude Code나 Codex 워크플로를 DeepSeek Harness와 연결해 주는 스킬 호환, TUI, 모델 라우터 플러그인을 비교합니다.",
        intro: "Claude Code·Codex와 DSH를 함께 쓰는 개발자를 위해 기존 스킬·규칙·터미널 UX를 그대로 이어주는 인기 플러그인을 선별했습니다.",
        pickTip: "기존 프로젝트 규칙과 스킬 폴더를 중복 없이 재사용할 수 있는 호환 어댑터를 우선 선택하세요.",
      },
    },
  },
  {
    slug: "im-channels",
    group: "workflow",
    category: "channel",
    relatedTags: ["feishu", "lark", "weixin", "telegram", "discord"],
    match: guideMatcher("im-channels"),
    copy: {
      zh: {
        title: "2026 DeepSeek Harness (DSH) 飞书/微信/Telegram 消息接入插件",
        shortTitle: "飞书 / 微信 / Telegram 接入",
        description: "把 DeepSeek Harness 接入飞书（Lark）、微信、钉钉、Telegram 与 Discord 的热门 Channel 插件全对比。",
        intro: "通过消息渠道插件，你可以在飞书、微信、钉钉、Telegram 或 Discord 里直接给本地 DSH 下发任务、查看进度卡片并在手机端完成审批。",
        pickTip: "选型建议：团队办公首选飞书/钉钉/Slack 官方机器人协议插件；个人随时操控推荐 Telegram 或微信桥接方案，务必配置用户白名单。",
      },
      en: {
        title: "Best DeepSeek Harness IM & Chat Channel Plugins — Telegram, Discord, Slack, Lark (2026)",
        shortTitle: "IM & Chat Channels",
        description: "Connect DeepSeek Harness to Telegram, Discord, Slack, Lark/Feishu, and WeChat with the top community channel adapters.",
        intro: "Channel plugins turn your everyday messenger—Telegram, Discord, Slack, Lark/Feishu, or WeChat—into a live interface for triggering and monitoring DSH tasks.",
        pickTip: "Prefer adapters backed by official Bot APIs with explicit user allowlists and per-thread session isolation.",
      },
      ja: {
        title: "2026年 DeepSeek Harness チャット連携プラグイン（Slack / Discord / Telegram / Lark）",
        shortTitle: "チャット・IM 連携",
        description: "DeepSeek Harness を Slack・Discord・Telegram・Lark/Feishu と連携する人気チャネルプラグインを比較。",
        intro: "チャネルプラグインを導入すると、普段使っているチャットツールから DSH へタスクを指示し、進捗通知や承認を完結できます。",
        pickTip: "公式 Bot API 採用・送信者ホワイトリスト対応・スレッド単位のセッション分離に対応したプラグインが安全です。",
      },
      ko: {
        title: "2026년 DeepSeek Harness 메신저 연동 플러그인 (Telegram / Discord / Slack / Lark)",
        shortTitle: "메신저·채팅 채널 연동",
        description: "Telegram, Discord, Slack, Lark/Feishu 등과 DeepSeek Harness를 연결하는 인기 채널 어댑터 플러그인을 비교합니다.",
        intro: "채널 플러그인을 통해 메신저에서 직접 DSH 작업을 실행하고 진행 상황 알림과 승인까지 처리할 수 있습니다.",
        pickTip: "공식 Bot API 기반이며 허용 사용자 화이트리스트와 스레드별 세션 격리를 지원하는 플러그인을 선택하세요.",
      },
    },
  },
  {
    slug: "remote-mobile",
    group: "workflow",
    category: "client",
    relatedTags: ["web-ui", "electron", "android-app"],
    match: guideMatcher("remote-mobile"),
    copy: {
      zh: {
        title: "2026 用手机远程控制 DeepSeek Harness (DSH)：手机端与远程访问插件推荐",
        shortTitle: "手机与远程控制",
        description: "用手机查看和控制电脑上的 DSH：对比 dsh-Go、dsh-pocket、ds-harness-remote 等 Android / iOS 客户端、扫码直连与内网穿透插件。",
        intro: "离开工位也不想中断长任务？本榜收录手机客户端、远程访问网关和移动端适配插件，让你在手机上查看会话、继续对话和审批操作。想找电脑上的桌面客户端，请看「桌面端 / Web / TUI 客户端」专题。",
        pickTip: "选型建议：同一 Wi-Fi 下选扫码直连；在外网使用，选带端到端加密或 Tailscale / Cloudflare 隧道的方案。远程入口等于开放电脑权限，务必启用登录认证。",
      },
      en: {
        title: "Control DeepSeek Harness (DSH) from Your Phone: Best Mobile & Remote Access Plugins (2026)",
        shortTitle: "Mobile & Remote Control",
        description: "Check and control DSH on your computer from a phone. Compare dsh-Go, dsh-pocket, ds-harness-remote, and other Android/iOS apps, QR pairing, and tunnel plugins.",
        intro: "Keep long tasks moving when you are away from your desk. This guide covers mobile apps, remote access gateways, and mobile-friendly web UIs that let you read sessions, reply, and approve actions from a phone. For desktop apps, see the desktop, web, and TUI clients guide.",
        pickTip: "On the same Wi-Fi, QR pairing is simplest. Over the internet, choose end-to-end encryption or a Tailscale or Cloudflare tunnel. A remote entry point exposes your computer, so always turn on authentication.",
      },
      ja: {
        title: "2026年 スマホから DeepSeek Harness (DSH) を操作：モバイル・リモートアクセスプラグイン",
        shortTitle: "スマホ・リモート操作",
        description: "PC 上の DSH をスマホで確認・操作。dsh-Go、dsh-pocket、ds-harness-remote など、Android／iOS アプリ、QR 接続、トンネル系プラグインを比較。",
        intro: "席を離れても長時間タスクを止めたくない方へ。スマホからセッションの確認、返信、承認ができるモバイルアプリ、リモートアクセスゲートウェイ、モバイル対応 Web UI を集めました。PC 用アプリはデスクトップ・Web・TUI クライアント特集をご覧ください。",
        pickTip: "同じ Wi-Fi 内なら QR 接続が手軽です。外出先から使うなら、エンドツーエンド暗号化や Tailscale／Cloudflare トンネル対応のものを選びましょう。PC を外部に公開することになるため、認証は必ず有効にしてください。",
      },
      ko: {
        title: "2026년 휴대폰으로 DeepSeek Harness (DSH) 제어하기: 모바일·원격 접속 플러그인 추천",
        shortTitle: "모바일·원격 제어",
        description: "PC에서 실행 중인 DSH를 휴대폰으로 확인하고 제어하세요. dsh-Go, dsh-pocket, ds-harness-remote 등 Android/iOS 앱, QR 연결, 터널 플러그인을 비교합니다.",
        intro: "자리를 비워도 긴 작업을 이어가고 싶다면? 휴대폰에서 세션 확인, 답장, 승인을 할 수 있는 모바일 앱, 원격 접속 게이트웨이, 모바일 웹 UI 플러그인을 모았습니다. PC용 앱은 데스크톱·웹·TUI 클라이언트 가이드를 참고하세요.",
        pickTip: "같은 Wi-Fi에서는 QR 연결이 간편합니다. 외부에서 접속할 때는 종단 간 암호화나 Tailscale/Cloudflare 터널을 지원하는 방식을 고르세요. 원격 접속은 PC를 외부에 여는 것이므로 반드시 인증을 켜야 합니다.",
      },
    },
  },
  {
    slug: "themes-skins",
    group: "workflow",
    category: "skin",
    relatedTags: ["theme", "dark-mode", "customization"],
    match: (p) => p.category === "skin" || p.tags.includes("theme") || p.tags.includes("dark-mode"),
    copy: {
      zh: {
        title: "2026 高颜值 DeepSeek Harness (DSH) 主题与皮肤插件推荐",
        shortTitle: "高颜值主题与皮肤",
        description: "精选最受好评的 DeepSeek Harness 配色主题、暗黑模式、壁纸与界面皮肤插件，附实时 Star 排名。",
        intro: "一套顺眼的配色与排版能显著降低长时间编码的视觉疲劳。这里汇聚了 DSH 生态最受欢迎的深浅主题、极简皮肤与动态壁纸插件。",
        pickTip: "选型建议：优先挑近期有维护、同时兼顾代码块对比度与深浅模式切换的高星皮肤插件。",
      },
      en: {
        title: "Best DeepSeek Harness (DSH) Themes & Skins (2026)",
        shortTitle: "Themes & Visual Skins",
        description: "Discover the best color themes, dark-mode skins, and custom visual packs for DeepSeek Harness, ranked by community stars.",
        intro: "Personalize DeepSeek Harness with crisp typography, high-contrast code themes, and dynamic wallpapers curated from the dsh-plugin ecosystem.",
        pickTip: "Check recent commit dates and dark/light readability before locking in your daily theme.",
      },
      ja: {
        title: "2026年おすすめ DeepSeek Harness (DSH) テーマ・スキンプラグイン",
        shortTitle: "テーマ・スキン",
        description: "DeepSeek Harness の見た目を美しくカスタマイズする人気カラーテーマ・ダークモード・壁紙プラグイン厳選。",
        intro: "長時間の開発でも目が疲れにくい配色テーマや壁紙・UI スキンをスター数と更新状況でピックアップしました。",
        pickTip: "コードブロックの視認性と最新 DSH UI 変数への対応状況を重視して選ぶと快適です。",
      },
      ko: {
        title: "2026년 추천 DeepSeek Harness (DSH) 테마 및 스킨 플러그인",
        shortTitle: "테마 및 비주얼 스킨",
        description: "DeepSeek Harness의 UI를 취향대로 꾸밀 수 있는 인기 컬러 테마, 다크 모드, 배경화면 스킨 플러그인 모음.",
        intro: "장시간 코딩에서도 눈이 편안한 고대비 테마부터 감성적인 배경화면 스킨까지 인기 DSH 스킨을 엄선했습니다.",
        pickTip: "코드 블록 가독성과 최신 DSH UI 토큰 호환 여부를 확인하고 선택하세요.",
      },
    },
  },
  {
    slug: "ui-sidebar",
    group: "workflow",
    category: "ui",
    relatedTags: ["sidebar", "web-ui", "ui"],
    match: guideMatcher("ui-sidebar"),
    copy: {
      zh: {
        title: "2026 效率翻倍的 DeepSeek Harness (DSH) 侧边栏与界面增强插件",
        shortTitle: "侧边栏与界面效率增强",
        description: "精选 DSH 侧边栏增强、看板视图、会话大纲、文件树与工作区布局插件，大幅提升日常交互效率。",
        intro: "从会话树、多栏看板、代码差异视图到画布工具，这些 UI 增强插件把 DeepSeek Harness 改造成顺手的全能工作台。",
        pickTip: "选型建议：重度多任务用户首选侧边栏增强 + 会话大纲组合；偏设计或文档创作可搭配看板与预览面板。",
      },
      en: {
        title: "Best DeepSeek Harness UI, Sidebar & Workspace Plugins (2026)",
        shortTitle: "UI & Sidebar Enhancements",
        description: "Supercharge your DeepSeek Harness workspace with better sidebars, kanban boards, outlines, and rich visual panels.",
        intro: "Upgrade DeepSeek Harness into a full productivity workbench with enhanced sidebars, turn outlines, kanban boards, and live preview panels.",
        pickTip: "Start with a sidebar/outline enhancer first—it delivers the highest daily productivity boost with minimal visual clutter.",
      },
      ja: {
        title: "2026年おすすめ DeepSeek Harness サイドバー・UI 拡張プラグイン",
        shortTitle: "サイドバー・UI 強化",
        description: "サイドバー強化・カンバン・会話アウトライン・ファイルツリーなど DSH の操作性を高める UI プラグイン特集。",
        intro: "サイドバー整理やカンバン管理、会話の目次ジャンプなど、毎日の DSH 操作を劇的に快適にする人気 UI 拡張をまとめました。",
        pickTip: "まずはサイドバー強化＋アウトライン系から導入すると、画面を煩雑にせず生産性を底上げできます。",
      },
      ko: {
        title: "2026년 추천 DeepSeek Harness 사이드바·UI 생산성 플러그인",
        shortTitle: "사이드바 및 UI 확장",
        description: "사이드바 강화, 칸반 보드, 세션 아웃라인, 워크스페이스 패널 등 DSH 사용성을 높이는 UI 플러그인 모음.",
        intro: "사이드바 정리, 작업 칸반, 대화 목차 탐색 등 DeepSeek Harness를 강력한 올인원 워크벤치로 바꿔주는 UI 확장 플러그인입니다.",
        pickTip: "사이드바와 아웃라인 플러그인 조합은 화면 복잡도를 높이지 않으면서 일상 효율을 가장 크게 끌어올립니다.",
      },
    },
  },
  {
    slug: "coding-devtools",
    group: "workflow",
    category: "tools",
    relatedTags: ["developer-tools", "coding-agent", "cli"],
    match: guideMatcher("coding-devtools"),
    copy: {
      zh: {
        title: "2026 程序员必装的 DeepSeek Harness (DSH) 编程与开发工具插件",
        shortTitle: "编程与开发者效率工具",
        description: "精选代码搜索、Git 变更评审、终端增强、调试与工程化开发工具类 DeepSeek Harness 插件排行榜。",
        intro: "面向一线研发工程师的 DSH 必装工具清单：涵盖高速代码检索、文件变更追踪、终端 TUI、测试辅助与自动化工程脚本。",
        pickTip: "选型建议：重点看是否支持你主力语言生态（TS/Python/Go/Rust）以及是否已通过 dshfind 可安装性核验。",
      },
      en: {
        title: "Best DeepSeek Harness Developer & Coding Plugins (2026)",
        shortTitle: "Coding & Developer Tools",
        description: "Essential coding, code-search, Git diff, CLI, and engineering workflow plugins for DeepSeek Harness developers.",
        intro: "A curated toolkit for software engineers using DeepSeek Harness daily—covering code search, diff review, terminal enhancements, and build automation.",
        pickTip: "Favor plugins with verified npm/Release installs and active commits aligned with current DSH releases.",
      },
      ja: {
        title: "2026年 開発者必携 DeepSeek Harness コーディング・開発支援プラグイン",
        shortTitle: "コーディング・開発支援",
        description: "高速コード検索・Git 差分レビュー・CLI 強化・デバッグ支援などエンジニア向け DSH プラグイン厳選。",
        intro: "日々のソフトウェア開発を加速するコード検索、差分確認、TUI、テスト補助系の上位 DSH プラグインを厳選しました。",
        pickTip: "npm/Release の検証済みインストール手順があり、直近も活発にメンテナンスされているツールを優先しましょう。",
      },
      ko: {
        title: "2026년 개발자 필수 DeepSeek Harness 코딩·개발 도구 플러그인",
        shortTitle: "코딩 및 개발자 도구",
        description: "코드 검색, Git diff 리뷰, CLI 강화, 디버깅 등 소프트웨어 엔지니어를 위한 핵심 DSH 개발 플러그인 모음.",
        intro: "코드 검색, 변경 사항 추적, 터미널 TUI, 테스트 자동화 등 실무 개발 워크플로를 가속하는 인기 DSH 플러그인입니다.",
        pickTip: "설치 명령이 검증되었고 최근 릴리스가 꾸준한 플러그인을 우선 도입하세요.",
      },
    },
  },
  {
    slug: "desktop-pet",
    group: "workflow",
    category: "fun",
    relatedTags: ["desktop-pet", "fun"],
    match: (p) => p.tags.includes("desktop-pet") || matchText(p, /\bpet\b|宠物|ペット/i),
    copy: {
      zh: {
        title: "2026 最火的 DeepSeek Harness (DSH) 桌面宠物与陪伴插件",
        shortTitle: "桌面宠物与互动陪伴",
        description: "精选 DSH 社区最受欢迎的桌面宠物、二次元看板娘、状态动画与互动陪伴插件，附安装命令与 Star 排名。",
        intro: "桌面宠物是 DSH 生态极具人气的特色板块：它们能随 Agent 思考、写代码、报错或完工实时切换表情和动作，让终端与桌面活起来。",
        pickTip: "选型建议：先确认是否支持你的操作系统与渲染模式（内嵌面板 vs 独立透明悬浮窗），避免高帧率动效占用过多 CPU。",
      },
      en: {
        title: "Best DeepSeek Harness (DSH) Desktop Pet & Companion Plugins (2026)",
        shortTitle: "Desktop Pets & Companions",
        description: "Popular desktop pets, animated avatars, and reactive AI companions for DeepSeek Harness ranked by stars.",
        intro: "Desktop pet plugins bring DeepSeek Harness to life with reactive animations that respond as your agent thinks, writes code, runs tests, or finishes tasks.",
        pickTip: "Check OS support (macOS/Windows/Linux) and whether the pet renders inside the DSH window or as a native desktop overlay.",
      },
      ja: {
        title: "2026年人気 DeepSeek Harness デスクトップペット・コンパニオンプラグイン",
        shortTitle: "デスクトップペット・相棒",
        description: "エージェントの思考や完了に合わせて動く DSH 人気デスクトップペット・マスコットプラグイン厳選。",
        intro: "DSH の処理状況に応じて表情やモーションが変化するデスクトップペット系プラグインはコミュニティでも屈指の人気分野です。",
        pickTip: "ウィンドウ内表示かデスクトップ常駐オーバーレイか、対応 OS とあわせて詳細ページで確認しましょう。",
      },
      ko: {
        title: "2026년 인기 DeepSeek Harness 데스크톱 펫·컴패니언 플러그인",
        shortTitle: "데스크톱 펫 및 컴패니언",
        description: "에이전트 작업 상태에 반응하는 인기 DeepSeek Harness 데스크톱 펫 및 애니메이션 컴패니언 플러그인 모음.",
        intro: "에이전트가 생각하고 코딩하고 작업을 마칠 때마다 실시간으로 반응하는 인기 DSH 데스크톱 펫 플러그인을 모았습니다.",
        pickTip: "DSH 창 내부 표시 방식인지 OS 오버레이 방식인지, macOS/Windows 호환 여부를 먼저 확인하세요.",
      },
    },
  },
  {
    slug: "browser-automation",
    group: "workflow",
    category: "tools",
    relatedTags: ["browser", "gui-automation", "chrome"],
    match: guideMatcher("browser-automation"),
    copy: {
      zh: {
        title: "2026 DeepSeek Harness (DSH) 浏览器自动化与网页抓取插件推荐",
        shortTitle: "浏览器自动化与 GUI 控制",
        description: "精选支持 Playwright、Chrome 扩展、网页元素拾取与视觉 GUI 自动化的 DeepSeek Harness 插件。",
        intro: "给 DeepSeek Harness 装上“眼睛和手”：通过浏览器自动化与 GUI 控制插件，实现端到端网页测试、表单填报、截图检查与页面调试。",
        pickTip: "选型建议：做前端 E2E 验证优先选 Playwright/Chrome DevTools 协议插件；需要复用已登录浏览器会话可选 Chrome 扩展桥接型。",
      },
      en: {
        title: "Best DeepSeek Harness Browser & GUI Automation Plugins (2026)",
        shortTitle: "Browser & GUI Automation",
        description: "Top Playwright, Chrome bridge, visual inspection, and GUI automation plugins for DeepSeek Harness.",
        intro: "Give DeepSeek Harness eyes and hands on the web—automate E2E UI verification, DOM inspection, screenshots, and browser workflows directly from your agent.",
        pickTip: "Use Playwright/CDP-based plugins for repeatable automated testing, or Chrome extension bridges when reusing authenticated sessions.",
      },
      ja: {
        title: "2026年 DeepSeek Harness ブラウザ自動化・GUI 操作プラグイン厳選",
        shortTitle: "ブラウザ自動化・GUI 操作",
        description: "Playwright・Chrome 連携・画面検証・GUI 自動化に対応する人気 DSH プラグインを比較。",
        intro: "DSH からブラウザ操作・E2E 検証・スクリーンショット確認を自動化できる人気プラグインを厳選しました。",
        pickTip: "再現性の高いテストには Playwright/CDP 型、ログイン済み環境を活かすなら Chrome 拡張ブリッジ型が便利です。",
      },
      ko: {
        title: "2026년 DeepSeek Harness 브라우저 자동화·GUI 제어 플러그인 추천",
        shortTitle: "브라우저 자동화 및 GUI 제어",
        description: "Playwright, Chrome 연동, 화면 검증, GUI 자동화를 지원하는 인기 DSH 플러그인을 비교합니다.",
        intro: "웹 E2E 테스트, DOM 검사, 스크린샷 검증 등 브라우저 작업을 에이전트에 맡길 수 있는 상위 플러그인입니다.",
        pickTip: "자동화 테스트에는 Playwright/CDP 기반을, 기존 로그인 세션 활용에는 Chrome 확장 브리지 방식을 추천합니다.",
      },
    },
  },
  {
    slug: "voice-tts",
    group: "workflow",
    category: "fun",
    relatedTags: ["speech-to-text", "gpt-sovits", "voice"],
    match: guideMatcher("voice-tts"),
    copy: {
      zh: {
        title: "2026 DeepSeek Harness (DSH) 语音对话、TTS 朗读与 STT 听写插件",
        shortTitle: "语音交互与 TTS / STT",
        description: "精选支持语音输入（STT）、任务播报与角色配音（TTS / GPT-SoVITS）的 DeepSeek Harness 语音插件。",
        intro: "通过语音与 TTS/STT 插件，你可以动口不动手地给 DSH 下达指令，或在长任务完成、需要确认时获得清晰的语音提醒。",
        pickTip: "选型建议：追求低延迟与零成本可选系统原生/本地离线模型（如 Whisper/Edge TTS）；需要高拟真音色可看 GPT-SoVITS 等扩展。",
      },
      en: {
        title: "Best DeepSeek Harness Voice, TTS & Speech-to-Text Plugins (2026)",
        shortTitle: "Voice, TTS & Speech-to-Text",
        description: "Add hands-free speech input, task completion alerts, and expressive TTS voice output to DeepSeek Harness.",
        intro: "Talk to DeepSeek Harness or get spoken notifications when long builds and agent runs finish using top STT and TTS community plugins.",
        pickTip: "Pick local Whisper/native TTS plugins for privacy and zero API cost, or neural voice engines for richer narration.",
      },
      ja: {
        title: "2026年 DeepSeek Harness 音声入力・TTS 読み上げプラグイン厳選",
        shortTitle: "音声入力・TTS 読み上げ",
        description: "音声認識（STT）・完了通知読み上げ・キャラクターボイス（TTS）対応の DSH プラグインを比較。",
        intro: "ハンズフリーでの音声指示やタスク完了時の音声通知を実現する、人気の STT/TTS プラグインをまとめました。",
        pickTip: "低遅延・無料重視ならローカル音声エンジン、自然な抑揚重視ならニューラル TTS 連携がおすすめです。",
      },
      ko: {
        title: "2026년 DeepSeek Harness 음성 입력(STT)·TTS 낭독 플러그인 추천",
        shortTitle: "음성 입력 및 TTS",
        description: "음성 명령(STT), 작업 완료 알림, 고품질 TTS 출력을 지원하는 DeepSeek Harness 음성 플러그인 모음.",
        intro: "손을 쓰지 않고 음성으로 지시하거나 긴 작업 완료 시 음성 알림을 받을 수 있는 인기 STT/TTS 플러그인입니다.",
        pickTip: "비용 부담과 지연 시간을 줄이려면 로컬/네이티브 엔진을, 자연스러운 음색에는 뉴럴 TTS 플러그인을 선택하세요.",
      },
    },
  },
  {
    slug: "local-llm-ollama",
    group: "workflow",
    category: "tools",
    relatedTags: ["ollama", "local-llm", "llama-cpp"],
    match: guideMatcher("local-llm-ollama"),
    copy: {
      zh: {
        title: "2026 DeepSeek Harness (DSH) 接入本地模型：Ollama、llama.cpp 与 LM Studio 插件推荐",
        shortTitle: "本地模型（Ollama / llama.cpp）",
        description: "让 DeepSeek Harness 使用本机大模型：对比 Ollama、llama.cpp、LM Studio、MLX 接入插件，以及适合小模型的精简与压缩工具。",
        intro: "本榜收录两类插件：一类把 Ollama、llama.cpp、LM Studio、vLLM 或 MLX 上的模型接入 DSH，另一类为本地小模型做上下文精简与超时优化。适合代码不能出内网、希望离线使用或想节省 API 费用的场景。",
        pickTip: "选型建议：已经装好 Ollama 或 LM Studio，选对应的接入插件；从零开始，选能推荐模型并一键下载启动的插件；Apple 芯片可以看 MLX 方案。注意 Ollama Cloud 类插件使用的是云端模型。",
      },
      en: {
        title: "Run Local LLMs in DeepSeek Harness (DSH): Best Ollama, llama.cpp & LM Studio Plugins (2026)",
        shortTitle: "Local LLMs (Ollama, llama.cpp)",
        description: "Use local models in DeepSeek Harness. Compare plugins for Ollama, llama.cpp, LM Studio, and MLX, plus tools that trim context for small models.",
        intro: "Two kinds of plugins are covered here: those that connect models on Ollama, llama.cpp, LM Studio, vLLM, or MLX to DSH, and those that trim context or fix timeouts so small local models work better. They suit private code, offline work, and lower API bills.",
        pickTip: "If you already run Ollama or LM Studio, pick the matching provider plugin. If you are starting from scratch, choose one that recommends, downloads, and starts a model for you. On Apple silicon, look at MLX. Note that Ollama Cloud plugins use hosted models, not local ones.",
      },
      ja: {
        title: "2026年 DeepSeek Harness (DSH) でローカル LLM を使う：Ollama・llama.cpp・LM Studio プラグイン",
        shortTitle: "ローカル LLM（Ollama / llama.cpp）",
        description: "DeepSeek Harness でローカルモデルを利用。Ollama、llama.cpp、LM Studio、MLX の連携プラグインと、小型モデル向けのコンテキスト軽量化ツールを比較。",
        intro: "Ollama、llama.cpp、LM Studio、vLLM、MLX のモデルを DSH に接続するプラグインと、小型モデル向けにコンテキスト削減やタイムアウト対策を行うプラグインを集めました。社外に出せないコード、オフライン作業、API 費用の節約に向いています。",
        pickTip: "Ollama や LM Studio を導入済みなら対応する連携プラグインを、これから始めるならモデルの推薦・ダウンロード・起動まで行えるものを選びましょう。Apple シリコンなら MLX 系も候補です。Ollama Cloud 系はローカルではなくクラウドのモデルを使います。",
      },
      ko: {
        title: "2026년 DeepSeek Harness (DSH)에서 로컬 LLM 사용하기: Ollama·llama.cpp·LM Studio 플러그인",
        shortTitle: "로컬 LLM (Ollama / llama.cpp)",
        description: "DeepSeek Harness에서 로컬 모델을 사용하세요. Ollama, llama.cpp, LM Studio, MLX 연동 플러그인과 소형 모델용 컨텍스트 경량화 도구를 비교합니다.",
        intro: "Ollama, llama.cpp, LM Studio, vLLM, MLX의 모델을 DSH에 연결하는 플러그인과, 소형 로컬 모델이 잘 동작하도록 컨텍스트를 줄이거나 타임아웃을 조정하는 플러그인을 모았습니다. 외부로 내보낼 수 없는 코드, 오프라인 작업, API 비용 절감에 적합합니다.",
        pickTip: "이미 Ollama나 LM Studio를 쓰고 있다면 해당 연동 플러그인을, 처음 시작한다면 모델 추천·다운로드·실행까지 해 주는 플러그인을 고르세요. Apple 실리콘이라면 MLX도 살펴보세요. Ollama Cloud 플러그인은 로컬이 아닌 클라우드 모델을 사용합니다.",
      },
    },
  },
  {
    slug: "security-guardrails",
    group: "workflow",
    category: "agent",
    relatedTags: ["ai-security", "agent-security", "guardrails", "privacy"],
    match: guideMatcher("security-guardrails"),
    copy: {
      zh: {
        title: "2026 DeepSeek Harness (DSH) 安全护栏、权限审计与隐私保护插件",
        shortTitle: "安全护栏与权限审计",
        description: "防止高危命令误执行与敏感信息泄露：精选 DSH 安全护栏（Guardrails）、命令拦截与隐私脱敏插件。",
        intro: "赋予 Agent 终端与文件读写权限后，安全护栏是生产级使用的底线。本榜收录高星命令审计、敏感密钥脱敏与风险拦截插件。",
        pickTip: "选型建议：重点检查是否支持拦截 `rm -rf`、强制推送、密钥外泄等高危动作，并保留完整审计日志。",
      },
      en: {
        title: "Best DeepSeek Harness Security, Guardrails & Privacy Plugins (2026)",
        shortTitle: "Security & Guardrails",
        description: "Protect your machine and secrets with top command guardrails, safety nets, audit logs, and privacy plugins for DeepSeek Harness.",
        intro: "When agents hold shell and file access, guardrails matter. Discover the top DSH plugins for destructive-command blocking, secret redaction, and security auditing.",
        pickTip: "Look for deterministic pre-execution hooks that block risky shell commands and redact credentials before they leave your machine.",
      },
      ja: {
        title: "2026年 DeepSeek Harness セキュリティ・ガードレール・プライバシー保護プラグイン",
        shortTitle: "セキュリティ・ガードレール",
        description: "危険コマンドのブロックや機密情報保護を実現する DSH セキュリティ・監査プラグイン厳選。",
        intro: "エージェントにシェル実行権限を与える実務環境で必須となる、破壊的コマンド防止・秘匿情報マスク・監査ログ系プラグインをまとめました。",
        pickTip: "実行前フックで危険コマンドや API キー流出を確実に遮断できる設計かどうかを重視してください。",
      },
      ko: {
        title: "2026년 DeepSeek Harness 보안·가드레일·프라이버시 플러그인 추천",
        shortTitle: "보안 및 가드레일",
        description: "위험한 명령 실행 차단과 민감 정보 유출 방지를 위한 DSH 보안 가드레일·감사 플러그인 모음.",
        intro: "에이전트에 셸·파일 권한을 부여하는 실무 환경에서 안전한 운영을 돕는 명령 차단, 시크릿 마스킹, 감사 로그 플러그인입니다.",
        pickTip: "위험 명령과 API 키 유출을 실행 직전에 결정론적으로 차단하는 훅 기반 가드레일을 우선 선택하세요.",
      },
    },
  },
  {
    slug: "agent-skills",
    group: "workflow",
    category: "resource",
    relatedTags: ["agent-skills", "skills", "prompt-management"],
    match: (p) => p.tags.includes("agent-skills") || p.tags.includes("skills") || p.tags.includes("prompt-management"),
    copy: {
      zh: {
        title: "2026 DeepSeek Harness (DSH) Skills 技能包与提示词管理插件",
        shortTitle: "Skills 技能包与提示词管理",
        description: "精选 DSH Agent Skills 市场、技能分发器与提示词模板管理插件，一键复用成熟工程 SOP。",
        intro: "把团队最佳实践沉淀为可复用的 Skills 与 Prompt 模板，能让 DeepSeek Harness 在代码审查、写文档、发版本等重复流程中发挥稳定水准。",
        pickTip: "选型建议：优先选择支持按项目自动加载、版本管理与跨工具（DSH / Claude Code / Codex）共享格式的 Skills 管理器。",
      },
      en: {
        title: "Best DeepSeek Harness Agent Skills & Prompt Management Plugins (2026)",
        shortTitle: "Agent Skills & Prompts",
        description: "Organize, share, and trigger reusable agent skills and prompt templates in DeepSeek Harness.",
        intro: "Reusable skills and prompt packs turn ad-hoc prompting into repeatable engineering SOPs for code review, testing, documentation, and releases.",
        pickTip: "Choose skill loaders that support per-repo scoping and standard Markdown skill manifests.",
      },
      ja: {
        title: "2026年 DeepSeek Harness スキル管理・プロンプト集プラグイン厳選",
        shortTitle: "Agent Skills・プロンプト管理",
        description: "再利用可能なスキルパックやプロンプトテンプレートを管理する人気 DSH プラグイン比較。",
        intro: "コードレビューやテスト手順をスキルとして資産化することで、DSH の出力品質をチーム全体で安定させられます。",
        pickTip: "リポジトリ単位での自動読み込みや標準 Markdown スキル形式に対応したマネージャーが扱いやすいです。",
      },
      ko: {
        title: "2026년 DeepSeek Harness 에이전트 스킬·프롬프트 관리 플러그인 추천",
        shortTitle: "에이전트 스킬 및 프롬프트",
        description: "재사용 가능한 에이전트 스킬과 프롬프트 템플릿을 체계적으로 관리하는 DSH 플러그인 베스트.",
        intro: "코드 리뷰·테스트·배포 절차를 스킬과 프롬프트 템플릿으로 표준화해 DSH 결과 품질을 일관되게 유지할 수 있습니다.",
        pickTip: "저장소별 자동 로딩과 표준 Markdown 스킬 형식을 지원하는 관리자를 추천합니다.",
      },
    },
  },
  {
    slug: "markdown-notes",
    group: "workflow",
    category: "memory",
    relatedTags: ["markdown", "knowledge", "rag"],
    match: guideMatcher("markdown-notes"),
    copy: {
      zh: {
        title: "2026 DeepSeek Harness 知识库、Markdown 与笔记（Obsidian/Notion）插件",
        shortTitle: "Markdown、知识库与笔记联动",
        description: "精选打通 Markdown 文档、Obsidian、Notion 与个人知识库检索（RAG）的 DeepSeek Harness 插件。",
        intro: "如果你把 DSH 用于技术写作、文献阅读或个人知识管理，这些 Markdown、Obsidian/Notion 同步与知识库检索插件能帮你把零散资料变成可问答资产。",
        pickTip: "选型建议：纯本地 Markdown/Obsidian 用户优先选双向链接与增量索引插件；团队文档协作可选 Notion/飞书文档桥接。",
      },
      en: {
        title: "Best DeepSeek Harness Markdown, Knowledge Base & Notes Plugins (2026)",
        shortTitle: "Markdown & Knowledge Bases",
        description: "Connect DeepSeek Harness to Markdown vaults, Obsidian, Notion, and personal RAG knowledge bases.",
        intro: "Turn Markdown notes, research PDFs, Obsidian vaults, and Notion workspaces into queryable context inside DeepSeek Harness.",
        pickTip: "Prefer incremental local indexers for large Markdown vaults so search stays instant without re-embedding everything.",
      },
      ja: {
        title: "2026年 DeepSeek Harness Markdown・ナレッジベース・ノート連携プラグイン",
        shortTitle: "Markdown・ナレッジ連携",
        description: "Obsidian・Notion・Markdown 知識ベースと RAG 検索をつなぐ人気 DSH プラグイン厳選。",
        intro: "技術ドキュメントや Obsidian/Notion のノートを DSH から直接検索・要約・編集できるナレッジ系プラグインを集めました。",
        pickTip: "大規模な Markdown 保管庫には差分インデックス対応のローカル検索プラグインが快適です。",
      },
      ko: {
        title: "2026년 DeepSeek Harness Markdown·지식베이스·노트 연동 플러그인 추천",
        shortTitle: "Markdown 및 지식베이스",
        description: "Markdown 보관소, Obsidian, Notion, 개인 RAG 지식베이스를 연결하는 DSH 플러그인 베스트.",
        intro: "기술 문서와 Obsidian/Notion 노트를 DSH에서 바로 검색하고 활용할 수 있게 해주는 지식 관리 플러그인 모음입니다.",
        pickTip: "대규모 Markdown 폴더에는 증분 색인을 지원하는 로컬 검색 플러그인이 빠르고 안정적입니다.",
      },
    },
  },
  {
    slug: "most-downloaded",
    group: "ranking",
    relatedTags: ["cordis", "mcp", "ai-agent"],
    sortBy: "downloads",
    match: (p) => (p.downloads?.total ?? 0) >= 100,
    copy: {
      zh: {
        title: "2026 DeepSeek Harness (DSH) 全网下载量 Top 排行榜",
        shortTitle: "全网下载量 Top 榜",
        description: "基于 npm 官方、国内镜像与 GitHub Release 联合实测的 DeepSeek Harness 插件累计下载量实时排行榜。",
        intro: "Star 反映收藏热度，下载量反映真实装机量。dshfind 每日联合探测 npm、npmmirror 与 GitHub Release 数据，为你呈现 DSH 生态真正被高频安装使用的 Top 插件。",
        pickTip: "榜单按累计实测下载量降序排列；点击任意插件即可查看 npm / 镜像 / Release 细分下载构成与验证安装命令。",
      },
      en: {
        title: "Most Downloaded DeepSeek Harness (DSH) Plugins (2026 Leaderboard)",
        shortTitle: "Most Downloaded",
        description: "Live leaderboard of the most installed DeepSeek Harness plugins across npm, npmmirror, and GitHub Releases.",
        intro: "Stars measure interest; downloads measure real-world adoption. dshfind probes npm, mirror registries, and GitHub Releases daily to rank the most installed DSH plugins.",
        pickTip: "Sorted by verified cumulative downloads—open any plugin page for the exact channel breakdown and install command.",
      },
      ja: {
        title: "2026年 DeepSeek Harness (DSH) ダウンロード数ランキング Top",
        shortTitle: "ダウンロード数ランキング",
        description: "npm・ミラー・GitHub Release の実測ダウンロード数に基づく DeepSeek Harness 人気プラグインランキング。",
        intro: "スター数が注目度なら、ダウンロード数は実際の導入実績です。dshfind が毎日集計する実測ダウンロード数上位のプラグインを一覧できます。",
        pickTip: "累計ダウンロード数降順で掲載しています。詳細ページでチャネル別内訳とインストールコマンドを確認できます。",
      },
      ko: {
        title: "2026년 DeepSeek Harness (DSH) 최다 다운로드 플러그인 순위",
        shortTitle: "최다 다운로드 순위",
        description: "npm, 미러, GitHub Release 실측치를 합산한 DeepSeek Harness 플러그인 누적 다운로드 리더보드.",
        intro: "스타가 관심도를 보여준다면 다운로드는 실제 사용량을 증명합니다. dshfind가 매일 측정하는 누적 다운로드 상위 DSH 플러그인을 확인하세요.",
        pickTip: "누적 다운로드 내림차순으로 정렬되며, 각 상세 페이지에서 채널별 세부 수치와 설치 명령을 확인할 수 있습니다.",
      },
    },
  },
  {
    slug: "trending-weekly",
    group: "ranking",
    relatedTags: ["ai-agent", "mcp", "cordis"],
    sortBy: "growth",
    match: (p) => p.starGrowth >= 5,
    copy: {
      zh: {
        title: "2026 本周飙升最快的 DeepSeek Harness (DSH) 黑马插件榜",
        shortTitle: "本周飙升黑马榜",
        description: "根据近 7 天 GitHub Star 净增量实时发现 DeepSeek Harness 生态本周最火的新锐与飙升插件。",
        intro: "想第一时间跟进 DSH 生态最新爆发的好工具？本榜按近 7 天 Star 净增量严格排序，每日随快照自动刷新。",
        pickTip: "选型建议：黑马新插件迭代快，建议结合详情页的 dshfind 工程评分与近期提交记录判断是否适合立刻上生产。",
      },
      en: {
        title: "Trending DeepSeek Harness (DSH) Plugins This Week (2026)",
        shortTitle: "Trending This Week",
        description: "Fastest-growing DeepSeek Harness plugins ranked by 7-day GitHub star growth, updated daily on dshfind.",
        intro: "Spot breakout tools early: this leaderboard ranks DeepSeek Harness repositories by net GitHub star growth over the past 7 days.",
        pickTip: "Fast-rising repos move quickly—check each plugin's dshfind engineering score and installability badge before adopting in critical workflows.",
      },
      ja: {
        title: "2026年 今週急上昇の DeepSeek Harness (DSH) トレンドプラグイン",
        shortTitle: "今週の急上昇トレンド",
        description: "直近7日間の GitHub スター純増数で並べた DeepSeek Harness 注目トレンドプラグインランキング。",
        intro: "今まさにコミュニティで話題の DSH プラグインを直近 7 日間のスター増加数ベースで毎日更新しています。",
        pickTip: "勢いのある新規プラグインは仕様変更も速いため、詳細ページの品質スコアとインストール検証結果も併せて確認してください。",
      },
      ko: {
        title: "2026년 이번 주 급상승 DeepSeek Harness (DSH) 트렌딩 플러그인",
        shortTitle: "이번 주 급상승 트렌드",
        description: "최근 7일간 GitHub 스타 순증 기준으로 매일 업데이트되는 DeepSeek Harness 급상승 플러그인 순위.",
        intro: "DSH 생태계에서 지금 가장 빠르게 주목받는 신흥·급상승 플러그인을 최근 7일 스타 증가량 순으로 확인하세요.",
        pickTip: "빠르게 성장하는 저장소는 변화가 잦으므로 상세 페이지의 엔지니어링 점수와 설치 가능 여부를 함께 확인하는 것이 좋습니다.",
      },
    },
  },
  {
    slug: "top-scored",
    group: "ranking",
    relatedTags: ["cordis", "typescript", "developer-tools"],
    sortBy: "score",
    match: (p) => (p.score ?? 0) >= 70,
    copy: {
      zh: {
        title: "2026 dshfind S/A 级高分认证 DeepSeek Harness 插件榜",
        shortTitle: "S/A 级高分认证榜",
        description: "按 dshfind 综合质量评分（活跃度、Star、工程规范、维护者与 AI 评审）甄选的 S/A 级高质量 DSH 插件。",
        intro: "GitHub 高星不等于工程规范。dshfind 从活跃度（45）、关注度（30）、工程规范（25）、维护者（20）与 AI 代码评审综合打分，本榜仅收录 70 分以上的 A/S 级精品插件。",
        pickTip: "适合直接用于日常高频与团队环境——每一款都经过多维度质量核验，点进详情页可看完整拆解与评审评语。",
      },
      en: {
        title: "Highest-Rated S & A Grade DeepSeek Harness Plugins (2026)",
        shortTitle: "Top S/A Quality Rated",
        description: "DeepSeek Harness plugins scoring 70+ (S and A grade) on dshfind's multi-dimensional engineering, activity, and maintainer benchmark.",
        intro: "High stars alone do not guarantee solid engineering. This leaderboard lists DSH plugins rated 70+ (A and S grade) on dshfind's activity, engineering, and maintainer quality score.",
        pickTip: "Ideal starting point for production workflows—every plugin detail page exposes its full score breakdown and AI engineering notes.",
      },
      ja: {
        title: "2026年 dshfind S/A ランク高評価 DeepSeek Harness プラグイン一覧",
        shortTitle: "S/A ランク高品質認定",
        description: "活動度・スター・エンジニアリング品質・メンテナー評価で 70 点以上（S/A ランク）を獲得した DSH プラグイン厳選。",
        intro: "スター数だけでなく実装品質と継続メンテを重視する開発者向けに、dshfind 総合スコア 70 点以上の S/A ランクプラグインをまとめました。",
        pickTip: "実務導入の第一候補として最適です。各詳細ページでスコア内訳と AI レビューコメントを確認できます。",
      },
      ko: {
        title: "2026년 dshfind S/A 등급 최고 품질 DeepSeek Harness 플러그인",
        shortTitle: "S/A 등급 품질 인증",
        description: "활동성, 스타, 엔지니어링 완성도, 유지보수자 평가로 70점 이상(S/A 등급)을 받은 DSH 플러그인 모음.",
        intro: "단순 스타 수보다 코드 완성도와 유지보수 안정성을 중시하는 분들을 위해 dshfind 종합 품질 점수 70점 이상 플러그인만 모았습니다.",
        pickTip: "실무 도입 시 가장 안전한 출발점이며, 각 상세 페이지에서 세부 점수 항목과 AI 엔지니어링 리뷰를 확인할 수 있습니다.",
      },
    },
  },
  {
    slug: "official-featured",
    group: "ranking",
    relatedTags: ["cordis", "dsh-bundle", "dsh-plugin-desktop"],
    match: (p) => p.isOfficial || p.isFeatured,
    copy: {
      zh: {
        title: "2026 官方与 dshfind 编辑精选 DeepSeek Harness 插件合集",
        shortTitle: "官方与编辑精选",
        description: "新手装机闭眼抄作业：汇总 DeepSeek Harness 官方仓库与 dshfind 编辑人工核验精选的必装插件。",
        intro: "面对近 4 万个插件不知道从哪装起？这里汇总了官方核心插件以及 dshfind 编辑团队逐一体验、核对安装方式后的精选合集。",
        pickTip: "推荐新手按「客户端/UI → 记忆 → MCP 工具 → 渠道/皮肤」的顺序逐个按需启用，保持工作区干净高效。",
      },
      en: {
        title: "Official & Editor's Pick DeepSeek Harness Plugins (2026)",
        shortTitle: "Official & Editor Picks",
        description: "Start here: official DeepSeek Harness plugins and hand-verified Editor's Picks curated by the dshfind team.",
        intro: "Overwhelmed by nearly 40,000 plugins? This curated list brings together official DSH repositories and hand-picked community standouts verified by dshfind editors.",
        pickTip: "New users get the fastest payoff by picking one UI enhancer, one memory plugin, and one MCP/tool integration from this list.",
      },
      ja: {
        title: "2026年 公式・編集部厳選 DeepSeek Harness プラグインまとめ",
        shortTitle: "公式・編集部ピックアップ",
        description: "最初に導入すべき定番：DSH 公式リポジトリと dshfind 編集部が動作・価値を厳選した注目プラグイン一覧。",
        intro: "約 4 万件のプラグインから迷わず選べるよう、公式プロジェクトと dshfind 編集部が厳選した定番プラグインをまとめました。",
        pickTip: "初めての方は「UI 強化・メモリ・MCP ツール」の 3 分野から 1 つずつ導入するのがおすすめです。",
      },
      ko: {
        title: "2026년 공식 및 에디터 추천 DeepSeek Harness 플러그인 컬렉션",
        shortTitle: "공식 및 에디터 추천",
        description: "입문자를 위한 필독 리스트: 공식 DSH 저장소와 dshfind 에디터가 직접 선별한 핵심 플러그인 모음.",
        intro: "4만 개 가까운 플러그인 중 무엇부터 설치할지 고민된다면 공식 플러그인과 에디터 추천 목록으로 시작해 보세요.",
        pickTip: "UI 확장, 메모리, MCP 도구 분야에서 각각 하나씩 골라 설치하면 가장 빠르게 효과를 체감할 수 있습니다.",
      },
    },
  },
  {
    slug: "typescript-plugins",
    group: "stack",
    relatedTags: ["typescript", "cordis", "cordis-plugin"],
    match: (p) => p.language === "TypeScript" && p.stars >= 5,
    copy: {
      zh: {
        title: "2026 优质 TypeScript DeepSeek Harness (DSH) 插件精选",
        shortTitle: "TypeScript 精选插件",
        description: "精选 TypeScript 编写的原生高星 DeepSeek Harness 插件，类型安全、天然契合 Cordis 插件 API，极佳的源码学习范本。",
        intro: "TypeScript 是 DeepSeek Harness 与 Cordis 架构的一等公民语言。本榜汇集高星 TypeScript 插件，既是开箱即用的工具，也是学习插件开发的优质源码参考。",
        pickTip: "想学如何写规范的 DSH 插件，可直接挑评分最高的 TypeScript 仓库配合 dshfind《插件开发实战》课程对照阅读。",
      },
      en: {
        title: "Best TypeScript DeepSeek Harness (DSH) Plugins (2026)",
        shortTitle: "TypeScript Plugins",
        description: "Top TypeScript-native DeepSeek Harness plugins—type-safe Cordis integrations and reference implementations.",
        intro: "TypeScript is the first-class language of DeepSeek Harness and Cordis. Explore top-starred TypeScript plugins both for daily use and as clean architectural references.",
        pickTip: "Plugin authors can study the highest-scored TypeScript repositories here alongside dshfind's Cordis lessons.",
      },
      ja: {
        title: "2026年おすすめ TypeScript 製 DeepSeek Harness プラグイン",
        shortTitle: "TypeScript 製プラグイン",
        description: "Cordis API と親和性の高い型安全な TypeScript 製 DSH プラグインをスター・スコア順で厳選。",
        intro: "TypeScript は DSH と Cordis の第一級言語です。実用性だけでなく、プラグイン実装のお手本としても価値の高いリポジトリを集めました。",
        pickTip: "自作プラグインの参考にするなら、品質スコアの高い TypeScript プロジェクトから読むのが近道です。",
      },
      ko: {
        title: "2026년 추천 TypeScript 기반 DeepSeek Harness 플러그인",
        shortTitle: "TypeScript 플러그인",
        description: "Cordis API와 가장 잘 맞는 타입 안전 TypeScript 기반 DSH 플러그인 상위 목록.",
        intro: "TypeScript는 DSH와 Cordis의 핵심 개발 언어입니다. 실사용은 물론 플러그인 아키텍처 레퍼런스로도 훌륭한 프로젝트를 모았습니다.",
        pickTip: "플러그인 개발을 배우고 있다면 품질 점수가 높은 TypeScript 저장소를 Cordis 강의와 함께 참고해 보세요.",
      },
    },
  },
  {
    slug: "python-plugins",
    group: "stack",
    relatedTags: ["python", "mcp", "llm"],
    match: (p) => p.language === "Python" && p.stars >= 3,
    copy: {
      zh: {
        title: "2026 优质 Python DeepSeek Harness (DSH) 插件与 AI 工具精选",
        shortTitle: "Python 精选插件",
        description: "精选 Python 编写的 DeepSeek Harness 插件，覆盖 AI 数据处理、RAG、红队评测、科研与 MCP 服务。",
        intro: "Python 生态在机器学习、数据处理、科研自动化与 MCP 服务端具有天然优势。本榜筛选高星 Python 编写的 DSH 插件与配套服务。",
        pickTip: "选型建议：安装 Python 类插件前注意核对 Python 版本与虚拟环境（uv / pip / conda）依赖要求。",
      },
      en: {
        title: "Best Python DeepSeek Harness (DSH) Plugins (2026)",
        shortTitle: "Python Plugins",
        description: "Top Python-powered DeepSeek Harness plugins for AI workflows, RAG, research automation, and MCP servers.",
        intro: "Python shines in ML tooling, RAG pipelines, scientific workflows, and MCP servers. Browse the highest-starred Python plugins in the DSH ecosystem.",
        pickTip: "Verify Python runtime and environment requirements (uv, pip, or venv) on each repository before installing.",
      },
      ja: {
        title: "2026年おすすめ Python 製 DeepSeek Harness プラグイン",
        shortTitle: "Python 製プラグイン",
        description: "AI 処理・RAG・研究支援・MCP サーバーに強い Python 製 DSH プラグインを厳選。",
        intro: "データ処理や ML・研究自動化に強みを持つ Python 製の人気 DSH プラグイン・MCP 連携ツールをまとめました。",
        pickTip: "導入前に Python バージョンや uv/pip 依存環境を各リポジトリで確認してください。",
      },
      ko: {
        title: "2026년 추천 Python 기반 DeepSeek Harness 플러그인",
        shortTitle: "Python 플러그인",
        description: "AI 워크플로, RAG, 연구 자동화, MCP 서버에 강점을 가진 Python 기반 DSH 플러그인 베스트.",
        intro: "머신러닝·데이터 파이프라인·MCP 서버 분야에 강한 Python 기반 인기 DSH 플러그인을 엄선했습니다.",
        pickTip: "설치 전 각 저장소의 Python 버전 및 uv/pip 가상환경 요구 사항을 확인하세요.",
      },
    },
  },
  {
    slug: "rust-go-plugins",
    group: "stack",
    relatedTags: ["cli", "developer-tools", "performance"],
    match: (p) => (p.language === "Rust" || p.language === "Go") && p.stars >= 2,
    copy: {
      zh: {
        title: "2026 高性能 Rust & Go DeepSeek Harness (DSH) 插件与客户端精选",
        shortTitle: "Rust / Go 高性能插件",
        description: "追求极致启动速度与低内存占用？精选 Rust 与 Go 编写的高性能 DeepSeek Harness 插件、CLI 与桌面端。",
        intro: "Rust 和 Go 编写的 DSH 插件与桌面/CLI 客户端通常以单二进制分发、零运行时依赖、极低内存占用和毫秒级响应著称。",
        pickTip: "选型建议：优先挑带预编译 GitHub Release 二进制包的仓库，省去本地编译环境配置的麻烦。",
      },
      en: {
        title: "Best High-Performance Rust & Go DeepSeek Harness Plugins (2026)",
        shortTitle: "Rust & Go Plugins",
        description: "Fast, low-memory Rust and Go plugins, CLIs, and native desktop clients for DeepSeek Harness.",
        intro: "Rust and Go projects in the DSH ecosystem deliver single-binary distribution, tiny memory footprints, and blazing-fast CLI and desktop performance.",
        pickTip: "Prefer repos shipping prebuilt GitHub Release binaries for your OS/architecture for instant installation.",
      },
      ja: {
        title: "2026年 高速・軽量な Rust / Go 製 DeepSeek Harness プラグイン厳選",
        shortTitle: "Rust / Go 製プラグイン",
        description: "低メモリ・高速起動が魅力の Rust / Go 製 DSH プラグイン・CLI・ネイティブクライアントまとめ。",
        intro: "単一バイナリ配布と圧倒的な動作速度を誇る Rust / Go 製の注目 DSH プラグイン・デスクトップツールを集めました。",
        pickTip: "ローカルビルド不要な GitHub Release ビルド済みバイナリ配布リポジトリを選ぶとスムーズです。",
      },
      ko: {
        title: "2026년 고성능 Rust & Go 기반 DeepSeek Harness 플러그인 추천",
        shortTitle: "Rust / Go 고성능 플러그인",
        description: "빠른 실행 속도와 낮은 메모리 사용량을 자랑하는 Rust·Go 기반 DSH 플러그인과 CLI·클라이언트 모음.",
        intro: "단일 바이너리 배포와 압도적인 속도를 제공하는 Rust·Go 기반 DSH 생태계 핵심 플러그인 및 클라이언트를 모았습니다.",
        pickTip: "OS별 사전 빌드된 GitHub Release 바이너리를 제공하는 저장소를 선택하면 설치가 간편합니다.",
      },
    },
  },
  {
    slug: "awesome-dsh-plugins",
    group: "ranking",
    relatedTags: ["awesome", "plugin-market", "ai-agent", "mcp"],
    relatedDocs: [["guide", "getting-started"]],
    match: guideMatcher("awesome-dsh-plugins"),
    copy: {
      zh: {
        title: "Awesome DSH Plugins (2026)：最全 DeepSeek Harness 必装热门插件总榜",
        shortTitle: "Awesome DSH 必装总榜",
        description: "寻找 awesome-dsh-plugin？汇总 2026 年最全 DeepSeek Harness (DSH) 必装插件清单，覆盖免费模型、记忆增强、语音 TTS、皮肤与桌面端，附一键安装命令与评分。",
        intro: "本页是每日自动同步的 Awesome DSH Plugins 动态总榜：聚合全网 Star 最高、社区实测口碑最好的 DeepSeek Harness 插件与生态合集，直接提供安装命令、质量评分与同类横向对比。",
        pickTip: "新手装机路线：先装免费模型或官方客户端底座，再按需补齐长期记忆（Memory）、MCP 工具桥接和桌面皮肤/语音插件。",
      },
      en: {
        title: "Awesome DSH Plugins (2026): Curated Best DeepSeek Harness Plugin Directory",
        shortTitle: "Awesome DSH Plugins",
        description: "Looking for awesome-dsh-plugin? Explore the live 2026 curated list of top DeepSeek Harness plugins across free models, memory, TTS, skins, and clients with scores and install commands.",
        intro: "A live, daily-synced Awesome DSH Plugins index ranking the highest-starred, most trusted DeepSeek Harness plugins, clients, and curated resource lists with deterministic quality scores and one-click install commands.",
        pickTip: "Start with a reliable client or free-model provider, then layer on persistent memory, MCP tool bridges, and UI/voice plugins.",
      },
      ja: {
        title: "Awesome DSH Plugins (2026)：DeepSeek Harness 定番おすすめプラグイン総まとめ",
        shortTitle: "Awesome DSH 定番総覧",
        description: "awesome-dsh-plugin を探している方向け。無料モデル・記憶・音声 TTS・スキン・クライアントまで人気 DSH プラグインを毎日自動更新でランキング。",
        intro: "DeepSeek Harness (DSH) エコシステムで特に人気の高い定番プラグイン・クライアント・リソース集を厳選した総合ランキングです。",
        pickTip: "まずはモデル連携やクライアントを導入し、用途に合わせて記憶（Memory）・MCP・音声・スキンを追加するのがおすすめです。",
      },
      ko: {
        title: "Awesome DSH Plugins (2026): DeepSeek Harness 필수 인기 플러그인 총정리",
        shortTitle: "Awesome DSH 필수 총정리",
        description: "awesome-dsh-plugin을 찾고 계신가요? 무료 모델, 장기 기억, 음성 TTS, 스킨, 데스크톱 클라이언트까지 인기 DSH 플러그인을 매일 업데이트합니다.",
        intro: "DeepSeek Harness 생태계에서 가장 많이 쓰이고 평점이 높은 필수 플러그인과 리소스 모음을 한눈에 정리한 종합 랭킹입니다.",
        pickTip: "모델 연동 및 클라이언트 플러그인을 먼저 설치한 뒤 기억(Memory), MCP, 음성, 테마 플러그인을 추가해 보세요.",
      },
    },
  },
  {
    slug: "free-models",
    group: "core",
    category: "tools",
    relatedTags: ["llm", "model", "free", "api"],
    match: guideMatcher("free-models"),
    copy: {
      zh: {
        title: "2026 DeepSeek Harness (DSH) 免费模型插件推荐：免 API Key 与免费额度接入",
        shortTitle: "免费模型接入",
        description: "想在 DeepSeek Harness 里免费用大模型？对比 dsh-our-free-model、opencode2dsh 等免费模型插件：哪些免登录、免 API Key，哪些要登录账号领免费额度，附安装命令。",
        intro: "本榜只收能让你在 DSH 里直接用上免费模型的插件，主要分两类：一类免注册、免 API Key，装上即用（如 dsh-our-free-model、OpenCode Zen 系列）；另一类需要登录 WorkBuddy、Qoder、Trae 等平台账号，汇总其免费额度。需要付费订阅的接入插件和通用中转网关不在此列。",
        pickTip: "选型建议：只想先试用，选免 API Key 的一类；用量较大再考虑多账号免费额度聚合，并先确认对应平台是否允许这样使用。免费通道随时可能限流或下线，重要工作请备好自己的 API Key 或本地模型。",
      },
      en: {
        title: "Best Free Model Plugins for DeepSeek Harness (DSH) — No API Key Needed (2026)",
        shortTitle: "Free Models",
        description: "Use LLMs for free in DeepSeek Harness. Compare free model plugins such as dsh-our-free-model and opencode2dsh: which need no API key, and which need an account login.",
        intro: "Every plugin here gets you free models inside DSH. There are two main kinds: no-signup, no-API-key plugins that work once installed (dsh-our-free-model, the OpenCode Zen family), and plugins that pool the free credits of accounts you log in to, such as WorkBuddy, Qoder, or Trae. Paid-subscription bridges and generic API gateways are left out.",
        pickTip: "Start with a no-API-key plugin if you just want to try DSH. Consider credit pooling only for heavier use, and check that the platform's terms allow it. Free endpoints can be throttled or shut down at any time, so keep your own API key or a local model as a fallback.",
      },
      ja: {
        title: "2026年 DeepSeek Harness (DSH) 無料モデルプラグインおすすめ：APIキー不要で使う",
        shortTitle: "無料モデル",
        description: "DeepSeek Harness で LLM を無料で使いたい方へ。dsh-our-free-model や opencode2dsh など、API キー不要のものとアカウントログインが必要なものを比較。",
        intro: "DSH 内で無料モデルを使えるようにするプラグインだけを集めました。主に 2 種類あり、登録も API キーも不要で導入後すぐ使えるもの（dsh-our-free-model、OpenCode Zen 系）と、WorkBuddy・Qoder・Trae などにログインして無料枠をまとめるものがあります。有料サブスクリプション連携や汎用 API ゲートウェイは対象外です。",
        pickTip: "まず試すなら API キー不要のタイプがおすすめです。無料枠をまとめるタイプは、各サービスの規約で認められているか確認してから使いましょう。無料エンドポイントは制限や終了の可能性があるため、自分の API キーかローカルモデルも用意しておくと安心です。",
      },
      ko: {
        title: "2026년 DeepSeek Harness (DSH) 무료 모델 플러그인 추천: API 키 없이 사용하기",
        shortTitle: "무료 모델",
        description: "DeepSeek Harness에서 LLM을 무료로 쓰고 싶다면? dsh-our-free-model, opencode2dsh 등 API 키가 필요 없는 플러그인과 계정 로그인이 필요한 플러그인을 비교합니다.",
        intro: "DSH 안에서 무료 모델을 쓸 수 있게 해 주는 플러그인만 모았습니다. 크게 두 종류로, 가입과 API 키 없이 설치 후 바로 쓰는 유형(dsh-our-free-model, OpenCode Zen 계열)과 WorkBuddy·Qoder·Trae 등에 로그인해 무료 크레딧을 모아 쓰는 유형이 있습니다. 유료 구독 연동과 범용 API 게이트웨이는 제외했습니다.",
        pickTip: "먼저 체험해 보려면 API 키가 필요 없는 유형을 고르세요. 무료 크레딧을 모아 쓰는 유형은 해당 플랫폼 약관에서 허용하는지 먼저 확인해야 합니다. 무료 엔드포인트는 언제든 제한되거나 종료될 수 있으니 자체 API 키나 로컬 모델을 함께 준비하세요.",
      },
    },
  },
  {
    slug: "video-skins-animations",
    group: "workflow",
    category: "skin",
    relatedTags: ["skin", "theme", "animation", "video", "ui"],
    match: guideMatcher("video-skins-animations"),
    copy: {
      zh: {
        title: "2026 DeepSeek Harness (DSH) 开机动画、视频皮肤与动态壁纸插件推荐",
        shortTitle: "开机动画与动态壁纸",
        description: "给 DSH 换上开机动画、视频背景或动态壁纸：对比 dsh-wallpaper-engine、dsh-boot-animation、dsh-video-skin 等插件的效果与安装方式。",
        intro: "本榜只收「会动」的美化插件和壁纸插件：替换启动画面的开机动画、聊天背景视频，以及接入 Wallpaper Engine 的动态壁纸。只想换配色或深浅主题，请看「高颜值主题与皮肤」专题。",
        pickTip: "选型建议：想换启动画面选开机动画类；想让聊天背景动起来选视频皮肤或动态壁纸类。动态效果会占用 GPU 和内存，低配笔记本建议用静态图片壁纸。",
      },
      en: {
        title: "Best Boot Animation, Video Skin & Live Wallpaper Plugins for DeepSeek Harness (2026)",
        shortTitle: "Boot Animations & Live Wallpapers",
        description: "Add a boot animation, video background, or live wallpaper to DSH. Compare dsh-wallpaper-engine, dsh-boot-animation, dsh-video-skin, and more.",
        intro: "This guide covers motion and wallpaper plugins only: boot animations that replace the startup screen, video backgrounds behind the chat, and live wallpapers, including Wallpaper Engine scenes. For color schemes and light or dark themes, see the themes and skins guide.",
        pickTip: "Choose a boot animation to change the startup screen, or a video skin or live wallpaper to animate the chat background. Motion effects use GPU and memory, so a static image wallpaper is the safer pick on low-end laptops.",
      },
      ja: {
        title: "2026年 DeepSeek Harness (DSH) 起動アニメーション・動画スキン・動く壁紙プラグイン",
        shortTitle: "起動アニメ・動く壁紙",
        description: "DSH に起動アニメーション、動画背景、動く壁紙を追加。dsh-wallpaper-engine、dsh-boot-animation、dsh-video-skin などを比較。",
        intro: "起動画面を差し替えるアニメーション、チャット背景の動画、Wallpaper Engine 対応の動く壁紙など、動きのある演出と壁紙のプラグインに絞って紹介します。配色やライト／ダークテーマを探している方は、テーマ・スキン特集をご覧ください。",
        pickTip: "起動画面を変えたいなら起動アニメーション系、チャット背景を動かしたいなら動画スキンや動く壁紙系を選びましょう。GPU とメモリを使うため、低スペックのノート PC では静止画の壁紙が無難です。",
      },
      ko: {
        title: "2026년 DeepSeek Harness (DSH) 부팅 애니메이션·비디오 스킨·라이브 배경화면 플러그인",
        shortTitle: "부팅 애니메이션·라이브 배경화면",
        description: "DSH에 부팅 애니메이션, 동영상 배경, 움직이는 배경화면을 추가하세요. dsh-wallpaper-engine, dsh-boot-animation, dsh-video-skin 등을 비교합니다.",
        intro: "시작 화면을 바꾸는 부팅 애니메이션, 채팅 배경 동영상, Wallpaper Engine 장면을 포함한 라이브 배경화면 등 움직이는 효과와 배경화면 플러그인만 모았습니다. 색상 구성이나 라이트/다크 테마를 찾는다면 테마·스킨 가이드를 참고하세요.",
        pickTip: "시작 화면을 바꾸려면 부팅 애니메이션을, 채팅 배경을 움직이게 하려면 비디오 스킨이나 라이브 배경화면을 고르세요. GPU와 메모리를 사용하므로 저사양 노트북에서는 정지 이미지 배경화면이 안전합니다.",
      },
    },
  },
  {
    slug: "dsh-web-clients",
    group: "core",
    category: "client",
    relatedTags: ["client", "desktop", "web", "tui", "mobile"],
    match: guideMatcher("dsh-web-clients"),
    copy: {
      zh: {
        title: "2026 DeepSeek Harness (DSH) 桌面端、Web 版与 TUI 客户端对比推荐",
        shortTitle: "桌面端 / Web / TUI 客户端",
        description: "DSH 用哪个客户端好？对比 dsh-desktop、dsh-web、dsh-TUI、dsh-Go 等 DeepSeek Harness 桌面端、网页端、终端与手机客户端，附评分与安装方式。",
        intro: "本榜只收可以直接当作 DSH 使用入口的客户端：桌面应用、Web 界面、终端 TUI，以及少量手机端。如果主要需求是用手机遥控电脑上的 DSH，请看「手机与远程控制」专题。",
        pickTip: "选型建议：不想折腾环境，选自带运行时的桌面端；习惯命令行或通过 SSH 使用，选 TUI；想在浏览器里使用并扩展界面，选 dsh-web。下载前请核对仓库作者，同名的 dsh-desktop 项目不止一个。",
      },
      en: {
        title: "Best DeepSeek Harness (DSH) Desktop, Web & TUI Clients Compared (2026)",
        shortTitle: "Desktop, Web & TUI Clients",
        description: "Which DSH client should you use? Compare dsh-desktop, dsh-web, dsh-TUI, dsh-Go, and other DeepSeek Harness desktop, web, terminal, and mobile clients.",
        intro: "This guide lists clients you can use as your main way into DSH: desktop apps, web interfaces, terminal UIs, and a few mobile apps. If you mainly want to control DSH on your computer from a phone, see the mobile and remote control guide.",
        pickTip: "Pick a desktop app with a bundled runtime to avoid setup, a TUI if you live in the terminal or work over SSH, or dsh-web to use and extend DSH in the browser. Check the repository owner before you download: several projects are named dsh-desktop.",
      },
      ja: {
        title: "2026年 DeepSeek Harness (DSH) デスクトップ・Web・TUI クライアント比較",
        shortTitle: "デスクトップ・Web・TUI",
        description: "DSH のクライアント選びに。dsh-desktop、dsh-web、dsh-TUI、dsh-Go など、デスクトップ・Web・ターミナル・モバイルの各クライアントを比較。",
        intro: "DSH を使う入口になるクライアントだけを集めました。デスクトップアプリ、Web UI、ターミナル TUI、一部のモバイルアプリが対象です。スマホから PC 上の DSH を操作したい方は、スマホ・リモート操作特集をご覧ください。",
        pickTip: "環境構築を避けたいならランタイム同梱のデスクトップ版、ターミナルや SSH 中心なら TUI、ブラウザで使って拡張したいなら dsh-web がおすすめです。dsh-desktop という名前のプロジェクトは複数あるため、ダウンロード前にリポジトリの作者を確認してください。",
      },
      ko: {
        title: "2026년 DeepSeek Harness (DSH) 데스크톱·웹·TUI 클라이언트 비교 추천",
        shortTitle: "데스크톱·웹·TUI 클라이언트",
        description: "어떤 DSH 클라이언트를 써야 할까요? dsh-desktop, dsh-web, dsh-TUI, dsh-Go 등 데스크톱·웹·터미널·모바일 클라이언트를 비교합니다.",
        intro: "DSH를 사용하는 기본 창구로 쓸 수 있는 클라이언트만 모았습니다. 데스크톱 앱, 웹 UI, 터미널 TUI와 일부 모바일 앱이 포함됩니다. 휴대폰으로 PC의 DSH를 조작하는 것이 목적이라면 모바일·원격 제어 가이드를 참고하세요.",
        pickTip: "환경 설정이 번거롭다면 런타임이 포함된 데스크톱 앱, 터미널이나 SSH 위주라면 TUI, 브라우저에서 쓰고 확장하려면 dsh-web을 고르세요. dsh-desktop이라는 이름의 프로젝트가 여러 개이므로 다운로드 전에 저장소 소유자를 확인하세요.",
      },
    },
  },
  {
    slug: "entertainment-bilibili",
    group: "workflow",
    category: "fun",
    relatedTags: ["fun", "bilibili", "pet", "entertainment"],
    match: guideMatcher("entertainment-bilibili"),
    copy: {
      zh: {
        title: "2026 DeepSeek Harness (DSH) 摸鱼娱乐插件推荐：B 站、小游戏、酒馆与追番",
        shortTitle: "摸鱼娱乐与 B 站",
        description: "等模型回复时玩点什么？精选 dsh-bili-scroll、dsh-tavern、dsh-minigames 等 DSH 娱乐插件：刷 B 站、小游戏、酒馆角色扮演、追番与音乐播放。",
        intro: "本榜只收娱乐消遣类插件：B 站内容、小游戏、SillyTavern 酒馆与角色扮演、Galgame 界面、表情包和梗、追番与音乐播放。桌宠请看「桌面宠物」专题，朗读配音请看语音专题。",
        pickTip: "选型建议：只想打发等待时间，选小游戏或音乐面板；想看 B 站内容，选 B 站类插件；喜欢角色扮演，选能导入 SillyTavern 角色卡的酒馆插件，但长对话会消耗较多 token。",
      },
      en: {
        title: "Best Entertainment Plugins for DeepSeek Harness: Bilibili, Mini-Games & Roleplay (2026)",
        shortTitle: "Entertainment & Bilibili",
        description: "Something to do while the model thinks: dsh-bili-scroll, dsh-tavern, dsh-minigames, and other DSH plugins for Bilibili, mini-games, roleplay, anime, and music.",
        intro: "This guide covers plugins made for entertainment: Bilibili feeds, mini-games, SillyTavern-style roleplay, visual-novel interfaces, memes and stickers, anime search, and music players. Desktop pets and voice plugins have their own guides.",
        pickTip: "Pick a mini-game or music panel to fill short waits, or a Bilibili plugin to follow videos. For roleplay, choose a tavern plugin that imports SillyTavern character cards, and expect long chats to use more tokens.",
      },
      ja: {
        title: "2026年 DeepSeek Harness (DSH) 娯楽プラグイン厳選：Bilibili・ミニゲーム・ロールプレイ",
        shortTitle: "エンタメ・Bilibili",
        description: "モデルの応答待ちに楽しめる DSH プラグイン集。dsh-bili-scroll、dsh-tavern、dsh-minigames など、Bilibili・ミニゲーム・ロールプレイ・アニメ・音楽を紹介。",
        intro: "Bilibili、ミニゲーム、SillyTavern 系ロールプレイ、ノベルゲーム風 UI、ミームやスタンプ、アニメ検索、音楽プレーヤーなど、娯楽目的のプラグインに絞りました。デスクトップペットと音声プラグインは別の特集で紹介しています。",
        pickTip: "待ち時間の暇つぶしならミニゲームや音楽パネル、動画を楽しむなら Bilibili 系がおすすめです。ロールプレイには SillyTavern のキャラクターカードを読み込めるものを選びましょう。長い会話ではトークン消費が増えます。",
      },
      ko: {
        title: "2026년 DeepSeek Harness (DSH) 엔터테인먼트 플러그인 추천: Bilibili·미니게임·롤플레이",
        shortTitle: "엔터테인먼트·Bilibili",
        description: "모델 응답을 기다리는 동안 즐길 거리: dsh-bili-scroll, dsh-tavern, dsh-minigames 등 Bilibili·미니게임·롤플레이·애니메이션·음악 DSH 플러그인.",
        intro: "Bilibili 콘텐츠, 미니게임, SillyTavern 방식 롤플레이, 비주얼 노벨 UI, 밈과 스티커, 애니메이션 검색, 음악 플레이어 등 즐길 거리 목적의 플러그인만 모았습니다. 데스크톱 펫과 음성 플러그인은 별도 가이드에서 다룹니다.",
        pickTip: "짧은 대기 시간에는 미니게임이나 음악 패널을, 영상을 보려면 Bilibili 플러그인을 고르세요. 롤플레이용으로는 SillyTavern 캐릭터 카드를 가져올 수 있는 플러그인이 좋으며, 긴 대화는 토큰을 더 많이 사용합니다.",
      },
    },
  },
];

export const BEST_LIMIT = 30;

export interface BestCollectionResult {
  spec: BestCollectionSpec;
  total: number;
  plugins: RealPlugin[];
}

const cleanPlugins = realPlugins.filter((p) => !p.isRisky && !isPolicyExcluded(p.fullName));

function sortPlugins(list: RealPlugin[], sortBy: BestCollectionSpec["sortBy"]): RealPlugin[] {
  const arr = [...list];
  if (sortBy === "downloads") {
    arr.sort((a, b) => (b.downloads?.total ?? 0) - (a.downloads?.total ?? 0) || b.stars - a.stars);
  } else if (sortBy === "growth") {
    arr.sort((a, b) => b.starGrowth - a.starGrowth || b.stars - a.stars);
  } else if (sortBy === "score") {
    arr.sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || b.stars - a.stars);
  }
  return arr;
}

const resolvedCache = new Map<string, BestCollectionResult>();

export function getBestCollection(slug: string): BestCollectionResult | null {
  const hit = resolvedCache.get(slug);
  if (hit) return hit;
  const spec = BEST_COLLECTIONS.find((c) => c.slug === slug);
  if (!spec) return null;
  // 榜单 / 技术栈页按数据口径全量排名；场景专题要先剔除跑题项
  const pool =
    spec.group === "ranking" || spec.group === "stack" ? cleanPlugins : cleanPlugins.filter((p) => !isOffTopicForGuides(p));
  const matched = sortPlugins(pool.filter(spec.match), spec.sortBy);
  const res: BestCollectionResult = {
    spec,
    total: matched.length,
    plugins: matched.slice(0, BEST_LIMIT),
  };
  resolvedCache.set(slug, res);
  return res;
}

export function listBestCollections(): BestCollectionResult[] {
  return BEST_COLLECTIONS.map((spec) => getBestCollection(spec.slug)!);
}

export function buildBestFaqs(result: BestCollectionResult, locale: Locale): FaqItem[] {
  const copy = getBestCopy(result.spec, locale);
  const top3 = result.plugins.slice(0, 3);
  const top3Str = top3.map((p) => `${p.name} (${p.stars.toLocaleString("en-US")}★)`).join(", ");
  const dlLeader = [...result.plugins]
    .filter((p) => (p.downloads?.total ?? 0) > 0)
    .sort((a, b) => (b.downloads?.total ?? 0) - (a.downloads?.total ?? 0))[0];

  const extra = getExtraLocale(locale);
  if (extra) {
    const ui = extra.ui;
    return [
      {
        question: fmtTpl(ui.bestFaqQ1, { title: copy.shortTitle }),
        answer: fmtTpl(ui.bestFaqA1, { total: result.total.toLocaleString("en-US"), top3: top3Str }),
      },
      { question: ui.bestFaqQ2, answer: ui.bestFaqA2 },
      { question: ui.bestFaqQ3, answer: fmtTpl(ui.bestFaqA3, { tip: copy.pickTip }) },
    ];
  }

  if (locale === "zh") {
    return [
      {
        question: `2026 年「${copy.shortTitle}」排名前三的 DeepSeek Harness 插件是什么？`,
        answer: `截至 dshfind 最新一次每日同步，本专题共匹配 ${result.total.toLocaleString("en-US")} 款仓库，综合排名前三为 ${top3Str}${dlLeader ? `；实测下载量最高的是 ${dlLeader.name}（${formatDownloads(dlLeader.downloads!.total)}）` : ""}。`,
      },
      {
        question: `这份 ${copy.shortTitle} 榜单是如何排名和更新的？`,
        answer: "dshfind 每日两次自动从 GitHub `dsh-plugin` 主题同步元数据，结合 Star 数、近 7 天增速、npm/镜像/Release 累计下载量以及 dshfind 质量评分（活跃度/工程规范/维护者）动态排序，排除风险与下线仓库。",
      },
      {
        question: `如何快速在本地安装这些 DeepSeek Harness 插件？`,
        answer: `${copy.pickTip} 点击下方任意插件卡片进入详情页，即可一键复制经核验的安装命令并查看前置依赖与关联文档。`,
      },
    ];
  }
  if (locale === "ja") {
    return [
      {
        question: `2026年「${copy.shortTitle}」分野の上位 3 つの DSH プラグインは？`,
        answer: `dshfind の最新同期では ${result.total.toLocaleString("en-US")} 件が該当し、上位 3 件は ${top3Str} です${dlLeader ? `（ダウンロード首位は ${dlLeader.name}：${formatDownloads(dlLeader.downloads!.total)}）` : ""}。`,
      },
      {
        question: "このランキングの集計基準と更新頻度は？",
        answer: "GitHub の `dsh-plugin` トピックを 1 日 2 回自動同期し、スター数・7 日間増加・npm/Release ダウンロード数・dshfind 品質スコアを組み合わせて順位付けしています。",
      },
      {
        question: "気に入ったプラグインはどうやって導入できますか？",
        answer: `${copy.pickTip} 各プラグインの詳細ページを開くと、検証済みのインストールコマンドをワンクリックでコピーできます。`,
      },
    ];
  }
  if (locale === "ko") {
    return [
      {
        question: `2026년 '${copy.shortTitle}' 분야 상위 3개 DSH 플러그인은 무엇인가요?`,
        answer: `dshfind 최신 동기화 기준 총 ${result.total.toLocaleString("en-US")}개 저장소가 해당하며 상위 3개는 ${top3Str}입니다${dlLeader ? ` (다운로드 선두: ${dlLeader.name}, ${formatDownloads(dlLeader.downloads!.total)})` : ""}.`,
      },
      {
        question: "이 추천 순위는 어떤 기준으로 매일 업데이트되나요?",
        answer: "GitHub `dsh-plugin` 토픽을 하루 두 번 동기화하여 스타 수, 7일 성장률, npm/Release 다운로드 수, dshfind 품질 점수를 종합해 위험 저장소를 제외하고 정렬합니다.",
      },
      {
        question: "플러그인은 어떻게 바로 설치할 수 있나요?",
        answer: `${copy.pickTip} 아래 플러그인 카드를 클릭해 상세 페이지로 이동하면 검증된 설치 명령을 원클릭으로 복사할 수 있습니다.`,
      },
    ];
  }
  return [
    {
      question: `What are the top 3 ${copy.shortTitle} plugins for DeepSeek Harness in 2026?`,
      answer: `Across ${result.total.toLocaleString("en-US")} matching repositories tracked daily by dshfind, the top 3 picks are ${top3Str}${dlLeader ? `, with ${dlLeader.name} leading tracked downloads (${formatDownloads(dlLeader.downloads!.total)})` : ""}.`,
    },
    {
      question: "How is this DeepSeek Harness leaderboard ranked and updated?",
      answer: "dshfind syncs the GitHub `dsh-plugin` topic twice daily, combining stars, 7-day growth, npm/mirror/Release downloads, and dshfind's engineering quality score while filtering out risky repositories.",
    },
    {
      question: "How do I install a plugin from this guide?",
      answer: `${copy.pickTip} Open any plugin detail page below to copy its verified install command and check related documentation.`,
    },
  ];
}
