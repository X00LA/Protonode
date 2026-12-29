import { createNode, isBuiltInNodeType, placeOnCanvas, type Operation, type Project } from "@protonode/core";
import { USUAL_NODE_SIZE } from "../canvas/flowElements.ts";
import { useNewPosition } from "../canvas/useNewPosition.ts";
import { useMessages } from "../i18n/messages.tsx";
import { typeStyle } from "../settings/nodeColors.ts";
import { useTypes, type ShownNodeType } from "../types/projectTypes.tsx";

export interface NodePaletteProps {
  /** Only the contents of the open diagram */
  project: Project;
  diagram: string | null;
  snapToGrid: boolean;
  onChange(operations: readonly Operation[]): void;
  onAddGroup(): void;
  onEditTypes(): void;
}

/** Bar with a button for each node type that adds a node of this type, one for groups, and one to edit the types. */
export function NodePalette({ project, diagram, snapToGrid, onChange, onAddGroup, onEditTypes }: NodePaletteProps) {
  const messages = useMessages();
  const { nodeTypes } = useTypes();
  const newPosition = useNewPosition();

  const add = ({ id, name: typeName }: ShownNodeType) => {
    const position = newPosition({ snapToGrid, index: project.nodes.length });
    const name = isBuiltInNodeType(id) ? messages.newNodeNames[id] : typeName;
    const node = {
      ...createNode(id, name, position),
      ...placeOnCanvas(project, position, USUAL_NODE_SIZE),
      diagram,
    };
    onChange([{ kind: "addNode", node }]);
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
      <button type="button" className="pn-add-group" onClick={onAddGroup}>
        + {messages.groups.title}
      </button>
      <button type="button" className="pn-edit-types" onClick={onEditTypes}>
        {messages.types.edit}
      </button>
    </div>
  );
}
