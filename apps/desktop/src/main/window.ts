import { app, BrowserWindow, dialog, shell } from "electron";
import { join } from "node:path";
import { messages } from "./appearance.ts";

export function createWindow(): void {
  const window = new BrowserWindow({
    title: "Protonode",
    width: 1400,
    height: 900,
    minWidth: 640,
    minHeight: 480,
    webPreferences: {
      preload: join(import.meta.dirname, "../preload/index.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // The window only ever shows the editor. Web links, for example in descriptions, open in the browser.
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event) => event.preventDefault());

  // The editor blocks closing while there are unsaved changes.
  window.webContents.on("will-prevent-unload", (event) => {
    const choice = dialog.showMessageBoxSync(window, {
      type: "warning",
      message: messages().unsavedChanges,
      detail: messages().unsavedChangesDetail,
      buttons: [messages().discardChanges, messages().cancel],
      defaultId: 1,
      cancelId: 1,
    });
    if (choice === 0) event.preventDefault();
  });

  if (!app.isPackaged) {
    window.webContents.on("before-input-event", (_event, input) => {
      if (input.type === "keyDown" && input.key === "F12") window.webContents.toggleDevTools();
    });
  }

  // Set by electron-vite in development
  const devServerUrl = process.env.ELECTRON_RENDERER_URL;
  if (!app.isPackaged && devServerUrl) {
    void window.loadURL(devServerUrl);
  } else {
    void window.loadFile(join(import.meta.dirname, "../renderer/index.html"));
  }
}
