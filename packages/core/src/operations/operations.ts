import type { Project, ProjectConnection, ProjectNode } from "../model/project.ts";

/**
 * Every change to a project is one of these small steps.
 * Undo uses them today. Version history and the team server will build on them.
 */
export type Operation =
  | { readonly kind: "addNode"; readonly node: ProjectNode }
  | { readonly kind: "updateNode"; readonly id: string; readonly changes: NodeChanges }
  | { readonly kind: "removeNode"; readonly id: string }
  | { readonly kind: "addConnection"; readonly connection: ProjectConnection }
  | { readonly kind: "removeConnection"; readonly id: string };

export type NodeChanges = Partial<Omit<ProjectNode, "id">>;

export class OperationError extends Error {
  override name = "OperationError";
}

export function applyOperation(project: Project, operation: Operation): Project {
  switch (operation.kind) {
    case "addNode":
      assertUnused(project.nodes, operation.node.id);
      return { ...project, nodes: [...project.nodes, operation.node] };

    case "updateNode":
      find(project.nodes, operation.id);
      return {
        ...project,
        nodes: project.nodes.map((node) =>
          node.id === operation.id ? { ...node, ...operation.changes } : node,
        ),
      };

    case "removeNode":
      find(project.nodes, operation.id);
      if (project.connections.some(({ from, to }) => from === operation.id || to === operation.id)) {
        throw new OperationError(`Node ${operation.id} still has connections`);
      }
      return { ...project, nodes: project.nodes.filter(({ id }) => id !== operation.id) };

    case "addConnection":
      assertUnused(project.connections, operation.connection.id);
      find(project.nodes, operation.connection.from);
      find(project.nodes, operation.connection.to);
      return { ...project, connections: [...project.connections, operation.connection] };

    case "removeConnection":
      find(project.connections, operation.id);
      return { ...project, connections: project.connections.filter(({ id }) => id !== operation.id) };
  }
}

/** Returns the operation that undoes `operation`. `project` is the state before it was applied. */
export function invertOperation(project: Project, operation: Operation): Operation {
  switch (operation.kind) {
    case "addNode":
      return { kind: "removeNode", id: operation.node.id };

    case "updateNode": {
      const node = find(project.nodes, operation.id);
      const keys = Object.keys(operation.changes) as (keyof NodeChanges)[];
      const changes: NodeChanges = Object.fromEntries(keys.map((key) => [key, node[key]]));
      return { kind: "updateNode", id: operation.id, changes };
    }

    case "removeNode":
      return { kind: "addNode", node: find(project.nodes, operation.id) };

    case "addConnection":
      return { kind: "removeConnection", id: operation.connection.id };

    case "removeConnection":
      return { kind: "addConnection", connection: find(project.connections, operation.id) };
  }
}

/** Operations that remove the given nodes and connections, and all connections of those nodes. */
export function removalOperations(
  project: Project,
  nodeIds: Iterable<string>,
  connectionIds: Iterable<string> = [],
): Operation[] {
  const nodes = new Set(nodeIds);
  const connections = new Set(connectionIds);
  return [
    ...project.connections
      .filter(({ id, from, to }) => connections.has(id) || nodes.has(from) || nodes.has(to))
      .map(({ id }): Operation => ({ kind: "removeConnection", id })),
    ...project.nodes
      .filter(({ id }) => nodes.has(id))
      .map(({ id }): Operation => ({ kind: "removeNode", id })),
  ];
}

function find<T extends { readonly id: string }>(items: readonly T[], id: string): T {
  const item = items.find((candidate) => candidate.id === id);
  if (!item) throw new OperationError(`Unknown ID: ${id}`);
  return item;
}

function assertUnused(items: readonly { readonly id: string }[], id: string): void {
  if (items.some((item) => item.id === id)) throw new OperationError(`ID already in use: ${id}`);
}
