import type { Appearance, ProjectVersion } from "@protonode/core";

/** The only functions the window can call in the main process. */
export interface DesktopBridge {
  /** Lets the user choose a project folder. Returns `null` if they cancel. */
  openProject(): Promise<{ content: string; location: string } | null>;
  /** Content of the project file (`.protonode`) that the app was opened with, if any. It is only returned once. */
  startFile(): Promise<Uint8Array | null>;
  /** Lets the user choose a folder for a new project. Returns `null` if they cancel. */
  chooseProjectFolder(): Promise<string | null>;
  /**
   * Saves to a folder the user has chosen, and keeps the saved state as a version.
   * Deletes images there that are neither in `usedImages` nor in a version.
   */
  saveProject(content: string, usedImages: readonly string[], location: string): Promise<void>;
  /** Versions of a project, newest first. */
  listVersions(location: string): Promise<ProjectVersion[]>;
  loadVersion(id: string, location: string): Promise<string>;
  /** An empty name removes the name. */
  renameVersion(id: string, name: string, location: string): Promise<void>;
  /** Names of all images in a project folder. */
  listImages(location: string): Promise<string[]>;
  loadImage(name: string, location: string): Promise<Uint8Array<ArrayBuffer>>;
  saveImage(name: string, content: Uint8Array, location: string): Promise<void>;
  /** Lets the user choose where to save an exported PNG or SVG file. */
  exportFile(name: string, content: Uint8Array): Promise<void>;
  /** Templates of the user. Their locations can be used like project folders. */
  listTemplates(): Promise<{ content: string; location: string }[]>;
  /** Returns the location for a new template. It exists as soon as something is saved there. */
  createTemplateFolder(): Promise<string>;
  saveTemplate(content: string, location: string): Promise<void>;
  removeTemplate(location: string): Promise<void>;
  /** Language and theme for dialogs and the window frame. */
  setAppearance(appearance: Appearance): Promise<void>;
}

export const CHANNELS = {
  openProject: "project:open",
  startFile: "project:start-file",
  chooseProjectFolder: "project:choose-folder",
  saveProject: "project:save",
  listVersions: "project:list-versions",
  loadVersion: "project:load-version",
  renameVersion: "project:rename-version",
  listImages: "project:list-images",
  loadImage: "project:load-image",
  saveImage: "project:save-image",
  exportFile: "app:export-file",
  listTemplates: "template:list",
  createTemplateFolder: "template:create-folder",
  saveTemplate: "template:save",
  removeTemplate: "template:remove",
  setAppearance: "app:set-appearance",
} as const satisfies Record<keyof DesktopBridge, string>;
