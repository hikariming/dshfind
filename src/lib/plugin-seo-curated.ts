/**
 * Top 20 high-impression GSC & ecosystem pillar plugins:
 * Curated bilingual (zh/en) SEO enrichment — intro, highlights, and FAQs.
 *
 * Used on `/[locale]/plugins/[owner]/[repo]` as a fallback/augmentation when D1
 * `plugin_i18n` lacks an intro/highlights, and to emit rich FAQPage JSON-LD
 * for high-search-volume plugins stuck on SERP positions 6–9.
 *
 * Keys are lowercase `owner/repo` so lookup is case-insensitive.
 */
import type { FaqItem } from "./structured-data";

export interface CuratedPluginSeoLocale {
  intro: string;
  highlights: string[];
  faq: FaqItem[];
}

export interface CuratedPluginSeo {
  zh: CuratedPluginSeoLocale;
  en: CuratedPluginSeoLocale;
}

export const CURATED_PLUGIN_SEO: Record<string, CuratedPluginSeo> = {
  "ebony-vinyl/dsh-our-free-model": {
    zh: {
      intro:
        "dsh-our-free-model 是 DeepSeek Harness (DSH) 生态人气最高的免费模型接入插件。安装后无需注册账号、无需绑定银行卡或手填 API Key，即可在 DSH 中直接调用包括 DeepSeek V4.1 Flash、Kimi K3 等在内的多款前沿大模型，特别适合新手零门槛体验 DSH 生态与日常高频问答。",
      highlights: [
        "零门槛免 API Key：安装启用即可直接对话与调用工具，省去繁琐的密钥申请流程",
        "多前沿模型一键切换：支持 DeepSeek V4.1 Flash、Kimi K3 等主流免费模型通道",
        "轻量无侵入集成：遵循 DSH 标准模型提供者规范，可与记忆、MCP、皮肤等插件无缝搭配",
        "社区高人气维护：近 10 万 Star 的现象级插件，遇到节点变动时社区响应迅速",
      ],
      faq: [
        {
          question: "dsh-our-free-model 真的完全免费、不用填 API Key 吗？",
          answer:
            "是的，安装并启用该插件后即可直接使用内置的免费模型通道，无需额外登录或填写个人 API Key。如用于重要生产开发，建议同时配置一个自有 API Key 或本地 Ollama 作为备用。",
        },
        {
          question: "如何在 DeepSeek Harness 中安装和启用 dsh-our-free-model？",
          answer:
            "直接复制本页顶部的安装命令在 DSH 终端执行，或在内置插件市场搜索 dsh-our-free-model 一键安装，重启会话后在模型列表中选择对应免费模型即可。",
        },
      ],
    },
    en: {
      intro:
        "dsh-our-free-model is the most popular zero-key free model provider plugin for DeepSeek Harness (DSH). After installation, you can immediately use frontier models such as DeepSeek V4.1 Flash and Kimi K3 with no account signup or API key configuration.",
      highlights: [
        "Zero-key setup: start chatting and running agent tools right after installation",
        "Multiple frontier models: quick switching across DeepSeek V4.1 Flash, Kimi K3, and other supported free endpoints",
        "Standard DSH provider interface: works cleanly alongside memory, MCP, and UI skin plugins",
        "Massive community adoption: fast updates whenever upstream free endpoints rotate",
      ],
      faq: [
        {
          question: "Does dsh-our-free-model require an API key or registration?",
          answer:
            "No. Once installed and enabled in DeepSeek Harness, it provides built-in free model endpoints without requiring a personal API key. For mission-critical production coding, keeping a BYOK or Ollama fallback is still recommended.",
        },
        {
          question: "How do I install dsh-our-free-model in DSH?",
          answer:
            "Copy the install command at the top of this page and run it in your DSH environment, or install it from the built-in plugin market, then select one of its models in your active session.",
        },
      ],
    },
  },

  "awesome-dsh-plugin/awesome-dsh-plugin": {
    zh: {
      intro:
        "awesome-dsh-plugin 是 DeepSeek Harness 社区最知名的开源插件精选导航仓库，按分类收录了免费模型、长期记忆、MCP 工具、语音 TTS、皮肤主题与客户端等核心扩展。结合 dshfind 的每日同步评分、下载量与一键安装命令，可以更高效地完成插件筛选。",
      highlights: [
        "全生态分类索引：覆盖 Agent、记忆、渠道、客户端、皮肤、工具等主流方向",
        "社区共建维护：通过 PR 持续收录新晋高星 DSH 插件与实用技巧",
        "与 dshfind 互补：在 dshfind 可直接查看榜单内每款插件的实时评分、周增速与安装命令",
      ],
      faq: [
        {
          question: "awesome-dsh-plugin 和 dshfind 插件市场有什么区别？",
          answer:
            "awesome-dsh-plugin 是 GitHub 上人工维护的精选 Markdown 清单；dshfind 每日自动同步全网近 4 万个 DSH 仓库，提供实时 Star 增长、多维质量评分、搜索筛选和一键安装命令，两者搭配使用效率最高。",
        },
      ],
    },
    en: {
      intro:
        "awesome-dsh-plugin is the flagship community-curated Awesome list for DeepSeek Harness (DSH), cataloging top plugins across free models, memory, MCP tools, voice/TTS, themes, and desktop clients.",
      highlights: [
        "Comprehensive category index spanning agents, memory, channels, skins, and developer tools",
        "Community-maintained via pull requests with rapid discovery of emerging DSH repos",
        "Pairs directly with dshfind's live scores, install commands, and /best/awesome-dsh-plugins ranking",
      ],
      faq: [
        {
          question: "How does awesome-dsh-plugin relate to dshfind?",
          answer:
            "awesome-dsh-plugin is a curated GitHub Markdown list, while dshfind automatically indexes and scores the entire DSH ecosystem daily with copy-paste install commands and side-by-side comparisons.",
        },
      ],
    },
  },

  "bruc3van/awesome-dsh-plugin-pro": {
    zh: {
      intro:
        "awesome-dsh-plugin-pro 是社区维护的增强版 DeepSeek Harness 插件合集，补充收录了更多进阶工作流、效率工具与二次开发插件，适合已经熟悉基础插件、想深度定制 DSH 的进阶用户。",
      highlights: [
        "进阶插件补充：覆盖自动化工作流、开发调试与小众高价值工具",
        "结构化目录分类，方便按使用场景快速检索",
      ],
      faq: [
        {
          question: "awesome-dsh-plugin-pro 适合什么用户？",
          answer:
            "适合已经安装完核心免费模型与基础插件，希望继续发掘进阶效率工具与社区黑科技插件的 DSH 重度用户。",
        },
      ],
    },
    en: {
      intro:
        "awesome-dsh-plugin-pro is an extended community catalog of DeepSeek Harness plugins highlighting advanced workflows, power-user utilities, and specialized integrations.",
      highlights: [
        "Focuses on power-user workflows and niche productivity plugins",
        "Clean topical grouping for quick discovery alongside dshfind's automated index",
      ],
      faq: [
        {
          question: "How is awesome-dsh-plugin-pro different from awesome-dsh-plugin?",
          answer:
            "It provides an alternative community curation with additional advanced workflow and utility recommendations.",
        },
      ],
    },
  },

  "yuuyuko-uu/dsh-fish-memory": {
    zh: {
      intro:
        "dsh-fish-memory 是 DeepSeek Harness 社区高人气的轻量级长期记忆插件，旨在解决 AI 对话“鱼的记忆”——跨会话忘记用户偏好、项目背景与历史约定的痛点。部署轻量、开箱即用，非常适合个人日常助手与角色陪伴场景。",
      highlights: [
        "跨会话长期记忆：自动沉淀关键事实与用户偏好，重启会话依然记得上下文",
        "轻量低开销：相比重型图数据库记忆方案，配置更简单、资源占用更低",
        "与 DSH 角色/情绪插件兼容性好，适合打造有连续记忆的专属 Agent",
      ],
      faq: [
        {
          question: "dsh-fish-memory 和 dsh-memory-evolve 应该怎么选？",
          answer:
            "如果追求开箱即用、配置简单且偏重日常对话/陪伴记忆，推荐 dsh-fish-memory；如果需要结构化知识演化与更复杂的长期记忆检索，可以对比测试 dsh-memory-evolve。",
        },
      ],
    },
    en: {
      intro:
        "dsh-fish-memory is a popular lightweight persistent memory plugin for DeepSeek Harness that prevents your agent from forgetting user preferences, project details, and past context across sessions.",
      highlights: [
        "Persistent cross-session recall for preferences, facts, and ongoing tasks",
        "Lightweight footprint with minimal configuration compared to heavy external memory stacks",
        "Pairs smoothly with companion, mood, and voice plugins in DSH",
      ],
      faq: [
        {
          question: "How does dsh-fish-memory compare with dsh-memory-evolve?",
          answer:
            "dsh-fish-memory prioritizes lightweight, plug-and-play personal memory, whereas dsh-memory-evolve emphasizes structured self-evolving memory pipelines.",
        },
      ],
    },
  },

  "csyangwen/dsh-memory-evolve": {
    zh: {
      intro:
        "dsh-memory-evolve 是 DeepSeek Harness 生态中高评分的自进化记忆插件（近千 Star）。它不仅保存对话记录，还能在多轮交互中持续提炼、合并与演化长期记忆，帮助 Agent 越用越懂你的代码库与工作习惯。",
      highlights: [
        "自进化记忆机制：自动归纳、去重并更新过时记忆，避免上下文越来越臃肿",
        "高工程质量：代码结构清晰，在 dshfind 质量评分中名列前茅",
        "适合重度编程与长期项目协作场景，大幅减少重复交代背景信息的成本",
      ],
      faq: [
        {
          question: "dsh-memory-evolve 会显著增加 Token 消耗吗？",
          answer:
            "插件通过记忆提炼与按需召回控制注入上下文的长度，相比把完整历史聊天塞进上下文反而更省 Token。",
        },
      ],
    },
    en: {
      intro:
        "dsh-memory-evolve is a high-scoring, self-evolving memory plugin for DeepSeek Harness that distills, consolidates, and updates long-term knowledge across sessions so your agent improves over time.",
      highlights: [
        "Self-evolving memory compaction keeps recall sharp without bloating context windows",
        "Strong engineering quality and active maintenance reflected in top dshfind scores",
        "Ideal for long-running coding projects and persistent workflow assistants",
      ],
      faq: [
        {
          question: "Does dsh-memory-evolve bloat prompt token usage?",
          answer:
            "No — it summarizes and selectively retrieves relevant memory snippets rather than replaying raw conversation logs.",
        },
      ],
    },
  },

  "yuuyuko-uu/dsh-tts-bridge": {
    zh: {
      intro:
        "dsh-tts-bridge 是 DeepSeek Harness 的语音合成（TTS）桥接插件，能将 AI 回复实时转换为自然流畅的语音播报。适合语音陪伴、桌面播报、免盯屏听代码解释或与情绪/皮肤插件联动的沉浸式体验。",
      highlights: [
        "灵活 TTS 桥接：支持对接主流本地或云端语音合成引擎，自由切换音色",
        "流式低延迟播报：边生成边朗读，显著缩短等待语音开口的延迟",
        "可与 dsh-feiyu-mood、dsh-fish-memory 组合打造完整视听陪伴工作台",
      ],
      faq: [
        {
          question: "dsh-tts-bridge 支持本地免费语音合成吗？",
          answer:
            "支持通过桥接配置接入本地 TTS 服务或免费在线语音接口，具体支持的后端与配置项可在插件 README 与本页安装说明中查看。",
        },
      ],
    },
    en: {
      intro:
        "dsh-tts-bridge connects DeepSeek Harness to text-to-speech (TTS) engines so agent replies are spoken aloud in real time — ideal for hands-free coding updates, voice companions, and accessibility.",
      highlights: [
        "Flexible TTS bridge supporting local and cloud voice synthesis backends",
        "Low-latency playback so replies start speaking while streaming",
        "Combines well with mood, skin, and persistent memory plugins",
      ],
      faq: [
        {
          question: "Can dsh-tts-bridge work with local or free TTS backends?",
          answer:
            "Yes. Its bridge architecture lets you wire local TTS servers or supported free cloud voices without changing your core DSH setup.",
        },
      ],
    },
  },

  "lxj5820/dsh-boot-animation": {
    zh: {
      intro:
        "dsh-boot-animation 是 DeepSeek Harness 热门开机动画插件，为 DSH 启动过程注入炫酷的自定义开屏动画与过渡动效，告别枯燥的黑屏/白屏加载，深受个性化装机玩家喜爱。",
      highlights: [
        "自定义开机动画：支持替换专属动画素材，打造独一无二的 DSH 启动仪式感",
        "轻量无卡顿：仅在启动阶段播放，不影响日常对话与代码执行性能",
        "社区衍生生态丰富：可与 dsh-video-skin 等视觉皮肤插件搭配使用",
      ],
      faq: [
        {
          question: "dsh-boot-animation 会拖慢 DSH 的正常启动速度吗？",
          answer:
            "插件利用宿主初始化窗口播放动画，通常可配置播放时长或跳过策略，不会对日常使用造成明显负担。",
        },
      ],
    },
    en: {
      intro:
        "dsh-boot-animation adds customizable startup animations and splash transitions to DeepSeek Harness, turning routine launches into a polished, personalized experience.",
      highlights: [
        "Supports custom boot animation assets for a personalized DSH launch screen",
        "Runs only during startup with zero runtime impact on coding sessions",
        "Pairs cleanly with dsh-video-skin and other visual theme plugins",
      ],
      faq: [
        {
          question: "Does dsh-boot-animation slow down DeepSeek Harness startup?",
          answer:
            "It plays during initialization and keeps runtime overhead minimal once your workspace is ready.",
        },
      ],
    },
  },

  "yiheng-guo/dsh-boot-animation-pro": {
    zh: {
      intro:
        "dsh-boot-animation-pro 是开机动画的进阶增强版，提供更丰富的动效预设、精细化参数调节与更流畅的过渡表现，适合追求高定制化启动界面的 DSH 用户。",
      highlights: [
        "更多动效预设与自定义配置项，开箱即享高级感启动画面",
        "与主流 DSH 皮肤和桌面端保持良好兼容",
      ],
      faq: [
        {
          question: "dsh-boot-animation-pro 和原版 dsh-boot-animation 有什么区别？",
          answer:
            "Pro 版在预设效果、动画流畅度和自定义参数上做了进一步增强，两者二选一安装即可，避免启动动画冲突。",
        },
      ],
    },
    en: {
      intro:
        "dsh-boot-animation-pro extends DSH boot animations with extra presets, smoother transitions, and finer customization controls.",
      highlights: [
        "Expanded animation presets and visual tuning options",
        "Clean compatibility with popular DSH desktop clients and skins",
      ],
      faq: [
        {
          question: "Should I install both dsh-boot-animation and dsh-boot-animation-pro?",
          answer:
            "Install one at a time so their startup hooks do not conflict.",
        },
      ],
    },
  },

  "something11235/dsh-video-skin": {
    zh: {
      intro:
        "dsh-video-skin 让你可以将 MP4/WebM 动态视频设置为 DeepSeek Harness 的背景皮肤，支持透明度与模糊度调节，瞬间把命令行/工作台变成极具氛围感的动态桌面。",
      highlights: [
        "动态视频背景：支持导入自定义本地视频作为 DSH 界面皮肤",
        "可读性优化：支持调整遮罩透明度与文字对比度，炫酷的同时不伤眼",
        "搭配开机动画与主题色插件，可一键打造二次元或赛博朋克风工作台",
      ],
      faq: [
        {
          question: "使用 dsh-video-skin 会不会很占内存或显卡？",
          answer:
            "建议使用 1080p 以下、码率适中的短视频循环播放，并开启硬件加速，日常占用可控制在很低水平。",
        },
      ],
    },
    en: {
      intro:
        "dsh-video-skin turns local MP4/WebM videos into dynamic background skins for DeepSeek Harness, complete with overlay opacity controls to keep code and chat readable.",
      highlights: [
        "Custom video background support for a personalized DSH workspace",
        "Adjustable dim/blur overlays to preserve text contrast",
        "Pairs well with boot animations and custom theme palettes",
      ],
      faq: [
        {
          question: "Does dsh-video-skin use a lot of CPU or GPU?",
          answer:
            "Using a short, moderate-bitrate 1080p loop with hardware acceleration keeps resource usage low during coding sessions.",
        },
      ],
    },
  },

  "yuuyuko-uu/dsh-feiyu-mood": {
    zh: {
      intro:
        "dsh-feiyu-mood 是 DeepSeek Harness 的情绪状态与氛围陪伴插件，为你的 AI 助手引入动态心情与互动反馈，让冷冰冰的终端/工作台更有温度和生命力。",
      highlights: [
        "动态情绪反馈：根据对话内容与交互状态展现丰富的情绪变化",
        "极简轻量，与同作者的 dsh-fish-memory、dsh-tts-bridge 生态联动极佳",
      ],
      faq: [
        {
          question: "dsh-feiyu-mood 会影响正常的写代码任务吗？",
          answer:
            "不会。情绪展示独立于核心工具调用逻辑，可随时在插件设置中开关或调整展示风格。",
        },
      ],
    },
    en: {
      intro:
        "dsh-feiyu-mood adds dynamic mood states and expressive companion feedback to DeepSeek Harness, making daily sessions feel livelier without getting in the way of real work.",
      highlights: [
        "Dynamic mood indicators reacting to your ongoing conversation",
        "Designed to pair smoothly with dsh-fish-memory and dsh-tts-bridge",
      ],
      faq: [
        {
          question: "Does dsh-feiyu-mood interfere with coding tools?",
          answer:
            "No — it focuses on companion feedback and can be toggled cleanly in plugin settings.",
        },
      ],
    },
  },

  "dingminhua/dsh-connect-workbuddy": {
    zh: {
      intro:
        "dsh-connect-workbuddy 是高星热门桥接插件（2,600+ Star），用于将 DeepSeek Harness 无缝对接到 WorkBuddy 生态与协作工作流中，打通模型能力与日常办公/团队协同场景。",
      highlights: [
        "无缝打通 DSH 与 WorkBuddy：统一模型与插件能力，减少多端切换",
        "社区高星验证，配置步骤清晰，适合企业与高频办公用户",
      ],
      faq: [
        {
          question: "安装 dsh-connect-workbuddy 需要什么前置条件？",
          answer:
            "确保本机已安装兼容版本的 DeepSeek Harness 与 WorkBuddy 环境，再按本页安装命令接入并完成基础配置即可。",
        },
      ],
    },
    en: {
      intro:
        "dsh-connect-workbuddy bridges DeepSeek Harness with WorkBuddy workflows (2,600+ stars), bringing DSH plugins and model routing directly into daily productivity setups.",
      highlights: [
        "Connects DSH capabilities directly into WorkBuddy workflows",
        "Battle-tested by a large community with clear setup documentation",
      ],
      faq: [
        {
          question: "What do I need before installing dsh-connect-workbuddy?",
          answer:
            "Have a compatible DeepSeek Harness installation and WorkBuddy environment ready, then run the install command shown above.",
        },
      ],
    },
  },

  "c1overzz/dsh-bili-scroll": {
    zh: {
      intro:
        "dsh-bili-scroll 是 DeepSeek Harness 生态爆火的 B 站刷视频/摸鱼插件（1,500+ Star），让你在等待长任务运行或写代码间隙直接在 DSH 内流畅浏览 B 站内容，是社区讨论度最高的趣味扩展之一。",
      highlights: [
        "工作台内刷 B 站：无需频繁切屏，在等待模型推理或构建时轻松放松",
        "社区超 1,500 Star 的现象级趣味插件，操作顺手、键盘友好",
      ],
      faq: [
        {
          question: "dsh-bili-scroll 会消耗我的大模型 Token 吗？",
          answer:
            "纯浏览和刷视频界面不会把视频流塞进主会话上下文，因此不会额外消耗大模型 Token。",
        },
      ],
    },
    en: {
      intro:
        "dsh-bili-scroll is a viral fun plugin for DeepSeek Harness (1,500+ stars) that lets you browse Bilibili feeds right inside your workspace while waiting on long builds or agent runs.",
      highlights: [
        "Browse Bilibili feeds directly inside DSH without constant window switching",
        "Keyboard-friendly controls and lightweight isolation from your main agent context",
      ],
      faq: [
        {
          question: "Does dsh-bili-scroll consume extra LLM tokens?",
          answer:
            "No — browsing feeds runs independently of your main agent prompt context.",
        },
      ],
    },
  },

  "a86582751/dsh-nexttavern": {
    zh: {
      intro:
        "dsh-nexttavern 将 SillyTavern / Next 风格的角色卡、世界书与沉浸式对话体验引入 DeepSeek Harness，让 DSH 不只是写代码工具，也能作为强大的本地角色扮演与长记忆对话平台。",
      highlights: [
        "兼容角色卡与世界书理念，大幅拓展 DSH 的创意写作与互动玩法",
        "与 DSH 免费模型及记忆插件天然互补，部署比独立酒馆更省心",
      ],
      faq: [
        {
          question: "dsh-nexttavern 可以配合 dsh-our-free-model 使用吗？",
          answer:
            "可以。DSH 的插件架构将模型提供者与对话界面解耦，配置好任意模型插件后即可在 dsh-nexttavern 中调用。",
        },
      ],
    },
    en: {
      intro:
        "dsh-nexttavern brings Tavern-style character cards, lorebooks, and immersive multi-turn roleplay workflows into DeepSeek Harness.",
      highlights: [
        "Character card and lorebook workflow integrated natively into DSH",
        "Works cleanly with any DSH model provider and memory plugin",
      ],
      faq: [
        {
          question: "Can dsh-nexttavern use free model plugins in DSH?",
          answer:
            "Yes. Because DSH decouples model providers from UI/memory plugins, any active DSH model provider works with it.",
        },
      ],
    },
  },

  "kingcharleslzy-ai/dsh-purge": {
    zh: {
      intro:
        "dsh-purge（社区维护版，1.8 万+ Star）是 DeepSeek Harness 的必备系统维护与诊断瑞士军刀，提供宿主环境兼容检查、一键状态诊断、提示词管理、安全更新以及本机备份回滚能力。",
      highlights: [
        "全能诊断与修复：快速排查插件冲突、依赖异常与宿主版本不兼容问题",
        "本机备份与一键回滚：升级或折腾新插件前先备份，出问题秒级恢复",
        "内置提示词与配置管理，适合重度插件玩家长期常驻",
      ],
      faq: [
        {
          question: "什么时候最需要安装 dsh-purge？",
          answer:
            "当你安装了十几个以上插件、准备升级 DSH 宿主版本，或者遇到启动报错/配置错乱需要一键诊断与备份回滚时，dsh-purge 是最省心的工具。",
        },
      ],
    },
    en: {
      intro:
        "dsh-purge (18,000+ stars) is the essential community maintenance toolkit for DeepSeek Harness — covering host compatibility checks, diagnostics, prompt management, safe updates, and local backup/rollback.",
      highlights: [
        "One-stop health diagnostics for plugin conflicts and host version mismatches",
        "Local snapshot backup and fast rollback before major upgrades",
        "Built-in prompt and configuration management for power users",
      ],
      faq: [
        {
          question: "When should I use dsh-purge?",
          answer:
            "Install it whenever you manage many DSH plugins, troubleshoot startup errors, or want reliable local backups before upgrading.",
        },
      ],
    },
  },

  "zhu1090093659/dsh-web": {
    zh: {
      intro:
        "dsh-web 是拥有 1 万+ Star 的 DeepSeek Harness Web 插件聚合生态与创意工坊方案，支持在浏览器中直接运行、管理与分发各类 Web 形态的 DSH 插件，跨平台零客户端安装成本。",
      highlights: [
        "浏览器即工作台：支持创意工坊式插件发现与一键启用",
        "跨平台友好：Windows、macOS、Linux 乃至平板浏览器均可统一访问",
      ],
      faq: [
        {
          question: "dsh-web 和 dsh-desktop 应该怎么选？",
          answer:
            "需要跨设备通过浏览器访问或团队共享部署选 dsh-web；追求本地文件系统深度集成与原生桌面体验则推荐 dsh-desktop。",
        },
      ],
    },
    en: {
      intro:
        "dsh-web (10,000+ stars) brings a browser-based plugin aggregation ecosystem and workshop experience to DeepSeek Harness with zero native client install friction.",
      highlights: [
        "Browser-native workspace with workshop-style plugin distribution",
        "Consistent cross-platform access across desktop and tablet browsers",
      ],
      faq: [
        {
          question: "How do I choose between dsh-web and dsh-desktop?",
          answer:
            "Choose dsh-web for browser-first and multi-device access; choose dsh-desktop for deeper native OS integration.",
        },
      ],
    },
  },

  "zwkit/dshweb": {
    zh: {
      intro:
        "zwkit/dshweb 是一款轻量级 DeepSeek Harness Web 客户端实现，帮助开发者通过简洁的网页界面快速连接与操作 DSH 实例。",
      highlights: [
        "轻量 Web 界面，部署简单、响应迅速",
        "适合个人自托管或局域网内通过浏览器访问本地 DSH 服务",
      ],
      faq: [
        {
          question: "还有哪些高星 DSH Web 客户端可以对比？",
          answer:
            "可以在 dshfind 的「Web / 桌面与第三方客户端」精选专题（/best/dsh-web-clients）中横向对比 zhu1090093659/dsh-web、dsh-desktop 与 dsh-Go。",
        },
      ],
    },
    en: {
      intro:
        "zwkit/dshweb is a lightweight Web client for connecting to and controlling a DeepSeek Harness instance from your browser.",
      highlights: [
        "Minimal web UI footprint with straightforward setup",
        "Handy for personal self-hosting and LAN browser access",
      ],
      faq: [
        {
          question: "What other DSH web and desktop clients should I compare?",
          answer:
            "Check /best/dsh-web-clients on dshfind to compare zhu1090093659/dsh-web, dsh-desktop, and dsh-Go side by side.",
        },
      ],
    },
  },

  "anywhere-labs/dsh-desktop": {
    zh: {
      intro:
        "anywhere-labs/dsh-desktop 是 DeepSeek Harness 生态星标最高（3.7 万+ Star）的现代化桌面端解决方案。贯彻“万物皆插件、桌面本身也是插件”的设计哲学，提供丝滑的图形化会话、插件管理与多窗口工作流。",
      highlights: [
        "全图形化桌面工作台：零命令行门槛管理插件、模型与会话",
        "高度可扩展的插件化架构，支持自定义皮肤、侧边栏与工具面板",
        "3.7 万+ Star 社区背书，迭代活跃、跨平台体验成熟",
      ],
      faq: [
        {
          question: "dsh-desktop 支持直接安装社区里的 DSH 插件吗？",
          answer:
            "支持。它原生兼容 DeepSeek Harness 插件体系，安装后即可配合免费模型、记忆、MCP 和皮肤等生态插件使用。",
        },
      ],
    },
    en: {
      intro:
        "anywhere-labs/dsh-desktop (37,000+ stars) is the leading modern desktop client for DeepSeek Harness, built around the 'everything is a plugin' architecture with a polished GUI for plugins, sessions, and workflows.",
      highlights: [
        "Polished graphical desktop workspace with zero CLI friction",
        "Extensible plugin-first shell supporting skins, sidebars, and MCP tools",
        "Backed by 37,000+ stars and rapid community iteration",
      ],
      faq: [
        {
          question: "Does anywhere-labs/dsh-desktop support standard DSH plugins?",
          answer:
            "Yes — it is built natively for the DeepSeek Harness plugin ecosystem.",
        },
      ],
    },
  },

  "dataelement/dsh-desktop": {
    zh: {
      intro:
        "dataelement/dsh-desktop（DSHDesktop，2 万+ Star）是另一款广受好评的 DeepSeek Harness 桌面客户端，主打开箱即用、稳定可靠与面向日常办公/研发团队的顺手交互体验。",
      highlights: [
        "稳定易用的桌面端发行版，安装引导清晰，适合不想折腾环境的新手",
        "2 万+ Star 开源团队维护，更新节奏稳健",
      ],
      faq: [
        {
          question: "dataelement/dsh-desktop 和 anywhere-labs/dsh-desktop 怎么选？",
          answer:
            "两者都是高星旗舰桌面端：anywhere-labs 版更强调极客级全插件化扩展，dataelement 版偏重开箱即用与稳定桌面体验，建议在 dshfind 查看最新活跃度与系统适配情况按需选择。",
        },
      ],
    },
    en: {
      intro:
        "dataelement/dsh-desktop (DSHDesktop, 20,000+ stars) is a polished, ready-to-run desktop distribution for DeepSeek Harness designed for smooth daily productivity.",
      highlights: [
        "Turnkey desktop installation with clean onboarding for newcomers",
        "Actively maintained with 20,000+ GitHub stars",
      ],
      faq: [
        {
          question: "How does dataelement/dsh-desktop compare to anywhere-labs/dsh-desktop?",
          answer:
            "Both are flagship desktop clients — compare their latest release cadence, OS support, and scores directly on dshfind.",
        },
      ],
    },
  },

  "ccch1mneyyy/dsh-go": {
    zh: {
      intro:
        "dsh-Go（5.7 万+ Star）把 DeepSeek Harness 装进口袋：既支持在手机本机直接运行，也能随时随地远程遥控家里或公司的电脑端 DSH，是移动办公与远程操控场景的绝对王者。",
      highlights: [
        "手机本机运行 + 远程遥控双模式，通勤或外出时也能继续推进任务",
        "5.7 万+ Star 现象级移动端生态项目，连接稳定、交互专为小屏优化",
      ],
      faq: [
        {
          question: "用 dsh-Go 远程控制电脑安全吗？",
          answer:
            "请按官方文档启用鉴权与加密通道，避免将未认证端口直接暴露在公网。",
        },
      ],
    },
    en: {
      intro:
        "dsh-Go (57,000+ stars) puts DeepSeek Harness in your pocket — run DSH directly on mobile or remotely control your desktop Harness from anywhere.",
      highlights: [
        "Dual mode: native mobile execution plus remote desktop control",
        "Mobile-first UI backed by 57,000+ GitHub stars",
      ],
      faq: [
        {
          question: "How should I secure remote control with dsh-Go?",
          answer:
            "Always follow the repository's authentication and encrypted tunnel guidelines rather than exposing unauthenticated ports publicly.",
        },
      ],
    },
  },

  "dsh-market/dsh-market": {
    zh: {
      intro:
        "dsh-market（1.4 万+ Star）是运行在 DeepSeek Harness 内部的可视化插件市场，支持直接在客户端里浏览、搜索并一键安装插件，是新手装机的首选入口插件之一。",
      highlights: [
        "客户端内可视化逛插件：告别手敲长仓库名，搜索后点一下即可安装",
        "1.4 万+ Star 生态基础设施，与 dshfind 网页端评分榜单形成完美互补",
      ],
      faq: [
        {
          question: "装了 dsh-market 还需要用 dshfind 吗？",
          answer:
            "dsh-market 适合在客户端内快速点选安装；dshfind 覆盖全网近 4 万仓库并提供多维质量评分、风险预警、日韩英文文档与同类横向对比，先在 dshfind 选好再安装更不容易踩坑。",
        },
      ],
    },
    en: {
      intro:
        "dsh-market (14,000+ stars) is an in-app visual plugin marketplace for DeepSeek Harness that lets you browse, search, and install plugins in one click without leaving DSH.",
      highlights: [
        "In-app browsing, search, and one-click installation",
        "Complements dshfind's full-ecosystem scoring, risk flags, and comparisons",
      ],
      faq: [
        {
          question: "How do dsh-market and dshfind complement each other?",
          answer:
            "Use dshfind to compare quality scores, risk warnings, and alternatives across 39,000+ repos, then install effortlessly via dsh-market or the copy-paste command.",
        },
      ],
    },
  },
};

export function getCuratedPluginSeo(fullName: string, locale: string): CuratedPluginSeoLocale | null {
  const entry = CURATED_PLUGIN_SEO[fullName.toLowerCase()];
  if (!entry) return null;
  return locale === "zh" ? entry.zh : entry.en;
}
