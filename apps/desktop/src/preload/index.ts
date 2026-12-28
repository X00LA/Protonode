import { contextBridge, ipcRenderer } from "electron";
import { CHANNELS, type DesktopBridge } from "../shared/desktopBridge.ts";

const bridge: DesktopBridge = {
  openProject: () => ipcRenderer.invoke(CHANNELS.openProject),
  saveProject: (content, location) => ipcRenderer.invoke(CHANNELS.saveProject, content, location),
  setAppearance: (appearance) => ipcRenderer.invoke(CHANNELS.setAppearance, appearance),
};

contextBridge.exposeInMainWorld("desktopBridge", bridge);
