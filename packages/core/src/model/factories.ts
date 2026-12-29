import type { ConnectionType, NodeType, Position, Project, ProjectConnection, ProjectNode } from "./project.ts";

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

export function createProject(name: string): Project {
  return { id: createId(), name, nodes: [], connections: [] };
}

export function createNode(type: NodeType, name: string, position: Position): ProjectNode {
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
    position,
  };
}

export function createConnection(type: ConnectionType, from: string, to: string): ProjectConnection {
  return { id: createId(), type, label: "", from, to };
}
