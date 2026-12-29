import type { ProjectGroup } from "@protonode/core";
import { Handle, NodeResizer, Position, type NodeProps } from "@xyflow/react";
import { createContext, useContext } from "react";
import type { FlowGroup } from "../canvas/flowElements.ts";
import { useMessages } from "../i18n/messages.tsx";
import { typeStyle } from "../settings/nodeColors.ts";

export interface GroupActions {
  /** Group that a dragged node would join if it was dropped now. */
  dropTarget: string | null;
  changeFrame(groupId: string, changes: Partial<Pick<ProjectGroup, "position" | "size" | "isCollapsed">>): void;
}

export const GroupActionsContext = createContext<GroupActions>({ dropTarget: null, changeFrame: () => {} });

/** The frame of a group. Its nodes are drawn on top of it by React Flow. */
export function GroupFrame({ id, data: { group }, selected }: NodeProps<FlowGroup>) {
  const messages = useMessages();
  const { dropTarget, changeFrame } = useContext(GroupActionsContext);

  return (
    <div className="pn-group" data-drop-target={dropTarget === id} style={typeStyle(group.color)}>
      <NodeResizer
        isVisible={selected}
        minWidth={120}
        minHeight={80}
        color={group.color}
        onResizeEnd={(_event, { x, y, width, height }) =>
          changeFrame(id, { position: { x, y }, size: { width, height } })
        }
      />
      <div className="pn-group-head">
        <CollapseButton group={group} />
        <div className="pn-group-name">{group.name || messages.inspector.unnamed}</div>
      </div>
    </div>
  );
}

/** Looks like a node, so that connections of the hidden nodes can end here. */
export function CollapsedGroup({ data: { group, nodeCount } }: NodeProps<FlowGroup>) {
  const messages = useMessages();

  return (
    <div className="pn-group-collapsed" style={typeStyle(group.color)}>
      <Handle type="target" position={Position.Left} isConnectable={false} />
      <CollapseButton group={group} />
      <div>
        <div className="pn-node-type">{messages.groups.nodeCount(nodeCount)}</div>
        <div className="pn-node-name">{group.name || messages.inspector.unnamed}</div>
      </div>
      <Handle type="source" position={Position.Right} isConnectable={false} />
    </div>
  );
}

function CollapseButton({ group: { id, isCollapsed } }: { group: ProjectGroup }) {
  const messages = useMessages().groups;
  const { changeFrame } = useContext(GroupActionsContext);
  const label = isCollapsed ? messages.expand : messages.collapse;

  return (
    <button
      type="button"
      // The classes keep React Flow from moving or deleting the group with this button.
      className="pn-group-switch nodrag nokey"
      aria-expanded={!isCollapsed}
      aria-label={label}
      title={label}
      onClick={() => changeFrame(id, { isCollapsed: !isCollapsed })}
    >
      <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
        <path d={isCollapsed ? "M5 2l6 6-6 6" : "M2 5l6 6 6-6"} fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    </button>
  );
}
