import { CONNECTION_TYPES, createNode, NODE_TYPES, type ConnectionType, type NodeType } from "@protonode/core";
import { useReactFlow } from "@xyflow/react";
import { CONNECTION_TYPE_LABELS, NODE_TYPE_LABELS } from "../labels.ts";
import type { ProjectEditor } from "../state/useProjectEditor.ts";

export interface ToolbarProps {
  editor: ProjectEditor;
  connectionType: ConnectionType;
  onConnectionTypeChange(type: ConnectionType): void;
}

export function Toolbar({ editor, connectionType, onConnectionTypeChange }: ToolbarProps) {
  return (
    <header className="pn-toolbar">
      <div className="pn-toolbar-group">
        <button type="button" onClick={editor.create}>
          New
        </button>
        <button type="button" onClick={editor.open}>
          Open
        </button>
        <button type="button" onClick={editor.save}>
          Save
        </button>
      </div>
      <div className="pn-toolbar-group">
        <button type="button" onClick={editor.undo} disabled={!editor.canUndo}>
          Undo
        </button>
        <button type="button" onClick={editor.redo} disabled={!editor.canRedo}>
          Redo
        </button>
      </div>
      <AddNodeButtons editor={editor} />
      <label className="pn-toolbar-group">
        New connections:
        <select
          value={connectionType}
          onChange={(event) => onConnectionTypeChange(event.target.value as ConnectionType)}
        >
          {CONNECTION_TYPES.map((type) => (
            <option key={type} value={type}>
              {CONNECTION_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </label>
      {editor.hasUnsavedChanges && <span className="pn-unsaved">Unsaved changes</span>}
    </header>
  );
}

function AddNodeButtons({ editor }: { editor: ProjectEditor }) {
  const { screenToFlowPosition } = useReactFlow();

  const add = (type: NodeType) => {
    const canvas = document.querySelector(".pn-canvas")?.getBoundingClientRect();
    if (!canvas) return;
    // Each new node is moved a little, so that it does not hide the one added before.
    const offset = (editor.project.nodes.length % 8) * 24;
    const position = screenToFlowPosition({
      x: canvas.left + canvas.width / 3 + offset,
      y: canvas.top + canvas.height / 3 + offset,
    });
    editor.change([{ kind: "addNode", node: createNode(type, `New ${NODE_TYPE_LABELS[type].toLowerCase()}`, position) }]);
  };

  return (
    <div className="pn-toolbar-group" role="group" aria-label="Add node">
      {NODE_TYPES.map((type) => (
        <button key={type} type="button" data-node-type={type} onClick={() => add(type)}>
          + {NODE_TYPE_LABELS[type]}
        </button>
      ))}
    </div>
  );
}
