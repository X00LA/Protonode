import type { Project, ProjectConnection, ProjectGroup, ProjectNode } from "../model/project.ts";
import { statusesOf, type NodeStatus } from "../model/status.ts";
import { normalize } from "./normalize.ts";

export type SearchResult =
  | { readonly kind: "node"; readonly node: ProjectNode }
  | { readonly kind: "group"; readonly group: ProjectGroup }
  | { readonly kind: "connection"; readonly connection: ProjectConnection };

/** Names of all types, by ID, and of statuses in the current language, so that they can be searched as well. */
export interface SearchableNames {
  readonly nodeTypes: Readonly<Record<string, string>>;
  readonly statuses: Readonly<Record<NodeStatus, string>>;
  readonly connectionTypes: Readonly<Record<string, string>>;
}

/**
 * Finds nodes, groups and connections that contain every word of the query in any of their texts.
 * Nodes with all words in their name come first, groups and connections last.
 */
export function searchProject(project: Project, query: string, names: SearchableNames): SearchResult[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const matches = (...texts: readonly string[]) => {
    const content = normalize(texts.join("\n"));
    return words.every((word) => content.includes(word));
  };

  const nodes = project.nodes.filter((node) =>
    matches(
      node.name,
      node.description,
      names.nodeTypes[node.type] ?? "",
      ...statusesOf(node).map((status) => names.statuses[status]),
      ...node.tags,
      ...Object.entries(node.properties).flat(),
    ),
  );
  const connections = project.connections.filter(({ type, label }) => matches(label, names.connectionTypes[type] ?? ""));

  return [
    ...nodes.filter(({ name }) => matches(name)),
    ...nodes.filter(({ name }) => !matches(name)),
  ]
    .map((node): SearchResult => ({ kind: "node", node }))
    .concat(project.groups.filter(({ name }) => matches(name)).map((group) => ({ kind: "group", group })))
    .concat(connections.map((connection) => ({ kind: "connection", connection })));
}
