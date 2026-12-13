import { lazy, Suspense, type ComponentType } from "react";
import { useTranslation } from "react-i18next";
import Settings from "lucide-react/dist/esm/icons/settings";
import Keyboard from "lucide-react/dist/esm/icons/keyboard";
import Globe from "lucide-react/dist/esm/icons/globe";
import FolderSymlink from "lucide-react/dist/esm/icons/folder-symlink";
import Info from "lucide-react/dist/esm/icons/info";
import Bot from "lucide-react/dist/esm/icons/bot";
import Sparkles from "lucide-react/dist/esm/icons/sparkles";
import Plug from "lucide-react/dist/esm/icons/plug";
import Languages from "lucide-react/dist/esm/icons/languages";
import Terminal from "lucide-react/dist/esm/icons/terminal";
import i18n from "@/lib/i18n";
import { settingsRegistry } from "@ccgui/plugin-sdk";
import { GeneralSection } from "./GeneralSection";
import { CliHubSection } from "./CliHubSection";
import {
  AboutAdvancedSection,
  AgentsPromptsSection,
  NetworkSection,
  WorkspaceDataSection,
} from "./MergedSettingsSections";
import { ShortcutsSection } from "@/features/shortcuts/ShortcutsSection";
import { TRANSLATION_SETTINGS_PAGE } from "@/features/plugins/hub/translation/execution-view";
import { PluginTranslationSection } from "./PluginTranslationSection";
import { builtinSearchEntries } from "./builtin-search";
import { registerSettingsSearchEntries } from "./settings-search";

/**
 * Builtin settings sections, streamlined into 4 cohesive rail groups (10 core
 * entries, fitting one viewport without scrolling):
 *   - Preferences (`system`):         通用 / 快捷键 / 工作区与数据
 *   - AI & Capabilities (`capabilities`): 模型与 CLI / 智能体与提示词 / Skills / MCP
 *   - System & More (`misc`):         网络与远程 / 关于与高级
 *   - Plugins (`plugins`):            插件翻译 (+ installed plugin sections)
 *
 * Legacy `?page=` deep links (`proxy`, `webAccess`, `cli:<engine>`, `dsh`,
 * `archivedSessions`, `prompts`, `update`, `betaFeatures`, `diagnostics`) are
 * normalized in `SettingsPage.tsx` and pre-select the right inner tab/engine.
 */

// 页面内部的搜索行索引（settings-search.ts）：跟页面一起注册。
registerSettingsSearchEntries(builtinSearchEntries);

/* ----------------------------------------------------------- Preferences */
settingsRegistry.register({
  id: "general",
  key: "general",
  label: () => i18n.t("settings.general"),
  icon: Settings,
  group: "system",
  order: 0,
  component: GeneralSection,
});
settingsRegistry.register({
  id: "shortcuts",
  key: "shortcuts",
  label: () => i18n.t("shortcuts.sectionTitle"),
  icon: Keyboard,
  group: "system",
  order: 1,
  component: ShortcutsSection,
});
settingsRegistry.register({
  id: "workspaces",
  key: "workspaces",
  label: () => i18n.t("settings.workspaceAndData"),
  icon: FolderSymlink,
  group: "system",
  order: 2,
  component: WorkspaceDataSection,
});

/* ------------------------------------------------------ AI & Capabilities */
function lazySection(
  loader: () => Promise<{ default: ComponentType }>,
): ComponentType {
  const Lazy = lazy(loader);
  return function LazySettingsSection() {
    const { t } = useTranslation();
    return (
      <Suspense
        fallback={
          <p className="py-8 text-body-2-regular text-text-tertiary">
            {t("common.loading")}
          </p>
        }
      >
        <Lazy />
      </Suspense>
    );
  };
}

const LazySkillsSection = lazySection(() =>
  import("@/features/skills/SkillsSection").then((module) => ({
    default: module.SkillsSection,
  })),
);
const LazyMcpSection = lazySection(() =>
  import("@/features/mcp/McpSection").then((module) => ({
    default: module.McpSection,
  })),
);

settingsRegistry.register({
  id: "cli",
  key: "cli",
  label: () => i18n.t("settings.modelsAndCli"),
  icon: Terminal,
  group: "capabilities",
  order: 0,
  component: CliHubSection,
});
settingsRegistry.register({
  id: "agents",
  key: "agents",
  label: () => i18n.t("settings.agentsAndPrompts"),
  icon: Bot,
  group: "capabilities",
  order: 1,
  component: AgentsPromptsSection,
});
settingsRegistry.register({
  id: "skills",
  key: "skills",
  label: () => i18n.t("settings.skills"),
  icon: Sparkles,
  group: "capabilities",
  order: 2,
  component: LazySkillsSection,
});
settingsRegistry.register({
  id: "mcp",
  key: "mcp",
  label: () => i18n.t("settings.mcp"),
  icon: Plug,
  group: "capabilities",
  order: 3,
  component: LazyMcpSection,
});

/* ---------------------------------------------------------- System & More */
settingsRegistry.register({
  id: "network",
  key: "network",
  label: () => i18n.t("settings.networkAndRemote"),
  icon: Globe,
  group: "misc",
  order: 0,
  component: NetworkSection,
});
settingsRegistry.register({
  id: "about",
  key: "about",
  label: () => i18n.t("settings.aboutAndAdvanced"),
  icon: Info,
  group: "misc",
  order: 1,
  component: AboutAdvancedSection,
});

/* --------------------------------------------------------------- Plugins */
settingsRegistry.register({
  id: TRANSLATION_SETTINGS_PAGE,
  key: TRANSLATION_SETTINGS_PAGE,
  label: () => i18n.t("settings.pluginTranslation"),
  icon: Languages,
  group: "plugins",
  order: -1,
  component: PluginTranslationSection,
});
