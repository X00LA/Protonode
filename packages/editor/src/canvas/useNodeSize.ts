import type { SizeOf } from "@protonode/core";
import { useReactFlow } from "@xyflow/react";
import { USUAL_NODE_SIZE } from "./flowElements.ts";

/** Returns a function that tells how large nodes are on the canvas. */
export function useNodeSize(): SizeOf {
  const { getNode } = useReactFlow();
  return (id) => {
    const { width, height } = getNode(id)?.measured ?? {};
    return width && height ? { width, height } : USUAL_NODE_SIZE;
  };
}
