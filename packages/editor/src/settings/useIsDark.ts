import type { Theme } from "@protonode/core";
import { useSyncExternalStore } from "react";

const systemIsDark = window.matchMedia("(prefers-color-scheme: dark)");

function subscribe(onChange: () => void): () => void {
  systemIsDark.addEventListener("change", onChange);
  return () => systemIsDark.removeEventListener("change", onChange);
}

/** Whether the interface is dark right now. */
export function useIsDark(theme: Theme): boolean {
  const isSystemDark = useSyncExternalStore(subscribe, () => systemIsDark.matches);
  return theme === "system" ? isSystemDark : theme === "dark";
}
