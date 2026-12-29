import { createConnection, createGroup, createNode, createProject } from "../model/factories.ts";
import type { Project, ProjectConnection, ProjectGroup, ProjectNode, Size } from "../model/project.ts";
import { layoutBlocks } from "./layout.ts";

export interface ImportedProject {
  readonly project: Project;
  /** Number of elements that Protonode does not support */
  readonly skipped: number;
}

/** Room for a node with a long name */
const NODE_SIZE: Size = { width: 230, height: 90 };
const FRAME = { side: 30, top: 60 };

export const DEFAULT_GROUP_COLOR = "#6b7280";

export interface ImportedGraph {
  /** `group` is the key of a group */
  readonly nodes: ReadonlyMap<string, { readonly name: string; readonly group: string | null }>;
  readonly groups: ReadonlyMap<string, string>;
  readonly connections: readonly { readonly from: string; readonly to: string; readonly label: string }[];
}

/** Creates a project from nodes that have no positions. Groups without nodes are left out. */
export function projectFromGraph(name: string, graph: ImportedGraph): Project {
  const nodes = new Map<string, ProjectNode>();
  const groups = new Map<string, ProjectGroup>();
  const members = Map.groupBy(graph.nodes, ([, { group }]) => group);

  for (const [key, title] of graph.groups) {
    const inside = members.get(key);
    if (!inside) continue;
    const positions = layoutBlocks(inside.map(([id]) => ({ id, size: NODE_SIZE })), graph.connections);
    const places = [...positions.values()];
    const group = createGroup(title, DEFAULT_GROUP_COLOR, { x: 0, y: 0 }, {
      width: Math.max(...places.map(({ x }) => x)) + NODE_SIZE.width + 2 * FRAME.side,
      height: Math.max(...places.map(({ y }) => y)) + NODE_SIZE.height + FRAME.top + FRAME.side,
    });
    groups.set(key, group);
    for (const [id, node] of inside) {
      const { x, y } = positions.get(id)!;
      const position = { x: x + FRAME.side, y: y + FRAME.top };
      nodes.set(id, { ...createNode("generic", node.name, position), group: group.id });
    }
  }

  const alone = members.get(null) ?? [];
  // Groups and nodes can have the same key.
  const blockOf = (id: string) => {
    const group = graph.nodes.get(id)?.group ?? null;
    return group === null ? `node ${id}` : `group ${group}`;
  };
  const positions = layoutBlocks(
    [
      ...[...groups].map(([key, { size }]) => ({ id: `group ${key}`, size })),
      ...alone.map(([id]) => ({ id: `node ${id}`, size: NODE_SIZE })),
    ],
    graph.connections.map(({ from, to }) => ({ from: blockOf(from), to: blockOf(to) })),
  );
  for (const [id, node] of alone) nodes.set(id, createNode("generic", node.name, positions.get(`node ${id}`)!));

  return {
    ...createProject(name),
    groups: [...groups].map(([key, group]) => ({ ...group, position: positions.get(`group ${key}`)! })),
    nodes: [...nodes.values()],
    connections: graph.connections.map(({ from, to, label }): ProjectConnection => ({
      ...createConnection("related", nodes.get(from)!.id, nodes.get(to)!.id),
      label,
    })),
  };
}
