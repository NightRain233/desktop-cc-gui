import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EngineInfo, PluginInfo } from "@/lib/ipc";

const { pluginReadArtwork } = vi.hoisted(() => ({
  pluginReadArtwork: vi.fn(
    async (_id: string, _path: string): Promise<string> =>
      "data:image/png;base64,AAAA",
  ),
}));
vi.mock("@/lib/ipc", () => ({
  ipc: new Proxy(
    { pluginReadArtwork },
    {
      get: (target, prop) =>
        prop in target ? Reflect.get(target, prop) : async () => null,
    },
  ),
}));

import { settingsRegistry } from "@ccgui/plugin-sdk";
import i18n from "@/lib/i18n";
import { useChatStore } from "@/features/chat/store";
import { usePluginsStore } from "@/features/plugins/manager/usePlugins";
import { readCliNavOrder } from "@/lib/cli-nav-order";
import SettingsPage, { resolveSettingsPage } from "./SettingsPage";

declare global {
  // eslint-disable-next-line no-var
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal("ResizeObserver", ResizeObserverStub);

settingsRegistry.register({
  id: "stub",
  key: "stub",
  label: () => "Stub",
  group: "settings",
  order: 99,
  component: () => <div>stub page</div>,
});

const engine = (id: string, available: boolean, enabled: boolean): EngineInfo => ({
  id,
  available,
  enabled,
  supportsImages: false,
  permissions: [],
});

function navLabels(): string[] {
  const nav = document.querySelector("nav");
  if (!nav) throw new Error("nav rail not rendered");
  return [...nav.querySelectorAll("button, span")]
    .map((el) => el.textContent?.trim() ?? "")
    .filter(Boolean);
}

function itemsUnder(labelKey: string): string[] {
  const label = i18n.t(labelKey);
  const heading = [...document.querySelectorAll("nav span")].find(
    (el) => el.textContent?.trim() === label,
  );
  if (!heading) throw new Error(`section heading not rendered: ${labelKey}`);
  const group =
    heading.closest("button")?.parentElement ?? heading.parentElement;
  return [
    ...(group?.querySelectorAll("button:not([aria-expanded])") ?? []),
  ].map((button) => button.textContent?.trim() ?? "");
}

function railRow(label: string): HTMLButtonElement | null {
  return (
    [...document.querySelectorAll<HTMLButtonElement>("nav button")].find(
      (button) => button.textContent?.trim() === label,
    ) ?? null
  );
}

function installedPlugin(id: string, icon: string | null): PluginInfo {
  return {
    id,
    name: id,
    version: "1.0.0",
    description: "",
    author: "ccgui",
    tier: "js",
    source: "marketplace",
    enabled: true,
    quarantined: false,
    lastError: null,
    permissions: ["ui:settings-section"],
    installedAt: 0,
    minAppVersion: null,
    icon,
    screenshots: [],
  };
}

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  pluginReadArtwork.mockClear();
  localStorage.clear();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  useChatStore.setState({ engines: [] });
});

async function render(engines: EngineInfo[], page = "stub") {
  useChatStore.setState({ engines });
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={[`/settings?page=${page}`]}>
        <SettingsPage />
      </MemoryRouter>,
    );
  });
}

describe("SettingsPage streamlined Option-B rail", () => {
  it("groups all builtin settings into 4 cohesive sections with 10 entries and no desktop pet", async () => {
    await render([]);

    expect(itemsUnder("settings.groupPreferences")).toEqual([
      i18n.t("settings.general"),
      i18n.t("shortcuts.sectionTitle"),
      i18n.t("settings.workspaceAndData"),
    ]);
    expect(itemsUnder("settings.groupAiCapabilities")).toEqual([
      i18n.t("settings.modelsAndCli"),
      i18n.t("settings.agentsAndPrompts"),
      i18n.t("settings.skills"),
      i18n.t("settings.mcp"),
    ]);
    expect(itemsUnder("settings.groupSystemMore")).toEqual([
      i18n.t("settings.networkAndRemote"),
      i18n.t("settings.aboutAndAdvanced"),
    ]);
    expect(itemsUnder("settings.groupPlugins")).toEqual([
      i18n.t("settings.pluginTranslation"),
    ]);

    const labels = navLabels();
    expect(labels).not.toContain(i18n.t("settings.pet"));
    expect(labels).not.toContain("Claude Code");
    expect(labels).not.toContain("Codex CLI");
  });

  it("maps every legacy deep link onto the right streamlined page", () => {
    expect(resolveSettingsPage("cliConfig")).toBe("cli");
    expect(resolveSettingsPage("dsh")).toBe("cli");
    expect(resolveSettingsPage("cli:claude")).toBe("cli");
    expect(resolveSettingsPage("cli:codex")).toBe("cli");
    expect(resolveSettingsPage("archivedSessions")).toBe("workspaces");
    expect(resolveSettingsPage("prompts")).toBe("agents");
    expect(resolveSettingsPage("agentsPrompts")).toBe("agents");
    expect(resolveSettingsPage("proxy")).toBe("network");
    expect(resolveSettingsPage("webAccess")).toBe("network");
    expect(resolveSettingsPage("update")).toBe("about");
    expect(resolveSettingsPage("betaFeatures")).toBe("about");
    expect(resolveSettingsPage("diagnostics")).toBe("about");
  });

  it("deep-links to a disabled CLI inside Models & CLI and expands the other engines drawer", async () => {
    await render(
      [
        engine("claude", true, true),
        engine("codex", true, false),
        engine("qoder", false, true),
      ],
      "cli:codex",
    );

    expect(railRow(i18n.t("settings.modelsAndCli"))?.getAttribute("aria-current")).toBe("page");
    const codexChip = document.querySelector<HTMLButtonElement>('[data-setting-anchor="cliTab:codex"]');
    expect(codexChip?.getAttribute("aria-pressed")).toBe("true");
    const moreToggle = document.querySelector<HTMLButtonElement>('button[aria-expanded]');
    expect(moreToggle?.getAttribute("aria-expanded")).toBe("true");
  });

  it("reorders enabled CLI engines inside Models & CLI and persists shared order", async () => {
    await render(
      [
        engine("claude", true, true),
        engine("codex", true, true),
      ],
      "cli:claude",
    );

    const moveRight = document.querySelector<HTMLButtonElement>(
      `button[aria-label="${i18n.t("settings.cliMoveRight")}"]`,
    );
    expect(moveRight).not.toBeNull();
    await act(async () => {
      moveRight!.click();
    });
    expect(readCliNavOrder().slice(0, 2)).toEqual(["cli:codex", "cli:claude"]);
  });

  it("uses the installed plugin's own artwork when the section registers no icon", async () => {
    usePluginsStore.setState({
      installed: [installedPlugin("auto-title", "docs/icon.png")],
    });
    const dispose = settingsRegistry.register({
      id: "plugin:auto-title",
      key: "plugin:auto-title",
      label: () => "自动命名",
      group: "plugins",
      order: 1000,
      component: () => <div>auto-title page</div>,
    });
    try {
      await render([]);
      expect(pluginReadArtwork).toHaveBeenCalledWith("auto-title", "docs/icon.png");
      expect(railRow("自动命名")?.querySelector("img")?.getAttribute("src")).toBe(
        "data:image/png;base64,AAAA",
      );
    } finally {
      await act(async () => {
        dispose();
        usePluginsStore.setState({ installed: [] });
      });
    }
  });

  it("keeps the shared grid glyph for a plugin that ships no artwork", async () => {
    usePluginsStore.setState({
      installed: [installedPlugin("plain-plugin", null)],
    });
    const dispose = settingsRegistry.register({
      id: "plugin:plain-plugin",
      key: "plugin:plain-plugin",
      label: () => "无素材插件",
      group: "plugins",
      order: 1000,
      component: () => <div>plain page</div>,
    });
    try {
      await render([]);
      expect(pluginReadArtwork).not.toHaveBeenCalled();
      const row = railRow("无素材插件");
      expect(row?.querySelector("img")).toBeNull();
      expect(row?.querySelector("svg.lucide-layout-grid")).not.toBeNull();
    } finally {
      await act(async () => {
        dispose();
        usePluginsStore.setState({ installed: [] });
      });
    }
  });

  it("does not load the Skills page (or its IPC) when ordinary settings open", async () => {
    await render([]);
    expect(document.body.textContent).toContain("stub page");
    expect(document.body.textContent).not.toContain("我的 Skills");
  });

  it(
    "deep-links to the Skills page through the lazy loader",
    async () => {
      await render([], "skills");
      const skillsRow = railRow(i18n.t("settings.skills"));
      expect(skillsRow?.getAttribute("aria-current")).toBe("page");
      expect(document.body.textContent).toContain(i18n.t("common.loading"));
      await vi.waitFor(
        () => {
          expect(document.body.textContent).toContain(i18n.t("skills.desktopOnly"));
        },
        { timeout: 40000, interval: 50 },
      );
    },
    60000,
  );
});
