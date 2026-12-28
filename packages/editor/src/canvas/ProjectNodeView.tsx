import { Handle, Position, type NodeProps } from "@xyflow/react";
import { useMessages } from "../i18n/messages.tsx";
import { nodeTypeStyle } from "../settings/nodeColors.ts";
import type { FlowNode } from "./flowElements.ts";

export function ProjectNodeView({ data: { node } }: NodeProps<FlowNode>) {
  const messages = useMessages();

  return (
    <div className="pn-node" data-node-type={node.type} style={nodeTypeStyle(node.type)}>
      <Handle type="target" position={Position.Left} />
      <div className="pn-node-type">{messages.nodeTypes[node.type]}</div>
      <div className="pn-node-name">{node.name || messages.inspector.unnamed}</div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
