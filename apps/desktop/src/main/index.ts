import { app, BrowserWindow, Menu } from "electron";
import { registerAppearanceHandler } from "./appearance.ts";
import { registerExportHandler } from "./exportHandler.ts";
import { registerProjectHandlers } from "./projectHandlers.ts";
import { registerStartFileHandler } from "./startFile.ts";
import { registerTemplateHandlers } from "./templateHandlers.ts";
import { createWindow } from "./window.ts";

// The toolbar covers all actions. macOS needs its menu for shortcuts such as Cmd+Q.
if (process.platform !== "darwin") Menu.setApplicationMenu(null);

registerProjectHandlers();
registerTemplateHandlers();
registerStartFileHandler();
registerAppearanceHandler();
registerExportHandler();

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (app.isReady() && BrowserWindow.getAllWindows().length === 0) createWindow();
});

// No top-level await here: Electron only becomes ready after this file has finished loading.
void app.whenReady().then(createWindow);
