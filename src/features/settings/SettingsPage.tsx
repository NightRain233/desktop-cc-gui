import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  SettingsShell,
  type SettingsNavGroup,
} from "@/components/application/settings/settings-shell";
import {
  pluginIdFromRegistryKey,
  settingsRegistry,
  useRegistry,
} from "@ccgui/plugin-sdk";
import { PluginBoundary } from "@/features/plugins/boundary/PluginBoundary";
import { pluginSettingsNavIcon } from "@/features/plugins/hub/PluginSettingsNavIcon";
import { settingsSearchEntries } from "./settings-search";
// Side-effect import: registers all builtin sections into settingsRegistry
// (and their page-internal search rows, see ./sections).
import "./sections";

/** A nav group plus its rail order, sorted before handing to the shell. */
type RailGroup = SettingsNavGroup & { order: number };

const GROUP_META: Record<string, { labelKey: string; order: number }> = {
  system: { labelKey: "settings.groupPreferences", order: 0 },
  capabilities: { labelKey: "settings.groupAiCapabilities", order: 1 },
  misc: { labelKey: "settings.groupSystemMore", order: 2 },
  plugins: { labelKey: "settings.groupPlugins", order: 3 },
  // Preserved as fallbacks in case a third-party plugin registers into legacy
  // SDK group names; empty buckets are never rendered.
  cli: { labelKey: "settings.cliManage", order: 4 },
  workspace: { labelKey: "settings.groupWorkspace", order: 5 },
};
const KNOWN_GROUP_COUNT = Object.keys(GROUP_META).length;

/** Normalize legacy `?page=` deep links onto the streamlined Option-B sections. */
export function resolveSettingsPage(rawPage: string): string {
  if (rawPage === "cliConfig" || rawPage === "dsh" || rawPage.startsWith("cli:")) {
    return "cli";
  }
  if (rawPage === "archivedSessions") return "workspaces";
  if (rawPage === "prompts" || rawPage === "agentsPrompts") return "agents";
  if (rawPage === "webAccess" || rawPage === "proxy") return "network";
  if (rawPage === "update" || rawPage === "betaFeatures" || rawPage === "diagnostics") {
    return "about";
  }
  return rawPage;
}

/** Unknown page params fall back to General. */
const renderPage = (key: string) => {
  const def = settingsRegistry.get(key);
  if (!def) {
    const fallback = settingsRegistry.get("general");
    return fallback ? <fallback.component /> : null;
  }
  const Component = def.component;
  if (key.startsWith("plugin:")) {
    return (
      <PluginBoundary pluginId={pluginIdFromRegistryKey(key)}>
        <Component />
      </PluginBoundary>
    );
  }
  return <Component />;
};

/**
 * Settings route: fullscreen settings shell with streamlined 4-group sidebar
 * (Preferences / AI & Capabilities / System & More / Plugins).
 */
export default function SettingsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sections = useRegistry(settingsRegistry);

  const rawPage = searchParams.get("page") ?? "general";
  const pageParam = resolveSettingsPage(rawPage);

  const groups = useMemo<RailGroup[]>(() => {
    const sorted = [...sections].sort((a, b) => a.order - b.order);
    const byGroup = new Map<string, SettingsNavGroup["items"]>();
    for (const def of sorted) {
      const item = {
        key: def.key,
        label: def.label(),
        icon: pluginSettingsNavIcon(def),
      };
      const bucket = byGroup.get(def.group);
      if (bucket) bucket.push(item);
      else byGroup.set(def.group, [item]);
    }
    return [...byGroup.entries()]
      .map(([group, items], index) => {
        const meta = GROUP_META[group];
        return {
          id: group,
          label: meta ? t(meta.labelKey) : group,
          order: meta?.order ?? KNOWN_GROUP_COUNT + index,
          items,
        };
      })
      .sort((a, b) => a.order - b.order);
    // Re-render the rail on language flips: labels are functions of i18n.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections, t, i18n.language]);

  const titles = useMemo(() => {
    const map: Record<string, string> = {};
    for (const def of sections) map[def.key] = def.label();
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections, i18n.language]);

  return (
    <SettingsShell
      key={rawPage}
      onClose={() => navigate("/")}
      defaultPage={pageParam}
      ariaLabel={t("settings.title")}
      groups={groups}
      titles={titles}
      renderPage={renderPage}
      searchEntries={settingsSearchEntries()}
    />
  );
}
