import { beforeEach, describe, expect, it } from "vitest";
import {
  applyThemePreset,
  readThemePreset,
  THEME_PRESET_DEFAULT,
  THEME_PRESET_KEY,
  toggleThemePreset,
} from "./theme-preset";

describe("theme-preset", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute("data-theme-preset");
  });

  it("defaults to paper and normalizes unknown stored values", () => {
    expect(readThemePreset()).toBe(THEME_PRESET_DEFAULT);
    window.localStorage.setItem(THEME_PRESET_KEY, "unknown-style");
    expect(readThemePreset()).toBe("paper");
  });

  it("applies and persists geek preset on documentElement and clears attribute for paper", () => {
    expect(applyThemePreset("geek")).toBe("geek");
    expect(document.documentElement.getAttribute("data-theme-preset")).toBe("geek");
    expect(window.localStorage.getItem(THEME_PRESET_KEY)).toBe("geek");
    expect(readThemePreset()).toBe("geek");

    expect(applyThemePreset("paper")).toBe("paper");
    expect(document.documentElement.hasAttribute("data-theme-preset")).toBe(false);
    expect(window.localStorage.getItem(THEME_PRESET_KEY)).toBe("paper");
  });

  it("toggles cleanly between paper and geek", () => {
    expect(toggleThemePreset()).toBe("geek");
    expect(document.documentElement.getAttribute("data-theme-preset")).toBe("geek");
    expect(toggleThemePreset()).toBe("paper");
    expect(document.documentElement.hasAttribute("data-theme-preset")).toBe(false);
  });
});
