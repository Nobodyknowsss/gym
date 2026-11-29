"use client";

import { useSyncExternalStore } from "react";
import { buildPalette, isHexColor } from "./palette";
import { readSetting, writeSetting } from "./storage";
import {
  CUSTOM_COLOR_KEY,
  CUSTOM_VARS_KEY,
  DEFAULT_CUSTOM_COLOR,
  DEFAULT_THEME,
  isTheme,
  THEME_KEY,
  type Theme,
} from "./themes";

const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function currentTheme(): Theme {
  const value = document.documentElement.dataset.theme;
  return isTheme(value) ? value : DEFAULT_THEME;
}

let customColor: string | null = null;

function currentCustomColor(): string {
  if (!customColor) {
    const saved = readSetting(CUSTOM_COLOR_KEY);
    customColor = isHexColor(saved) ? saved : DEFAULT_CUSTOM_COLOR;
  }
  return customColor;
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, currentTheme, () => DEFAULT_THEME);
}

export function useCustomColor(): string {
  return useSyncExternalStore(
    subscribe,
    currentCustomColor,
    () => DEFAULT_CUSTOM_COLOR,
  );
}

export function setTheme(theme: Theme) {
  const root = document.documentElement;
  const color = currentCustomColor();
  const vars = buildPalette(color);

  for (const [name, value] of Object.entries(vars)) {
    if (theme === "custom") root.style.setProperty(name, value);
    else root.style.removeProperty(name);
  }
  root.dataset.theme = theme;

  if (theme === "custom") {
    writeSetting(CUSTOM_COLOR_KEY, color);
    writeSetting(CUSTOM_VARS_KEY, JSON.stringify(vars));
  }
  writeSetting(THEME_KEY, theme);
  listeners.forEach((notify) => notify());
}

export function setCustomColor(color: string) {
  if (!isHexColor(color)) return;
  customColor = color.toLowerCase();
  setTheme("custom");
}
