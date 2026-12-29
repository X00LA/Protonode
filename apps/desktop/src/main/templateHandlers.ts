import { createId } from "@protonode/core";
import { app, ipcMain, shell } from "electron";
import { join } from "node:path";
import { CHANNELS } from "../shared/desktopBridge.ts";
import { allowFolder } from "./projectHandlers.ts";
import { listProjectFolders, readProjectFile } from "./projectFiles.ts";

/**
 * Templates that users have saved are normal project folders inside the data folder of the app.
 * The window can read and write them like projects.
 */
export function registerTemplateHandlers(): void {
  ipcMain.handle(CHANNELS.listTemplates, async () => {
    const folders = await listProjectFolders(templatesFolder());
    folders.forEach(allowFolder);
    return Promise.all(folders.map(async (location) => ({ content: await readProjectFile(location), location })));
  });

  ipcMain.handle(CHANNELS.createTemplateFolder, () => {
    const folder = join(templatesFolder(), createId());
    allowFolder(folder);
    return folder;
  });

  ipcMain.handle(CHANNELS.removeTemplate, async (_event, location: unknown) => {
    const folder = (await listProjectFolders(templatesFolder())).find((candidate) => candidate === location);
    if (!folder) throw new Error("Unknown template");
    // Not deleted for good, so that a mistake can be corrected.
    await shell.trashItem(folder);
  });
}

function templatesFolder(): string {
  return join(app.getPath("userData"), "templates");
}
