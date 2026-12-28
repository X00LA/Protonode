import { LANGUAGES, THEMES, type Language, type Theme } from "@protonode/core";
import { useState, type CSSProperties } from "react";
import { NODE_COLOR_THEME_IDS, nodeColorVariables, type NodeColorTheme } from "./nodeColors.ts";

export interface Settings {
  readonly language: Language | "system";
  readonly theme: Theme;
  readonly nodeColors: NodeColorTheme;
  readonly snapToGrid: boolean;
  /** Thickness of the lines in pixels. */
  readonly connectionWidth: number;
}

export const CONNECTION_WIDTH = { min: 1, max: 6, step: 0.5 };

const DEFAULT_SETTINGS: Settings = {
  language: "system",
  theme: "system",
  nodeColors: "standard",
  snapToGrid: true,
  connectionWidth: 2,
};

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

/** CSS variables that make the settings visible in all parts of the editor. */
export function settingsStyle({ nodeColors, connectionWidth }: Settings): CSSProperties {
  return { ...nodeColorVariables(nodeColors), "--pn-connection-width": connectionWidth } as CSSProperties;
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
    snapToGrid: typeof stored.snapToGrid === "boolean" ? stored.snapToGrid : DEFAULT_SETTINGS.snapToGrid,
    connectionWidth:
      typeof stored.connectionWidth === "number"
        ? Math.min(Math.max(stored.connectionWidth, CONNECTION_WIDTH.min), CONNECTION_WIDTH.max)
        : DEFAULT_SETTINGS.connectionWidth,
  };
}
