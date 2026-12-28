import type { Operation, Project } from "@protonode/core";
import { useNodes } from "@xyflow/react";
import type { FlowNode } from "../canvas/flowElements.ts";
import { NodeForm } from "./NodeForm.tsx";

export interface InspectorProps {
  project: Project;
  onChange(operations: readonly Operation[], editKey?: string): void;
}

/** Side panel that shows and edits the content of the selected node. */
export function Inspector({ project, onChange }: InspectorProps) {
  const selected = useNodes<FlowNode>().filter((node) => node.selected);
  const node = selected.length === 1 ? project.nodes.find(({ id }) => id === selected[0]?.id) : undefined;

  return (
    <aside className="pn-inspector" aria-label="Node details">
      {node ? (
        <NodeForm
          key={node.id}
          node={node}
          onChange={(changes, editKey) => onChange([{ kind: "updateNode", id: node.id, changes }], editKey)}
        />
      ) : (
        <p className="pn-hint">
          {selected.length > 1 ? `${selected.length} nodes selected` : "Select a node to edit it."}
        </p>
      )}
    </aside>
  );
}
