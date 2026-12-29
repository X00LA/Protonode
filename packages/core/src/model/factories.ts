import type { Position, Project, ProjectConnection, ProjectGroup, ProjectNode, Size } from "./project.ts";
import type { ConnectionType, NodeType } from "./types.ts";

// Available in browsers and in Node.js, but not part of the plain language library.
declare const crypto: { getRandomValues(array: Uint8Array): Uint8Array };

/**
 * Creates a random ID.
 * `crypto.randomUUID` is not used because browsers only offer it over HTTPS.
 */
export function createId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** The name may be empty. Then the interface shows a text in the language of the user. */
export function createProject(name: string): Project {
  return { id: createId(), name, nodeTypes: [], connectionTypes: [], groups: [], nodes: [], connections: [] };
}

export function createNode(type: string, name: string, position: Position): ProjectNode {
  return {
    id: createId(),
    type,
    name,
    stage: null,
    flags: [],
    description: "",
    tags: [],
    properties: {},
    images: [],
    diagram: null,
    group: null,
    position,
  };
}

export function createGroup(name: string, color: string, position: Position, size: Size): ProjectGroup {
  return { id: createId(), name, color, diagram: null, position, size, isCollapsed: false };
}

export function createNodeType(color: string): NodeType {
  return { id: createId(), name: "", color, fields: [] };
}

export function createConnectionType(color: string): ConnectionType {
  return { id: createId(), name: "", color };
}

export function createConnection(type: string, from: string, to: string): ProjectConnection {
  return { id: createId(), type, label: "", from, to };
}
