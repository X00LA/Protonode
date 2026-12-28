import type { Operation, Project } from "@protonode/core";
import { useEdges, useNodes } from "@xyflow/react";
import { useMessages } from "../i18n/messages.tsx";
import { ConnectionForm } from "./ConnectionForm.tsx";
import { NodeForm } from "./NodeForm.tsx";

export interface InspectorProps {
  project: Project;
  onChange(operations: readonly Operation[], editKey?: string): void;
  onAddImages(nodeId: string, files: readonly File[]): void;
}

/** Side panel that shows and edits the selected node or connection. */
export function Inspector(props: InspectorProps) {
  const messages = useMessages().inspector;
  const selectedIds = [...useNodes(), ...useEdges()].filter(({ selected }) => selected).map(({ id }) => id);

  return (
    // "nokey" keeps React Flow from deleting nodes while a button in the panel has the focus.
    <aside className="pn-inspector nokey" aria-label={messages.title}>
      {selectedIds.length > 1 ? (
        <p className="pn-hint">{messages.selected(selectedIds.length)}</p>
      ) : (
        <SelectedElement {...props} id={selectedIds[0]} />
      )}
    </aside>
  );
}

function SelectedElement({ project, onChange, onAddImages, id }: InspectorProps & { id: string | undefined }) {
  const messages = useMessages().inspector;
  const findNode = (nodeId: string | undefined) => project.nodes.find((node) => node.id === nodeId);

  const node = findNode(id);
  if (node) {
    return (
      <NodeForm
        key={node.id}
        node={node}
        onChange={(changes, editKey) => onChange([{ kind: "updateNode", id: node.id, changes }], editKey)}
        onAddImages={(files) => onAddImages(node.id, files)}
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

  return <p className="pn-hint">{messages.hint}</p>;
}
