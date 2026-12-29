import {
  createConnection,
  diagramContents,
  frameOperations,
  idsInside,
  moveOperations,
  placeOnCanvas,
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
  type OnNodeDrag,
  type OnNodesChange,
} from "@xyflow/react";
import "@xyflow/react/style.css";
import { useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DiagramPath } from "../diagrams/DiagramPath.tsx";
import { OpenDiagramContext } from "../diagrams/openDiagram.ts";
import { FilterPanel } from "../filter/FilterPanel.tsx";
import type { AppliedFilter } from "../filter/useNodeFilter.ts";
import { CollapsedGroup, GroupActionsContext, GroupFrame } from "../groups/GroupView.tsx";
import { useMessages } from "../i18n/messages.tsx";
import { dropFiles } from "../images/dropFiles.ts";
import { useTypes } from "../types/projectTypes.tsx";
import {
  GRID_SIZE,
  mergeFlowElements,
  positionOnCanvas,
  toFlowEdges,
  toFlowElements,
  type FlowEdge,
  type FlowElement,
} from "./flowElements.ts";
import { ProjectNodeView } from "./ProjectNodeView.tsx";
import { useNodeSize } from "./useNodeSize.ts";

const nodeTypes = { project: ProjectNodeView, frame: GroupFrame, collapsed: CollapsedGroup };

export interface CanvasProps {
  project: Project;
  /** The diagram to show. It must not change, so give the canvas a new key for another one. */
  diagram: string | null;
  filter: AppliedFilter;
  /** Type for newly drawn connections. */
  connectionType: string;
  /** Thickness of the connections in pixels. */
  connectionWidth: number;
  snapToGrid: boolean;
  onChange(operations: readonly Operation[]): void;
  /** Called when image files are dropped on a node. */
  onAddImages(nodeId: string, files: readonly File[]): void;
  /** Shown on top of the diagram */
  children?: ReactNode;
}

/**
 * Shows one diagram of the project with React Flow.
 * React Flow keeps its own copy for smooth dragging. Finished changes are reported as operations.
 */
export function Canvas(props: CanvasProps) {
  const { project, diagram, filter, connectionType, connectionWidth, snapToGrid, onChange, onAddImages } = props;
  const contents = useMemo(() => diagramContents(project, diagram), [project, diagram]);
  const openDiagram = useContext(OpenDiagramContext);
  const messages = useMessages();
  const types = useTypes();
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowElement>(toFlowElements(project, diagram));
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdge>([]);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const sizeOf = useNodeSize();
  const shown = filter.apply(nodes, edges);
  // In an empty diagram, React Flow would wait and make the view jump when the first node is added.
  const [fitViewOnOpen] = useState(contents.nodes.length + contents.groups.length > 0);

  useEffect(() => {
    setNodes((current) => mergeFlowElements(current, toFlowElements(project, diagram)));
  }, [project, diagram, setNodes]);

  useEffect(() => {
    setEdges((current) => mergeFlowElements(current, toFlowEdges(project, diagram, types, connectionWidth)));
  }, [project, diagram, types, connectionWidth, setEdges]);

  const handleNodesChange: OnNodesChange<FlowElement> = (changes) => {
    onNodesChange(changes);
    // Groups report their new frame when the mouse button is released, see `changeFrame`.
    if (changes.getByType("dimensions").some(({ resizing }) => resizing !== undefined)) return;
    // Moved with the mouse or the arrow keys. Those still being dragged are left out.
    const moves = changes.getByType("position").flatMap(({ id, position, dragging }) =>
      position && !dragging ? [[id, { x: position.x, y: position.y }] as const] : [],
    );
    onChange(moveOperations(contents, new Map(moves), sizeOf));
  };

  const showDropTarget: OnNodeDrag<FlowElement> = (_event, _node, dragged) => {
    const targets = dragged.map((element) => {
      if (element.type !== "project") return null;
      const { group } = element.data.node;
      const next = placeOnCanvas(contents, positionOnCanvas(project, element), sizeOf(element.id), group).group;
      return next === group ? null : next;
    });
    setDropTarget(targets.find((target) => target !== null) ?? null);
  };

  return (
    <main
      className="pn-canvas"
      {...dropFiles(
        (target) => nodeIdAt(target) !== undefined,
        (files, target) => onAddImages(nodeIdAt(target) ?? "", files),
      )}
    >
      <GroupActionsContext
        value={{
          dropTarget,
          changeFrame: (id, changes) => onChange(frameOperations(contents, id, changes, sizeOf)),
        }}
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
          onNodeDoubleClick={(_event, { type, data, id }) => {
            if (type === "project" && data.innerCount > 0) openDiagram(id);
          }}
          onNodeDrag={showDropTarget}
          onNodeDragStop={() => setDropTarget(null)}
          // React Flow would also delete the nodes in a deleted group.
          onBeforeDelete={async (deleted) => {
            const nodes = deleted.nodes.filter(({ selected }) => selected);
            const nodeIds = new Set(nodes.filter(({ type }) => type === "project").map(({ id }) => id));
            const inside = idsInside(project, nodeIds);
            const innerCount = project.nodes.filter(({ id }) => inside.has(id)).length;
            if (innerCount > 0 && !window.confirm(messages.diagrams.confirmRemove(innerCount))) return false;
            const edges = deleted.edges.filter(
              ({ selected, source, target }) => selected || nodeIds.has(source) || nodeIds.has(target),
            );
            return { nodes, edges };
          }}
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
          <MiniMap<FlowElement>
            pannable
            zoomable
            nodeColor={({ type, data }) =>
              type === "project" ? (types.nodeTypes.get(data.node.type)?.color ?? "") : data.group.color
            }
            nodeClassName={({ type, className = "" }) => `pn-minimap-${type} ${className}`}
          />
          <DiagramPath project={project} diagram={diagram} />
          <FilterPanel project={project} state={filter} />
        </ReactFlow>
      </GroupActionsContext>
      {props.children}
    </main>
  );
}

function nodeIdAt(target: Element): string | undefined {
  return target.closest<HTMLElement>(".react-flow__node-project")?.dataset.id;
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
