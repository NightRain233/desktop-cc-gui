import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import ChevronLeft from "lucide-react/dist/esm/icons/chevron-left";
import ChevronRight from "lucide-react/dist/esm/icons/chevron-right";
import { Collapsible } from "@/components/application/collapsible/collapsible";
import { EngineIcon } from "@/components/foundations/icons/engine-icon";
import { CLI_DISPLAY_NAMES } from "@/components/foundations/icons/engine-brands";
import { useChatStore } from "@/features/chat/store";
import {
  orderByStoredKeys,
  useCliNavOrder,
  writeCliNavOrder,
} from "@/lib/cli-nav-order";
import { cx } from "@/utils/cx";
import { CliConfigSection } from "./CliConfigSection";
import { CliHeaderActions } from "./CliHeaderActions";
import { ENGINE_IDS, type EngineId } from "./providers";

const ENGINE_ID_SET = new Set<string>(ENGINE_IDS);

function isEngineId(value: string | null | undefined): value is EngineId {
  return Boolean(value && ENGINE_ID_SET.has(value));
}

/** Resolve initial engine from `?engine=<id>`, legacy `?page=cli:<id>`, or `?page=dsh`. */
export function resolveCliEngineFromParams(params: URLSearchParams): EngineId | null {
  const direct = params.get("engine");
  if (isEngineId(direct)) return direct;
  const page = params.get("page") ?? "";
  if (page === "dsh") return "dsh";
  if (page.startsWith("cli:")) {
    const id = page.slice("cli:".length);
    if (isEngineId(id)) return id;
  }
  return null;
}

/**
 * Unified "Models & CLI" settings hub: replaces 13+ per-engine sidebar rows
 * with one compact engine selector card (enabled/installed chips up front with
 * reorder controls syncing to the composer picker, plus a collapsible drawer
 * for disabled & uninstalled engines) above the selected engine's header
 * actions and config body.
 */
export function CliHubSection({ initialEngine }: { initialEngine?: EngineId | null } = {}) {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const engines = useChatStore((s) => s.engines);
  const cliNavOrder = useCliNavOrder();

  const orderedIds = useMemo(() => {
    const wrapped = ENGINE_IDS.map((id) => ({ id, key: `cli:${id}` }));
    return orderByStoredKeys(wrapped, cliNavOrder).map((entry) => entry.id);
  }, [cliNavOrder]);

  const { enabledIds, disabledIds, uninstalledIds } = useMemo(() => {
    if (engines.length === 0) {
      return { enabledIds: orderedIds, disabledIds: [] as EngineId[], uninstalledIds: [] as EngineId[] };
    }
    const availableSet = new Set(engines.filter((e) => e.available).map((e) => e.id));
    const enabledSet = new Set(engines.filter((e) => e.enabled).map((e) => e.id));
    const enabled: EngineId[] = [];
    const disabled: EngineId[] = [];
    const uninstalled: EngineId[] = [];
    for (const id of orderedIds) {
      if (!availableSet.has(id)) uninstalled.push(id);
      else if (!enabledSet.has(id)) disabled.push(id);
      else enabled.push(id);
    }
    return { enabledIds: enabled, disabledIds: disabled, uninstalledIds: uninstalled };
  }, [engines, orderedIds]);

  const paramEngine = resolveCliEngineFromParams(searchParams) ?? initialEngine ?? null;
  const fallbackEngine = enabledIds[0] ?? orderedIds[0] ?? "claude";
  const [selected, setSelected] = useState<EngineId>(paramEngine ?? fallbackEngine);

  useEffect(() => {
    if (paramEngine) setSelected(paramEngine);
  }, [paramEngine]);

  const selectedInOther =
    disabledIds.includes(selected) || uninstalledIds.includes(selected);
  const [othersOpen, setOthersOpen] = useState(selectedInOther);
  useEffect(() => {
    if (selectedInOther) setOthersOpen(true);
  }, [selectedInOther]);

  const selectedEnabledIndex = enabledIds.indexOf(selected);
  const canMoveLeft = selectedEnabledIndex > 0;
  const canMoveRight =
    selectedEnabledIndex >= 0 && selectedEnabledIndex < enabledIds.length - 1;

  const moveSelected = (delta: -1 | 1) => {
    if (selectedEnabledIndex < 0) return;
    const target = selectedEnabledIndex + delta;
    if (target < 0 || target >= enabledIds.length) return;
    const nextEnabled = [...enabledIds];
    const [moved] = nextEnabled.splice(selectedEnabledIndex, 1);
    nextEnabled.splice(target, 0, moved);
    writeCliNavOrder([
      ...nextEnabled.map((id) => `cli:${id}`),
      ...disabledIds.map((id) => `cli:${id}`),
      ...uninstalledIds.map((id) => `cli:${id}`),
    ]);
  };

  const otherCount = disabledIds.length + uninstalledIds.length;

  const renderChip = (id: EngineId, muted = false) => {
    const active = selected === id;
    return (
      <button
        key={id}
        type="button"
        data-setting-anchor={`cliTab:${id}`}
        aria-pressed={active}
        onClick={() => setSelected(id)}
        className={cx(
          "inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border px-2.5 py-1.5 text-body-2-medium outline-none transition-all duration-150",
          "focus-visible:ring-2 focus-visible:ring-border-focus-ring",
          active
            ? "border-text-primary/75 bg-background-primary-default text-text-primary shadow-card"
            : "border-border-button-default/80 bg-background-chrome/70 text-text-secondary hover:border-border-button-hover hover:bg-background-primary-hover hover:text-text-primary",
          muted && !active && "opacity-75 hover:opacity-100",
        )}
      >
        <span className={cx("flex shrink-0", muted && "opacity-60 grayscale")}>
          <EngineIcon engine={id} size={15} className="text-foreground-icon-primary" />
        </span>
        <span className="whitespace-nowrap">{CLI_DISPLAY_NAMES[id]}</span>
      </button>
    );
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex w-full flex-col gap-3 rounded-2xl border border-border-elevated/85 bg-background-elevated p-3.5 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <span className="text-caption-1-medium text-text-tertiary">
            {t("settings.cliEnabledGroup")}
          </span>
          {enabledIds.length > 1 && selectedEnabledIndex >= 0 && (
            <div className="flex items-center gap-1">
              <span className="text-caption-2-regular text-text-tertiary">
                {t("settings.cliOrderLabel")}
              </span>
              <button
                type="button"
                aria-label={t("settings.cliMoveLeft")}
                title={t("settings.cliMoveLeft")}
                disabled={!canMoveLeft}
                onClick={() => moveSelected(-1)}
                className="flex size-6 cursor-pointer items-center justify-center rounded-md border border-border-button-default bg-background-primary-default text-foreground-icon-secondary transition-colors hover:bg-background-primary-hover hover:text-foreground-icon-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="size-3.5" aria-hidden />
              </button>
              <button
                type="button"
                aria-label={t("settings.cliMoveRight")}
                title={t("settings.cliMoveRight")}
                disabled={!canMoveRight}
                onClick={() => moveSelected(1)}
                className="flex size-6 cursor-pointer items-center justify-center rounded-md border border-border-button-default bg-background-primary-default text-foreground-icon-secondary transition-colors hover:bg-background-primary-hover hover:text-foreground-icon-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="size-3.5" aria-hidden />
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {enabledIds.length > 0 ? (
            enabledIds.map((id) => renderChip(id, false))
          ) : (
            <span className="py-1 text-body-2-regular text-text-tertiary">
              {t("settings.cliNoneEnabled")}
            </span>
          )}
        </div>

        {otherCount > 0 && (
          <div className="border-t border-separator-border/75 pt-2.5">
            <button
              type="button"
              aria-expanded={othersOpen}
              onClick={() => setOthersOpen((v) => !v)}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg px-1 py-0.5 text-caption-1-medium text-text-tertiary transition-colors hover:text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <span>
                {t("settings.cliMoreEngines", { count: otherCount })}
              </span>
              <ChevronRight
                className={cx(
                  "size-3.5 transition-transform duration-150",
                  othersOpen && "rotate-90",
                )}
                aria-hidden
              />
            </button>
            <Collapsible open={othersOpen} seconds={0.2}>
              <div className="flex flex-col gap-3 pt-2.5">
                {disabledIds.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-caption-2-medium text-text-tertiary">
                      {t("settings.cliDisabledGroup")}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {disabledIds.map((id) => renderChip(id, true))}
                    </div>
                  </div>
                )}
                {uninstalledIds.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-caption-2-medium text-text-tertiary">
                      {t("settings.cliNotInstalledGroup")}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {uninstalledIds.map((id) => renderChip(id, true))}
                    </div>
                  </div>
                )}
              </div>
            </Collapsible>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <EngineIcon
            engine={selected}
            size={20}
            className="shrink-0 text-foreground-icon-primary"
          />
          <h3 className="text-title-3-medium text-text-primary">
            {CLI_DISPLAY_NAMES[selected]}
          </h3>
        </div>
        <CliHeaderActions key={selected} engine={selected} />
      </div>

      <CliConfigSection key={selected} engine={selected} />
    </div>
  );
}
