import { absolutePosition, type SizeOf } from "../groups/groups.ts";
import type { Project, ProjectConnection, ProjectGroup, ProjectNode } from "../model/project.ts";
import type { Operation } from "../operations/operations.ts";

/** Space between nodes that are moved into a diagram and those that are already there */
const GAP = 60;

/** The project with only the nodes and groups of one diagram. `null` is the main diagram. */
export function diagramContents(project: Project, diagram: string | null): Project {
  return {
    ...project,
    groups: project.groups.filter((group) => group.diagram === diagram),
    nodes: project.nodes.filter((node) => node.diagram === diagram),
  };
}

/** The nodes that have to be opened to get to a diagram, starting in the main diagram. */
export function diagramPath(project: Project, diagram: string | null): ProjectNode[] {
  const byId = nodesById(project);
  const path: ProjectNode[] = [];
  for (let node = find(byId, diagram); node; node = find(byId, node.diagram)) path.unshift(node);
  return path;
}

/** IDs of all nodes and groups in the diagrams of the given nodes, on every level. */
export function idsInside(project: Project, nodeIds: Iterable<string>): Set<string> {
  const elements = [...project.nodes, ...project.groups];
  const inside = new Set<string>();
  let level = new Set(nodeIds);
  while (level.size > 0) {
    const next = elements.filter(({ diagram }) => diagram !== null && level.has(diagram)).map(({ id }) => id);
    level = new Set(next.filter((id) => !inside.has(id)));
    for (const id of level) inside.add(id);
  }
  return inside;
}

/** Adds all nodes that have to be opened to get to the given ones. */
export function withOuterNodes(project: Project, nodeIds: Iterable<string>): Set<string> {
  const byId = nodesById(project);
  const result = new Set<string>();
  for (const id of nodeIds) {
    for (let node = find(byId, id); node && !result.has(node.id); node = find(byId, node.diagram)) result.add(node.id);
  }
  return result;
}

/** Finds the node that stands for another one in a diagram: itself, or the node whose diagram contains it. */
export function representativesIn(project: Project, diagram: string | null): (nodeId: string) => string | null {
  const byId = nodesById(project);
  return (nodeId) => {
    let node = find(byId, nodeId);
    while (node && node.diagram !== diagram) node = find(byId, node.diagram);
    return node?.id ?? null;
  };
}

/** The innermost diagram that contains both ends of a connection, directly or in the diagram of a node. */
export function diagramOf(project: Project, { from, to }: ProjectConnection): string | null {
  const [first = [], second = []] = [from, to].map((id) => diagramPath(project, id).map((node) => node.diagram));
  return first.findLast((diagram) => second.includes(diagram)) ?? null;
}

/**
 * The diagram to look at after a change, so that undo and redo never change something out of sight.
 * It stays `current` if something has changed there, or if nothing visible has changed.
 */
export function diagramOfChange(before: Project, after: Project, current: string | null): string | null {
  const changed = <T,>(from: readonly T[], to: readonly T[]) => [
    ...to.filter((item) => !from.includes(item)),
    ...from.filter((item) => !to.includes(item)),
  ];
  const elements = changed<ProjectNode | ProjectGroup>([...before.nodes, ...before.groups], [...after.nodes, ...after.groups]);
  const connections = changed(before.connections, after.connections);
  const diagrams = [
    ...elements.map(({ diagram }) => diagram),
    ...connections.map((connection) => diagramOf(after.connections.includes(connection) ? after : before, connection)),
  ];
  const [first = current] = diagrams.filter((diagram) => diagram === null || after.nodes.some(({ id }) => id === diagram));
  return diagrams.includes(current) ? current : first;
}

/**
 * Operations that move nodes and groups, together with their nodes, into another diagram.
 * They are placed below everything that is already there. Connections are kept.
 */
export function moveToDiagramOperations(
  project: Project,
  ids: Iterable<string>,
  diagram: string | null,
  sizeOf: SizeOf,
): Operation[] {
  const chosen = new Set(ids);
  const groups = project.groups.filter((group) => chosen.has(group.id) && group.diagram !== diagram);
  const groupIds = new Set(groups.map(({ id }) => id));
  const isInGroup = (node: ProjectNode) => node.group !== null && groupIds.has(node.group);
  const nodes = project.nodes.filter((node) => (chosen.has(node.id) || isInGroup(node)) && node.diagram !== diagram);
  // A node cannot be moved into its own diagram.
  const moved = new Set(nodes.map(({ id }) => id));
  if (diagram !== null && (moved.has(diagram) || idsInside(project, moved).has(diagram))) return [];

  const boxesOf = (contents: Pick<Project, "nodes" | "groups">) => [
    ...contents.nodes.map((node) => ({ ...absolutePosition(project, node), ...sizeOf(node.id) })),
    ...contents.groups.map(({ position, size }) => ({ ...position, ...size })),
  ];
  const [existing, added] = [boxesOf(diagramContents(project, diagram)), boxesOf({ nodes, groups })];
  if (added.length === 0) return [];
  const shift =
    existing.length === 0
      ? { x: 0, y: 0 }
      : {
          x: left(existing) - left(added),
          y: Math.max(...existing.map(({ y, height }) => y + height)) + GAP - Math.min(...added.map(({ y }) => y)),
        };
  const move = ({ x, y }: { x: number; y: number }) => ({ x: x + shift.x, y: y + shift.y });

  return [
    ...groups.map(({ id, position }): Operation => ({
      kind: "updateGroup",
      id,
      changes: { diagram, position: move(position) },
    })),
    ...nodes.map((node): Operation => ({
      kind: "updateNode",
      id: node.id,
      // Positions in a group are relative to it.
      changes: isInGroup(node) ? { diagram } : { diagram, group: null, position: move(absolutePosition(project, node)) },
    })),
  ];
}

function left(boxes: readonly { readonly x: number }[]): number {
  return Math.min(...boxes.map(({ x }) => x));
}

function nodesById({ nodes }: Project): Map<string, ProjectNode> {
  return new Map(nodes.map((node) => [node.id, node]));
}

function find(nodes: ReadonlyMap<string, ProjectNode>, id: string | null): ProjectNode | undefined {
  return id === null ? undefined : nodes.get(id);
}
