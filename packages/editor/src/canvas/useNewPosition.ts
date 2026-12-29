import type { Position } from "@protonode/core";
import { useReactFlow } from "@xyflow/react";
import { GRID_SIZE } from "./flowElements.ts";

/** Returns a function that finds a visible position for something new. */
export function useNewPosition() {
  const { screenToFlowPosition } = useReactFlow();

  /** Each `index` is moved a little, so that a new element does not hide the one added before. */
  return ({ snapToGrid, index }: { snapToGrid: boolean; index: number }): Position => {
    const canvas = document.querySelector(".pn-canvas")?.getBoundingClientRect() ?? new DOMRect();
    const offset = (index % 8) * GRID_SIZE;
    const start = screenToFlowPosition(
      { x: canvas.left + canvas.width / 3, y: canvas.top + canvas.height / 3 },
      { snapToGrid, snapGrid: [GRID_SIZE, GRID_SIZE] },
    );
    return { x: start.x + offset, y: start.y + offset };
  };
}
