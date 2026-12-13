import { IS_WINDOWS, isWeb } from "@/lib/platform";
import { CLI_DISPLAY_NAMES } from "@/components/foundations/icons/engine-brands";
import { shortcutActions } from "@/features/shortcuts/actions";
import { BETA_FEATURES } from "./beta-features";
import { ENGINE_IDS, type EngineId } from "./providers";
import type { SettingsSearchEntry } from "./settings-search";

/**
 * Builtin pages' search index (`settings-search.ts` holds the mechanism): one
 * block per page, in rail order, so coverage is readable in one place — a page
 * whose block is missing is a page whose rows cannot be searched yet.
 *
 * Every `anchor` must exist on that page as a `SettingsRow anchor=` (or the
 * literal `data-setting-anchor` attribute where the row is hand-rolled);
 * `builtin-search.test.tsx` renders each page and fails on either direction of
 * drift (a declared row that never renders, a rendered row nobody indexed).
 *
 * Rows generated from a catalog are mapped from that catalog instead of being
 * spelled out (shortcuts, 内测功能) — the page renders `anchor={action.id}`
 * from the same list, so the two cannot drift.
 *
 * Pages whose content is entirely the user's data (归档管理's session list,
 * 用量's charts, 关于's community block) index nothing: their page name is
 * the entry, and searching *their* content is a data search, not a settings
 * search. Pages whose lists hang off a fixed control index that control
 * instead: 工作区 的 分组/项目/已授权目录 sections, the Skills and
 * 智能体与提示词 pane tabs.
 */

/** 通用 (`GeneralSection.tsx` + `PromptHistorySettings.tsx`): every row of the
 *  page, in the order the page renders them, so results read in page order. */
const generalEntries: SettingsSearchEntry[] = [
  // 外观
  {
    page: "general",
    anchor: "theme",
    labelKey: "settings.theme",
    sectionKey: "settings.appearance",
  },
  {
    page: "general",
    anchor: "themePreset",
    labelKey: "settings.themePreset",
    sectionKey: "settings.appearance",
    keywords: ["paper", "geek", "暖纸", "极客", "风格"],
  },
  // 标题栏样式只在 Windows 渲染（`IS_WINDOWS`）；其他平台不索引，避免搜索结果
  // 命中一个当前平台根本没渲染的行。
  ...(IS_WINDOWS
    ? [
        {
          page: "general",
          anchor: "titlebar",
          labelKey: "settings.titlebar",
          sectionKey: "settings.appearance",
        } satisfies SettingsSearchEntry,
      ]
    : []),
  {
    page: "general",
    anchor: "language",
    labelKey: "settings.language",
    sectionKey: "settings.appearance",
  },
  {
    page: "general",
    anchor: "uiZoom",
    labelKey: "settings.uiZoom",
    sectionKey: "settings.appearance",
  },
  {
    page: "general",
    anchor: "typographyAdvanced",
    labelKey: "settings.typographyAdvanced",
    sectionKey: "settings.appearance",
  },
  {
    page: "general",
    anchor: "uiFontSize",
    labelKey: "settings.uiFontSize",
    sectionKey: "settings.appearance",
    activatorAnchor: "typographyAdvanced",
  },
  {
    page: "general",
    anchor: "contentFontSize",
    labelKey: "settings.contentFontSize",
    sectionKey: "settings.appearance",
    activatorAnchor: "typographyAdvanced",
  },
  {
    page: "general",
    anchor: "codeFontSize",
    labelKey: "settings.codeFontSize",
    sectionKey: "settings.appearance",
    activatorAnchor: "typographyAdvanced",
  },
  {
    page: "general",
    anchor: "uiFontWeight",
    labelKey: "settings.uiFontWeight",
    sectionKey: "settings.appearance",
    activatorAnchor: "typographyAdvanced",
  },
  {
    page: "general",
    anchor: "chatWideLayout",
    labelKey: "settings.chatWideLayout",
    sectionKey: "settings.appearance",
    // 「宽幕布」是自有叫法，搜索习惯里的宽度说法另外补。
    keywords: ["wide", "width", "layout", "full width", "宽度", "全宽", "留白"],
  },
  {
    page: "general",
    anchor: "chatColumnWidth",
    labelKey: "settings.chatColumnWidth",
    sectionKey: "settings.appearance",
    keywords: ["column", "width", "reading", "留白", "宽度", "行宽", "750", "960", "1200"],
  },
  {
    page: "general",
    anchor: "fontFamily",
    labelKey: "settings.fontFamily",
    sectionKey: "settings.appearance",
  },
  {
    page: "general",
    anchor: "codeFontFamily",
    labelKey: "settings.codeFontFamily",
    sectionKey: "settings.appearance",
  },
  {
    page: "general",
    anchor: "sidebarThreadLimit",
    labelKey: "settings.sidebarThreadLimit",
    sectionKey: "settings.appearance",
  },
  // 行为
  {
    page: "general",
    anchor: "sendShortcut",
    labelKey: "settings.sendShortcut",
    sectionKey: "settings.behavior",
  },
  {
    page: "general",
    anchor: "thinkingAutoCollapse",
    labelKey: "settings.thinkingAutoCollapse",
    sectionKey: "settings.behavior",
  },
  {
    page: "general",
    anchor: "promptHistory",
    labelKey: "settings.promptHistory",
    sectionKey: "settings.behavior",
  },
  {
    page: "general",
    anchor: "fileTreeHideIgnored",
    labelKey: "settings.fileTreeHideIgnored",
    sectionKey: "settings.behavior",
    keywords: ["gitignore", ".gitignore", "ignored", "hidden", "file tree", "忽略", "隐藏", "文件树"],
  },
  // 输入历史：行标题带条数（管理历史记录 ({{count}})），搜索结果里去掉计数。
  {
    page: "general",
    anchor: "promptHistoryManage",
    labelKey: "settings.promptHistoryManageTitle",
    sectionKey: "settings.promptHistoryManage",
  },
  {
    page: "general",
    anchor: "notifications",
    labelKey: "settings.notificationsEnabled",
    sectionKey: "settings.behavior",
    keywords: ["系统通知", "通知提醒", "消息提醒", "notification", "notify"],
  },
  ...(IS_WINDOWS && !isWeb
    ? [
        {
          page: "general",
          anchor: "notificationSoundEnabled",
          labelKey: "settings.notificationSoundEnabled",
          sectionKey: "settings.behavior",
          keywords: ["通知提示音", "通知声音", "notification sound"],
        } satisfies SettingsSearchEntry,
      ]
    : []),
  {
    page: "general",
    anchor: "notifyOnCompletion",
    labelKey: "settings.notifyOnCompletion",
    sectionKey: "settings.behavior",
    keywords: ["对话完成提醒", "完成通知", "completion notification"],
  },
  {
    page: "general",
    anchor: "notifyOnQuestion",
    labelKey: "settings.notifyOnQuestion",
    sectionKey: "settings.behavior",
    keywords: ["提问提醒", "交互提醒", "审批提醒", "question notification"],
  },
  {
    page: "general",
    anchor: "notifyOnInterrupted",
    labelKey: "settings.notifyOnInterrupted",
    sectionKey: "settings.behavior",
    keywords: ["中断提醒", "API中断提醒", "连接断开提醒", "interrupted notification"],
  },
  {
    page: "general",
    anchor: "notifyOnError",
    labelKey: "settings.notifyOnError",
    sectionKey: "settings.behavior",
    keywords: ["异常提醒", "错误提醒", "失败提醒", "error notification"],
  },
  {
    page: "general",
    anchor: "notifyWhenUnfocusedOnly",
    labelKey: "settings.notifyWhenUnfocusedOnly",
    sectionKey: "settings.behavior",
    keywords: ["后台提醒", "仅未激活提醒", "unfocused"],
  },
];

/** 快捷键 (`ShortcutsSection.tsx`): one row per action in the metadata table,
 *  breadcrumbed by its group (会话 / 应用 / 面板 …). The page's own filter box
 *  is unrelated — it narrows the page, not the searched index. */
const shortcutEntries: SettingsSearchEntry[] = shortcutActions.map((action) => ({
  page: "shortcuts",
  anchor: action.id,
  labelKey: action.labelKey,
  sectionKey: `shortcuts.groups.${action.category}`,
}));

/** 网络与远程 (`NetworkSection.tsx`): 远程访问（默认页签）+ 网络代理。 */
const networkEntries: SettingsSearchEntry[] = [
  {
    page: "network",
    anchor: "networkWebAccessTab",
    labelKey: "settings.webAccess",
    activatorAnchor: "networkWebAccessTab",
  },
  {
    page: "network",
    anchor: "networkProxyTab",
    labelKey: "settings.proxy",
    activatorAnchor: "networkProxyTab",
    keywords: ["proxy", "http", "socks", "代理"],
  },
  { page: "network", anchor: "webLanTab", labelKey: "settings.webLan", sectionKey: "settings.webAccess" },
  { page: "network", anchor: "webWanTab", labelKey: "settings.webWan", sectionKey: "settings.webAccess" },
  {
    page: "network",
    anchor: "webAuth",
    labelKey: "settings.webAuth",
    sectionKey: "settings.webAccess",
    activatorAnchor: "webWanTab",
  },
  {
    page: "network",
    anchor: "webDevices",
    labelKey: "settings.webDevices",
    sectionKey: "settings.webAccess",
    activatorAnchor: "webWanTab",
  },
  {
    page: "network",
    anchor: "webRelay",
    labelKey: "settings.webRelay",
    sectionKey: "settings.webAccess",
    activatorAnchor: "webWanTab",
  },
  {
    page: "network",
    anchor: "webRelayDeploy",
    labelKey: "settings.webRelayDeploy",
    sectionKey: "settings.webAccess",
    activatorAnchor: "webWanTab",
  },
  {
    page: "network",
    anchor: "proxyEnabled",
    labelKey: "settings.proxyEnabled",
    sectionKey: "settings.proxy",
    activatorAnchor: "networkProxyTab",
  },
  {
    page: "network",
    anchor: "proxyAddress",
    labelKey: "settings.proxyAddress",
    sectionKey: "settings.proxy",
    activatorAnchor: "networkProxyTab",
  },
];

/** 模型与 CLI (`CliHubSection.tsx`): one searchable entry per engine chip so
 *  typing any engine name or CLI keyword jumps straight to that engine. */
function cliHubEntry(engine: EngineId): SettingsSearchEntry {
  return {
    page: "cli",
    anchor: `cliTab:${engine}`,
    labelText: CLI_DISPLAY_NAMES[engine],
    sectionKey: "settings.modelsAndCli",
    activatorAnchor: `cliTab:${engine}`,
    keywords: [engine, "cli", "model", "provider", "channel", "模型", "渠道", "供应商", "引擎"],
  };
}

/** 智能体与提示词 (`AgentsPromptsSection.tsx`): 智能体 + 提示词双页签。 */
const agentsEntries: SettingsSearchEntry[] = [
  {
    page: "agents",
    anchor: "agentsTab",
    labelKey: "settings.agents",
    activatorAnchor: "agentsTab",
  },
  {
    page: "agents",
    anchor: "promptsTab",
    labelKey: "settings.prompts",
    activatorAnchor: "promptsTab",
    keywords: ["prompt", "template", "提示词"],
  },
  {
    page: "agents",
    anchor: "custom",
    labelKey: "settings.agentTabCustom",
    sectionKey: "settings.agents",
    activatorAnchor: "custom",
  },
  {
    page: "agents",
    anchor: "builtIn",
    labelKey: "settings.agentTabBuiltIn",
    sectionKey: "settings.agents",
    activatorAnchor: "builtIn",
  },
];

/** 能力扩展 → Skills (`SkillsSection.tsx`): its three panes (我的 Skills / 发现
 *  / 使用情况). */
const skillsEntries: SettingsSearchEntry[] = (
  ["installed", "discover", "usage"] as const
).map((tab) => ({
  page: "skills",
  anchor: tab,
  labelKey: `skills.tabs.${tab}`,
  activatorAnchor: tab,
}));

/** 工作区与数据 (`WorkspaceDataSection.tsx`): 工作区 + 归档会话双页签。 */
const workspaceEntries: SettingsSearchEntry[] = [
  {
    page: "workspaces",
    anchor: "workspacesTab",
    labelKey: "settings.workspaces",
    activatorAnchor: "workspacesTab",
  },
  {
    page: "workspaces",
    anchor: "archivedSessionsTab",
    labelKey: "settings.archivedSessions",
    activatorAnchor: "archivedSessionsTab",
    keywords: ["archive", "archived", "归档"],
  },
  {
    page: "workspaces",
    anchor: "workspaceGroups",
    labelKey: "settings.workspaceGroups",
    sectionKey: "settings.workspaces",
  },
  {
    page: "workspaces",
    anchor: "projects",
    labelKey: "settings.projects",
    sectionKey: "settings.workspaces",
  },
  ...(isWeb
    ? []
    : [
        {
          page: "workspaces",
          anchor: "grantedRoots",
          labelKey: "settings.grantedRoots",
          sectionKey: "settings.workspaces",
        } satisfies SettingsSearchEntry,
      ]),
];

/** 关于与高级 (`AboutAdvancedSection.tsx`): 关于与更新 / 内测功能 / 性能诊断。 */
const aboutEntries: SettingsSearchEntry[] = [
  {
    page: "about",
    anchor: "aboutOverviewTab",
    labelKey: "settings.aboutAndUpdates",
    activatorAnchor: "aboutOverviewTab",
  },
  {
    page: "about",
    anchor: "aboutBetaTab",
    labelKey: "settings.betaFeatures",
    activatorAnchor: "aboutBetaTab",
    keywords: ["beta", "experimental", "内测", "实验"],
  },
  {
    page: "about",
    anchor: "aboutDiagnosticsTab",
    labelKey: "diagnostics.title",
    activatorAnchor: "aboutDiagnosticsTab",
    keywords: ["performance", "diagnostics", "性能", "诊断"],
  },
  { page: "about", anchor: "appVersion", labelText: "CC GUI", sectionKey: "settings.aboutAndUpdates" },
  {
    page: "about",
    anchor: "checkUpdates",
    labelKey: "settings.checkUpdates",
    sectionKey: "settings.aboutAndUpdates",
    keywords: ["update", "version", "更新", "版本"],
  },
  ...(isWeb
    ? []
    : [
        {
          page: "about",
          anchor: "analytics",
          labelKey: "settings.analyticsTitle",
          sectionKey: "settings.aboutAndUpdates",
          keywords: ["analytics", "telemetry", "统计"],
        } satisfies SettingsSearchEntry,
      ]),
  ...BETA_FEATURES.map(
    (feature) =>
      ({
        page: "about",
        anchor: feature.id,
        labelKey: feature.labelKey,
        sectionKey: "settings.betaFeatures",
        activatorAnchor: "aboutBetaTab",
      }) satisfies SettingsSearchEntry,
  ),
  {
    page: "about",
    anchor: "renderScan",
    labelKey: "diagnostics.renderPanelTitle",
    sectionKey: "diagnostics.title",
    activatorAnchor: "aboutDiagnosticsTab",
    keywords: ["react-scan"],
  },
];

export const builtinSearchEntries: SettingsSearchEntry[] = [
  ...generalEntries,
  ...shortcutEntries,
  ...workspaceEntries,
  ...ENGINE_IDS.map(cliHubEntry),
  ...agentsEntries,
  ...skillsEntries,
  ...networkEntries,
  ...aboutEntries,

  // 插件翻译（PluginTranslationSection.tsx）：插件中心「翻译」用的引擎与模型。
  {
    page: "pluginTranslation",
    anchor: "translationEngine",
    labelKey: "settings.translationEngine",
    sectionKey: "settings.pluginTranslation",
    keywords: ["translate", "translation", "翻译", "перевод"],
  },
  {
    page: "pluginTranslation",
    anchor: "translationModel",
    labelKey: "settings.translationModel",
    sectionKey: "settings.pluginTranslation",
    keywords: ["translate", "translation", "翻译", "model"],
  },
];
