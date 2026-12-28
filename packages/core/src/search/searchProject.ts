import type { ConnectionType, NodeType, Project, ProjectConnection, ProjectNode } from "../model/project.ts";

export type SearchResult =
  | { readonly kind: "node"; readonly node: ProjectNode }
  | { readonly kind: "connection"; readonly connection: ProjectConnection };

/** Names of the types in the current language, so that they can be searched as well. */
export interface TypeNames {
  readonly nodeTypes: Readonly<Record<NodeType, string>>;
  readonly connectionTypes: Readonly<Record<ConnectionType, string>>;
}

/**
 * Finds nodes and connections that contain every word of the query in any of their texts.
 * Nodes with all words in their name come first, connections last.
 */
export function searchProject(project: Project, query: string, typeNames: TypeNames): SearchResult[] {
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
      typeNames.nodeTypes[node.type],
      ...node.tags,
      ...Object.entries(node.properties).flat(),
    ),
  );
  const connections = project.connections.filter(({ type, label }) => matches(label, typeNames.connectionTypes[type]));

  return [
    ...nodes.filter(({ name }) => matches(name)),
    ...nodes.filter(({ name }) => !matches(name)),
  ]
    .map((node): SearchResult => ({ kind: "node", node }))
    .concat(connections.map((connection) => ({ kind: "connection", connection })));
}

function normalize(text: string): string {
  return text.normalize("NFC").toLowerCase();
}
