import { BrowserWindow, dialog, ipcMain, type IpcMainInvokeEvent, type OpenDialogOptions } from "electron";
import { CHANNELS } from "../shared/desktopBridge.ts";
import { messages } from "./appearance.ts";
import { hasProjectFile, readProjectFile, writeProjectFile } from "./projectFiles.ts";
import { listImages, readImage, removeUnusedImages, writeImage } from "./projectImages.ts";
import { addVersion, keepFormerProject, listVersions, readVersion, renameVersion } from "./projectVersions.ts";

/**
 * Folders the user has chosen in a dialog, and those of templates.
 * The window cannot read or write projects anywhere else.
 */
const allowedFolders = new Set<string>();

export function allowFolder(folder: string): void {
  allowedFolders.add(folder);
}

export function registerProjectHandlers(): void {
  ipcMain.handle(CHANNELS.openProject, async (event) => {
    const folder = await chooseFolder(event, { title: messages().openProject });
    if (folder === null) return null;
    if (!(await hasProjectFile(folder))) throw new Error(messages().noProject);
    const content = await readProjectFile(folder);
    allowFolder(folder);
    return { content, location: folder };
  });

  ipcMain.handle(CHANNELS.chooseProjectFolder, (event) => chooseNewFolder(event));

  ipcMain.handle(CHANNELS.saveProject, async (_event, content: unknown, usedImages: unknown, location: unknown) => {
    const folder = allowedFolder(location);
    if (typeof content !== "string" || !Array.isArray(usedImages)) throw new TypeError("Invalid project");
    await keepFormerProject(folder, content);
    await writeProjectFile(folder, content);
    await addVersion(folder, content);
    await removeUnusedImages(folder, usedImages);
  });

  ipcMain.handle(CHANNELS.saveTemplate, async (_event, content: unknown, location: unknown) => {
    if (typeof content !== "string") throw new TypeError("Invalid template");
    await writeProjectFile(allowedFolder(location), content);
  });

  ipcMain.handle(CHANNELS.listVersions, (_event, location: unknown) => listVersions(allowedFolder(location)));

  ipcMain.handle(CHANNELS.loadVersion, (_event, id: unknown, location: unknown) =>
    readVersion(allowedFolder(location), String(id)),
  );

  ipcMain.handle(CHANNELS.renameVersion, async (_event, id: unknown, name: unknown, location: unknown) => {
    if (typeof name !== "string") throw new TypeError("Invalid name");
    await renameVersion(allowedFolder(location), String(id), name);
  });

  ipcMain.handle(CHANNELS.listImages, (_event, location: unknown) => listImages(allowedFolder(location)));

  ipcMain.handle(CHANNELS.loadImage, (_event, name: unknown, location: unknown) =>
    readImage(allowedFolder(location), String(name)),
  );

  ipcMain.handle(CHANNELS.saveImage, async (_event, name: unknown, content: unknown, location: unknown) => {
    if (!(content instanceof Uint8Array)) throw new TypeError("Invalid image");
    await writeImage(allowedFolder(location), String(name), content);
  });
}

function allowedFolder(location: unknown): string {
  if (typeof location !== "string" || !allowedFolders.has(location)) throw new Error("Unknown project folder");
  return location;
}

async function chooseNewFolder(event: IpcMainInvokeEvent): Promise<string | null> {
  const folder = await chooseFolder(event, {
    title: messages().chooseFolder,
    buttonLabel: messages().saveHere,
  });
  if (folder === null) return null;
  if ((await hasProjectFile(folder)) && !(await confirmReplace(event, folder))) return null;
  allowFolder(folder);
  return folder;
}

async function chooseFolder(event: IpcMainInvokeEvent, options: OpenDialogOptions): Promise<string | null> {
  const { canceled, filePaths } = await dialog.showOpenDialog(windowOf(event), {
    ...options,
    properties: ["openDirectory", "createDirectory", "promptToCreate"],
  });
  return canceled ? null : (filePaths[0] ?? null);
}

async function confirmReplace(event: IpcMainInvokeEvent, folder: string): Promise<boolean> {
  const { response } = await dialog.showMessageBox(windowOf(event), {
    type: "warning",
    message: messages().folderHasProject,
    detail: folder,
    buttons: [messages().replaceProject, messages().cancel],
    defaultId: 1,
    cancelId: 1,
  });
  return response === 0;
}

function windowOf(event: IpcMainInvokeEvent): BrowserWindow {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (!window) throw new Error("The window is already closed");
  return window;
}
