import type { NodeStatus } from "@protonode/core";
import type { CSSProperties } from "react";

interface StatusLook {
  readonly light: string;
  readonly dark: string;
  /** Lines of the icon as an SVG path, inside a circle with a diameter of 16 */
  readonly icon: string;
}

/** The colors do not depend on the color theme for nodes, so that a status always looks the same. */
export const STATUS_LOOKS: Readonly<Record<NodeStatus, StatusLook>> = {
  // Light bulb
  idea: {
    light: "#b38600",
    dark: "#f2c744",
    icon: "M6.4 9.7A3.1 3.1 0 1 1 9.6 9.7V10.8H6.4ZM7 12.8H9",
  },
  // Eye
  considered: {
    light: "#7a52cc",
    dark: "#b096f5",
    icon: "M3.2 8Q8 2.8 12.8 8Q8 13.2 3.2 8ZM8 7.9V8.1",
  },
  // Calendar
  planned: {
    light: "#1f6fe0",
    dark: "#69a5ff",
    icon: "M4.5 5H11.5V11.7H4.5ZM4.5 7.6H11.5M6.3 3.7V5M9.7 3.7V5",
  },
  // Check mark
  approved: {
    light: "#0c8a90",
    dark: "#45cbd0",
    icon: "M4.6 8.3L7 10.7L11.4 5.6",
  },
  // Finish flag
  finished: {
    light: "#238a3d",
    dark: "#57d07c",
    icon: "M5.4 12.4V4.2H11.6L9.9 6.5L11.6 8.8H5.4",
  },
  // Bug
  bugged: {
    light: "#d92020",
    dark: "#ff6b66",
    icon: "M5.8 7.4A2.2 2.2 0 0 1 10.2 7.4V9.6A2.2 2.2 0 0 1 5.8 9.6ZM5.8 8.5H3.5M10.2 8.5H12.5M6.3 5.9L4.7 4.4M9.7 5.9L11.3 4.4M6.2 10.9L4.6 12.2M9.8 10.9L11.4 12.2",
  },
  // Flask
  "needs-testing": {
    light: "#d1600a",
    dark: "#ff9d4d",
    icon: "M6.6 3.8H9.4M7.1 3.8V6.8L4.8 11.2Q4.4 12.2 5.4 12.2H10.6Q11.6 12.2 11.2 11.2L8.9 6.8V3.8M6 9.4H10",
  },
  // Speech bubble
  "needs-discussion": {
    light: "#c42a8c",
    dark: "#f57fc7",
    icon: "M4 4.6H12V9.8H8.2L5.9 12V9.8H4Z",
  },
  // Pause
  "on-hold": {
    light: "#6a7080",
    dark: "#a9afbd",
    icon: "M6.3 5.4V10.6M9.7 5.4V10.6",
  },
};

/** Makes the color of a status available to the style sheet as `--pn-status-color`. */
export function statusStyle(status: NodeStatus): CSSProperties {
  const { light, dark } = STATUS_LOOKS[status];
  return { "--pn-status-color": `light-dark(${light}, ${dark})` } as CSSProperties;
}
