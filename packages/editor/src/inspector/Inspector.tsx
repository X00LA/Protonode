import type { Operation, Project } from "@protonode/core";
import { useEdges, useNodes } from "@xyflow/react";
import { ConnectionForm } from "./ConnectionForm.tsx";
import { NodeForm } from "./NodeForm.tsx";

export interface InspectorProps {
  project: Project;
  onChange(operations: readonly Operation[], editKey?: string): void;
}

/** Side panel that shows and edits the selected node or connection. */
export function Inspector(props: InspectorProps) {
  const selectedIds = [...useNodes(), ...useEdges()].filter(({ selected }) => selected).map(({ id }) => id);

  return (
    <aside className="pn-inspector" aria-label="Details">
      {selectedIds.length > 1 ? (
        <p className="pn-hint">{selectedIds.length} elements selected</p>
      ) : (
        <SelectedElement {...props} id={selectedIds[0]} />
      )}
    </aside>
  );
}

function SelectedElement({ project, onChange, id }: InspectorProps & { id: string | undefined }) {
  const findNode = (nodeId: string | undefined) => project.nodes.find((node) => node.id === nodeId);

  const node = findNode(id);
  if (node) {
    return (
      <NodeForm
        key={node.id}
        node={node}
        onChange={(changes, editKey) => onChange([{ kind: "updateNode", id: node.id, changes }], editKey)}
      />
    );
  }

  const connection = project.connections.find((candidate) => candidate.id === id);
  if (connection) {
    return (
      <ConnectionForm
        key={connection.id}
        connection={connection}
        fromName={findNode(connection.from)?.name ?? ""}
        toName={findNode(connection.to)?.name ?? ""}
        onChange={(changes, editKey) => onChange([{ kind: "updateConnection", id: connection.id, changes }], editKey)}
      />
    );
  }

  return <p className="pn-hint">Select a node or a connection to edit it.</p>;
}
