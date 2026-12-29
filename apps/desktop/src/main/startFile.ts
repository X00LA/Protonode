import { ARCHIVE_EXTENSION } from "@protonode/core";
import { ipcMain } from "electron";
import { readFile } from "node:fs/promises";
import { CHANNELS } from "../shared/desktopBridge.ts";

/** Project file among the arguments of the app, for example after "Open with" in the file manager. */
export function findStartFile(args: readonly string[]): string | null {
  return args.find((arg) => !arg.startsWith("-") && arg.toLowerCase().endsWith(ARCHIVE_EXTENSION)) ?? null;
}

export function registerStartFileHandler(): void {
  let file = findStartFile(process.argv.slice(1));
  ipcMain.handle(CHANNELS.startFile, async () => {
    if (file === null) return null;
    const path = file;
    file = null;
    return readFile(path);
  });
}
