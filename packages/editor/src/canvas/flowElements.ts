import {
  absolutePosition,
  diagramContents,
  representativesIn,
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
export type FlowNode = Node<{ node: ProjectNode; innerCount: number }, "project">;

/** React Flow's view of a group: a frame with nodes inside, or a small box if it is collapsed. */
export type FlowGroup = Node<{ group: ProjectGroup; nodeCount: number }, "frame" | "collapsed">;

export type FlowElement = FlowNode | FlowGroup;

/** One connection, or several that end inside of the same group or node and are shown as a single line. */
export type FlowEdge = Edge<{ connections: readonly ProjectConnection[] }>;

/** Distance between the lines of the grid. */
export const GRID_SIZE = 20;

/** Used for nodes that have never been shown, because their group is collapsed. */
export const USUAL_NODE_SIZE: Size = { width: 140, height: 52 };

/** Nodes and groups of one diagram. Groups come first, because React Flow needs to know them before their nodes. */
export function toFlowElements(project: Project, diagram: string | null): FlowElement[] {
  const { groups, nodes } = diagramContents(project, diagram);
  const innerNodes = Map.groupBy(project.nodes, (node) => node.diagram);
  const collapsed = collapsedGroups(groups);
  const nodeCounts = Map.groupBy(nodes, ({ group }) => group);
  return [
    ...groups.map((group) => toFlowGroup(group, nodeCounts.get(group.id)?.length ?? 0)),
    ...nodes.map((node) =>
      toFlowNode(node, innerNodes.get(node.id)?.length ?? 0, node.group !== null && collapsed.has(node.group)),
    ),
  ];
}

function toFlowNode(node: ProjectNode, innerCount: number, isHidden: boolean): FlowNode {
  return {
    id: node.id,
    type: "project",
    position: { ...node.position },
    // All of them are always set, so that merging replaces old values.
    parentId: node.group ?? undefined,
    hidden: isHidden,
    data: { node, innerCount },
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

/**
 * Connections as they are shown in one diagram. Those of nodes in collapsed groups lead to the group,
 * and those of nodes in the diagram of another node lead to that node.
 */
export function toFlowEdges(
  project: Project,
  diagram: string | null,
  types: ShownTypes,
  width: number,
): FlowEdge[] {
  const collapsed = collapsedGroups(project.groups);
  const groupOf = new Map(project.nodes.map(({ id, group }) => [id, group]));
  const representative = representativesIn(project, diagram);
  const shownEnd = (nodeId: string) => {
    const node = representative(nodeId);
    const group = (node !== null && groupOf.get(node)) || null;
    return group !== null && collapsed.has(group) ? group : node;
  };

  const lines = new Map<string, { source: string; target: string; bundle: ProjectConnection[] }>();
  for (const connection of project.connections) {
    const { id, from, to } = connection;
    const [source, target] = [shownEnd(from), shownEnd(to)];
    if (source === null || target === null) continue;
    // Both ends are inside of the same group or node, unless a node is connected to itself.
    if (source === target && (source !== from || target !== to)) continue;
    const key = source === from && target === to ? id : `${source} ${target}`;
    const line = lines.get(key);
    if (line) line.bundle.push(connection);
    else lines.set(key, { source, target, bundle: [connection] });
  }
  return [...lines].map(([key, { source, target, bundle }]) => {
    const ends = { source, target };
    const [first] = bundle;
    if (first && bundle.length === 1) return { ...toFlowEdge(bundle, types, width), id: first.id, ...ends };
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
