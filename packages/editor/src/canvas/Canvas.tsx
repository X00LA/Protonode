import {
  createConnection,
  removalOperations,
  type ConnectionType,
  type Operation,
  type Project,
} from "@protonode/core";
import { Background, Controls, MiniMap, ReactFlow, useEdgesState, useNodesState, type AriaLabelConfig, type Edge } from "@xyflow/react";
import "@xyflow/react/style.css";
import { useEffect, useState } from "react";
import { useMessages, type Messages } from "../i18n/messages.tsx";
import { nodeColor } from "../settings/nodeColors.ts";
import { mergeFlowElements, toFlowEdge, toFlowNode, type FlowNode } from "./flowElements.ts";
import { ProjectNodeView } from "./ProjectNodeView.tsx";

const nodeTypes = { project: ProjectNodeView };

export interface CanvasProps {
  project: Project;
  /** Type for newly drawn connections. */
  connectionType: ConnectionType;
  onChange(operations: readonly Operation[]): void;
}

/**
 * Shows the project with React Flow.
 * React Flow keeps its own copy for smooth dragging. Finished changes are reported as operations.
 */
export function Canvas({ project, connectionType, onChange }: CanvasProps) {
  const messages = useMessages();
  const [nodes, setNodes, onNodesChange] = useNodesState(project.nodes.map(toFlowNode));
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  // In an empty project, React Flow would wait and make the view jump when the first node is added.
  const [fitViewOnOpen] = useState(project.nodes.length > 0);

  useEffect(() => {
    setNodes((current) => mergeFlowElements(current, project.nodes.map(toFlowNode)));
  }, [project.nodes, setNodes]);

  useEffect(() => {
    const next = project.connections.map((connection) => toFlowEdge(connection, messages.connectionTypes));
    setEdges((current) => mergeFlowElements(current, next));
  }, [project.connections, messages, setEdges]);

  const reportMoves = (_event: unknown, moved: FlowNode[]) =>
    onChange(
      moved
        .filter(({ position, data }) => position.x !== data.node.position.x || position.y !== data.node.position.y)
        .map(({ id, position }) => ({ kind: "updateNode", id, changes: { position: { ...position } } })),
    );

  return (
    <main className="pn-canvas">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeDragStop={(event, _node, moved) => reportMoves(event, moved)}
        onSelectionDragStop={reportMoves}
        onConnect={({ source, target }) =>
          onChange([{ kind: "addConnection", connection: createConnection(connectionType, source, target) }])
        }
        onDelete={(deleted) =>
          onChange(
            removalOperations(
              project,
              deleted.nodes.map(({ id }) => id),
              deleted.edges.map(({ id }) => id),
            ),
          )
        }
        deleteKeyCode={["Delete", "Backspace"]}
        ariaLabelConfig={toAriaLabels(messages.canvas)}
        fitView={fitViewOnOpen}
        fitViewOptions={{ maxZoom: 1 }}
      >
        <Background />
        <Controls />
        <MiniMap<FlowNode> pannable zoomable nodeColor={({ data }) => nodeColor(data.node.type)} />
      </ReactFlow>
    </main>
  );
}

/** Texts for React Flow's own buttons and for screen readers. */
function toAriaLabels(messages: Messages["canvas"]): Partial<AriaLabelConfig> {
  return {
    "node.a11yDescription.default": messages.nodeHelp,
    "edge.a11yDescription.default": messages.connectionHelp,
    "controls.ariaLabel": messages.controls,
    "controls.zoomIn.ariaLabel": messages.zoomIn,
    "controls.zoomOut.ariaLabel": messages.zoomOut,
    "controls.fitView.ariaLabel": messages.fitView,
    "controls.interactive.ariaLabel": messages.toggleInteractivity,
    "minimap.ariaLabel": messages.miniMap,
    "handle.ariaLabel": messages.handle,
  };
}
