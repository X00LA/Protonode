import { useReactFlow } from "@xyflow/react";

/** Returns a function that selects a single node, group or connection, and can move elements into view. */
export function useSelect(): (id: string, show?: readonly string[]) => void {
  const { setNodes, setEdges, fitView } = useReactFlow();

  return (id, show = []) => {
    // After React has rendered, because the element might only become visible with the change just made.
    setTimeout(() => {
      setNodes((nodes) => nodes.map((node) => ({ ...node, selected: node.id === id })));
      setEdges((edges) => edges.map((edge) => ({ ...edge, selected: edge.id === id })));
      if (show.length > 0) void fitView({ nodes: show.map((nodeId) => ({ id: nodeId })), maxZoom: 1, duration: 300 });
    });
  };
}
