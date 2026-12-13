import { useSyncExternalStore } from "react";
import { writeStored } from "@/lib/storage";

/**
 * Visual surface theme presets (orthogonal to light/dark mode):
 *   - "paper" (default): warm editorial paper + monochrome obsidian ink
 *   - "geek":            cool crisp slate + Linear/Cursor indigo precision
 *
 * Persisted in localStorage (same zero-Rust-roundtrip pattern as chat-column
 * width and UI zoom) and applied synchronously before first paint via
 * `<html data-theme-preset="...">` so startup never flashes.
 */
export const THEME_PRESET_KEY = "ccgui-next.theme-preset:v1";
export const THEME_PRESETS = ["paper", "geek"] as const;
export type ThemePreset = (typeof THEME_PRESETS)[number];
export const THEME_PRESET_DEFAULT: ThemePreset = "paper";
export const THEME_PRESET_CHANGE_EVENT = "ccgui:theme-preset-change";

function normalizePreset(value: string | null | undefined): ThemePreset {
  return value === "geek" ? "geek" : THEME_PRESET_DEFAULT;
}

export function readThemePreset(): ThemePreset {
  try {
    return normalizePreset(window.localStorage.getItem(THEME_PRESET_KEY));
  } catch {
    return THEME_PRESET_DEFAULT;
  }
}

function applyThemePresetAttr(preset: ThemePreset): void {
  if (typeof document === "undefined") return;
  if (preset === THEME_PRESET_DEFAULT) {
    document.documentElement.removeAttribute("data-theme-preset");
  } else {
    document.documentElement.setAttribute("data-theme-preset", preset);
  }
}

export function applyThemePreset(preset: ThemePreset): ThemePreset {
  const next = normalizePreset(preset);
  writeStored(THEME_PRESET_KEY, next);
  applyThemePresetAttr(next);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<ThemePreset>(THEME_PRESET_CHANGE_EVENT, { detail: next }));
  }
  return next;
}

export function toggleThemePreset(): ThemePreset {
  return applyThemePreset(readThemePreset() === "paper" ? "geek" : "paper");
}

function subscribe(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => onChange();
  window.addEventListener(THEME_PRESET_CHANGE_EVENT, handler);
  return () => window.removeEventListener(THEME_PRESET_CHANGE_EVENT, handler);
}

export function useThemePreset(): ThemePreset {
  return useSyncExternalStore<ThemePreset>(subscribe, readThemePreset, () => THEME_PRESET_DEFAULT);
}

// Apply synchronously on module load so the first render never flashes.
applyThemePresetAttr(readThemePreset());
