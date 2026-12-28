import type { ConnectionType, ProjectStorage } from "@protonode/core";
import { ReactFlowProvider } from "@xyflow/react";
import { useState } from "react";
import { Canvas } from "./canvas/Canvas.tsx";
import "./editor.css";
import { Inspector } from "./inspector/Inspector.tsx";
import { useProjectEditor } from "./state/useProjectEditor.ts";
import { useShortcuts } from "./state/useShortcuts.ts";
import { Toolbar } from "./toolbar/Toolbar.tsx";

export interface EditorProps {
  storage: ProjectStorage;
}

export function Editor({ storage }: EditorProps) {
  const editor = useProjectEditor(storage);
  const [connectionType, setConnectionType] = useState<ConnectionType>("related");
  useShortcuts(editor);

  return (
    // A new key per project resets selection and viewport when another project is opened.
    <ReactFlowProvider key={editor.project.id}>
      <div className="pn-editor">
        <Toolbar editor={editor} connectionType={connectionType} onConnectionTypeChange={setConnectionType} />
        {editor.error !== null && (
          <div className="pn-error" role="alert">
            {editor.error}
            <button type="button" onClick={editor.dismissError}>
              Dismiss
            </button>
          </div>
        )}
        <div className="pn-workspace">
          <Canvas project={editor.project} connectionType={connectionType} onChange={editor.change} />
          <Inspector project={editor.project} onChange={editor.change} />
        </div>
      </div>
    </ReactFlowProvider>
  );
}
