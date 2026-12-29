import type { ProjectConnection, ProjectNode } from "@protonode/core";
import { MarkerType, type Edge, type Node } from "@xyflow/react";
import type { CSSProperties } from "react";
import type { ShownConnectionType } from "../types/projectTypes.tsx";

/** React Flow's view of a project node. */
export type FlowNode = Node<{ node: ProjectNode }, "project">;

/** Distance between the lines of the grid. */
export const GRID_SIZE = 20;

export function toFlowNode(node: ProjectNode): FlowNode {
  return { id: node.id, type: "project", position: { ...node.position }, data: { node } };
}

export function toFlowEdge(
  connection: ProjectConnection,
  type: ShownConnectionType | undefined,
  width: number,
): Edge {
  const arrowSize = 16 + 5 * width;
  return {
    id: connection.id,
    source: connection.from,
    target: connection.to,
    label: connection.label || type?.name,
    // The style sheet uses another color for selected connections.
    style: type?.color ? ({ "--xy-edge-stroke": type.color } as CSSProperties) : {},
    markerEnd: {
      type: MarkerType.ArrowClosed,
      width: arrowSize,
      height: arrowSize,
      markerUnits: "userSpaceOnUse",
      ...(type?.color && { color: type.color }),
    },
  };
}

/** Takes over new project data, but keeps view state such as selection and measured size. */
export function mergeFlowElements<T extends { id: string }>(current: readonly T[], next: readonly T[]): T[] {
  const currentById = new Map(current.map((element) => [element.id, element]));
  return next.map((element) => ({ ...currentById.get(element.id), ...element }));
}
