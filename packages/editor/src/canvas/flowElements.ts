import {
  absolutePosition,
  type Position,
  type Project,
  type ProjectConnection,
  type ProjectGroup,
  type ProjectNode,
  type Size,
} from "@protonode/core";
import { MarkerType, type Edge, type Node } from "@xyflow/react";
import type { CSSProperties } from "react";
import type { ShownConnectionType, ShownTypes } from "../types/projectTypes.tsx";

/** React Flow's view of a project node. */
export type FlowNode = Node<{ node: ProjectNode }, "project">;

/** React Flow's view of a group: a frame with nodes inside, or a small box if it is collapsed. */
export type FlowGroup = Node<{ group: ProjectGroup; nodeCount: number }, "frame" | "collapsed">;

export type FlowElement = FlowNode | FlowGroup;

/** One connection, or several that end at the same collapsed group and are shown as a single line. */
export type FlowEdge = Edge<{ connections: readonly ProjectConnection[] }>;

/** Distance between the lines of the grid. */
export const GRID_SIZE = 20;

/** Used for nodes that have never been shown, because their group is collapsed. */
export const USUAL_NODE_SIZE: Size = { width: 140, height: 52 };

/** Groups come first, because React Flow needs to know them before their nodes. */
export function toFlowElements({ groups, nodes }: Pick<Project, "groups" | "nodes">): FlowElement[] {
  const collapsed = collapsedGroups(groups);
  const nodeCounts = Map.groupBy(nodes, ({ group }) => group);
  return [
    ...groups.map((group) => toFlowGroup(group, nodeCounts.get(group.id)?.length ?? 0)),
    ...nodes.map((node) => toFlowNode(node, node.group !== null && collapsed.has(node.group))),
  ];
}

function toFlowNode(node: ProjectNode, isHidden: boolean): FlowNode {
  return {
    id: node.id,
    type: "project",
    position: { ...node.position },
    // All of them are always set, so that merging replaces old values.
    parentId: node.group ?? undefined,
    hidden: isHidden,
    data: { node },
    // Nothing that is not visible can be deleted by accident.
    ...(isHidden && { selected: false }),
  };
}

function toFlowGroup(group: ProjectGroup, nodeCount: number): FlowGroup {
  const { width, height } = group.isCollapsed ? {} : group.size;
  return {
    id: group.id,
    type: group.isCollapsed ? "collapsed" : "frame",
    position: { ...group.position },
    width,
    height,
    // Inside of a frame, the mouse still selects nodes and moves the view.
    dragHandle: group.isCollapsed ? undefined : ".pn-group-head",
    data: { group, nodeCount },
  };
}

/** Connections of nodes in collapsed groups lead to the group. Those within such a group are not shown. */
export function toFlowEdges(
  { groups, nodes, connections }: Pick<Project, "groups" | "nodes" | "connections">,
  types: ShownTypes,
  width: number,
): FlowEdge[] {
  const collapsed = collapsedGroups(groups);
  const groupOf = new Map(nodes.map(({ id, group }) => [id, group]));
  const shownEnd = (nodeId: string) => {
    const group = groupOf.get(nodeId) ?? null;
    return group !== null && collapsed.has(group) ? group : nodeId;
  };

  const lines = Map.groupBy(
    connections.filter(({ from, to }) => shownEnd(from) !== shownEnd(to) || shownEnd(from) === from),
    ({ id, from, to }) => {
      const [source, target] = [shownEnd(from), shownEnd(to)];
      return source === from && target === to ? id : `${source} ${target}`;
    },
  );
  return [...lines].map(([key, bundle]) => {
    const [first] = bundle as [ProjectConnection, ...ProjectConnection[]];
    const ends = { source: shownEnd(first.from), target: shownEnd(first.to) };
    if (bundle.length === 1) return { ...toFlowEdge(bundle, types, width), id: first.id, ...ends };
    // Not a connection that could be edited or deleted
    return { ...toFlowEdge(bundle, types, width), id: key, ...ends, selectable: false, focusable: false, deletable: false };
  });
}

function toFlowEdge(connections: readonly ProjectConnection[], types: ShownTypes, width: number) {
  const arrowSize = 16 + 5 * width;
  const labels = new Set(connections.map((connection) => labelOf(connection, types.connectionTypes.get(connection.type))));
  const colors = new Set(connections.map(({ type }) => types.connectionTypes.get(type)?.color));
  // Only shown if they are true for all connections
  const label = labels.size === 1 ? [...labels][0] : "";
  const color = colors.size === 1 ? [...colors][0] : undefined;
  return {
    data: { connections },
    label: connections.length === 1 ? label : `${connections.length} × ${label}`.trim(),
    // The style sheet uses another color for selected connections.
    style: color ? ({ "--xy-edge-stroke": color } as CSSProperties) : {},
    markerEnd: {
      type: MarkerType.ArrowClosed,
      width: arrowSize,
      height: arrowSize,
      markerUnits: "userSpaceOnUse",
      ...(color && { color }),
    },
  };
}

function labelOf(connection: ProjectConnection, type: ShownConnectionType | undefined): string {
  return connection.label || (type?.name ?? "");
}

/** Position on the canvas. React Flow gives positions relative to the group. */
export function positionOnCanvas(project: Project, { type, parentId, position }: FlowElement): Position {
  return type === "project" ? absolutePosition(project, { group: parentId ?? null, position }) : position;
}

function collapsedGroups(groups: readonly ProjectGroup[]): ReadonlySet<string> {
  return new Set(groups.filter(({ isCollapsed }) => isCollapsed).map(({ id }) => id));
}

/** Takes over new project data, but keeps view state such as selection and measured size. */
export function mergeFlowElements<T extends { id: string }>(current: readonly T[], next: readonly T[]): T[] {
  const currentById = new Map(current.map((element) => [element.id, element]));
  return next.map((element) => ({ ...currentById.get(element.id), ...element }));
}
