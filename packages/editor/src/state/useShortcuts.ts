import { useEffect } from "react";
import type { ProjectEditor } from "./useProjectEditor.ts";

/** Ctrl (or Cmd on macOS) + N, O, S, Z, Shift+Z and Y. */
export function useShortcuts(editor: ProjectEditor, onNew: () => void): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest("dialog")) return;
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const action = findAction(editor, onNew, event);
      if (!action) return;
      event.preventDefault();
      void action();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editor, onNew]);
}

function findAction(
  editor: ProjectEditor,
  onNew: () => void,
  event: KeyboardEvent,
): (() => unknown) | undefined {
  const key = event.key.toLowerCase();
  if (event.shiftKey) return key === "z" ? editor.redo : undefined;
  switch (key) {
    case "n":
      return onNew;
    case "o":
      return editor.open;
    case "s":
      return editor.save;
    case "z":
      return editor.undo;
    case "y":
      return editor.redo;
  }
}
