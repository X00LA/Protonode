import type { Appearance } from "@protonode/core";

/** The only functions the window can call in the main process. */
export interface DesktopBridge {
  /** Lets the user choose a project folder. Returns `null` if they cancel. */
  openProject(): Promise<{ content: string; location: string } | null>;
  /** Lets the user choose a folder for a new project. Returns `null` if they cancel. */
  chooseProjectFolder(): Promise<string | null>;
  /** Saves to a folder the user has chosen, and deletes images there that are not in `usedImages`. */
  saveProject(content: string, usedImages: readonly string[], location: string): Promise<void>;
  /** Names of all images in a project folder. */
  listImages(location: string): Promise<string[]>;
  loadImage(name: string, location: string): Promise<Uint8Array<ArrayBuffer>>;
  saveImage(name: string, content: Uint8Array, location: string): Promise<void>;
  /** Lets the user choose where to save an exported PNG or SVG file. */
  exportFile(name: string, content: Uint8Array): Promise<void>;
  /** Language and theme for dialogs and the window frame. */
  setAppearance(appearance: Appearance): Promise<void>;
}

export const CHANNELS = {
  openProject: "project:open",
  chooseProjectFolder: "project:choose-folder",
  saveProject: "project:save",
  listImages: "project:list-images",
  loadImage: "project:load-image",
  saveImage: "project:save-image",
  exportFile: "app:export-file",
  setAppearance: "app:set-appearance",
} as const satisfies Record<keyof DesktopBridge, string>;
