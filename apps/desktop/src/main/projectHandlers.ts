import { BrowserWindow, dialog, ipcMain, type IpcMainInvokeEvent, type OpenDialogOptions } from "electron";
import { CHANNELS } from "../shared/desktopBridge.ts";
import { messages } from "./appearance.ts";
import { hasProjectFile, readProjectFile, writeProjectFile } from "./projectFiles.ts";

/** Folders the user has chosen in a dialog. The window cannot write anywhere else. */
const allowedFolders = new Set<string>();

export function registerProjectHandlers(): void {
  ipcMain.handle(CHANNELS.openProject, async (event) => {
    const folder = await chooseFolder(event, { title: messages().openProject });
    if (folder === null) return null;
    if (!(await hasProjectFile(folder))) throw new Error(messages().noProject);
    const content = await readProjectFile(folder);
    allowedFolders.add(folder);
    return { content, location: folder };
  });

  ipcMain.handle(CHANNELS.saveProject, async (event, content: unknown, location: unknown) => {
    if (typeof content !== "string") throw new TypeError("Invalid project content");
    const folder = location === null ? await chooseNewFolder(event) : location;
    if (folder === null) return null;
    if (typeof folder !== "string" || !allowedFolders.has(folder)) throw new Error("Unknown project folder");
    await writeProjectFile(folder, content);
    return folder;
  });
}

async function chooseNewFolder(event: IpcMainInvokeEvent): Promise<string | null> {
  const folder = await chooseFolder(event, {
    title: messages().chooseFolder,
    buttonLabel: messages().saveHere,
  });
  if (folder === null) return null;
  if ((await hasProjectFile(folder)) && !(await confirmReplace(event, folder))) return null;
  allowedFolders.add(folder);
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
