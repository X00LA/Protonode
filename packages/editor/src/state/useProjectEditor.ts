import {
  applyStep,
  createHistory,
  createId,
  createProject,
  imagesInHistory,
  importProject,
  packProject,
  redo,
  undo,
  unpackProject,
  type Operation,
  type Project,
  type ProjectStorage,
  type ProjectVersion,
  type StoredProject,
  type UnpackedProject,
} from "@protonode/core";
import { useEffect, useRef, useState } from "react";
import { useMessages } from "../i18n/messages.tsx";
import { ImageStore } from "../images/ImageStore.ts";

export interface ProjectEditor {
  project: Project;
  images: ImageStore;
  hasUnsavedChanges: boolean;
  canUndo: boolean;
  canRedo: boolean;
  error: string | null;
  /** Applies operations as one step that can be undone. For `editKey`, see `applyStep` in the core. */
  change(operations: readonly Operation[], editKey?: string): void;
  /** Adds image files to a node, and shows an error if some of them cannot be used. */
  addImages(nodeId: string, files: readonly File[]): Promise<void>;
  /** Undo and redo return the project as it is afterwards. */
  undo(): Project;
  redo(): Project;
  /**
   * Shows a new project. The images of a template are loaded from `templateLocation`.
   * Returns the ID of the new project, or `null` if the user keeps the open one.
   */
  create(project: Project, templateLocation?: string): Promise<string | null>;
  open(): Promise<void>;
  /** Shows a project from a single file, also of another program. It has no folder until it is saved. */
  importFile(file: File): Promise<void>;
  save(): Promise<void>;
  /** The whole project with its images in a single file */
  pack(): Promise<Uint8Array>;
  exportFile(name: string, create: () => Promise<Uint8Array>): Promise<void>;
  dismissError(): void;
  /** Templates of the user. Errors are passed on to the caller. */
  templates: {
    list(): Promise<StoredProject[]>;
    save(project: Project): Promise<void>;
    remove(location: string): Promise<void>;
  };
  /** Earlier states of the project, newest first. Errors are passed on to the caller. */
  versions: {
    list(): Promise<ProjectVersion[]>;
    load(id: string): Promise<Project>;
    rename(id: string, name: string): Promise<void>;
  };
}

interface SavedState {
  /** Revision of the project when it was last saved, opened or created. */
  revision: number;
  location: string | null;
}

/** Holds the open project and connects it to undo, redo and the storage. */
export function useProjectEditor(storage: ProjectStorage): ProjectEditor {
  const messages = useMessages().project;
  const [history, setHistory] = useState(() => createHistory(createProject("")));
  const [saved, setSaved] = useState<SavedState>({ revision: history.revision, location: null });
  const [error, setError] = useState<string | null>(null);
  const createImageStore = (location: string | null) =>
    new ImageStore((name) =>
      location === null ? Promise.reject(new Error("Not stored yet")) : storage.loadImage(name, location),
    );
  const [images, setImages] = useState(() => createImageStore(null));
  const isStorageBusy = useRef(false);

  const { project, revision } = history;
  const hasUnsavedChanges = revision !== saved.revision;

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsavedChanges]);

  const show = (next: Project, location: string | null, nextImages = createImageStore(location)) => {
    const newHistory = createHistory(next);
    setHistory(newHistory);
    images.dispose();
    setImages(nextImages);
    setSaved({ revision: newHistory.revision, location });
    setError(null);
  };

  const storedLocation = () => {
    if (saved.location === null) throw new Error("Not stored yet");
    return saved.location;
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

  const showUnpacked = (unpacked: UnpackedProject) => {
    const nextImages = createImageStore(null);
    for (const [name, image] of unpacked.images) nextImages.put(name, image);
    show(unpacked.project, null, nextImages);
  };

  useEffect(() => {
    void withStorage(async () => {
      const content = await storage.startFile();
      if (content) showUnpacked(unpackProject(content));
    }, messages.openFailed);
  }, []);

  /** Loads images that have not been shown yet. Missing ones are `null`. */
  const loadContent = (name: string) => images.load(name).then(() => images.read(name), () => null);

  return {
    project,
    images,
    hasUnsavedChanges,
    canUndo: history.undoSteps.length > 0,
    canRedo: history.redoSteps.length > 0,
    error,
    change: (operations, editKey) => setHistory((current) => applyStep(current, operations, editKey)),
    addImages: async (nodeId, files) => {
      const names = (await Promise.all(files.map((file) => images.add(file)))).filter((name) => name !== null);
      setHistory((current) => {
        const node = current.project.nodes.find(({ id }) => id === nodeId);
        // The node might have been deleted in the meantime.
        if (!node || names.length === 0) return current;
        return applyStep(current, [
          { kind: "updateNode", id: nodeId, changes: { images: [...node.images, ...names] } },
        ]);
      });
      setError(names.length < files.length ? messages.imagesRejected : null);
    },
    undo: () => {
      setHistory(undo);
      return undo(history).project;
    },
    redo: () => {
      setHistory(redo);
      return redo(history).project;
    },
    create: async (next, templateLocation) => {
      let id: string | null = null;
      await withStorage(async () => {
        if (!mayDiscardChanges()) return;
        const nextImages = createImageStore(templateLocation ?? null);
        // All of them now, because they have to be saved with the new project. Missing files are shown on the nodes.
        await Promise.allSettled(next.nodes.flatMap((node) => node.images).map((name) => nextImages.load(name)));
        id = createId();
        show({ ...next, id }, null, nextImages);
      }, messages.openFailed);
      return id;
    },
    open: () =>
      withStorage(async () => {
        if (!mayDiscardChanges()) return;
        const stored = await storage.open();
        if (stored) show(stored.project, stored.location);
      }, messages.openFailed),
    importFile: (file) =>
      withStorage(async () => {
        const imported = importProject(file.name, new Uint8Array(await file.arrayBuffer()));
        if (!mayDiscardChanges()) return;
        showUnpacked(imported);
        if (imported.skipped > 0) setError(messages.importIncomplete(imported.skipped));
      }, messages.openFailed),
    pack: async () => {
      const contents = new Map<string, Uint8Array>();
      for (const name of new Set(project.nodes.flatMap((node) => node.images))) {
        const content = await loadContent(name);
        if (content) contents.set(name, content);
      }
      return packProject(project, contents);
    },
    save: () =>
      withStorage(async () => {
        const location = await storage.save(project, saved.location, {
          names: imagesInHistory(history),
          read: (name) => images.read(name),
        });
        if (location === null) return;
        setSaved({ revision, location });
        setError(null);
      }, messages.saveFailed),
    exportFile: (name, create) =>
      withStorage(async () => storage.exportFile(name, await create()), messages.exportFailed),
    dismissError: () => setError(null),
    templates: {
      list: () => storage.listTemplates(),
      save: (template) => {
        const names = template.nodes.flatMap((node) => node.images);
        return storage.saveTemplate(template, { names, read: loadContent });
      },
      remove: (location) => storage.removeTemplate(location),
    },
    versions: {
      list: async () => (saved.location === null ? [] : storage.listVersions(saved.location)),
      load: (id) => storage.loadVersion(id, storedLocation()),
      rename: (id, name) => storage.renameVersion(id, name, storedLocation()),
    },
  };
}
