import { createNode, isBuiltInNodeType, type Operation, type Project } from "@protonode/core";
import { useReactFlow } from "@xyflow/react";
import { GRID_SIZE } from "../canvas/flowElements.ts";
import { useMessages } from "../i18n/messages.tsx";
import { typeStyle } from "../settings/nodeColors.ts";
import { useTypes, type ShownNodeType } from "../types/projectTypes.tsx";

export interface NodePaletteProps {
  project: Project;
  snapToGrid: boolean;
  onChange(operations: readonly Operation[]): void;
  onEditTypes(): void;
}

/** Bar with a button for each node type that adds a node of this type, and one to edit the types. */
export function NodePalette({ project, snapToGrid, onChange, onEditTypes }: NodePaletteProps) {
  const messages = useMessages();
  const { nodeTypes } = useTypes();
  const { screenToFlowPosition } = useReactFlow();

  const add = ({ id, name: typeName }: ShownNodeType) => {
    const canvas = document.querySelector(".pn-canvas")?.getBoundingClientRect();
    if (!canvas) return;
    // Each new node is moved a little, so that it does not hide the one added before.
    const offset = (project.nodes.length % 8) * GRID_SIZE;
    const start = screenToFlowPosition(
      { x: canvas.left + canvas.width / 3, y: canvas.top + canvas.height / 3 },
      { snapToGrid, snapGrid: [GRID_SIZE, GRID_SIZE] },
    );
    const position = { x: start.x + offset, y: start.y + offset };
    const name = isBuiltInNodeType(id) ? messages.newNodeNames[id] : typeName;
    onChange([{ kind: "addNode", node: createNode(id, name, position) }]);
  };

  return (
    <div className="pn-palette" role="group" aria-label={messages.toolbar.addNode}>
      {[...nodeTypes.values()].map((type) => (
        <button
          key={type.id}
          type="button"
          data-node-type={type.id}
          style={typeStyle(type.color)}
          onClick={() => add(type)}
        >
          + {type.name}
        </button>
      ))}
      <button type="button" className="pn-edit-types" onClick={onEditTypes}>
        {messages.types.edit}
      </button>
    </div>
  );
}
