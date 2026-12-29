import { isImageName } from "../model/images.ts";
import {
  CONNECTION_TYPES,
  NODE_TYPES,
  type Position,
  type Project,
  type ProjectConnection,
  type ProjectNode,
} from "../model/project.ts";
import { NODE_FLAGS, NODE_STAGES, sortFlags, type NodeFlag, type NodeStage } from "../model/status.ts";

/**
 * Increase this when the format changes, convert older versions in `convertOldVersion`,
 * and describe the change in docs/FILE_FORMAT.md.
 */
export const FORMAT_VERSION = 2;

/** Name of the main file inside a project folder. */
export const PROJECT_FILE_NAME = "protonode.json";

export class ProjectFormatError extends Error {
  override name = "ProjectFormatError";
}

export function serializeProject(project: Project): string {
  return `${JSON.stringify({ formatVersion: FORMAT_VERSION, ...project }, null, 2)}\n`;
}

/** Reads the content of a project file. Throws a `ProjectFormatError` if it is not valid. */
export function parseProject(content: string): Project {
  let data: unknown;
  try {
    data = JSON.parse(content);
  } catch {
    throw new ProjectFormatError("The file is not valid JSON");
  }

  const root = convertOldVersion(readObject(data, "project"));
  if (root.formatVersion !== FORMAT_VERSION) {
    throw new ProjectFormatError(`Unsupported format version: ${String(root.formatVersion)}`);
  }

  const project: Project = {
    id: readString(root.id, "id"),
    name: readString(root.name, "name"),
    nodes: readArray(root.nodes, "nodes", readNode),
    connections: readArray(root.connections, "connections", readConnection),
  };
  checkReferences(project);
  return project;
}

function convertOldVersion(root: Record<string, unknown>): Record<string, unknown> {
  if (root.formatVersion !== 1) return root;
  // Version 2 added images. The status, also new, is optional.
  const nodes = readArray(root.nodes, "nodes", (node, path) => ({ ...readObject(node, path), images: [] }));
  return { ...root, formatVersion: 2, nodes };
}

function readNode(value: unknown, path: string): ProjectNode {
  const node = readObject(value, path);
  return {
    id: readString(node.id, `${path}.id`),
    type: readOneOf(node.type, NODE_TYPES, `${path}.type`),
    name: readString(node.name, `${path}.name`),
    stage: readStage(node.stage, `${path}.stage`),
    flags: readFlags(node.flags, `${path}.flags`),
    description: readString(node.description, `${path}.description`),
    tags: readArray(node.tags, `${path}.tags`, readString),
    properties: Object.fromEntries(
      Object.entries(readObject(node.properties, `${path}.properties`)).map(([key, entry]) => [
        key,
        readString(entry, `${path}.properties.${key}`),
      ]),
    ),
    images: readArray(node.images, `${path}.images`, readImageName),
    position: readPosition(node.position, `${path}.position`),
  };
}

function readStage(value: unknown, path: string): NodeStage | null {
  return value === undefined || value === null ? null : readOneOf(value, NODE_STAGES, path);
}

function readFlags(value: unknown, path: string): NodeFlag[] {
  if (value === undefined) return [];
  return sortFlags(readArray(value, path, (flag, flagPath) => readOneOf(flag, NODE_FLAGS, flagPath)));
}

function readConnection(value: unknown, path: string): ProjectConnection {
  const connection = readObject(value, path);
  return {
    id: readString(connection.id, `${path}.id`),
    type: readOneOf(connection.type, CONNECTION_TYPES, `${path}.type`),
    label: readString(connection.label, `${path}.label`),
    from: readString(connection.from, `${path}.from`),
    to: readString(connection.to, `${path}.to`),
  };
}

function readPosition(value: unknown, path: string): Position {
  const position = readObject(value, path);
  return { x: readNumber(position.x, `${path}.x`), y: readNumber(position.y, `${path}.y`) };
}

function checkReferences(project: Project): void {
  const nodeIds = new Set(project.nodes.map(({ id }) => id));
  const connectionIds = new Set(project.connections.map(({ id }) => id));
  if (nodeIds.size !== project.nodes.length || connectionIds.size !== project.connections.length) {
    throw new ProjectFormatError("The file contains duplicate IDs");
  }
  for (const { id, from, to } of project.connections) {
    if (!nodeIds.has(from) || !nodeIds.has(to)) {
      throw new ProjectFormatError(`Connection ${id} points to a missing node`);
    }
  }
}

function readObject(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) fail(path, "an object");
  return value as Record<string, unknown>;
}

function readArray<T>(value: unknown, path: string, readItem: (item: unknown, path: string) => T): T[] {
  if (!Array.isArray(value)) fail(path, "a list");
  return value.map((item: unknown, index) => readItem(item, `${path}[${index}]`));
}

function readString(value: unknown, path: string): string {
  if (typeof value !== "string") fail(path, "text");
  return value;
}

function readImageName(value: unknown, path: string): string {
  const name = readString(value, path);
  if (!isImageName(name)) fail(path, "the name of an image");
  return name;
}

function readNumber(value: unknown, path: string): number {
  if (typeof value !== "number") fail(path, "a number");
  return value;
}

function readOneOf<T extends string>(value: unknown, options: readonly T[], path: string): T {
  const match = options.find((option) => option === value);
  if (match === undefined) fail(path, `one of: ${options.join(", ")}`);
  return match;
}

function fail(path: string, expected: string): never {
  throw new ProjectFormatError(`Invalid value at "${path}", expected ${expected}`);
}
