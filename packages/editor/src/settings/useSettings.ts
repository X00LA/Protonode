import { LANGUAGES, THEMES, type Language, type Theme } from "@protonode/core";
import { useState } from "react";
import { NODE_COLOR_THEME_IDS, type NodeColorTheme } from "./nodeColors.ts";

export interface Settings {
  readonly language: Language | "system";
  readonly theme: Theme;
  readonly nodeColors: NodeColorTheme;
}

const DEFAULT_SETTINGS: Settings = { language: "system", theme: "system", nodeColors: "standard" };

const STORAGE_KEY = "protonode.settings";

/** Settings belong to the user, not to the project. They are kept in the storage of the browser or the desktop app. */
export function useSettings(): [Settings, (changes: Partial<Settings>) => void] {
  const [settings, setSettings] = useState(loadSettings);

  const changeSettings = (changes: Partial<Settings>) => {
    const next = { ...settings, ...changes };
    setSettings(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  return [settings, changeSettings];
}

/** Unknown values, for example from another version, are replaced with the default. */
function loadSettings(): Settings {
  let stored: Partial<Record<keyof Settings, unknown>> = {};
  try {
    stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") ?? {};
  } catch {
    // Damaged settings must not keep the app from starting.
  }
  return {
    language: [...LANGUAGES, "system" as const].find((value) => value === stored.language) ?? DEFAULT_SETTINGS.language,
    theme: THEMES.find((value) => value === stored.theme) ?? DEFAULT_SETTINGS.theme,
    nodeColors: NODE_COLOR_THEME_IDS.find((value) => value === stored.nodeColors) ?? DEFAULT_SETTINGS.nodeColors,
  };
}
