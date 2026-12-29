import {
  diagramPath,
  moveToDiagramOperations,
  representativesIn,
  type Operation,
  type Project,
  type ProjectNode,
} from "@protonode/core";
import { useContext } from "react";
import { useNodeSize } from "../canvas/useNodeSize.ts";
import { OpenDiagramContext } from "../diagrams/openDiagram.ts";
import { useMessages } from "../i18n/messages.tsx";
import { useTypes } from "../types/projectTypes.tsx";
import { SelectField } from "./SelectField.tsx";

export interface DiagramFieldProps {
  project: Project;
  node: ProjectNode;
  onChange(operations: readonly Operation[]): void;
  /** Shows a node, no matter in which diagram it is. */
  onReveal(nodeId: string): void;
}

/** Opens the diagram of a node, moves the node, and lists connections that cannot be seen on the canvas. */
export function DiagramField({ project, node, onChange, onReveal }: DiagramFieldProps) {
  const messages = useMessages();
  const { connectionTypeNames } = useTypes();
  const openDiagram = useContext(OpenDiagramContext);

  const representative = representativesIn(project, node.diagram);
  const hidden = project.connections.filter(({ from, to }) => {
    if (from !== node.id && to !== node.id) return false;
    const other = representative(from === node.id ? to : from);
    return other === null || (other === node.id && from !== to);
  });
  const nameOf = (id: string) => project.nodes.find((other) => other.id === id)?.name || messages.inspector.unnamed;

  return (
    <>
      <fieldset className="pn-field">
        <legend className="pn-field-label">{messages.diagrams.title}</legend>
        <button type="button" onClick={() => openDiagram(node.id)}>
          {messages.diagrams.open}
        </button>
      </fieldset>
      <MoveToDiagram project={project} diagram={node.diagram} ids={[node.id]} onChange={onChange} />
      {hidden.length > 0 && (
        <fieldset className="pn-field">
          <legend className="pn-field-label">{messages.diagrams.elsewhere}</legend>
          {hidden.map(({ id, from, to, type, label }) => (
            <button key={id} type="button" className="pn-link" onClick={() => onReveal(from === node.id ? to : from)}>
              {`${nameOf(from)} → ${nameOf(to)} (${label || connectionTypeNames[type]})`}
            </button>
          ))}
        </fieldset>
      )}
    </>
  );
}

export interface MoveToDiagramProps {
  project: Project;
  /** The diagram that contains the elements now */
  diagram: string | null;
  /** Nodes and groups */
  ids: readonly string[];
  onChange(operations: readonly Operation[]): void;
}

/** Moves nodes and groups to an outer diagram, or into the diagram of a node next to them. */
export function MoveToDiagram({ project, diagram, ids, onChange }: MoveToDiagramProps) {
  const messages = useMessages();
  const sizeOf = useNodeSize();
  const nameOf = (node: ProjectNode) => node.name || messages.inspector.unnamed;

  const outer = diagramPath(project, diagram);
  const neighbors = project.nodes
    .filter((node) => node.diagram === diagram && !ids.includes(node.id) && !(node.group && ids.includes(node.group)))
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
  const names = {
    [MAIN]: messages.diagrams.main,
    ...Object.fromEntries(outer.map((node) => [node.id, nameOf(node)])),
    ...Object.fromEntries(neighbors.map((node) => [node.id, `↳ ${nameOf(node)}`])),
  };

  return (
    <SelectField
      label={messages.diagrams.location}
      value={diagram ?? MAIN}
      options={[MAIN, ...outer.map(({ id }) => id), ...neighbors.map(({ id }) => id)]}
      optionLabels={names}
      onChange={(target) => onChange(moveToDiagramOperations(project, ids, target === MAIN ? null : target, sizeOf))}
    />
  );
}

/** Value for the main diagram, which has no ID */
const MAIN = "";
