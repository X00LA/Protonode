import {
  createConnection,
  removalOperations,
  type Operation,
  type Project,
} from "@protonode/core";
import type { Messages } from "@protonode/i18n";
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type AriaLabelConfig,
  type Edge,
  type OnNodesChange,
  type PositionChange,
} from "@xyflow/react";
import "@xyflow/react/style.css";
import { useEffect, useState } from "react";
import { FilterPanel } from "../filter/FilterPanel.tsx";
import { useNodeFilter } from "../filter/useNodeFilter.ts";
import { useMessages } from "../i18n/messages.tsx";
import { dropFiles } from "../images/dropFiles.ts";
import { useTypes } from "../types/projectTypes.tsx";
import { GRID_SIZE, mergeFlowElements, toFlowEdge, toFlowNode, type FlowNode } from "./flowElements.ts";
import { ProjectNodeView } from "./ProjectNodeView.tsx";

const nodeTypes = { project: ProjectNodeView };

export interface CanvasProps {
  project: Project;
  /** Type for newly drawn connections. */
  connectionType: string;
  /** Thickness of the connections in pixels. */
  connectionWidth: number;
  snapToGrid: boolean;
  onChange(operations: readonly Operation[]): void;
  /** Called when image files are dropped on a node. */
  onAddImages(nodeId: string, files: readonly File[]): void;
}

/**
 * Shows the project with React Flow.
 * React Flow keeps its own copy for smooth dragging. Finished changes are reported as operations.
 */
export function Canvas({ project, connectionType, connectionWidth, snapToGrid, onChange, onAddImages }: CanvasProps) {
  const messages = useMessages();
  const types = useTypes();
  const [nodes, setNodes, onNodesChange] = useNodesState(project.nodes.map(toFlowNode));
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const filter = useNodeFilter(project);
  const shown = filter.apply(nodes, edges);
  // In an empty project, React Flow would wait and make the view jump when the first node is added.
  const [fitViewOnOpen] = useState(project.nodes.length > 0);

  useEffect(() => {
    setNodes((current) => mergeFlowElements(current, project.nodes.map(toFlowNode)));
  }, [project.nodes, setNodes]);

  useEffect(() => {
    const next = project.connections.map((connection) =>
      toFlowEdge(connection, types.connectionTypes.get(connection.type), connectionWidth),
    );
    setEdges((current) => mergeFlowElements(current, next));
  }, [project.connections, types, connectionWidth, setEdges]);

  const handleNodesChange: OnNodesChange<FlowNode> = (changes) => {
    onNodesChange(changes);
    onChange(finishedMoves(project, changes.getByType("position")));
  };

  return (
    <main
      className="pn-canvas"
      {...dropFiles(
        (target) => nodeIdAt(target) !== undefined,
        (files, target) => onAddImages(nodeIdAt(target) ?? "", files),
      )}
    >
      <ReactFlow
        nodes={shown.nodes}
        edges={shown.edges}
        nodeTypes={nodeTypes}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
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
        snapToGrid={snapToGrid}
        snapGrid={[GRID_SIZE, GRID_SIZE]}
        // null: arrows get the same color as the lines, from the style sheet
        defaultMarkerColor={null}
        deleteKeyCode={["Delete", "Backspace"]}
        ariaLabelConfig={toAriaLabels(messages.canvas)}
        fitView={fitViewOnOpen}
        fitViewOptions={{ maxZoom: 1 }}
      >
        <Background id="fine" variant={BackgroundVariant.Lines} gap={GRID_SIZE} color="var(--pn-grid-fine)" />
        <Background
          id="strong"
          variant={BackgroundVariant.Lines}
          gap={5 * GRID_SIZE}
          color="var(--pn-grid-strong)"
          bgColor="transparent"
        />
        <Controls />
        <MiniMap<FlowNode>
          pannable
          zoomable
          nodeColor={({ data }) => types.nodeTypes.get(data.node.type)?.color ?? ""}
          nodeClassName={({ className }) => className ?? ""}
        />
        <FilterPanel project={project} state={filter} />
      </ReactFlow>
    </main>
  );
}

function nodeIdAt(target: Element): string | undefined {
  return target.closest<HTMLElement>(".react-flow__node")?.dataset.id;
}

/** Operations for nodes that were moved with the mouse or the arrow keys, but not for those still being dragged. */
function finishedMoves(project: Project, changes: readonly PositionChange[]): Operation[] {
  return changes.flatMap(({ id, position, dragging }): Operation[] => {
    const current = project.nodes.find((node) => node.id === id)?.position;
    if (dragging || !position || !current) return [];
    if (position.x === current.x && position.y === current.y) return [];
    return [{ kind: "updateNode", id, changes: { position: { x: position.x, y: position.y } } }];
  });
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
