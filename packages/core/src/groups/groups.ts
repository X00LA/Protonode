import type { Position, Project, ProjectGroup, ProjectNode, Size } from "../model/project.ts";
import type { GroupChanges, Operation } from "../operations/operations.ts";

/** Space between the frame of a new group and its nodes. The name of the group is above them. */
const PADDING = { side: 30, top: 60 };

/** Tells how large a node is shown. The size is not part of the project. */
export type SizeOf = (nodeId: string) => Size;

/** Position on the canvas. Nodes in groups store it relative to their group. */
export function absolutePosition(project: Project, node: Pick<ProjectNode, "group" | "position">): Position {
  const group = findGroup(project, node.group);
  return group ? add(group.position, node.position) : node.position;
}

/**
 * Finds out to which group something at `position` belongs: the one with its center inside of the frame.
 * If frames overlap, `current` is kept if possible. Otherwise, the one on top is used.
 */
export function placeOnCanvas(
  project: Project,
  position: Position,
  size: Size,
  current: string | null = null,
): Pick<ProjectNode, "group" | "position"> {
  const center = { x: position.x + size.width / 2, y: position.y + size.height / 2 };
  const candidates = project.groups.filter((group) => !group.isCollapsed && contains(group, center));
  const group = candidates.find(({ id }) => id === current) ?? candidates.at(-1);
  return group ? { group: group.id, position: subtract(position, group.position) } : { group: null, position };
}

/**
 * Operations for nodes and groups that were moved.
 * The new positions are relative to the group that a node belongs to so far.
 */
export function moveOperations(
  project: Project,
  positions: ReadonlyMap<string, Position>,
  sizeOf: SizeOf,
): Operation[] {
  const hasMoved = ({ id, position }: ProjectNode | ProjectGroup) => {
    const next = positions.get(id);
    return next !== undefined && !isSame(position, next);
  };
  const groups = project.groups.filter(hasMoved);
  const after: Project = {
    ...project,
    groups: project.groups.map((group) => ({ ...group, position: positions.get(group.id) ?? group.position })),
  };
  const nodes = project.nodes.filter(hasMoved);

  return [
    ...groups.map(({ id }): Operation => ({ kind: "updateGroup", id, changes: { position: positions.get(id)! } })),
    ...nodes.flatMap((node) => {
      const position = absolutePosition(after, { ...node, position: positions.get(node.id)! });
      return placementOperations(node, placeOnCanvas(after, position, sizeOf(node.id), node.group));
    }),
    ...groups.flatMap(({ id }) =>
      joinOperations(
        after,
        id,
        project.nodes.filter((node) => !nodes.includes(node)),
        sizeOf,
      ),
    ),
  ];
}

/** Operations that change the frame of a group. Nodes stay where they are, but join or leave the group. */
export function frameOperations(
  project: Project,
  groupId: string,
  changes: Pick<GroupChanges, "position" | "size" | "isCollapsed">,
  sizeOf: SizeOf,
): Operation[] {
  const group = findGroup(project, groupId);
  if (!group) return [];
  const next = { ...group, ...changes };
  if (isSame(group.position, next.position) && isSameSize(group, next) && group.isCollapsed === next.isCollapsed) return [];

  const after = { ...project, groups: project.groups.map((other) => (other === group ? next : other)) };
  // The size of a collapsed group says nothing about its nodes.
  const isFrameChanged = !isSame(group.position, next.position) || !isSameSize(group, next);
  const members = isFrameChanged ? project.nodes.filter((node) => node.group === groupId) : [];
  return [
    { kind: "updateGroup", id: groupId, changes },
    ...members.flatMap((node) =>
      placementOperations(node, placeOnCanvas(after, absolutePosition(project, node), sizeOf(node.id), groupId)),
    ),
    ...joinOperations(after, groupId, project.nodes, sizeOf),
  ];
}

/** Operations that add a group. Nodes that lie inside of its frame join it. */
export function newGroupOperations(project: Project, group: ProjectGroup, sizeOf: SizeOf): Operation[] {
  const after = { ...project, groups: [...project.groups, group] };
  return [{ kind: "addGroup", group }, ...joinOperations(after, group.id, project.nodes, sizeOf)];
}

/** Operations that add a group with a frame around the given nodes, which leave their former groups. */
export function groupNodesOperations(
  project: Project,
  nodeIds: Iterable<string>,
  group: ProjectGroup,
  sizeOf: SizeOf,
  gridSize: number,
): Operation[] {
  const ids = new Set(nodeIds);
  const nodes = project.nodes.filter(({ id }) => ids.has(id));
  if (nodes.length === 0) return [];

  const boxes = nodes.map((node) => ({ ...absolutePosition(project, node), ...sizeOf(node.id) }));
  const down = (value: number) => Math.floor(value / gridSize) * gridSize;
  const up = (value: number) => Math.ceil(value / gridSize) * gridSize;
  const left = down(Math.min(...boxes.map(({ x }) => x)) - PADDING.side);
  const top = down(Math.min(...boxes.map(({ y }) => y)) - PADDING.top);
  const right = up(Math.max(...boxes.map(({ x, width }) => x + width)) + PADDING.side);
  const bottom = up(Math.max(...boxes.map(({ y, height }) => y + height)) + PADDING.side);
  const frame = { ...group, position: { x: left, y: top }, size: { width: right - left, height: bottom - top } };

  return [
    { kind: "addGroup", group: frame },
    ...nodes.flatMap((node) =>
      placementOperations(node, {
        group: group.id,
        position: subtract(absolutePosition(project, node), frame.position),
      }),
    ),
    ...joinOperations(
      { ...project, groups: [...project.groups, frame] },
      group.id,
      project.nodes.filter(({ id }) => !ids.has(id)),
      sizeOf,
    ),
  ];
}

/** Operations that let nodes without a group join, if they lie inside of the frame. */
function joinOperations(project: Project, groupId: string, nodes: readonly ProjectNode[], sizeOf: SizeOf): Operation[] {
  return nodes
    .filter((node) => node.group === null)
    .map((node) => ({ node, placement: placeOnCanvas(project, node.position, sizeOf(node.id), groupId) }))
    .filter(({ placement }) => placement.group === groupId)
    .flatMap(({ node, placement }) => placementOperations(node, placement));
}

function placementOperations(node: ProjectNode, next: Pick<ProjectNode, "group" | "position">): Operation[] {
  if (next.group !== node.group) return [{ kind: "updateNode", id: node.id, changes: next }];
  if (isSame(next.position, node.position)) return [];
  return [{ kind: "updateNode", id: node.id, changes: { position: next.position } }];
}

function findGroup(project: Project, id: string | null): ProjectGroup | undefined {
  return id === null ? undefined : project.groups.find((group) => group.id === id);
}

function contains({ position, size }: ProjectGroup, { x, y }: Position): boolean {
  return (
    x >= position.x && x <= position.x + size.width && y >= position.y && y <= position.y + size.height
  );
}

function add(a: Position, b: Position): Position {
  return { x: a.x + b.x, y: a.y + b.y };
}

function subtract(a: Position, b: Position): Position {
  return { x: a.x - b.x, y: a.y - b.y };
}

function isSame(a: Position, b: Position): boolean {
  return a.x === b.x && a.y === b.y;
}

function isSameSize(a: ProjectGroup, b: ProjectGroup): boolean {
  return a.size.width === b.size.width && a.size.height === b.size.height;
}
