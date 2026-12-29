import type { Project, ProjectNode } from "../model/project.ts";

export interface ProjectDifferences {
  readonly onlyInFirst: readonly ProjectNode[];
  readonly onlyInSecond: readonly ProjectNode[];
  /** Nodes in both projects with different contents, as they are in the second one. Positions do not count. */
  readonly changed: readonly ProjectNode[];
  /** Number of connections that are different or only in one of the projects */
  readonly connectionCount: number;
  /** Anything else, such as positions, groups or types */
  readonly hasOthers: boolean;
}

export function compareProjects(first: Project, second: Project): ProjectDifferences {
  const contentOf = ({ position, group, ...content }: ProjectNode) => content;
  const nodes = compare(first.nodes, second.nodes, contentOf);
  const connections = compare(first.connections, second.connections, (connection) => connection);
  const rest = (project: Project) => ({
    name: project.name,
    nodeTypes: project.nodeTypes,
    connectionTypes: project.connectionTypes,
    groups: project.groups,
    places: project.nodes
      .filter(({ id }) => !nodes.onlyInFirst.concat(nodes.onlyInSecond).some((node) => node.id === id))
      .map(({ id, position, group }) => ({ id, position, group }))
      .sort((a, b) => (a.id < b.id ? -1 : 1)),
  });
  return {
    ...nodes,
    connectionCount: connections.onlyInFirst.length + connections.onlyInSecond.length + connections.changed.length,
    hasOthers: !isEqual(rest(first), rest(second)),
  };
}

export function hasDifferences({ onlyInFirst, onlyInSecond, changed, connectionCount, hasOthers }: ProjectDifferences) {
  return hasOthers || connectionCount > 0 || [onlyInFirst, onlyInSecond, changed].some((nodes) => nodes.length > 0);
}

function compare<T extends { readonly id: string }>(
  first: readonly T[],
  second: readonly T[],
  contentOf: (item: T) => object,
) {
  const [firstById, secondById] = [first, second].map((items) => new Map(items.map((item) => [item.id, item])));
  return {
    onlyInFirst: first.filter(({ id }) => !secondById!.has(id)),
    onlyInSecond: second.filter(({ id }) => !firstById!.has(id)),
    changed: second.filter((item) => {
      const other = firstById!.get(item.id);
      return other !== undefined && !isEqual(contentOf(other), contentOf(item));
    }),
  };
}

/** Compares values from project files, no matter in which order the fields are. */
function isEqual(a: unknown, b: unknown): boolean {
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return a === b;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const [first, second] = [a as Record<string, unknown>, b as Record<string, unknown>];
  const keys = Object.keys(first);
  return keys.length === Object.keys(second).length && keys.every((key) => Object.hasOwn(second, key) && isEqual(first[key], second[key]));
}
