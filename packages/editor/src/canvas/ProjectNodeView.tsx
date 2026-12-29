import { statusesOf } from "@protonode/core";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { DiagramLabel } from "../diagrams/DiagramLabel.tsx";
import { useMessages } from "../i18n/messages.tsx";
import { ProjectImage } from "../images/ProjectImage.tsx";
import { typeStyle } from "../settings/nodeColors.ts";
import { StatusIcons } from "../status/StatusIcon.tsx";
import { statusStyle } from "../status/statusStyle.ts";
import { useTypes } from "../types/projectTypes.tsx";
import type { FlowNode } from "./flowElements.ts";

export function ProjectNodeView({ data: { node, innerCount } }: NodeProps<FlowNode>) {
  const messages = useMessages();
  const type = useTypes().nodeTypes.get(node.type);
  const [image] = node.images;
  const statuses = statusesOf(node);
  // The most important one gives the node its frame.
  const [status] = statuses;

  return (
    <div
      className="pn-node"
      data-node-type={node.type}
      data-status={status}
      style={{ ...typeStyle(type?.color), ...(status && statusStyle(status)) }}
    >
      <Handle type="target" position={Position.Left} />
      {image && <ProjectImage name={image} alt="" />}
      <div className="pn-node-head">
        <div className="pn-node-type">{type?.name}</div>
        <StatusIcons statuses={statuses} />
      </div>
      <div className="pn-node-name">{node.name || messages.inspector.unnamed}</div>
      {innerCount > 0 && <DiagramLabel nodeId={node.id} nodeCount={innerCount} />}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
