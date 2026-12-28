import { parseProject, serializeProject, type ProjectStorage } from "@protonode/core";
import type { DesktopBridge } from "../shared/desktopBridge.ts";

declare global {
  interface Window {
    /** Provided by the preload script */
    readonly desktopBridge: DesktopBridge;
  }
}

/** Stores projects as folders on this computer. */
export function createDesktopStorage(bridge: DesktopBridge): ProjectStorage {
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
        // Images first: if one of them cannot be saved, the project file stays as it was.
        const stored = new Set(await bridge.listImages(folder));
        for (const name of new Set(project.nodes.flatMap((node) => node.images))) {
          const content = stored.has(name) ? null : await images.read(name);
          if (content) await bridge.saveImage(name, content, folder);
        }
        await bridge.saveProject(serializeProject(project), images.names, folder);
        return folder;
      } catch (error) {
        rethrowReadable(error);
      }
    },
    exportFile: (name, content) => bridge.exportFile(name, content).catch(rethrowReadable),
  };
}

/** Electron puts technical details in front of messages from the main process. Users only need the message. */
function rethrowReadable(error: unknown): never {
  const message = error instanceof Error ? error.message : String(error);
  throw new Error(message.replace(/^Error invoking remote method '[^']+': (\w*Error: )?/, ""));
}
