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
import { useMessages } from "../i18n/messages.tsx";

export interface ProjectEditor {
  project: Project;
  hasUnsavedChanges: boolean;
  canUndo: boolean;
  canRedo: boolean;
  error: string | null;
  /** Applies operations as one step that can be undone. For `editKey`, see `applyStep` in the core. */
  change(operations: readonly Operation[], editKey?: string): void;
  undo(): void;
  redo(): void;
  create(): void;
  open(): Promise<void>;
  save(): Promise<void>;
  dismissError(): void;
}

interface SavedState {
  /** Revision of the project when it was last saved, opened or created. */
  revision: number;
  location: string | null;
}

/** Holds the open project and connects it to undo, redo and the storage. */
export function useProjectEditor(storage: ProjectStorage): ProjectEditor {
  const messages = useMessages().project;
  const [history, setHistory] = useState(() => createHistory(createProject("Untitled project")));
  const [saved, setSaved] = useState<SavedState>({ revision: history.revision, location: null });
  const [error, setError] = useState<string | null>(null);
  const isStorageBusy = useRef(false);

  const { project, revision } = history;
  const hasUnsavedChanges = revision !== saved.revision;

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsavedChanges]);

  const show = (next: Project, location: string | null) => {
    const newHistory = createHistory(next);
    setHistory(newHistory);
    setSaved({ revision: newHistory.revision, location });
    setError(null);
  };

  const mayDiscardChanges = () =>
    !hasUnsavedChanges || window.confirm(messages.confirmDiscard);

  /** Runs one storage action at a time and shows its error, if any. */
  const withStorage = async (action: () => Promise<void>, describeError: (reason: string) => string) => {
    if (isStorageBusy.current) return;
    isStorageBusy.current = true;
    try {
      await action();
    } catch (cause) {
      setError(describeError(cause instanceof Error ? cause.message : String(cause)));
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
    change: (operations, editKey) => setHistory((current) => applyStep(current, operations, editKey)),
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
      }, messages.openFailed),
    save: () =>
      withStorage(async () => {
        const location = await storage.save(project, saved.location);
        if (location === null) return;
        setSaved({ revision, location });
        setError(null);
      }, messages.saveFailed),
    dismissError: () => setError(null),
  };
}
