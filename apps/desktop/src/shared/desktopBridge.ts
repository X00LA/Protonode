/** The only functions the window can call in the main process. */
export interface DesktopBridge {
  /** Lets the user choose a project folder. Returns `null` if they cancel. */
  openProject(): Promise<{ content: string; location: string } | null>;
  /** Saves to a folder used before, or lets the user choose one if `location` is `null`. */
  saveProject(content: string, location: string | null): Promise<string | null>;
}

export const CHANNELS = {
  openProject: "project:open",
  saveProject: "project:save",
} as const satisfies Record<keyof DesktopBridge, string>;
