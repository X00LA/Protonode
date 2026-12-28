import {
  applyStep,
  createHistory,
  createProject,
  redo,
  undo,
  type Operation,
  type Project,
  type ProjectStorage,
} from "@protonode/core";
import { useEffect, useRef, useState } from "react";

export interface ProjectEditor {
  project: Project;
  hasUnsavedChanges: boolean;
  canUndo: boolean;
  canRedo: boolean;
  error: string | null;
  /** Applies operations as one step that can be undone. */
  change(operations: readonly Operation[]): void;
  undo(): void;
  redo(): void;
  create(): void;
  open(): Promise<void>;
  save(): Promise<void>;
  dismissError(): void;
}

interface SavedState {
  /** The project as it was last saved, opened or created. */
  project: Project;
  location: string | null;
}

/** Holds the open project and connects it to undo, redo and the storage. */
export function useProjectEditor(storage: ProjectStorage): ProjectEditor {
  const [history, setHistory] = useState(() => createHistory(createProject("Untitled project")));
  const [saved, setSaved] = useState<SavedState>({ project: history.project, location: null });
  const [error, setError] = useState<string | null>(null);
  const isStorageBusy = useRef(false);

  const { project } = history;
  const hasUnsavedChanges = project !== saved.project;

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsavedChanges]);

  const show = (next: Project, location: string | null) => {
    setHistory(createHistory(next));
    setSaved({ project: next, location });
    setError(null);
  };

  const mayDiscardChanges = () =>
    !hasUnsavedChanges || window.confirm("Discard the unsaved changes in the current project?");

  /** Runs one storage action at a time and shows its error, if any. */
  const withStorage = async (action: () => Promise<void>) => {
    if (isStorageBusy.current) return;
    isStorageBusy.current = true;
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      isStorageBusy.current = false;
    }
  };

  return {
    project,
    hasUnsavedChanges,
    canUndo: history.undoSteps.length > 0,
    canRedo: history.redoSteps.length > 0,
    error,
    change: (operations) => setHistory((current) => applyStep(current, operations)),
    undo: () => setHistory(undo),
    redo: () => setHistory(redo),
    create: () => {
      if (!isStorageBusy.current && mayDiscardChanges()) show(createProject("Untitled project"), null);
    },
    open: () =>
      withStorage(async () => {
        if (!mayDiscardChanges()) return;
        const stored = await storage.open();
        if (stored) show(stored.project, stored.location);
      }),
    save: () =>
      withStorage(async () => {
        const location = await storage.save(project, saved.location);
        if (location === null) return;
        setSaved({ project, location });
        setError(null);
      }),
    dismissError: () => setError(null),
  };
}
