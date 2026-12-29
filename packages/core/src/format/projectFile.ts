import { idsInside } from "../diagrams/diagrams.ts";
import { isImageName } from "../model/images.ts";
import type { Position, Project, ProjectConnection, ProjectGroup, ProjectNode, Size } from "../model/project.ts";
import { NODE_FLAGS, NODE_STAGES, sortFlags, type NodeFlag, type NodeStage } from "../model/status.ts";
import {
  BUILT_IN_CONNECTION_TYPES,
  BUILT_IN_NODE_TYPES,
  FIELD_KINDS,
  isColor,
  type ConnectionType,
  type NodeType,
  type TypeField,
} from "../model/types.ts";

/**
 * Increase this when the format changes, convert older versions in `convertOldVersion`,
 * and describe the change in docs/FILE_FORMAT.md.
 */
export const FORMAT_VERSION = 3;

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

  const nodeTypes = readArray(root.nodeTypes, "nodeTypes", readNodeType);
  const connectionTypes = readArray(root.connectionTypes, "connectionTypes", readConnectionType);
  const nodeTypeIds = [...BUILT_IN_NODE_TYPES, ...nodeTypes.map(({ id }) => id)];
  const connectionTypeIds = [...BUILT_IN_CONNECTION_TYPES, ...connectionTypes.map(({ id }) => id)];
  if ([nodeTypeIds, connectionTypeIds].some((ids) => new Set(ids).size !== ids.length)) {
    throw new ProjectFormatError("The file contains duplicate IDs");
  }

  const project: Project = {
    id: readString(root.id, "id"),
    name: readString(root.name, "name"),
    nodeTypes,
    connectionTypes,
    groups: readOptional(root.groups, [], (groups) => readArray(groups, "groups", readGroup)),
    nodes: readArray(root.nodes, "nodes", (node, path) => readNode(node, path, nodeTypeIds)),
    connections: readArray(root.connections, "connections", (connection, path) =>
      readConnection(connection, path, connectionTypeIds),
    ),
  };
  checkReferences(project);
  return project;
}

function convertOldVersion(root: Record<string, unknown>): Record<string, unknown> {
  let current = root;
  if (current.formatVersion === 1) {
    // Version 2 added images. The status, also new, is optional.
    const nodes = readArray(current.nodes, "nodes", (node, path) => ({ ...readObject(node, path), images: [] }));
    current = { ...current, formatVersion: 2, nodes };
  }
  if (current.formatVersion === 2) {
    // Version 3 added types of the project.
    current = { ...current, formatVersion: 3, nodeTypes: [], connectionTypes: [] };
  }
  return current;
}

function readNodeType(value: unknown, path: string): NodeType {
  const type = readObject(value, path);
  const fields = readArray(type.fields, `${path}.fields`, readField);
  return {
    ...readConnectionType(value, path),
    // Without duplicate names
    fields: [...new Map(fields.map((field) => [field.name, field])).values()],
  };
}

function readField(value: unknown, path: string): TypeField {
  // Written by builds between 0.2.0 and 0.3.0
  if (typeof value === "string") return { name: value, kind: "text" };
  const field = readObject(value, path);
  const name = readString(field.name, `${path}.name`);
  const kind = readOneOf(field.kind, FIELD_KINDS, `${path}.kind`);
  if (kind !== "choice") return { name, kind };
  return { name, kind, options: [...new Set(readArray(field.options, `${path}.options`, readString))] };
}

function readConnectionType(value: unknown, path: string): ConnectionType {
  const type = readObject(value, path);
  return {
    id: readString(type.id, `${path}.id`),
    name: readString(type.name, `${path}.name`),
    color: readColor(type.color, `${path}.color`),
  };
}

function readNode(value: unknown, path: string, types: readonly string[]): ProjectNode {
  const node = readObject(value, path);
  return {
    id: readString(node.id, `${path}.id`),
    type: readOneOf(node.type, types, `${path}.type`),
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
    diagram: readOptional(node.diagram, null, (diagram) => readString(diagram, `${path}.diagram`)),
    group: readOptional(node.group, null, (group) => readString(group, `${path}.group`)),
    position: readPosition(node.position, `${path}.position`),
  };
}

function readGroup(value: unknown, path: string): ProjectGroup {
  const group = readObject(value, path);
  return {
    id: readString(group.id, `${path}.id`),
    name: readString(group.name, `${path}.name`),
    color: readColor(group.color, `${path}.color`),
    diagram: readOptional(group.diagram, null, (diagram) => readString(diagram, `${path}.diagram`)),
    position: readPosition(group.position, `${path}.position`),
    size: readSize(group.size, `${path}.size`),
    isCollapsed: readBoolean(group.isCollapsed, `${path}.isCollapsed`),
  };
}

function readStage(value: unknown, path: string): NodeStage | null {
  return readOptional(value, null, (stage) => readOneOf(stage, NODE_STAGES, path));
}

function readFlags(value: unknown, path: string): NodeFlag[] {
  if (value === undefined) return [];
  return sortFlags(readArray(value, path, (flag, flagPath) => readOneOf(flag, NODE_FLAGS, flagPath)));
}

function readConnection(value: unknown, path: string, types: readonly string[]): ProjectConnection {
  const connection = readObject(value, path);
  return {
    id: readString(connection.id, `${path}.id`),
    type: readOneOf(connection.type, types, `${path}.type`),
    label: readString(connection.label, `${path}.label`),
    from: readString(connection.from, `${path}.from`),
    to: readString(connection.to, `${path}.to`),
  };
}

function readPosition(value: unknown, path: string): Position {
  const position = readObject(value, path);
  return { x: readNumber(position.x, `${path}.x`), y: readNumber(position.y, `${path}.y`) };
}

function readSize(value: unknown, path: string): Size {
  const size = readObject(value, path);
  return { width: readNumber(size.width, `${path}.width`), height: readNumber(size.height, `${path}.height`) };
}

function checkReferences(project: Project): void {
  const nodeIds = new Set(project.nodes.map(({ id }) => id));
  const diagramOfGroup = new Map(project.groups.map(({ id, diagram }) => [id, diagram]));
  const connectionIds = new Set(project.connections.map(({ id }) => id));
  const nodeAndGroupIds = new Set([...nodeIds, ...diagramOfGroup.keys()]);
  if (
    nodeAndGroupIds.size !== project.nodes.length + project.groups.length ||
    connectionIds.size !== project.connections.length
  ) {
    throw new ProjectFormatError("The file contains duplicate IDs");
  }
  for (const { id, group, diagram } of project.nodes) {
    if (group !== null && diagramOfGroup.get(group) !== diagram) {
      throw new ProjectFormatError(`Node ${id} is in a missing group or in one of another diagram`);
    }
  }
  // Only what can be reached from the main diagram is valid. This also excludes nodes inside of each other.
  const mainNodes = project.nodes.filter(({ diagram }) => diagram === null);
  const reachable = idsInside(project, mainNodes.map(({ id }) => id));
  for (const { id, diagram } of [...project.nodes, ...project.groups]) {
    if (diagram !== null && !reachable.has(id)) {
      throw new ProjectFormatError(`${id} is in the diagram of a missing node, or in its own diagram`);
    }
  }
  for (const { id, from, to } of project.connections) {
    if (!nodeIds.has(from) || !nodeIds.has(to)) {
      throw new ProjectFormatError(`Connection ${id} points to a missing node`);
    }
  }
}

/** `null` counts as missing. */
function readOptional<T>(value: unknown, missing: T, read: (value: unknown) => T): T {
  return value === undefined || value === null ? missing : read(value);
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

function readColor(value: unknown, path: string): string {
  const color = readString(value, path);
  if (!isColor(color)) fail(path, 'a color such as "#1f6fe0"');
  return color;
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

function readBoolean(value: unknown, path: string): boolean {
  if (typeof value !== "boolean") fail(path, "true or false");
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
