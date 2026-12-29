import { useContext } from "react";
import { useMessages } from "../i18n/messages.tsx";
import { OpenDiagramContext } from "./openDiagram.ts";

/** Button on a node that has its own diagram. */
export function DiagramLabel({ nodeId, nodeCount }: { nodeId: string; nodeCount: number }) {
  const messages = useMessages();
  const openDiagram = useContext(OpenDiagramContext);

  return (
    <button
      type="button"
      // The classes keep React Flow from moving or deleting the node with this button.
      className="pn-diagram-label nodrag nokey"
      title={messages.diagrams.open}
      onClick={() => openDiagram(nodeId)}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      <span>{`${messages.diagrams.title} · ${messages.groups.nodeCount(nodeCount)}`}</span>
    </button>
  );
}
