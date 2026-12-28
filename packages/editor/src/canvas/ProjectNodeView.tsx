import { Handle, Position, type NodeProps } from "@xyflow/react";
import { NODE_TYPE_LABELS } from "../labels.ts";
import type { FlowNode } from "./flowElements.ts";

export function ProjectNodeView({ data: { node } }: NodeProps<FlowNode>) {
  return (
    <div className="pn-node" data-node-type={node.type}>
      <Handle type="target" position={Position.Left} />
      <div className="pn-node-type">{NODE_TYPE_LABELS[node.type]}</div>
      <div className="pn-node-name">{node.name || "Unnamed"}</div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
