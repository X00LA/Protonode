import { createGroup, groupNodesOperations, newGroupOperations, type Operation, type Project } from "@protonode/core";
import { GRID_SIZE } from "../canvas/flowElements.ts";
import { useNodeSize } from "../canvas/useNodeSize.ts";
import { useNewPosition } from "../canvas/useNewPosition.ts";
import { useSelect } from "../canvas/useSelect.ts";
import { useMessages } from "../i18n/messages.tsx";
import { nextColor } from "../settings/nextColor.ts";

const NEW_SIZE = { width: 20 * GRID_SIZE, height: 12 * GRID_SIZE };

/** Creates groups in the open diagram. `project` only has the contents of this diagram. The new group is selected, so that its name can be changed. */
export function useGrouping(
  project: Project,
  diagram: string | null,
  onChange: (operations: readonly Operation[]) => void,
) {
  const messages = useMessages().groups;
  const sizeOf = useNodeSize();
  const newPosition = useNewPosition();
  const select = useSelect();
  const color = nextColor(project.groups);

  return {
    addGroup: () => {
      const position = newPosition({ snapToGrid: true, index: project.groups.length });
      const group = { ...createGroup(messages.newName, color, position, NEW_SIZE), diagram };
      onChange(newGroupOperations(project, group, sizeOf));
      select(group.id);
    },
    /** Puts a frame around the nodes. Other IDs are ignored. */
    groupNodes: (ids: readonly string[]) => {
      const group = { ...createGroup(messages.newName, color, { x: 0, y: 0 }, NEW_SIZE), diagram };
      const operations = groupNodesOperations(project, ids, group, sizeOf, GRID_SIZE);
      if (operations.length === 0) return;
      onChange(operations);
      select(group.id);
    },
  };
}
