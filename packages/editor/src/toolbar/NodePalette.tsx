import { createNode, NODE_TYPES, type NodeType, type Operation, type Project } from "@protonode/core";
import { useReactFlow } from "@xyflow/react";
import { useMessages } from "../i18n/messages.tsx";
import { nodeTypeStyle } from "../settings/nodeColors.ts";

export interface NodePaletteProps {
  project: Project;
  onChange(operations: readonly Operation[]): void;
}

/** Bar with a button for each node type that adds a node of this type. */
export function NodePalette({ project, onChange }: NodePaletteProps) {
  const messages = useMessages();
  const { screenToFlowPosition } = useReactFlow();

  const add = (type: NodeType) => {
    const canvas = document.querySelector(".pn-canvas")?.getBoundingClientRect();
    if (!canvas) return;
    // Each new node is moved a little, so that it does not hide the one added before.
    const offset = (project.nodes.length % 8) * 24;
    const position = screenToFlowPosition({
      x: canvas.left + canvas.width / 3 + offset,
      y: canvas.top + canvas.height / 3 + offset,
    });
    onChange([{ kind: "addNode", node: createNode(type, messages.newNodeNames[type], position) }]);
  };

  return (
    <div className="pn-palette" role="group" aria-label={messages.toolbar.addNode}>
      {NODE_TYPES.map((type) => (
        <button key={type} type="button" data-node-type={type} style={nodeTypeStyle(type)} onClick={() => add(type)}>
          + {messages.nodeTypes[type]}
        </button>
      ))}
    </div>
  );
}
