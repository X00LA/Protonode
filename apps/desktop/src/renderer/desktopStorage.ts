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
    save: (project, location) => bridge.saveProject(serializeProject(project), location).catch(rethrowReadable),
  };
}

/** Electron puts technical details in front of messages from the main process. Users only need the message. */
function rethrowReadable(error: unknown): never {
  const message = error instanceof Error ? error.message : String(error);
  throw new Error(message.replace(/^Error invoking remote method '[^']+': (\w*Error: )?/, ""));
}
