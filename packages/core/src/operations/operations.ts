import { idsInside } from "../diagrams/diagrams.ts";
import { absolutePosition } from "../groups/groups.ts";
import type { Project, ProjectConnection, ProjectGroup, ProjectNode } from "../model/project.ts";
import {
  isBuiltInConnectionType,
  isBuiltInNodeType,
  type ConnectionType,
  type NodeType,
} from "../model/types.ts";

/**
 * Every change to a project is one of these small steps.
 * Undo uses them today. Version history and the team server will build on them.
 */
export type Operation =
  | { readonly kind: "addNode"; readonly node: ProjectNode }
  | { readonly kind: "updateNode"; readonly id: string; readonly changes: NodeChanges }
  | { readonly kind: "removeNode"; readonly id: string }
  | { readonly kind: "addGroup"; readonly group: ProjectGroup }
  | { readonly kind: "updateGroup"; readonly id: string; readonly changes: GroupChanges }
  | { readonly kind: "removeGroup"; readonly id: string }
  | { readonly kind: "addConnection"; readonly connection: ProjectConnection }
  | { readonly kind: "updateConnection"; readonly id: string; readonly changes: ConnectionChanges }
  | { readonly kind: "removeConnection"; readonly id: string }
  | { readonly kind: "addNodeType"; readonly nodeType: NodeType }
  | { readonly kind: "updateNodeType"; readonly id: string; readonly changes: NodeTypeChanges }
  | { readonly kind: "removeNodeType"; readonly id: string }
  | { readonly kind: "addConnectionType"; readonly connectionType: ConnectionType }
  | { readonly kind: "updateConnectionType"; readonly id: string; readonly changes: ConnectionTypeChanges }
  | { readonly kind: "removeConnectionType"; readonly id: string }
  | { readonly kind: "renameProject"; readonly name: string }
  /** Restores an earlier version. The project keeps its ID. */
  | { readonly kind: "replaceContents"; readonly contents: ProjectContents };

export type ProjectContents = Omit<Project, "id">;

export type NodeChanges = Partial<Omit<ProjectNode, "id">>;

export type GroupChanges = Partial<Omit<ProjectGroup, "id">>;

export type ConnectionChanges = Partial<Pick<ProjectConnection, "type" | "label">>;

export type NodeTypeChanges = Partial<Omit<NodeType, "id">>;

export type ConnectionTypeChanges = Partial<Omit<ConnectionType, "id">>;

export class OperationError extends Error {
  override name = "OperationError";
}

export function applyOperation(project: Project, operation: Operation): Project {
  switch (operation.kind) {
    case "addNode":
      assertUnused([...project.nodes, ...project.groups], operation.node.id);
      assertNodeType(project, operation.node.type);
      if (operation.node.group !== null) find(project.groups, operation.node.group);
      if (operation.node.diagram !== null) find(project.nodes, operation.node.diagram);
      return { ...project, nodes: [...project.nodes, operation.node] };

    case "updateNode":
      if (operation.changes.type !== undefined) assertNodeType(project, operation.changes.type);
      if (operation.changes.group) find(project.groups, operation.changes.group);
      if (operation.changes.diagram) assertOutside(project, operation.changes.diagram, operation.id);
      return { ...project, nodes: update<ProjectNode>(project.nodes, operation.id, operation.changes) };

    case "removeNode":
      find(project.nodes, operation.id);
      if (project.connections.some(({ from, to }) => from === operation.id || to === operation.id)) {
        throw new OperationError(`Node ${operation.id} still has connections`);
      }
      if ([...project.nodes, ...project.groups].some(({ diagram }) => diagram === operation.id)) {
        throw new OperationError(`The diagram of node ${operation.id} is not empty`);
      }
      return { ...project, nodes: project.nodes.filter(({ id }) => id !== operation.id) };

    case "addGroup":
      assertUnused([...project.nodes, ...project.groups], operation.group.id);
      if (operation.group.diagram !== null) find(project.nodes, operation.group.diagram);
      return { ...project, groups: [...project.groups, operation.group] };

    case "updateGroup":
      if (operation.changes.diagram) find(project.nodes, operation.changes.diagram);
      return { ...project, groups: update<ProjectGroup>(project.groups, operation.id, operation.changes) };

    case "removeGroup":
      find(project.groups, operation.id);
      if (project.nodes.some(({ group }) => group === operation.id)) {
        throw new OperationError(`Group ${operation.id} still has nodes`);
      }
      return { ...project, groups: project.groups.filter(({ id }) => id !== operation.id) };

    case "addConnection":
      assertUnused(project.connections, operation.connection.id);
      find(project.nodes, operation.connection.from);
      find(project.nodes, operation.connection.to);
      assertConnectionType(project, operation.connection.type);
      return { ...project, connections: [...project.connections, operation.connection] };

    case "updateConnection":
      if (operation.changes.type !== undefined) assertConnectionType(project, operation.changes.type);
      return { ...project, connections: update<ProjectConnection>(project.connections, operation.id, operation.changes) };

    case "removeConnection":
      find(project.connections, operation.id);
      return { ...project, connections: project.connections.filter(({ id }) => id !== operation.id) };

    case "addNodeType": {
      const { id } = operation.nodeType;
      assertUnused(project.nodeTypes, id);
      if (isBuiltInNodeType(id)) throw new OperationError(`ID already in use: ${id}`);
      return { ...project, nodeTypes: [...project.nodeTypes, operation.nodeType] };
    }

    case "updateNodeType":
      return { ...project, nodeTypes: update<NodeType>(project.nodeTypes, operation.id, operation.changes) };

    case "removeNodeType":
      find(project.nodeTypes, operation.id);
      if (project.nodes.some(({ type }) => type === operation.id)) {
        throw new OperationError(`Type ${operation.id} still has nodes`);
      }
      return { ...project, nodeTypes: project.nodeTypes.filter(({ id }) => id !== operation.id) };

    case "addConnectionType": {
      const { id } = operation.connectionType;
      assertUnused(project.connectionTypes, id);
      if (isBuiltInConnectionType(id)) throw new OperationError(`ID already in use: ${id}`);
      return { ...project, connectionTypes: [...project.connectionTypes, operation.connectionType] };
    }

    case "updateConnectionType":
      return {
        ...project,
        connectionTypes: update<ConnectionType>(project.connectionTypes, operation.id, operation.changes),
      };

    case "removeConnectionType":
      find(project.connectionTypes, operation.id);
      if (project.connections.some(({ type }) => type === operation.id)) {
        throw new OperationError(`Type ${operation.id} still has connections`);
      }
      return { ...project, connectionTypes: project.connectionTypes.filter(({ id }) => id !== operation.id) };

    case "renameProject":
      return { ...project, name: operation.name };

    case "replaceContents":
      return { ...operation.contents, id: project.id };
  }
}

/** Returns the operation that undoes `operation`. `project` is the state before it was applied. */
export function invertOperation(project: Project, operation: Operation): Operation {
  switch (operation.kind) {
    case "addNode":
      return { kind: "removeNode", id: operation.node.id };

    case "updateNode": {
      const node = find(project.nodes, operation.id);
      return { ...operation, changes: currentValues(node, operation.changes) };
    }

    case "removeNode":
      return { kind: "addNode", node: find(project.nodes, operation.id) };

    case "addGroup":
      return { kind: "removeGroup", id: operation.group.id };

    case "updateGroup": {
      const group = find(project.groups, operation.id);
      return { ...operation, changes: currentValues(group, operation.changes) };
    }

    case "removeGroup":
      return { kind: "addGroup", group: find(project.groups, operation.id) };

    case "addConnection":
      return { kind: "removeConnection", id: operation.connection.id };

    case "updateConnection": {
      const connection = find(project.connections, operation.id);
      return { ...operation, changes: currentValues(connection, operation.changes) };
    }

    case "removeConnection":
      return { kind: "addConnection", connection: find(project.connections, operation.id) };

    case "addNodeType":
      return { kind: "removeNodeType", id: operation.nodeType.id };

    case "updateNodeType": {
      const nodeType = find(project.nodeTypes, operation.id);
      return { ...operation, changes: currentValues(nodeType, operation.changes) };
    }

    case "removeNodeType":
      return { kind: "addNodeType", nodeType: find(project.nodeTypes, operation.id) };

    case "addConnectionType":
      return { kind: "removeConnectionType", id: operation.connectionType.id };

    case "updateConnectionType": {
      const connectionType = find(project.connectionTypes, operation.id);
      return { ...operation, changes: currentValues(connectionType, operation.changes) };
    }

    case "removeConnectionType":
      return { kind: "addConnectionType", connectionType: find(project.connectionTypes, operation.id) };

    case "renameProject":
      return { kind: "renameProject", name: project.name };

    case "replaceContents": {
      const { id: _id, ...contents } = project;
      return { kind: "replaceContents", contents };
    }
  }
}

/**
 * Operations that remove the given nodes, groups and connections, and all connections of those nodes.
 * The diagram of a node is removed with everything in it.
 * Nodes in a removed group are kept, unless they are given as well.
 */
export function removalOperations(
  project: Project,
  nodeAndGroupIds: Iterable<string>,
  connectionIds: Iterable<string> = [],
): Operation[] {
  const chosen = new Set(nodeAndGroupIds);
  const nodes = new Set([...chosen, ...idsInside(project, chosen)]);
  const connections = new Set(connectionIds);
  return [
    ...project.connections
      .filter(({ id, from, to }) => connections.has(id) || nodes.has(from) || nodes.has(to))
      .map(({ id }): Operation => ({ kind: "removeConnection", id })),
    ...project.nodes
      .filter(({ id, group }) => group !== null && nodes.has(group) && !nodes.has(id))
      .map((node): Operation => ({
        kind: "updateNode",
        id: node.id,
        changes: { group: null, position: absolutePosition(project, node) },
      })),
    // The innermost diagrams first, because only nodes with an empty diagram can be removed
    ...[...elementsByDepth(project, nodes)].reverse().flat(),
  ];
}

/** Operations that delete a node type. Its nodes are kept and become generic. */
export function nodeTypeRemoval(project: Project, typeId: string): Operation[] {
  return [
    ...project.nodes
      .filter(({ type }) => type === typeId)
      .map(({ id }): Operation => ({ kind: "updateNode", id, changes: { type: "generic" } })),
    { kind: "removeNodeType", id: typeId },
  ];
}

/** Operations that delete a connection type. Its connections are kept with the general type. */
export function connectionTypeRemoval(project: Project, typeId: string): Operation[] {
  return [
    ...project.connections
      .filter(({ type }) => type === typeId)
      .map(({ id }): Operation => ({ kind: "updateConnection", id, changes: { type: "related" } })),
    { kind: "removeConnectionType", id: typeId },
  ];
}

/** Operations that remove nodes and groups, for each level of diagrams, starting with the main diagram. */
function elementsByDepth(project: Project, ids: ReadonlySet<string>): Operation[][] {
  const levels: Operation[][] = [];
  let diagrams: ReadonlySet<string | null> = new Set([null]);
  while (diagrams.size > 0) {
    const nodes = project.nodes.filter(({ diagram }) => diagrams.has(diagram));
    const groups = project.groups.filter(({ diagram }) => diagrams.has(diagram));
    levels.push([
      ...nodes.filter(({ id }) => ids.has(id)).map(({ id }): Operation => ({ kind: "removeNode", id })),
      ...groups.filter(({ id }) => ids.has(id)).map(({ id }): Operation => ({ kind: "removeGroup", id })),
    ]);
    diagrams = new Set(nodes.map(({ id }) => id));
  }
  return levels;
}

/** Makes sure that a node is not moved into its own diagram. */
function assertOutside(project: Project, diagram: string, nodeId: string): void {
  find(project.nodes, diagram);
  if (diagram === nodeId || idsInside(project, [nodeId]).has(diagram)) {
    throw new OperationError(`Node ${nodeId} cannot be in its own diagram`);
  }
}

function assertNodeType(project: Project, type: string): void {
  if (!isBuiltInNodeType(type)) find(project.nodeTypes, type);
}

function assertConnectionType(project: Project, type: string): void {
  if (!isBuiltInConnectionType(type)) find(project.connectionTypes, type);
}

function find<T extends { readonly id: string }>(items: readonly T[], id: string): T {
  const item = items.find((candidate) => candidate.id === id);
  if (!item) throw new OperationError(`Unknown ID: ${id}`);
  return item;
}

function update<T extends { readonly id: string }>(items: readonly T[], id: string, changes: Partial<T>): T[] {
  find(items, id);
  return items.map((item) => (item.id === id ? { ...item, ...changes } : item));
}

/** The values that `item` has now for everything that `changes` would change. */
function currentValues<T extends object>(item: T, changes: Partial<T>): Partial<T> {
  const keys = Object.keys(changes) as (keyof T)[];
  return Object.fromEntries(keys.map((key) => [key, item[key]])) as Partial<T>;
}

function assertUnused(items: readonly { readonly id: string }[], id: string): void {
  if (items.some((item) => item.id === id)) throw new OperationError(`ID already in use: ${id}`);
}
