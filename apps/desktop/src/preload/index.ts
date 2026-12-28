import { contextBridge, ipcRenderer } from "electron";
import { CHANNELS, type DesktopBridge } from "../shared/desktopBridge.ts";

const bridge: DesktopBridge = {
  openProject: () => ipcRenderer.invoke(CHANNELS.openProject),
  saveProject: (content, location) => ipcRenderer.invoke(CHANNELS.saveProject, content, location),
};

contextBridge.exposeInMainWorld("desktopBridge", bridge);
