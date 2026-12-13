import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { PillTab, PillTabList } from "@/components/base/tabs/pill-tab";
import { AboutSection } from "./AboutSection";
import { ArchivedSessionsSection } from "./ArchivedSessionsSection";
import { BetaFeaturesSection } from "./BetaFeaturesSection";
import { PerformanceDiagnosticsSection } from "./PerformanceDiagnostics";
import { ProxySection } from "./ProxySection";
import { UpdateSection } from "./UpdateSection";
import { WebAccessSection } from "./WebAccessSection";
import { WorkspacesSection } from "./WorkspacesSection";
import { BotsPane } from "./agents-prompts/BotsPane";
import { PromptsPane } from "./agents-prompts/PromptsPane";

interface TabDef<T extends string> {
  id: T;
  anchor: string;
  label: string;
  render: () => ReactNode;
}

/**
 * Shared top segmented-tab wrapper for merged settings pages.
 * Each tab exposes `data-setting-anchor` via `PillTab`'s `anchor` prop so
 * SettingsShell's search-hit `activatorAnchor` switches straight to it.
 */
function SettingsTabContainer<T extends string>({
  tabs,
  initialTab,
}: {
  tabs: readonly TabDef<T>[];
  initialTab: T;
}) {
  const [active, setActive] = useState<T>(initialTab);
  useEffect(() => {
    setActive(initialTab);
  }, [initialTab]);
  const current = tabs.find((tab) => tab.id === active) ?? tabs[0];
  return (
    <div className="flex w-full flex-col gap-6">
      <div>
        <PillTabList className="rounded-[10px] bg-background-secondary-default/80 p-0.5">
          {tabs.map((tab) => (
            <PillTab
              key={tab.id}
              anchor={tab.anchor}
              isSelected={current.id === tab.id}
              onSelect={() => setActive(tab.id)}
            >
              {tab.label}
            </PillTab>
          ))}
        </PillTabList>
      </div>
      {current.render()}
    </div>
  );
}

/** 工作区与数据：工作区管理 + 归档会话。 */
export function WorkspaceDataSection() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const raw = searchParams.get("page");
  const initialTab = raw === "archivedSessions" ? "archived" : "workspaces";
  return (
    <SettingsTabContainer
      initialTab={initialTab}
      tabs={[
        {
          id: "workspaces",
          anchor: "workspacesTab",
          label: t("settings.workspaces"),
          render: () => <WorkspacesSection />,
        },
        {
          id: "archived",
          anchor: "archivedSessionsTab",
          label: t("settings.archivedSessions"),
          render: () => <ArchivedSessionsSection />,
        },
      ]}
    />
  );
}

/** 智能体与提示词：智能体 + 提示词。 */
export function AgentsPromptsSection() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const raw = searchParams.get("page");
  const initialTab = raw === "prompts" ? "prompts" : "agents";
  return (
    <SettingsTabContainer
      initialTab={initialTab}
      tabs={[
        {
          id: "agents",
          anchor: "agentsTab",
          label: t("settings.agents"),
          render: () => <BotsPane />,
        },
        {
          id: "prompts",
          anchor: "promptsTab",
          label: t("settings.prompts"),
          render: () => <PromptsPane />,
        },
      ]}
    />
  );
}

/** 网络与远程：远程访问（默认，兼容内部 webWanTab 锚点）+ 网络代理。 */
export function NetworkSection() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const raw = searchParams.get("page");
  const initialTab = raw === "proxy" ? "proxy" : "webAccess";
  return (
    <SettingsTabContainer
      initialTab={initialTab}
      tabs={[
        {
          id: "webAccess",
          anchor: "networkWebAccessTab",
          label: t("settings.webAccess"),
          render: () => <WebAccessSection />,
        },
        {
          id: "proxy",
          anchor: "networkProxyTab",
          label: t("settings.proxy"),
          render: () => <ProxySection />,
        },
      ]}
    />
  );
}

/** 关于与高级：关于与更新（更新检测 + 关于合一）/ 内测功能 / 性能诊断。 */
export function AboutAdvancedSection() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const raw = searchParams.get("page");
  const initialTab =
    raw === "betaFeatures"
      ? "betaFeatures"
      : raw === "diagnostics"
        ? "diagnostics"
        : "overview";
  return (
    <SettingsTabContainer
      initialTab={initialTab}
      tabs={[
        {
          id: "overview",
          anchor: "aboutOverviewTab",
          label: t("settings.aboutAndUpdates"),
          render: () => (
            <div className="flex w-full flex-col gap-8">
              <UpdateSection />
              <AboutSection />
            </div>
          ),
        },
        {
          id: "betaFeatures",
          anchor: "aboutBetaTab",
          label: t("settings.betaFeatures"),
          render: () => <BetaFeaturesSection />,
        },
        {
          id: "diagnostics",
          anchor: "aboutDiagnosticsTab",
          label: t("diagnostics.title"),
          render: () => <PerformanceDiagnosticsSection />,
        },
      ]}
    />
  );
}
