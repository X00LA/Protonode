import {
  parseProject,
  serializeProject,
  type ImagesToSave,
  type Project,
  type ProjectStorage,
  type StoredProject,
} from "@protonode/core";
import type { DesktopBridge } from "../shared/desktopBridge.ts";

declare global {
  interface Window {
    /** Provided by the preload script */
    readonly desktopBridge: DesktopBridge;
  }
}

/** Stores projects as folders on this computer. */
export function createDesktopStorage(bridge: DesktopBridge): ProjectStorage {
  const saveTo = async (folder: string, project: Project, images: ImagesToSave) => {
    // Images first: if one of them cannot be saved, the project file stays as it was.
    const stored = new Set(await bridge.listImages(folder));
    for (const name of new Set(project.nodes.flatMap((node) => node.images))) {
      const content = stored.has(name) ? null : await images.read(name);
      if (content) await bridge.saveImage(name, content, folder);
    }
    await bridge.saveProject(serializeProject(project), images.names, folder);
  };

  return {
    async open() {
      const file = await bridge.openProject().catch(rethrowReadable);
      return file && { project: parseProject(file.content), location: file.location };
    },
    loadImage: (name, location) => bridge.loadImage(name, location),
    async save(project, location, images) {
      try {
        const folder = location ?? (await bridge.chooseProjectFolder());
        if (folder === null) return null;
        await saveTo(folder, project, images);
        return folder;
      } catch (error) {
        rethrowReadable(error);
      }
    },
    exportFile: (name, content) => bridge.exportFile(name, content).catch(rethrowReadable),
    async listTemplates() {
      const files = await bridge.listTemplates().catch(rethrowReadable);
      return files.flatMap(readTemplate).sort((a, b) => a.project.name.localeCompare(b.project.name));
    },
    async saveTemplate(project, images) {
      try {
        await saveTo(await bridge.createTemplateFolder(), project, images);
      } catch (error) {
        rethrowReadable(error);
      }
    },
    removeTemplate: (location) => bridge.removeTemplate(location).catch(rethrowReadable),
  };
}

/** Leaves out damaged templates and those of newer versions, so that the others can still be used. */
function readTemplate({ content, location }: { content: string; location: string }): StoredProject[] {
  try {
    return [{ project: parseProject(content), location }];
  } catch {
    return [];
  }
}

/** Electron puts technical details in front of messages from the main process. Users only need the message. */
function rethrowReadable(error: unknown): never {
  const message = error instanceof Error ? error.message : String(error);
  throw new Error(message.replace(/^Error invoking remote method '[^']+': (\w*Error: )?/, ""));
}
