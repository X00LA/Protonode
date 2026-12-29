import { diagramPath, type Project } from "@protonode/core";
import { Panel } from "@xyflow/react";
import { useContext } from "react";
import { useMessages } from "../i18n/messages.tsx";
import { OpenDiagramContext } from "./openDiagram.ts";

/** Shows which diagram is open, and leads back to the outer ones. */
export function DiagramPath({ project, diagram }: { project: Project; diagram: string | null }) {
  const messages = useMessages();
  const openDiagram = useContext(OpenDiagramContext);
  if (diagram === null) return null;

  const outer = [
    { id: null, name: messages.diagrams.main },
    ...diagramPath(project, diagram).map(({ id, name }) => ({ id, name: name || messages.inspector.unnamed })),
  ];
  const current = outer.pop();
  return (
    <Panel position="top-left">
      <nav className="pn-diagram-path nokey" aria-label={messages.diagrams.path}>
        <ol>
          {outer.map(({ id, name }) => (
            <li key={id}>
              <button type="button" onClick={() => openDiagram(id)}>
                {name}
              </button>
            </li>
          ))}
          <li aria-current="page">{current?.name}</li>
        </ol>
      </nav>
    </Panel>
  );
}
