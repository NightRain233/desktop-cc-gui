import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AppSettings } from "@/lib/ipc";

const { getAppSettings, webDevices, dshHostStatus, listGrantedRoots, listArchivedSessions } =
  vi.hoisted(() => ({
    getAppSettings: vi.fn(),
    webDevices: vi.fn(async () => []),
    listGrantedRoots: vi.fn(async () => ["/tmp/granted-root"]),
    listArchivedSessions: vi.fn(async () => []),
    dshHostStatus: vi.fn(async () => ({
      installed: false,
      version: null,
      host: "127.0.0.1",
      port: 8787,
      origin: "http://127.0.0.1:8787",
      autoStart: true,
      running: false,
      ownership: null,
      describe: null,
    })),
  }));
vi.mock("@/lib/ipc", () => ({
  ipc: new Proxy(
    { getAppSettings, webDevices, listGrantedRoots, listArchivedSessions, dshHostStatus },
    {
      get: (target, prop) =>
        prop in target ? Reflect.get(target, prop) : async () => null,
    },
  ),
}));

vi.mock("@/lib/transport", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/transport")>()),
  isWeb: false,
}));

import i18n from "@/lib/i18n";
import { builtinSearchEntries } from "./builtin-search";
import { CliHubSection } from "./CliHubSection";
import { GeneralSection } from "./GeneralSection";
import {
  AboutAdvancedSection,
  AgentsPromptsSection,
  NetworkSection,
  WorkspaceDataSection,
} from "./MergedSettingsSections";
import { PluginTranslationSection } from "./PluginTranslationSection";
import { useChatStore } from "@/features/chat/store";
import { ShortcutsSection } from "@/features/shortcuts/ShortcutsSection";
import { SkillsSection } from "@/features/skills/SkillsSection";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal("ResizeObserver", ResizeObserverStub);

const SETTINGS = {
  theme: "light",
  titlebar: "native",
  language: "zh",
  sidebarThreadLimit: 5,
  composerSendShortcut: "enter",
  thinkingAutoCollapse: true,
  customModels: {},
} as unknown as AppSettings;

const WAN_RISK_ACK_KEY = "ccgui-next.webWanRiskAccepted";

interface PageSpec {
  page: string;
  render: () => ReactNode;
  /** Optional multi-pane sweep: click each activator in turn and collect every
   *  unique `data-setting-anchor` across the page's tabs. */
  sweepActivators?: string[];
}

const PAGES: PageSpec[] = [
  { page: "general", render: () => <GeneralSection /> },
  { page: "shortcuts", render: () => <ShortcutsSection /> },
  {
    page: "workspaces",
    render: () => (
      <MemoryRouter>
        <WorkspaceDataSection />
      </MemoryRouter>
    ),
    sweepActivators: ["archivedSessionsTab"],
  },
  {
    page: "cli",
    render: () => (
      <MemoryRouter>
        <CliHubSection />
      </MemoryRouter>
    ),
  },
  {
    page: "agents",
    render: () => (
      <MemoryRouter>
        <AgentsPromptsSection />
      </MemoryRouter>
    ),
    sweepActivators: ["promptsTab"],
  },
  { page: "skills", render: () => <SkillsSection /> },
  {
    page: "network",
    render: () => (
      <MemoryRouter>
        <NetworkSection />
      </MemoryRouter>
    ),
    sweepActivators: ["webWanTab", "networkProxyTab"],
  },
  {
    page: "about",
    render: () => (
      <MemoryRouter>
        <AboutAdvancedSection />
      </MemoryRouter>
    ),
    sweepActivators: ["aboutBetaTab", "aboutDiagnosticsTab"],
  },
  { page: "pluginTranslation", render: () => <PluginTranslationSection /> },
];

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  getAppSettings.mockResolvedValue(SETTINGS);
  localStorage.setItem(WAN_RISK_ACK_KEY, "1");
  useChatStore.setState({
    workspaces: [
      {
        id: "w1",
        path: "/tmp/w1",
        name: "w1",
        lastOpenedAt: null,
        sortOrder: null,
        groupId: "g1",
      },
    ],
    workspaceGroups: [{ id: "g1", name: "组一", sortOrder: 0 }],
  });
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  localStorage.removeItem(WAN_RISK_ACK_KEY);
  useChatStore.setState({ workspaces: [], workspaceGroups: [] });
});

function anchorsOf(element: HTMLElement): string[] {
  return [...element.querySelectorAll("[data-setting-anchor]")].map(
    (el) => el.getAttribute("data-setting-anchor") ?? "",
  );
}

async function clickAnchor(element: HTMLElement, anchor: string) {
  const target = element.querySelector<HTMLElement>(
    `[data-setting-anchor="${anchor}"]`,
  );
  if (!target) throw new Error(`activator not rendered: ${anchor}`);
  const alreadyOpen =
    target.getAttribute("aria-pressed") === "true" ||
    target.getAttribute("aria-expanded") === "true";
  if (alreadyOpen) return;
  await act(async () => {
    target.click();
  });
}

async function renderedAnchors(spec: PageSpec): Promise<string[]> {
  await act(async () => {
    root.render(spec.render());
  });
  const initial = anchorsOf(container);
  expect(new Set(initial).size).toBe(initial.length);
  const collected = new Set(initial);
  for (const activator of spec.sweepActivators ?? []) {
    await clickAnchor(container, activator);
    const current = anchorsOf(container);
    expect(new Set(current).size).toBe(current.length);
    for (const a of current) collected.add(a);
  }
  return [...collected];
}

describe("builtinSearchEntries", () => {
  it("covers every page this test knows how to render (and nothing else)", () => {
    const known = new Set(PAGES.map((page) => page.page));
    for (const entry of builtinSearchEntries) {
      expect([...known]).toContain(entry.page);
    }
  });

  for (const spec of PAGES) {
    it(`${spec.page}: declares exactly the rows it renders`, async () => {
      const rendered = await renderedAnchors(spec);
      const declared = builtinSearchEntries
        .filter((entry) => entry.page === spec.page)
        .map((entry) => entry.anchor);
      expect([...rendered].sort()).toEqual([...declared].sort());
    });
  }

  it("resolves every label and breadcrumb key in both languages", () => {
    for (const entry of builtinSearchEntries) {
      for (const key of [entry.labelKey, entry.sectionKey]) {
        if (!key) continue;
        expect(i18n.exists(key, { lng: "zh" })).toBe(true);
        expect(i18n.exists(key, { lng: "en" })).toBe(true);
      }
    }
  });

  it("only names activators that the same page declares", () => {
    for (const spec of PAGES) {
      for (const entry of builtinSearchEntries.filter(
        (candidate) => candidate.page === spec.page,
      )) {
        if (!entry.activatorAnchor) continue;
        expect(
          builtinSearchEntries.some(
            (candidate) =>
              candidate.page === spec.page &&
              candidate.anchor === entry.activatorAnchor,
          ),
        ).toBe(true);
      }
    }
  });
});
