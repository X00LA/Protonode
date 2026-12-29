import { useEffect } from "react";
import type { ProjectEditor } from "./useProjectEditor.ts";

export interface ShortcutActions {
  onNew(): void;
  onGroup(): void;
  onHelp(): void;
}

/** F1, and Ctrl (or Cmd on macOS) + N, O, S, G, Z, Shift+Z and Y. */
export function useShortcuts(editor: ProjectEditor, actions: ShortcutActions): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest("dialog")) return;
      const action = findAction(editor, actions, event);
      if (!action) return;
      event.preventDefault();
      void action();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editor, actions]);
}

function findAction(
  editor: ProjectEditor,
  { onNew, onGroup, onHelp }: ShortcutActions,
  event: KeyboardEvent,
): (() => unknown) | undefined {
  const key = event.key.toLowerCase();
  if (key === "f1") return onHelp;
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return undefined;
  if (event.shiftKey) return key === "z" ? editor.redo : undefined;
  switch (key) {
    case "n":
      return onNew;
    case "o":
      return editor.open;
    case "s":
      return editor.save;
    case "g":
      return onGroup;
    case "z":
      return editor.undo;
    case "y":
      return editor.redo;
  }
}
