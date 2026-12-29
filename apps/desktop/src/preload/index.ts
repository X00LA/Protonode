import { contextBridge, ipcRenderer } from "electron";
import { CHANNELS, type DesktopBridge } from "../shared/desktopBridge.ts";

const bridge: DesktopBridge = {
  openProject: () => ipcRenderer.invoke(CHANNELS.openProject),
  startFile: () => ipcRenderer.invoke(CHANNELS.startFile),
  chooseProjectFolder: () => ipcRenderer.invoke(CHANNELS.chooseProjectFolder),
  saveProject: (content, usedImages, location) =>
    ipcRenderer.invoke(CHANNELS.saveProject, content, usedImages, location),
  listVersions: (location) => ipcRenderer.invoke(CHANNELS.listVersions, location),
  loadVersion: (id, location) => ipcRenderer.invoke(CHANNELS.loadVersion, id, location),
  renameVersion: (id, name, location) => ipcRenderer.invoke(CHANNELS.renameVersion, id, name, location),
  listImages: (location) => ipcRenderer.invoke(CHANNELS.listImages, location),
  loadImage: (name, location) => ipcRenderer.invoke(CHANNELS.loadImage, name, location),
  saveImage: (name, content, location) => ipcRenderer.invoke(CHANNELS.saveImage, name, content, location),
  exportFile: (name, content) => ipcRenderer.invoke(CHANNELS.exportFile, name, content),
  listTemplates: () => ipcRenderer.invoke(CHANNELS.listTemplates),
  createTemplateFolder: () => ipcRenderer.invoke(CHANNELS.createTemplateFolder),
  saveTemplate: (content, location) => ipcRenderer.invoke(CHANNELS.saveTemplate, content, location),
  removeTemplate: (location) => ipcRenderer.invoke(CHANNELS.removeTemplate, location),
  setAppearance: (appearance) => ipcRenderer.invoke(CHANNELS.setAppearance, appearance),
};

contextBridge.exposeInMainWorld("desktopBridge", bridge);
