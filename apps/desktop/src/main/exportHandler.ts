import { ARCHIVE_EXTENSION } from "@protonode/core";
import { BrowserWindow, dialog, ipcMain } from "electron";
import { writeFile } from "node:fs/promises";
import { extname } from "node:path";
import { CHANNELS } from "../shared/desktopBridge.ts";

const EXPORT_FORMATS: Readonly<Record<string, string>> = {
  ".png": "PNG",
  ".svg": "SVG",
  ".canvas": "JSON Canvas",
  ".mmd": "Mermaid",
  ".md": "Markdown",
  [ARCHIVE_EXTENSION]: "Protonode",
};

export function registerExportHandler(): void {
  ipcMain.handle(CHANNELS.exportFile, async (event, name: unknown, content: unknown) => {
    if (typeof name !== "string" || !(content instanceof Uint8Array)) throw new TypeError("Invalid file");
    const extension = extname(name);
    const format = EXPORT_FORMATS[extension];
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!format || !window) throw new TypeError("Invalid file");

    const { canceled, filePath } = await dialog.showSaveDialog(window, {
      // Characters that Windows does not allow in file names
      defaultPath: name.replace(/[<>:"/\\|?*]/g, "_"),
      filters: [{ name: format, extensions: [extension.slice(1)] }],
      properties: ["showOverwriteConfirmation"],
    });
    if (!canceled && filePath) await writeFile(filePath, content);
  });
}
