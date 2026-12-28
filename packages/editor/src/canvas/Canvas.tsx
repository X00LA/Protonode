import {
  createConnection,
  removalOperations,
  type ConnectionType,
  type Operation,
  type Project,
} from "@protonode/core";
import { Background, Controls, MiniMap, ReactFlow, useEdgesState, useNodesState } from "@xyflow/react";
import "@xyflow/react/style.css";
import { useEffect, useState } from "react";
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
  const [nodes, setNodes, onNodesChange] = useNodesState(project.nodes.map(toFlowNode));
  const [edges, setEdges, onEdgesChange] = useEdgesState(project.connections.map(toFlowEdge));
  // In an empty project, React Flow would wait and make the view jump when the first node is added.
  const [fitViewOnOpen] = useState(project.nodes.length > 0);

  useEffect(() => {
    setNodes((current) => mergeFlowElements(current, project.nodes.map(toFlowNode)));
    setEdges((current) => mergeFlowElements(current, project.connections.map(toFlowEdge)));
  }, [project, setNodes, setEdges]);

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
        fitView={fitViewOnOpen}
        fitViewOptions={{ maxZoom: 1 }}
      >
        <Background />
        <Controls />
        <MiniMap pannable zoomable />
      </ReactFlow>
    </main>
  );
}
