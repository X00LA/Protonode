import type { Operation, Project } from "@protonode/core";
import { useEdges, useNodes } from "@xyflow/react";
import { useMessages } from "../i18n/messages.tsx";
import { ConnectionForm } from "./ConnectionForm.tsx";
import { GroupForm } from "./GroupForm.tsx";
import { NodeForm } from "./NodeForm.tsx";
import { StatusField } from "./StatusField.tsx";

export interface InspectorProps {
  project: Project;
  onChange(operations: readonly Operation[], editKey?: string): void;
  onAddImages(nodeId: string, files: readonly File[]): void;
  /** Puts a frame around nodes. */
  onGroupNodes(ids: readonly string[]): void;
}

/** Side panel that shows and edits the selected node, group or connection. */
export function Inspector(props: InspectorProps) {
  const messages = useMessages().inspector;
  const selectedIds = [...useNodes(), ...useEdges()].filter(({ selected }) => selected).map(({ id }) => id);

  return (
    // "nokey" keeps React Flow from deleting nodes while a button in the panel has the focus.
    <aside className="pn-inspector nokey" aria-label={messages.title}>
      {selectedIds.length > 1 ? (
        <SelectedElements {...props} ids={selectedIds} />
      ) : (
        <SelectedElement {...props} id={selectedIds[0]} />
      )}
    </aside>
  );
}

/** Several elements at once. Nodes can be grouped, and their status can be changed together. */
function SelectedElements({ project, onChange, onGroupNodes, ids }: InspectorProps & { ids: readonly string[] }) {
  const messages = useMessages();
  const nodes = project.nodes.filter(({ id }) => ids.includes(id));

  return (
    <>
      <p className="pn-hint">{messages.inspector.selected(ids.length)}</p>
      {nodes.length > 0 && (
        <>
          <button type="button" aria-keyshortcuts="Control+G" onClick={() => onGroupNodes(ids)}>
            {messages.groups.groupNodes}
          </button>
          <StatusField nodes={nodes} onChange={onChange} />
        </>
      )}
    </>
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
        onChangeStatus={onChange}
        onAddImages={(files) => onAddImages(node.id, files)}
      />
    );
  }

  const group = project.groups.find((candidate) => candidate.id === id);
  if (group) {
    return (
      <GroupForm
        key={group.id}
        group={group}
        nodeCount={project.nodes.filter((member) => member.group === group.id).length}
        onChange={(changes, editKey) => onChange([{ kind: "updateGroup", id: group.id, changes }], editKey)}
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
