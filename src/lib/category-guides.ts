/**
 * 9 大插件分类的选型导购文案与动态 FAQ（zh / en / ja / ko 四语言）。
 * 用于增强 /[locale]/plugins/c/[category] 的信息密度与 GEO 可引用度。
 */
import type { Locale } from "@/i18n/config";
import { fmtTpl, getExtraLocale } from "@/i18n/extra";
import type { PluginCategory } from "./categories";
import { formatDownloads } from "./downloads";
import type { FaqItem } from "./structured-data";
import type { RealPlugin } from "./types";

interface LocalizedGuide {
  summary: string;
  selectionTip: string;
  useCaseQ: string;
  useCaseA: string;
}

type CoreLocale = "zh" | "en" | "ja" | "ko";
const GUIDES: Record<PluginCategory, Record<CoreLocale, LocalizedGuide>> = {
  skin: {
    zh: {
      summary: "主题与皮肤插件用于定制 DeepSeek Harness 的配色、字体、动效、壁纸与桌面视觉风格，几乎不影响底层运行时逻辑，可按需一键切换。",
      selectionTip: "挑皮肤插件时建议优先看近期是否适配 DSH 最新版 UI 变量、是否支持深浅双色模式，以及在 dshfind 上的 Star 增速与社区评分。",
      useCaseQ: "DeepSeek Harness 的皮肤与主题插件会影响性能或现有配置吗？",
      useCaseA: "绝大多数皮肤插件仅通过 Cordis UI 扩展点注入样式表或主题变量，对会话上下文与模型调用零开销；卸载或停用后可立即回退默认外观。",
    },
    en: {
      summary: "Theme and skin plugins customize DeepSeek Harness colors, typography, wallpapers, and visual polish without altering core runtime behavior.",
      selectionTip: "Look for active maintenance against recent DSH UI tokens, dark/light mode parity, and verified install commands on dshfind.",
      useCaseQ: "Do DeepSeek Harness themes and skins impact runtime performance or session data?",
      useCaseA: "No. Skin plugins hook into Cordis UI styling surfaces rather than model execution pipelines, so they add negligible overhead and can be toggled safely.",
    },
    ja: {
      summary: "スキン・テーマプラグインは、コアの動作を変えずに DeepSeek Harness の配色・フォント・壁紙・UI の見た目を自在にカスタマイズします。",
      selectionTip: "最新の DSH UI 変数への追従状況、ダーク／ライトモード両対応、dshfind のスター増加率と品質スコアを基準に選ぶのがおすすめです。",
      useCaseQ: "DSH のテーマ・スキンプラグインはパフォーマンスや会話データに影響しますか？",
      useCaseA: "ほとんどのスキンプラグインは UI スタイル層のみを拡張するため推論速度や会話履歴には影響せず、いつでも安全に切り替え・無効化できます。",
    },
    ko: {
      summary: "스킨 및 테마 플러그인은 핵심 런타임 동작을 건드리지 않고 DeepSeek Harness의 색상, 글꼴, 배경화면, 시각적 스타일을 맞춤 설정합니다.",
      selectionTip: "최신 DSH UI 변수 호환 여부, 다크/라이트 모드 지원, dshfind의 주간 스타 성장과 품질 점수를 기준으로 선택하세요.",
      useCaseQ: "DSH 스킨·테마 플러그인이 성능이나 기존 세션 데이터에 영향을 주나요?",
      useCaseA: "대부분 UI 스타일 레이어만 확장하므로 모델 실행 성능이나 세션 데이터에는 영향을 주지 않으며 언제든 안전하게 비활성화할 수 있습니다.",
    },
  },
  ui: {
    zh: {
      summary: "界面增强（UI）插件扩展 DSH 的侧边栏、看板、工作区布局、代码预览、会话导航与快捷面板，是提升日常高频使用效率最直接的插件大类。",
      selectionTip: "如果同时安装多个 UI 面板类插件，优先选择基于标准 Cordis 槽位（slot）注册且近期有提交更新的仓库，避免布局冲突。",
      useCaseQ: "可以同时安装多个 DSH 界面增强（UI）插件吗？",
      useCaseA: "可以。Cordis 的可回退效应架构允许多个 UI 插件独立挂载到侧边栏、工具栏或主视图区域，冲突时可单独停用任意一个插件而无需重启全环境。",
    },
    en: {
      summary: "UI enhancement plugins extend DeepSeek Harness with richer sidebars, kanban boards, session outlines, diff viewers, and productivity panels.",
      selectionTip: "When combining multiple UI plugins, prefer actively maintained repos built on standard Cordis UI slots with strong dshfind quality scores.",
      useCaseQ: "Can I run multiple DeepSeek Harness UI plugins side by side?",
      useCaseA: "Yes. Cordis revertible effects isolate each plugin's UI mounts so you can combine sidebar, outline, and panel extensions and cleanly disable any one at runtime.",
    },
    ja: {
      summary: "UI 拡張プラグインは、サイドバー・カンバン・セッション目次・差分ビューアなど DeepSeek Harness の操作性と視認性を大幅に強化します。",
      selectionTip: "複数の UI プラグインを併用する場合は、標準の Cordis スロット設計に従い直近の更新が活発なリポジトリを選ぶと競合を防げます。",
      useCaseQ: "複数の DSH UI 拡張プラグインを同時に導入できますか？",
      useCaseA: "はい。Cordis の可逆エフェクトにより各プラグインの UI 登録は分離されているため、複数併用しても個別に安全にオン／オフできます。",
    },
    ko: {
      summary: "UI 확장 플러그인은 사이드바, 칸반 보드, 세션 아웃라인, 코드 뷰어 등 DeepSeek Harness의 일상 생산성과 가독성을 크게 높여줍니다.",
      selectionTip: "여러 UI 플러그인을 함께 쓸 때는 표준 Cordis 슬롯을 사용하고 최근 커밋이 활발한 저장소를 우선 선택하는 것이 안정적입니다.",
      useCaseQ: "여러 개의 DSH UI 플러그인을 동시에 설치해 사용할 수 있나요?",
      useCaseA: "네. Cordis의 가역 이펙트 구조 덕분에 각 UI 플러그인은 독립적으로 마운트되며 필요 시 개별 플러그인만 안전하게 끌 수 있습니다.",
    },
  },
  agent: {
    zh: {
      summary: "Agent 与工作流插件为 DeepSeek Harness 赋予多智能体协作、任务编排、Skills 技能路由、上下文治理与自主执行能力，是 DSH 生态中技术含量最高的核心板块。",
      selectionTip: "选型重点关注三点：是否支持主流 MCP/Skills 协议、是否具备清晰的权限/安全护栏，以及在 dshfind 上的工程分与近期维护频率。",
      useCaseQ: "DSH 的 Agent 插件和普通工具插件有什么区别？",
      useCaseA: "工具插件通常只暴露单个确定性能力（如搜索或导出），而 Agent 插件会介入任务规划、子代理调度、提示词编排或长链路执行循环。",
    },
    en: {
      summary: "Agent and workflow plugins add multi-agent orchestration, skill routing, context governance, and autonomous execution loops to DeepSeek Harness.",
      selectionTip: "Evaluate MCP/skills compatibility, permission guardrails, and maintenance cadence via dshfind's activity and engineering sub-scores.",
      useCaseQ: "How do DSH Agent plugins differ from standard Tool plugins?",
      useCaseA: "Tool plugins expose discrete deterministic actions, while Agent plugins orchestrate planning loops, sub-agents, prompt strategies, and multi-step execution.",
    },
    ja: {
      summary: "Agent・ワークフロープラグインは、マルチエージェント協調、スキルルーティング、自律タスク実行など DeepSeek Harness の知能層を拡張します。",
      selectionTip: "MCP や Skills との互換性、権限ガードレールの有無、dshfind のエンジニアリングスコアと更新頻度を重視して選ぶのがポイントです。",
      useCaseQ: "DSH の Agent プラグインとツールプラグインの違いは何ですか？",
      useCaseA: "ツールプラグインは単一の決定論的機能を提供するのに対し、Agent プラグインは計画立案・サブエージェント連携・複数ステップ実行を制御します。",
    },
    ko: {
      summary: "에이전트·워크플로 플러그인은 멀티 에이전트 협업, 스킬 라우팅, 컨텍스트 제어, 자율 실행 루프 등 DeepSeek Harness의 핵심 지능 계층을 확장합니다.",
      selectionTip: "MCP/Skills 호환성, 권한 가드레일 제공 여부, dshfind 활동성 및 엔지니어링 세부 점수를 함께 확인하세요.",
      useCaseQ: "DSH 에이전트 플러그인과 일반 도구 플러그인의 차이는 무엇인가요?",
      useCaseA: "도구 플러그인은 단일 기능을 제공하는 반면, 에이전트 플러그인은 작업 계획, 서브 에이전트 호출, 다단계 실행 오케스트레이션을 담당합니다.",
    },
  },
  memory: {
    zh: {
      summary: "记忆（Memory）插件让 DeepSeek Harness 突破单次对话窗口限制，实现跨会话长期记忆、项目知识图谱、语义检索（RAG/FTS5）与上下文压缩。",
      selectionTip: "本地隐私优先推荐基于 SQLite/FTS5/Markdown 的本地优先方案；复杂跨项目检索可看带向量索引与自动摘要压缩的高分记忆插件。",
      useCaseQ: "DeepSeek Harness 记忆插件通常如何存储数据？安全吗？",
      useCaseA: "多数高星 DSH 记忆插件采用本地优先（local-first）存储，将记忆保存在本地 SQLite、向量库或 Markdown 文件中；涉及云端同步的插件请在安装前核查仓库权限说明。",
    },
    en: {
      summary: "Memory plugins extend DeepSeek Harness beyond a single context window with cross-session persistence, project knowledge graphs, RAG/FTS5 search, and compaction.",
      selectionTip: "Choose local-first SQLite/Markdown memory plugins for strict privacy, or vector-indexed memory layers when working across large multi-repo codebases.",
      useCaseQ: "Where do DeepSeek Harness memory plugins store conversation knowledge?",
      useCaseA: "Most top-ranked DSH memory plugins are local-first, storing indexed notes in SQLite, FTS5, or local Markdown files; check repository docs before enabling cloud sync.",
    },
    ja: {
      summary: "メモリプラグインは単一セッションの制約を超え、セッション横断の長期記憶・プロジェクト知識グラフ・RAG/FTS5 検索・コンテキスト圧縮を DSH に追加します。",
      selectionTip: "プライバシー重視なら SQLite/Markdown ベースのローカルファースト型、大規模リポジトリ横断ならベクトル検索・自動圧縮対応プラグインが最適です。",
      useCaseQ: "DSH メモリプラグインのデータはどこに保存されますか？",
      useCaseA: "上位プラグインの多くはローカルファースト設計で、端末内の SQLite や Markdown に保存します。クラウド同期を使う場合は事前にリポジトリの仕様を確認してください。",
    },
    ko: {
      summary: "메모리 플러그인은 단일 컨텍스트 창 한계를 넘어 세션 간 장기 기억, 프로젝트 지식 그래프, RAG/FTS5 검색 및 컨텍스트 압축을 제공합니다.",
      selectionTip: "프라이버시가 중요하면 SQLite/Markdown 기반 로컬 우선(local-first) 플러그인을, 대규모 코드베이스에는 벡터 색인·자동 요약 지원 플러그인을 추천합니다.",
      useCaseQ: "DSH 메모리 플러그인은 대화 기억을 어디에 저장하나요?",
      useCaseA: "대부분의 상위 메모리 플러그인은 로컬 SQLite나 Markdown 파일에 저장하는 로컬 우선 방식이며, 클라우드 동기화 기능이 있는 경우 저장소 문서를 먼저 확인하세요.",
    },
  },
  client: {
    zh: {
      summary: "客户端与远程访问（Client）插件把 DeepSeek Harness 延伸到桌面端、手机端（iOS/Android）、Web 端和终端 TUI，让你随时随地监控和操控任务。",
      selectionTip: "远程控制类客户端务必核查鉴权机制（Token/Tailscale/SSH 隧道）与是否开源可审计，优先选择下载量与 Star 均靠前的成熟方案。",
      useCaseQ: "如何在手机或另一台电脑上远程控制本地运行的 DeepSeek Harness？",
      useCaseA: "安装本分类下的远程客户端或 Web/Mobile 桥接插件，配合局域网、Tailscale 或加密中继通道，即可在手机或浏览器实时查看会话流并审批操作。",
    },
    en: {
      summary: "Client plugins bring DeepSeek Harness to desktop apps, iOS/Android mobile companions, Web UIs, and terminal TUIs for remote monitoring and control.",
      selectionTip: "For remote clients, verify authentication (tokens, SSH/Tailscale tunnels) and favor open-source repositories with high download counts and active releases.",
      useCaseQ: "How can I control a local DeepSeek Harness instance from mobile or another machine?",
      useCaseA: "Install a remote client or web/mobile bridge plugin from this category and pair it with LAN, Tailscale, or an authenticated relay to stream sessions and approve actions.",
    },
    ja: {
      summary: "クライアントプラグインは DeepSeek Harness をデスクトップアプリ・モバイル（iOS/Android）・Web UI・TUI へ広げ、遠隔からの監視と操作を可能にします。",
      selectionTip: "リモート操作系は認証方式（トークン・Tailscale・SSH トンネル）と更新活発度を確認し、ダウンロード数とスター実績のある定番を選ぶと安心です。",
      useCaseQ: "スマホや別の PC からローカルの DSH を遠隔操作できますか？",
      useCaseA: "このカテゴリのリモートクライアントやモバイル連携プラグインを導入し、LAN や Tailscale 経由で接続することでリアルタイムに進捗確認や承認が行えます。",
    },
    ko: {
      summary: "클라이언트 플러그인은 DeepSeek Harness를 데스크톱 앱, iOS/Android 모바일, Web UI, 터미널 TUI로 확장해 원격 모니터링과 제어를 지원합니다.",
      selectionTip: "원격 제어 클라이언트는 인증 방식(토큰·Tailscale·SSH 터널)과 오픈소스 유지보수 상태를 확인하고 다운로드·스타가 검증된 프로젝트를 고르세요.",
      useCaseQ: "모바일이나 다른 PC에서 로컬 DSH를 원격 제어할 수 있나요?",
      useCaseA: "이 카테고리의 원격 클라이언트·모바일 브리지 플러그인을 설치하고 LAN이나 Tailscale 등으로 연결하면 실시간 세션 확인과 승인이 가능합니다.",
    },
  },
  channel: {
    zh: {
      summary: "消息渠道（Channel）插件将 DeepSeek Harness 接入飞书（Lark）、微信、企业微信、钉钉、Telegram、Discord、Slack 等 IM 平台，实现群聊问答与消息推送。",
      selectionTip: "关注目标 IM 平台的接入方式（官方 Webhook/Bot API vs 非官方协议风险）、多会话隔离能力以及对附件/卡片消息的支持度。",
      useCaseQ: "如何把 DeepSeek Harness 接入飞书、微信或 Telegram？",
      useCaseA: "在下方选择对应平台的 Channel 适配器插件，配置平台的 Bot Token / App Secret 后，即可在聊天窗口直接触发 DSH 会话并接收任务进度通知。",
    },
    en: {
      summary: "Channel plugins connect DeepSeek Harness to Lark/Feishu, WeChat, DingTalk, Telegram, Discord, and Slack for chat-driven workflows and notifications.",
      selectionTip: "Check whether the adapter uses official Bot APIs/webhooks, supports per-chat session isolation, and handles rich cards or file attachments.",
      useCaseQ: "How do I connect DeepSeek Harness to Telegram, Discord, Slack, or Lark/Feishu?",
      useCaseA: "Install a channel adapter plugin below, supply your platform Bot Token or App credentials, and DSH can receive prompts and push progress updates directly in chat.",
    },
    ja: {
      summary: "チャネルプラグインは DeepSeek Harness を Slack・Discord・Telegram・Lark/Feishu・WeChat などのチャットツールと連携させ、通知や対話実行を実現します。",
      selectionTip: "公式 Bot API/Webhook 採用の有無、チャンネルごとのセッション分離、ファイル添付やカード通知への対応を確認して選びましょう。",
      useCaseQ: "DSH を Slack や Discord、Telegram に連携するにはどうすればよいですか？",
      useCaseA: "対象プラットフォーム向けのチャネルプラグインを導入し、Bot トークンや Webhook を設定するだけでチャット上から DSH を呼び出せます。",
    },
    ko: {
      summary: "채널 플러그인은 DeepSeek Harness를 Slack, Discord, Telegram, Lark/Feishu, WeChat 등 메신저와 연동해 채팅 기반 실행과 알림을 제공합니다.",
      selectionTip: "공식 Bot API/Webhook 사용 여부, 채널별 세션 격리, 파일 첨부 및 리치 카드 알림 지원 여부를 중심으로 비교해 보세요.",
      useCaseQ: "DSH를 Slack, Discord, Telegram과 어떻게 연동하나요?",
      useCaseA: "아래에서 원하는 메신저용 채널 어댑터 플러그인을 설치하고 Bot 토큰 또는 앱 자격 증명을 설정하면 채팅방에서 바로 DSH를 호출할 수 있습니다.",
    },
  },
  tools: {
    zh: {
      summary: "工具集成（Tools）是 DeepSeek Harness 插件数量最庞大的分类，覆盖 MCP 桥接、浏览器自动化、数据库与代码检索、终端命令增强、文件处理及开发者效率工具。",
      selectionTip: "优先选带 `installVerified` 或 npm/Release 自动探测可安装的仓库，配合标签页（如 `#mcp`、`#browser`、`#developer-tools`）可以更快缩小范围。",
      useCaseQ: "DeepSeek Harness 工具插件和 MCP Server 可以一起使用吗？",
      useCaseA: "完全可以。DSH 原生支持扩展协议，并且生态里有大量 MCP 桥接与管理工具插件，可将现有 MCP Server 统一纳管到你的 DSH 工作流中。",
    },
    en: {
      summary: "Tools is the largest DeepSeek Harness plugin category, covering MCP bridges, browser automation, code/database search, CLI utilities, and developer integrations.",
      selectionTip: "Prioritize plugins with verified npm/Release install commands and narrow down further using high-signal tags like #mcp, #developer-tools, or #browser.",
      useCaseQ: "Can DeepSeek Harness tool plugins work alongside existing MCP servers?",
      useCaseA: "Yes. DSH integrates cleanly with MCP, and this category includes dedicated MCP managers, bridges, and wrappers to expose existing MCP tools inside DSH.",
    },
    ja: {
      summary: "ツール連携は DSH 最大のカテゴリで、MCP ブリッジ・ブラウザ自動化・コード／DB 検索・CLI 補助・開発者向けユーティリティを幅広く網羅します。",
      selectionTip: "検証済みインストールコマンド付きのリポジトリを優先し、#mcp や #developer-tools などのタグと組み合わせると目的のプラグインを素早く見つけられます。",
      useCaseQ: "DSH ツールプラグインと既存の MCP サーバーは併用できますか？",
      useCaseA: "はい。DSH は MCP と親和性が高く、既存 MCP サーバーを一元管理・橋渡しする専用プラグインも多数公開されています。",
    },
    ko: {
      summary: "도구 통합(Tools)은 DSH에서 가장 큰 카테고리로, MCP 브리지, 브라우저 자동화, 코드/DB 검색, CLI 유틸리티, 개발자 워크플로 확장을 포괄합니다.",
      selectionTip: "설치 명령이 검증된 저장소를 우선 확인하고 #mcp, #developer-tools 같은 핵심 태그를 함께 활용하면 원하는 도구를 빠르게 찾을 수 있습니다.",
      useCaseQ: "DSH 도구 플러그인과 기존 MCP 서버를 함께 사용할 수 있나요?",
      useCaseA: "네. DSH는 MCP 생태계와 잘 연동되며, 기존 MCP 서버를 통합 관리·연결해 주는 전용 브리지 플러그인도 풍부합니다.",
    },
  },
  fun: {
    zh: {
      summary: "趣味与互动（Fun）插件为 DeepSeek Harness 增添桌面宠物、语音陪伴、成就反馈、小游戏与创意互动体验，让长时间编码与对话更轻松有趣。",
      selectionTip: "桌面宠物和语音类插件通常依赖本地音频或浮窗权限，建议先看 README 里的系统兼容性说明（macOS/Windows/Linux）再安装。",
      useCaseQ: "DSH 桌面宠物和趣味插件支持 macOS 和 Windows 吗？",
      useCaseA: "大部分基于 Web/Electron 渲染层的趣味插件跨平台通用，但涉及系统级悬浮窗或本地 TTS 语音引擎的插件需在详情页确认平台支持情况。",
    },
    en: {
      summary: "Fun and interactive plugins add desktop pets, voice companions, visual feedback, and playful micro-interactions to make long DSH coding sessions more enjoyable.",
      selectionTip: "Desktop pets and voice companions may rely on OS overlay or audio APIs—check platform support (macOS/Windows/Linux) on each plugin's detail page.",
      useCaseQ: "Do DeepSeek Harness desktop pets and fun plugins work across macOS and Windows?",
      useCaseA: "Web and Electron UI-based fun plugins generally work cross-platform, while native overlay or local TTS plugins note their OS requirements in their README.",
    },
    ja: {
      summary: "エンタメ・遊び系プラグインは、デスクトップペット・音声コンパニオン・ミニゲーム・演出エフェクトなど、日々の DSH 作業を楽しくする拡張を集めています。",
      selectionTip: "デスクトップペットや音声系は OS 固有のオーバーレイや音声機能を使う場合があるため、詳細ページで macOS/Windows 対応状況を確認してください。",
      useCaseQ: "DSH のデスクトップペット系プラグインは macOS と Windows の両方で動きますか？",
      useCaseA: "Web/Electron 層で動くプラグインは基本的にクロスプラットフォームですが、ネイティブ常駐やローカル音声合成を使うものは対応 OS を事前にご確認ください。",
    },
    ko: {
      summary: "재미·인터랙션(Fun) 플러그인은 데스크톱 펫, 음성 컴패니언, 시각 효과, 미니게임 등으로 장시간 DSH 작업에 즐거움을 더해줍니다.",
      selectionTip: "데스크톱 펫이나 음성 플러그인은 OS 오버레이·오디오 API를 사용할 수 있으므로 상세 페이지에서 macOS/Windows 호환 여부를 확인하세요.",
      useCaseQ: "DSH 데스크톱 펫 플러그인은 macOS와 Windows 모두 지원하나요?",
      useCaseA: "웹/Electron 레이어 기반 플러그인은 대부분 크로스 플랫폼으로 동작하며, 네이티브 오버레이나 로컬 TTS를 쓰는 경우 저장소 문서를 확인하세요.",
    },
  },
  resource: {
    zh: {
      summary: "资源与精选合集（Resource）收录 DSH 生态的 Awesome 列表、插件模板脚手架、提示词与规则集、教程示例仓库，适合刚上手或开发自己第一个插件的开发者。",
      selectionTip: "打算开发 DSH 插件时，直接参考本分类里的官方/高星 starter template 与示例仓库，再配合 dshfind 免费 Cordis 课程能最快跑通第一个插件。",
      useCaseQ: "我想自己写一个 DeepSeek Harness 插件，应该从哪里开始？",
      useCaseA: "可以先从本分类挑一个 TypeScript 插件模板仓库，结合 dshfind 的《插件开发实战》课程和官方 Develop 文档，通常 15 分钟内即可跑通本地调试。",
    },
    en: {
      summary: "Resources collect awesome lists, starter templates, prompt packs, rule sets, and reference repositories for developers learning or building on DeepSeek Harness.",
      selectionTip: "If you are building your first DSH plugin, start from a top-starred TypeScript starter template here paired with dshfind's free DSH & Cordis courses.",
      useCaseQ: "Where should I start if I want to build my own DeepSeek Harness plugin?",
      useCaseA: "Pick an actively maintained starter template in this category and follow dshfind's plugin development lessons and official Develop docs to run your first plugin locally.",
    },
    ja: {
      summary: "リソースカテゴリには、Awesome リスト・プラグイン開発テンプレート・プロンプト集・サンプルリポジトリなど DSH 学習と開発の出発点となる資産が集まっています。",
      selectionTip: "初めて DSH プラグインを作るなら、このカテゴリの高スター TypeScript テンプレートと dshfind の無料講座・公式翻訳ドキュメントの組み合わせが最短です。",
      useCaseQ: "自作の DeepSeek Harness プラグインはどこから始めればよいですか？",
      useCaseA: "このカテゴリのスターターテンプレートをベースに、dshfind のプラグイン開発講座と公式ドキュメントを見ながら進めると短時間でローカル実行まで到達できます。",
    },
    ko: {
      summary: "리소스 카테고리는 Awesome 목록, 플러그인 스타터 템플릿, 프롬프트/규칙 모음, 예제 저장소 등 DSH 학습과 플러그인 제작의 출발점을 제공합니다.",
      selectionTip: "첫 DSH 플러그인을 만든다면 이 카테고리의 인기 TypeScript 템플릿과 dshfind 무료 강의·공식 번역 문서를 함께 참고하는 것이 가장 빠릅니다.",
      useCaseQ: "직접 DeepSeek Harness 플러그인을 만들고 싶은데 어디서 시작해야 하나요?",
      useCaseA: "이 카테고리의 스타터 템플릿 저장소를 클론한 뒤 dshfind의 플러그인 개발 강의와 공식 개발 문서를 따라가면 빠르게 로컬 실행까지 마칠 수 있습니다.",
    },
  },
};

/** 分类对应的推荐 Best 专题 slug */
export const CATEGORY_BEST_SLUG: Record<PluginCategory, string> = {
  skin: "themes-skins",
  ui: "ui-sidebar",
  agent: "multi-agent",
  memory: "memory",
  client: "remote-mobile",
  channel: "im-channels",
  tools: "coding-devtools",
  fun: "desktop-pet",
  resource: "agent-skills",
};

export interface CategoryGuideBundle {
  summary: string;
  selectionTip: string;
  faqs: FaqItem[];
  bestSlug: string;
}

export function buildCategoryGuide(
  category: PluginCategory,
  locale: Locale,
  categoryLabel: string,
  total: number,
  topPlugins: RealPlugin[],
): CategoryGuideBundle {
  const extra = getExtraLocale(locale);
  const g: LocalizedGuide = extra
    ? extra.categoryGuides[category]
    : GUIDES[category][locale as CoreLocale];
  const top3Names = topPlugins.slice(0, 3).map((p) => `${p.name} (${p.stars.toLocaleString("en-US")}★)`);
  const top3Text = top3Names.join(", ");
  const dlTop = [...topPlugins]
    .filter((p) => (p.downloads?.total ?? 0) > 0)
    .sort((a, b) => (b.downloads?.total ?? 0) - (a.downloads?.total ?? 0))[0];

  if (extra) {
    const ui = extra.ui;
    return {
      summary: g.summary,
      selectionTip: g.selectionTip,
      bestSlug: CATEGORY_BEST_SLUG[category],
      faqs: [
        {
          question: fmtTpl(ui.catFaqQ1, { name: categoryLabel }),
          answer: fmtTpl(ui.catFaqA1, {
            total: total.toLocaleString("en-US"),
            name: categoryLabel,
            top3: top3Text || "top plugins",
          }),
        },
        { question: g.useCaseQ, answer: g.useCaseA },
        {
          question: fmtTpl(ui.catFaqQ3, { name: categoryLabel }),
          answer: fmtTpl(ui.catFaqA3, { tip: g.selectionTip }),
        },
      ],
    };
  }

  const dynamicFaqs: Record<CoreLocale, FaqItem[]> = {
    zh: [
      {
        question: `2026 年最受欢迎的 DeepSeek Harness ${categoryLabel}插件有哪些？`,
        answer: `根据 dshfind 每日同步的 GitHub Star 与质量评分数据，当前 ${categoryLabel}分类共收录 ${total.toLocaleString("en-US")} 款插件，头部代表包括 ${top3Text || "榜单前排插件"}${dlTop ? `；累计下载量领先的是 ${dlTop.name}（${formatDownloads(dlTop.downloads!.total)}）` : ""}。`,
      },
      {
        question: g.useCaseQ,
        answer: g.useCaseA,
      },
      {
        question: `如何挑选靠谱的 DSH ${categoryLabel}插件？`,
        answer: `${g.selectionTip} 你可以直接对比上方 Top 5 对比表中的周增速、累计下载量与 dshfind 质量评分，点击任意插件进入详情页即可复制验证过的安装命令。`,
      },
    ],
    en: [
      {
        question: `What are the most popular DeepSeek Harness ${categoryLabel} plugins in 2026?`,
        answer: `dshfind currently tracks ${total.toLocaleString("en-US")} ${categoryLabel} plugins synced daily from GitHub. Leading repositories include ${top3Text || "top-ranked entries above"}${dlTop ? `, with ${dlTop.name} leading tracked downloads (${formatDownloads(dlTop.downloads!.total)})` : ""}.`,
      },
      {
        question: g.useCaseQ,
        answer: g.useCaseA,
      },
      {
        question: `How do I choose the right DSH ${categoryLabel} plugin?`,
        answer: `${g.selectionTip} Compare stars, weekly growth, downloads, and dshfind quality scores in the top-5 table above, then open any plugin page for its verified install command.`,
      },
    ],
    ja: [
      {
        question: `2026 年に人気の DeepSeek Harness ${categoryLabel} プラグインはどれですか？`,
        answer: `dshfind は現在 ${total.toLocaleString("en-US")} 件の ${categoryLabel} プラグインを毎日同期しています。上位には ${top3Text || "上位リポジトリ"} などがあります${dlTop ? `（ダウンロード首位は ${dlTop.name}：${formatDownloads(dlTop.downloads!.total)}）` : ""}。`,
      },
      {
        question: g.useCaseQ,
        answer: g.useCaseA,
      },
      {
        question: `信頼できる DSH ${categoryLabel} プラグインの選び方は？`,
        answer: `${g.selectionTip} 上部のトップ 5 比較表でスター数・週間増加・ダウンロード数・品質スコアを確認し、詳細ページからインストールコマンドをコピーできます。`,
      },
    ],
    ko: [
      {
        question: `2026년 가장 인기 있는 DeepSeek Harness ${categoryLabel} 플러그인은 무엇인가요?`,
        answer: `dshfind는 현재 ${total.toLocaleString("en-US")}개의 ${categoryLabel} 플러그인을 매일 동기화합니다. 주요 상위 프로젝트로는 ${top3Text || "상위 목록"} 등이 있습니다${dlTop ? ` (다운로드 선두: ${dlTop.name}, ${formatDownloads(dlTop.downloads!.total)})` : ""}.`,
      },
      {
        question: g.useCaseQ,
        answer: g.useCaseA,
      },
      {
        question: `믿을 만한 DSH ${categoryLabel} 플러그인은 어떻게 고르나요?`,
        answer: `${g.selectionTip} 상단 Top 5 비교표에서 스타 수, 주간 성장, 다운로드 수, dshfind 품질 점수를 확인한 뒤 상세 페이지에서 설치 명령을 바로 복사할 수 있습니다.`,
      },
    ],
  };

  return {
    summary: g.summary,
    selectionTip: g.selectionTip,
    faqs: dynamicFaqs[locale as CoreLocale],
    bestSlug: CATEGORY_BEST_SLUG[category],
  };
}
