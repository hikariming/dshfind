// 由 scripts/gen-docs-manifest.mjs 从 Turso docs_pages 生成——请勿手改。
// 存在的意义是让 /docs 索引页与 sitemap 在构建期零数据库依赖：CF 构建机拿不到
// Worker 的运行时 secret，构建期查库会返回空，/docs 会烤成空页面（revalidate
// 86400，最长空 24 小时），docs 的 URL 也会整批从 sitemap 缺席。
// 正文不在这里——那是几 MB 语料，只在运行时按需从 Turso 取。
// 改完文档（sync-official-docs / apply-docs-translations）后跑 pnpm gen:docs 刷新。
// 生成时间：2026-12-16T09:32:45.130Z

export interface DocManifestEntry {
  section: string;
  slug: string;
  navOrder: number;
  /**
   * locale → 标题。**键即"这篇实际入库了哪些语言"**：
   * sitemap 据此避免为尚未翻译的语言发出 404 的 URL。
   */
  titles: Record<string, string>;
  /**
   * 各语言 updated_at 的最大值（ISO）。sitemap 的 <lastmod> 用它。
   *
   * 没有这个字段时 docs 分片的 272 条 URL 一个 lastmod 都不带，Google 只能靠
   * 自己的启发式决定要不要重爬——对一个新站就是极慢。空串表示 DB 里没记时间，
   * 此时不发 lastmod（缺失好过瞎填：lastmod 不准会让 Google 学会忽略这个字段）。
   */
  updatedAt: string;
}

export const docManifest: DocManifestEntry[] = [
  {
    section: "cookbook",
    slug: "adding-a-conversation-node",
    navOrder: 10,
    titles: {"de":"Einen Web-Client-Konversationsknoten hinzufügen","en":"Add a Web Client conversation node","es":"Añadir un nodo de conversación al Web Client","fr":"Ajouter un nœud de conversation au Web Client","ja":"Web Client の Conversation Node を追加する","ko":"Web Client Conversation Node 추가하기","pt":"Adicionar um nó de conversa ao Web Client","ru":"Добавление узла беседы в Web Client","zh":"添加 Web Client Conversation Node"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "cookbook",
    slug: "adding-a-package",
    navOrder: 20,
    titles: {"de":"Kochbuch: Ein Workspace-Paket hinzufügen","en":"Cookbook: adding a workspace package","es":"Recetario: añadir un paquete de workspace","fr":"Cookbook : ajouter un package de workspace","ja":"実践手引き：workspace パッケージを追加する","ko":"실전 안내: workspace 패키지 추가하기","pt":"Cookbook: adicionando um pacote de workspace","ru":"Рецепт: добавление пакета рабочего пространства","zh":"实操手册：添加 workspace 包"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "cookbook",
    slug: "adding-a-settings-card",
    navOrder: 30,
    titles: {"de":"Cookbook: Eine Einstellungskarte hinzufügen","en":"Cookbook: adding a settings card","es":"Recetario: añadir una tarjeta de ajustes","fr":"Cookbook : ajouter une carte de paramètres","ja":"Cookbook：設定カードを追加する","ko":"Cookbook: 설정 카드 추가하기","pt":"Receita: adicionando um card de configurações","ru":"Рецепт: добавление карточки настроек","zh":"Cookbook: 新增设置卡片"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "cookbook",
    slug: "adding-a-tool",
    navOrder: 40,
    titles: {"de":"Referenz zur Tool-Entwicklung","en":"Tool authoring reference","es":"Referencia de creación de herramientas","fr":"Référence de création d'outils","ja":"ツール作成リファレンス","ko":"툴 작성 레퍼런스","pt":"Referência de criação de ferramentas","ru":"Справочник по созданию инструментов","zh":"工具编写参考"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "cookbook",
    slug: "adding-a-vendored-package",
    navOrder: 50,
    titles: {"de":"Cookbook: Ein Vendored-Paket hinzufügen","en":"Cookbook: adding a vendored package","es":"Recetario: añadir un paquete vendorizado","fr":"Cookbook : ajouter un paquet vendorisé","ja":"実践手引き：vendored パッケージを追加する","ko":"실전 안내: vendored 패키지 추가하기","pt":"Cookbook: adicionando um pacote vendorizado","ru":"Рецепт: добавление вендорного пакета","zh":"实操手册：添加一个 vendored 包"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "cookbook",
    slug: "adding-an-llm-adapter",
    navOrder: 60,
    titles: {"de":"Cookbook: Einen LLM-Adapter hinzufügen","en":"Cookbook: adding an LLM adapter","es":"Recetario: añadir un adaptador de LLM","fr":"Cookbook : ajouter un adaptateur LLM","ja":"実践手引き：LLM アダプタを追加する","ko":"실전 안내: LLM 어댑터 추가하기","pt":"Cookbook: adicionando um adaptador de LLM","ru":"Рецепт: добавление LLM-адаптера","zh":"实操手册：添加 LLM（大语言模型）适配器"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "cookbook",
    slug: "extension-cookbook",
    navOrder: 70,
    titles: {"de":"Cookbook: Formen von Erweiterungs-Plugins","en":"Cookbook: extension plugin shapes","es":"Recetario: formas de plugins de extensión","fr":"Cookbook : formes de plugins d'extension","ja":"実践手引き：拡張プラグインの形","ko":"실전 안내: 확장 플러그인의 형태","pt":"Cookbook: formatos de plugins de extensão","ru":"Cookbook: формы плагинов-расширений","zh":"实操手册：扩展插件形态"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "cookbook",
    slug: "maintaining-dsh-code-review",
    navOrder: 80,
    titles: {"de":"Wartung des Skills dsh-code-review","en":"Maintaining the dsh-code-review skill","es":"Mantenimiento de la skill dsh-code-review","fr":"Maintenance de la skill dsh-code-review","ja":"dsh-code-review skill を保守する","ko":"dsh-code-review skill 유지보수하기","pt":"Mantendo a skill dsh-code-review","ru":"Сопровождение навыка dsh-code-review","zh":"维护 dsh-code-review skill"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "cookbook",
    slug: "responding-to-pr-review-on-a-stack",
    navOrder: 90,
    titles: {"de":"Auf Review-Kommentare in einer gestapelten PR-Kette reagieren","en":"Responding to review across a stacked PR chain","es":"Responder a la revisión en una cadena de PR apilados","fr":"Répondre à une revue à travers une chaîne de PR empilées","ja":"積み重ねた PR チェーンでレビュー指摘に応える","ko":"쌓아 올린 PR 체인에서 리뷰 의견에 응답하기","pt":"Respondendo a revisões em uma cadeia de PRs empilhados","ru":"Реакция на ревью в цепочке stacked PR","zh":"在堆叠 PR 链中回应评审意见"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "develop",
    slug: "basic/config",
    navOrder: 10,
    titles: {"de":"Plugin-Konfiguration","en":"Plugin configuration","es":"Configuración de plugins","fr":"Configuration des plugins","ja":"プラグインの設定","ko":"플러그인 설정","pt":"Configuração de plugins","ru":"Конфигурация плагина","zh":"插件配置"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "develop",
    slug: "basic",
    navOrder: 20,
    titles: {"de":"Dein erstes Plugin","en":"Your first plugin","es":"Tu primer plugin","fr":"Votre premier plugin","ja":"最初のプラグイン","ko":"첫 번째 플러그인","pt":"Seu primeiro plugin","ru":"Ваш первый плагин","zh":"第一个插件"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "develop",
    slug: "basic/publish",
    navOrder: 30,
    titles: {"de":"Ein Plugin paketieren und installieren","en":"Package and install a plugin","es":"Empaquetar e instalar un plugin","fr":"Empaqueter et installer un plugin","ja":"プラグインのパッケージ化とインストール","ko":"플러그인 패키징과 설치","pt":"Empacotar e instalar um plugin","ru":"Упаковка и установка плагина","zh":"打包与安装插件"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "develop",
    slug: "basic/tool",
    navOrder: 40,
    titles: {"de":"Ein Tool erstellen","en":"Build a tool","es":"Crear una herramienta","fr":"Créer un outil","ja":"ツールを作る","ko":"도구 만들기","pt":"Criar uma ferramenta","ru":"Создание инструмента","zh":"开发一个工具"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "develop",
    slug: "framework/events",
    navOrder: 50,
    titles: {"de":"Ereignissystem","en":"Event system","es":"Sistema de eventos","fr":"Système d'événements","ja":"イベントシステム","ko":"이벤트 시스템","pt":"Sistema de eventos","ru":"Система событий","zh":"事件系统"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "develop",
    slug: "framework",
    navOrder: 60,
    titles: {"de":"Plugins und Lebenszyklus","en":"Plugins and lifecycle","es":"Plugins y ciclo de vida","fr":"Plugins et cycle de vie","ja":"プラグインとライフサイクル","ko":"플러그인과 생명주기","pt":"Plugins e ciclo de vida","ru":"Плагины и жизненный цикл","zh":"插件与生命周期"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "develop",
    slug: "framework/service",
    navOrder: 70,
    titles: {"de":"Services und Abhängigkeiten","en":"Services and dependencies","es":"Servicios y dependencias","fr":"Services et dépendances","ja":"サービスと依存","ko":"서비스와 의존성","pt":"Serviços e dependências","ru":"Сервисы и зависимости","zh":"服务与依赖"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "develop",
    slug: "practice",
    navOrder: 80,
    titles: {"de":"Entwurf einer Fähigkeit mit drei Rollen","en":"Three-role capability design","es":"Diseño de capacidades de tres roles","fr":"Conception de capacités à trois rôles","ja":"能力を担う 3 つの役割の設計","ko":"능력을 맡는 세 가지 역할 설계","pt":"Design de capacidade com três papéis","ru":"Проектирование возможностей с тремя ролями","zh":"能力的三种角色设计"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "develop",
    slug: "practice/llm-adapter",
    navOrder: 90,
    titles: {"de":"LLM-Adapter","en":"LLM adapters","es":"Adaptadores LLM","fr":"Adaptateurs LLM","ja":"LLM アダプタ","ko":"LLM 어댑터","pt":"Adaptadores de LLM","ru":"Адаптеры LLM","zh":"LLM 适配器"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "guide",
    slug: "index",
    navOrder: 10,
    titles: {"de":"Die Web-Oberfläche verwenden","en":"Use the Web UI","es":"Usar la interfaz web","fr":"Utiliser l'interface Web","ja":"Web UI を使う","ko":"Web UI 사용하기","pt":"Usar a Web UI","ru":"Использование Web UI","zh":"使用 Web UI"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "guide",
    slug: "providers",
    navOrder: 20,
    titles: {"de":"Modelle konfigurieren","en":"Configure models","es":"Configurar modelos","fr":"Configurer les modèles","ja":"モデルを設定する","ko":"모델 설정하기","pt":"Configurar modelos","ru":"Настройка моделей","zh":"配置模型"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "guide",
    slug: "python-sdk",
    navOrder: 30,
    titles: {"de":"Erste Schritte mit dem Python SDK","en":"Get started with the Python SDK","es":"Primeros pasos con el SDK de Python","fr":"Prise en main du SDK Python","ja":"Python SDK クイックスタート","ko":"Python SDK 빠른 시작","pt":"Introdução ao SDK Python","ru":"Начало работы с Python SDK","zh":"Python SDK 快速上手"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "postmortem",
    slug: "0001-acp-default-export-drops-inject",
    navOrder: 10,
    titles: {"de":"Post-mortem 0001: ACP-Server stürzt beim Verbindungsaufbau ab – `export default` verwarf das `inject` des Plugins","en":"Post-mortem 0001: ACP server crashed on connect — `export default` dropped the plugin's `inject`","es":"Post-mortem 0001: el servidor ACP se bloqueó al conectarse — `export default` descartó el `inject` del plugin","fr":"Post-mortem 0001 : le serveur ACP plante à la connexion — `export default` a supprimé le `inject` du plugin","ja":"ポストモーテム 0001：ACP サーバーが接続時にクラッシュ——export default がプラグインの inject を落としていた","ko":"포스트모템 0001: ACP 서버가 연결 시 크래시 — export default가 플러그인의 inject를 떨어뜨렸다","pt":"Post-mortem 0001: o servidor ACP travou ao conectar — `export default` descartou o `inject` do plugin","ru":"Post-mortem 0001: ACP-сервер падал при подключении — `export default` отбрасывал `inject` плагина","zh":"事故复盘（postmortem）0001：ACP（Agent Client Protocol）服务器在连接时崩溃——`export default` 丢弃了插件的 `inject`"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "postmortem",
    slug: "0002-js-expression-disabled-filesystem-tools",
    navOrder: 20,
    titles: {"de":"Post-Mortem 0002: Dateisystem-Snapshot-Tools waren dauerhaft deaktiviert","en":"Post-mortem 0002: Filesystem snapshot tools were permanently disabled","es":"Post-mortem 0002: Las herramientas de snapshot del sistema de archivos quedaron deshabilitadas de forma permanente","fr":"Post-mortem 0002 : les outils d'instantané du système de fichiers étaient désactivés en permanence","ja":"ポストモーテム 0002：ファイルシステムのスナップショットツールが恒久的に無効化されていた","ko":"포스트모템 0002: 파일 시스템 스냅샷 툴이 영구히 비활성화되었다","pt":"Post-mortem 0002: As ferramentas de snapshot do sistema de arquivos foram desativadas permanentemente","ru":"Постмортем 0002: инструменты снапшотов файловой системы были постоянно отключены","zh":"事故复盘（postmortem） 0002：文件系统快照工具被永久禁用"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "postmortem",
    slug: "0003-web-agent-gui-feedback-loop",
    navOrder: 30,
    titles: {"de":"Post-mortem 0003: Web-Agent validierte einen Ersatzserver statt seiner aktuellen GUI","en":"Post-mortem 0003: Web agent validated a replacement server instead of its current GUI","es":"Post-mortem 0003: El agente Web validó un servidor de reemplazo en lugar de su GUI actual","fr":"Post-mortem 0003 : l'agent Web a validé un serveur de remplacement au lieu de sa GUI courante","ja":"ポストモーテム 0003：Web agent が現在の GUI ではなく代替サーバーを受け入れ検証していた","ko":"포스트모템 0003: Web agent가 현재 GUI가 아니라 대체 서버를 검수했다","pt":"Post-mortem 0003: O agente Web validou um servidor de substituição em vez da sua GUI atual","ru":"Post-mortem 0003: Web-агент проверял замещающий сервер вместо своего текущего GUI","zh":"事故复盘（postmortem） 0003：Web agent（智能体）验收了替代服务器，而非其当前 GUI"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "postmortem",
    slug: "0004-landlock-partial-notice-misclassified-child-failures",
    navOrder: 40,
    titles: {"de":"Post-mortem 0004: Landlock-Hinweis zur Teildurchsetzung klassifizierte Fehler von Kindprozessen falsch","en":"Post-mortem 0004: Landlock partial-enforcement notice misclassified child failures","es":"Post-mortem 0004: el aviso de aplicación parcial de Landlock clasificó erróneamente los fallos de procesos hijo","fr":"Post-mortem 0004 : la notification d'application partielle de Landlock a fait classer à tort des échecs de processus enfant","ja":"ポストモーテム 0004：Landlock の部分的強制通知により子プロセスの失敗が誤分類された","ko":"포스트모템 0004: Landlock 부분 강제 알림 때문에 자식 프로세스 실패가 잘못 분류되었다","pt":"Post-mortem 0004: o aviso de aplicação parcial do Landlock classificou incorretamente falhas do processo filho","ru":"Post-mortem 0004: уведомление Landlock о частичном применении ограничений ошибочно классифицировало сбои дочерних процессов","zh":"事故复盘（postmortem） 0004：Landlock 部分强制执行通知导致子进程失败被误归类"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "postmortem",
    slug: "README",
    navOrder: 50,
    titles: {"de":"Post-Mortems","en":"Post-mortems","es":"Post-mortems","fr":"Post-mortems","ja":"ポストモーテム（事後検証）","ko":"포스트모템(사후 검증)","pt":"Post-mortems","ru":"Постмортемы","zh":"事故复盘（postmortem）"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "agent-team",
    navOrder: 10,
    titles: {"de":"Agent Teams","en":"Agent Teams","es":"Equipos de Agentes","fr":"Équipes d'agents","ja":"Agent Teams","ko":"Agent Teams","pt":"Equipes de Agentes","ru":"Agent Teams","zh":"Agent Teams"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "approval",
    navOrder: 20,
    titles: {"de":"Benutzerfreigabe","en":"User Approval","es":"Aprobación del usuario","fr":"Approbation utilisateur","ja":"ユーザー承認","ko":"사용자 승인","pt":"Aprovação do Usuário","ru":"Одобрение пользователя","zh":"用户审批"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "attachment",
    navOrder: 30,
    titles: {"de":"Dauerhafte Bildanhänge","en":"Durable Image Attachments","es":"Adjuntos de imagen duraderos","fr":"Pièces jointes d'images durables","ja":"永続的な画像添付","ko":"영속 이미지 첨부","pt":"Anexos de Imagem Duráveis","ru":"Долговечные вложения-изображения","zh":"持久图片附件"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "client-modules",
    navOrder: 40,
    titles: {"de":"Client-Module","en":"Client Modules","es":"Módulos de cliente","fr":"Modules client","ja":"Client モジュール","ko":"Client 모듈","pt":"Módulos de Cliente","ru":"Клиентские модули","zh":"Client 模块"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "code-runtime",
    navOrder: 50,
    titles: {"de":"Code Runtime","en":"Code Runtime","es":"Code Runtime","fr":"Code Runtime","ja":"コードランタイム","ko":"코드 런타임","pt":"Code Runtime","ru":"Code Runtime","zh":"代码运行时"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "commands",
    navOrder: 60,
    titles: {"de":"Menschliche Befehle","en":"Human Commands","es":"Comandos humanos","fr":"Commandes humaines","ja":"ユーザーコマンド","ko":"사용자 명령","pt":"Comandos Humanos","ru":"Команды пользователя","zh":"用户命令"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "compaction",
    navOrder: 70,
    titles: {"de":"Compaction","en":"Compaction","es":"Compactación","fr":"Compaction","ja":"圧縮（compaction）","ko":"압축(compaction)","pt":"Compactação","ru":"Compaction","zh":"压缩（compaction）"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "core",
    navOrder: 80,
    titles: {"de":"Core","en":"Core","es":"Core","fr":"Core","ja":"コア","ko":"코어","pt":"Core","ru":"Core","zh":"核心"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "credentials",
    navOrder: 90,
    titles: {"de":"Benutzer-Credentials","en":"User Credentials","es":"Credenciales de usuario","fr":"Identifiants utilisateur","ja":"ユーザー資格情報","ko":"사용자 자격 증명","pt":"Credenciais do Usuário","ru":"Учётные данные пользователя","zh":"用户凭据"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "extensions",
    navOrder: 100,
    titles: {"de":"Erweiterungen","en":"Extensions","es":"Extensiones","fr":"Extensions","ja":"拡張","ko":"확장","pt":"Extensões","ru":"Расширения","zh":"扩展"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "feedback",
    navOrder: 110,
    titles: {"de":"Nachrichten-Feedback","en":"Message Feedback","es":"Comentarios sobre mensajes","fr":"Retour d'information sur les messages","ja":"メッセージフィードバック","ko":"메시지 피드백","pt":"Feedback de Mensagem","ru":"Обратная связь по сообщениям","zh":"消息反馈"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "filesystem",
    navOrder: 120,
    titles: {"de":"Dateisystem","en":"Filesystem","es":"Sistema de archivos","fr":"Système de fichiers","ja":"ファイルシステム","ko":"파일 시스템","pt":"Sistema de arquivos","ru":"Файловая система","zh":"文件系统"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "goal",
    navOrder: 130,
    titles: {"de":"Same-Session-Ziele","en":"Same-session goals","es":"Objetivos en la misma sesión","fr":"Objectifs dans la même session","ja":"同一セッション内ゴール","ko":"동일 세션 목표","pt":"Metas na mesma sessão","ru":"Цели в рамках одной сессии","zh":"同会话目标"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "invariants",
    navOrder: 140,
    titles: {"de":"Runtime-Invarianten","en":"Runtime Invariants","es":"Invariantes de runtime","fr":"Invariants d'exécution","ja":"ランタイム不変条件","ko":"런타임 불변식","pt":"Invariantes de Runtime","ru":"Инварианты времени выполнения","zh":"运行时不变式"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "jobs",
    navOrder: 150,
    titles: {"de":"Hintergrundaufgaben-Laufzeit","en":"Background Task Runtime","es":"Runtime de tareas en segundo plano","fr":"Runtime des tâches d'arrière-plan","ja":"バックグラウンドジョブ・ランタイム","ko":"백그라운드 작업 런타임","pt":"Runtime de Tarefas em Segundo Plano","ru":"Среда выполнения фоновых задач","zh":"后台任务运行时"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "llm-streaming",
    navOrder: 160,
    titles: {"de":"LLM-Streaming","en":"LLM Streaming","es":"Streaming de LLM","fr":"Streaming LLM","ja":"LLM ストリーミング","ko":"LLM 스트리밍","pt":"Streaming de LLM","ru":"Потоковая передача LLM","zh":"LLM（大语言模型）流式输出"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "lsp",
    navOrder: 170,
    titles: {"de":"LSP-Navigation","en":"LSP navigation","es":"Navegación LSP","fr":"Navigation LSP","ja":"LSP ナビゲーション","ko":"LSP 내비게이션","pt":"Navegação LSP","ru":"Навигация LSP","zh":"LSP 导航"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "permission-presets",
    navOrder: 180,
    titles: {"de":"Berechtigungs-Presets","en":"Permission Presets","es":"Presets de permisos","fr":"Préréglages de permissions","ja":"権限プリセット","ko":"권한 프리셋","pt":"Presets de Permissão","ru":"Пресеты разрешений","zh":"权限预设"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "persistence",
    navOrder: 190,
    titles: {"de":"Session-Persistenz","en":"Session Persistence","es":"Persistencia de sesiones","fr":"Persistance des sessions","ja":"セッション永続化","ko":"세션 지속화","pt":"Persistência de Sessão","ru":"Сохранение сессий","zh":"会话持久化"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "plan",
    navOrder: 200,
    titles: {"de":"Plan-Modus","en":"Plan Mode","es":"Modo Plan","fr":"Mode Plan","ja":"プランモード","ko":"플랜 모드","pt":"Modo Plan","ru":"Режим планирования","zh":"计划模式"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "README",
    navOrder: 210,
    titles: {"de":"Subsysteme","en":"Subsystems","es":"Subsistemas","fr":"Sous-systèmes","ja":"サブシステム","ko":"서브시스템","pt":"Subsistemas","ru":"Подсистемы","zh":"子系统"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "sandbox",
    navOrder: 220,
    titles: {"de":"Prozess-Sandbox","en":"Process Sandbox","es":"Sandbox de procesos","fr":"Sandbox de processus","ja":"プロセス・サンドボックス","ko":"프로세스 샌드박스","pt":"Sandbox de Processos","ru":"Песочница процессов","zh":"进程沙箱"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "schedule",
    navOrder: 230,
    titles: {"de":"Sitzungslokaler Zeitplan (Schedule)","en":"Session-local Schedule","es":"Schedule local a la sesión","fr":"Schedule local à la Session","ja":"Session 内限定の Schedule","ko":"Session 내부 전용 Schedule","pt":"Schedule local à Session","ru":"Session-local Schedule (расписание в рамках сессии)","zh":"仅限 Session 内的 Schedule"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "scope",
    navOrder: 240,
    titles: {"de":"Scoped Registration","en":"Scoped Registration","es":"Registro con ámbito (Scoped Registration)","fr":"Enregistrement à portée (Scoped Registration)","ja":"スコープ登録","ko":"스코프 등록","pt":"Registro com Escopo","ru":"Scoped Registration","zh":"作用域注册"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "session-projection",
    navOrder: 250,
    titles: {"de":"Session-Projektionen","en":"Session Projections","es":"Proyecciones de sesión","fr":"Projections de session","ja":"セッション投影","ko":"세션 투영","pt":"Projeções de Sessão","ru":"Проекции сессии","zh":"会话投影"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "session-query",
    navOrder: 260,
    titles: {"de":"Session-Abfrage","en":"Session Query","es":"Consulta de sesiones","fr":"Requête de session","ja":"セッションクエリ","ko":"세션 쿼리","pt":"Consulta de Sessão","ru":"Запросы к сессиям","zh":"会话查询"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "session-reference",
    navOrder: 270,
    titles: {"de":"Sitzungsreferenzen","en":"Session References","es":"Referencias de sesión","fr":"Références de session","ja":"セッション参照","ko":"세션 참조","pt":"Referências de Sessão","ru":"Ссылки на сессии","zh":"会话引用"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "session-telemetry",
    navOrder: 280,
    titles: {"de":"SessionTelemetryBackend","en":"SessionTelemetryBackend","es":"SessionTelemetryBackend","fr":"SessionTelemetryBackend","ja":"テレメトリ","ko":"텔레메트리","pt":"SessionTelemetryBackend","ru":"SessionTelemetryBackend","zh":"遥测（telemetry）"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "session-title",
    navOrder: 290,
    titles: {"de":"Sitzungstitel","en":"Session Titles","es":"Títulos de sesión","fr":"Titres de session","ja":"セッションタイトル","ko":"세션 제목","pt":"Títulos de Sessão","ru":"Заголовки сессий","zh":"会话标题"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "session",
    navOrder: 300,
    titles: {"de":"Sessions","en":"Sessions","es":"Sesiones","fr":"Sessions","ja":"セッション","ko":"세션","pt":"Sessões","ru":"Сессии","zh":"会话"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "settings",
    navOrder: 310,
    titles: {"de":"Benutzereinstellungen","en":"User Settings","es":"Configuración de usuario","fr":"Paramètres utilisateur","ja":"ユーザー設定","ko":"사용자 설정","pt":"Configurações do Usuário","ru":"Пользовательские настройки","zh":"用户设置"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "shell",
    navOrder: 320,
    titles: {"de":"Bash Executor","en":"Bash Executor","es":"Ejecutor de Bash","fr":"Exécuteur Bash","ja":"Bash 実行器","ko":"Bash 실행기","pt":"Executor Bash","ru":"Исполнитель bash","zh":"Bash 执行器"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "skills",
    navOrder: 330,
    titles: {"de":"Skills","en":"Skills","es":"Skills","fr":"Skills","ja":"Skills","ko":"Skills","pt":"Skills","ru":"Skills","zh":"Skills"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "spill",
    navOrder: 340,
    titles: {"de":"Spill-Speicher","en":"Spill Storage","es":"Almacenamiento de desbordamiento (Spill Storage)","fr":"Stockage de débordement (Spill)","ja":"spill ストレージ","ko":"spill 스토리지","pt":"Armazenamento de Spill","ru":"Хранилище spill","zh":"spill 存储"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "storage",
    navOrder: 350,
    titles: {"de":"Storage","en":"Storage","es":"Almacenamiento","fr":"Stockage","ja":"ストレージ","ko":"스토리지","pt":"Armazenamento","ru":"Хранилище","zh":"存储"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "subagent",
    navOrder: 360,
    titles: {"de":"Subagent","en":"Subagent","es":"Subagente","fr":"Subagent","ja":"Subagent","ko":"Subagent","pt":"Subagente","ru":"Субагент","zh":"Subagent"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "subprocess",
    navOrder: 370,
    titles: {"de":"Subprozess","en":"Subprocess","es":"Subproceso","fr":"Sous-processus","ja":"サブプロセス","ko":"서브프로세스","pt":"Subprocesso","ru":"Subprocess","zh":"子进程"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "system-prompt",
    navOrder: 380,
    titles: {"de":"Zusammenstellung des System-Prompts","en":"System Prompt Assembly","es":"Ensamblaje del prompt del sistema","fr":"Assemblage du prompt système","ja":"システムプロンプトの組み立て","ko":"시스템 프롬프트 조립","pt":"Montagem do System Prompt","ru":"Сборка системного промпта","zh":"系统提示词组装"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "terminal",
    navOrder: 390,
    titles: {"de":"Persistente PTY-Sitzungen","en":"Persistent PTY Sessions","es":"Sesiones PTY persistentes","fr":"Sessions PTY persistantes","ja":"永続 PTY セッション","ko":"영속 PTY 세션","pt":"Sessões PTY Persistentes","ru":"Постоянные PTY-сессии","zh":"持久 PTY 会话"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "token-meter",
    navOrder: 400,
    titles: {"de":"Token Meter","en":"Token Meter","es":"Medidor de tokens","fr":"Token Meter","ja":"Token 計量","ko":"Token 계량","pt":"Token Meter","ru":"Token Meter","zh":"Token 计量"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "tools",
    navOrder: 410,
    titles: {"de":"Tools","en":"Tools","es":"Herramientas","fr":"Outils","ja":"ツール","ko":"툴","pt":"Ferramentas","ru":"Инструменты","zh":"工具"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "typert",
    navOrder: 420,
    titles: {"de":"Typert-Remote-Aufrufe","en":"Typert remote calls","es":"Llamadas remotas de Typert","fr":"Appels distants Typert","ja":"Typert リモート呼び出し","ko":"Typert 원격 호출","pt":"Chamadas remotas do Typert","ru":"Удалённые вызовы Typert","zh":"Typert 远程调用"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "user-questions",
    navOrder: 430,
    titles: {"de":"Benutzerinteraktion","en":"User Interaction","es":"Interacción con el usuario","fr":"Interaction avec l'utilisateur","ja":"ユーザー対話","ko":"사용자 상호작용","pt":"Interação com o Usuário","ru":"Взаимодействие с пользователем","zh":"用户交互"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "web-server",
    navOrder: 440,
    titles: {"de":"HTTP-Server","en":"HTTP Server","es":"Servidor HTTP","fr":"Serveur HTTP","ja":"HTTP サーバー","ko":"HTTP 서버","pt":"Servidor HTTP","ru":"HTTP-сервер","zh":"HTTP 服务器"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "web",
    navOrder: 450,
    titles: {"de":"Webzugriff","en":"Web Access","es":"Acceso a la web","fr":"Accès au Web","ja":"Web アクセス","ko":"Web 접근","pt":"Acesso à Web","ru":"Веб-доступ","zh":"Web 访问"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "workflow",
    navOrder: 460,
    titles: {"de":"Workflow","en":"Workflow","es":"Workflow","fr":"Workflow","ja":"ワークフロー","ko":"워크플로","pt":"Workflow","ru":"Workflow","zh":"工作流"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
  {
    section: "subsystems",
    slug: "workspace",
    navOrder: 470,
    titles: {"de":"Workspaces","en":"Workspaces","es":"Espacios de trabajo","fr":"Espaces de travail","ja":"ワークスペース","ko":"워크스페이스","pt":"Workspaces","ru":"Рабочие пространства","zh":"工作区"},
    updatedAt: "2026-12-16T09:30:26.435Z",
  },
];

/** 某语言下的导航条目，按板块与 nav_order 排序。取代运行时的 getDocNav 查询。 */
export function docNavFor(
  locale: string,
): { section: string; slug: string; title: string; navOrder: number }[] {
  return docManifest
    .filter((d) => d.titles[locale])
    .map((d) => ({
      section: d.section,
      slug: d.slug,
      title: d.titles[locale],
      navOrder: d.navOrder,
    }))
    .sort(
      (a, b) =>
        a.section.localeCompare(b.section) ||
        a.navOrder - b.navOrder ||
        a.slug.localeCompare(b.slug),
    );
}
