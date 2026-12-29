import { BUILT_IN_NODE_TYPES, type BuiltInNodeType } from "@protonode/core";
import type { CSSProperties } from "react";

type ColorPair = readonly [light: string, dark: string];

/** Colors for the light and the dark theme. */
export const NODE_COLOR_THEMES = {
  standard: {
    generic: ["#6b7080", "#9aa0b0"],
    character: ["#2f6fde", "#6ea0ff"],
    location: ["#2b8a4b", "#5cc983"],
    item: ["#b07400", "#e6b450"],
    mechanic: ["#8a46c9", "#be8cf0"],
    level: ["#0f8a8f", "#4fc6cb"],
    story: ["#c8402f", "#f58a7b"],
  },
  pastel: {
    generic: ["#a3a9b8", "#b4b9c6"],
    character: ["#8fb3f0", "#a9c5f7"],
    location: ["#8fcfa3", "#aee0bd"],
    item: ["#eec87f", "#f5dca8"],
    mechanic: ["#c6a5ef", "#d9c2f7"],
    level: ["#88d0d3", "#ace2e4"],
    story: ["#f2a398", "#f7c2ba"],
  },
  vivid: {
    generic: ["#5b6475", "#b4bccd"],
    character: ["#0066ff", "#3d9bff"],
    location: ["#00a040", "#2bff88"],
    item: ["#ff9500", "#ffd500"],
    mechanic: ["#9b00ff", "#c65cff"],
    level: ["#00a5b5", "#1ff4ff"],
    story: ["#ff1f4b", "#ff4d78"],
  },
  earth: {
    generic: ["#7a7268", "#b0a799"],
    character: ["#4a6b8a", "#86aac9"],
    location: ["#5f7a3a", "#a3bd78"],
    item: ["#b5812a", "#dcb160"],
    mechanic: ["#7d4f6d", "#bd8fac"],
    level: ["#3f7d74", "#7fbdb3"],
    story: ["#a84f32", "#d98a6c"],
  },
  // Based on the Okabe-Ito palette, which was made for color vision deficiencies.
  colorblind: {
    generic: ["#666666", "#bbbbbb"],
    character: ["#0072b2", "#3d9fdc"],
    location: ["#009e73", "#1fc496"],
    item: ["#e69f00", "#f0b429"],
    mechanic: ["#cc79a7", "#dd94ba"],
    level: ["#56b4e9", "#8accf2"],
    story: ["#d55e00", "#f07a2e"],
  },
  mono: {
    generic: ["#6b7080", "#9aa0b0"],
    character: ["#6b7080", "#9aa0b0"],
    location: ["#6b7080", "#9aa0b0"],
    item: ["#6b7080", "#9aa0b0"],
    mechanic: ["#6b7080", "#9aa0b0"],
    level: ["#6b7080", "#9aa0b0"],
    story: ["#6b7080", "#9aa0b0"],
  },
} as const satisfies Record<string, Record<BuiltInNodeType, ColorPair>>;

export type NodeColorTheme = keyof typeof NODE_COLOR_THEMES;

export const NODE_COLOR_THEME_IDS = Object.keys(NODE_COLOR_THEMES) as NodeColorTheme[];

/** CSS value for the color of a built-in node type in the current color theme. */
export function builtInNodeColor(type: BuiltInNodeType): string {
  return `var(--pn-color-${type})`;
}

/** Sets the colors of a theme for an element and everything inside it. */
export function nodeColorVariables(theme: NodeColorTheme): CSSProperties {
  return Object.fromEntries(
    BUILT_IN_NODE_TYPES.map((type) => {
      const [light, dark] = NODE_COLOR_THEMES[theme][type];
      return [`--pn-color-${type}`, `light-dark(${light}, ${dark})`];
    }),
  );
}

/** Makes the color of a type available to the style sheet as `--pn-type-color`. */
export function typeStyle(color: string | undefined): CSSProperties {
  return { "--pn-type-color": color } as CSSProperties;
}
