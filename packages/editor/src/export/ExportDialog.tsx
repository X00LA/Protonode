import { useReactFlow } from "@xyflow/react";
import { useState } from "react";
import type { FlowEdge, FlowElement } from "../canvas/flowElements.ts";
import { Dialog } from "../dialog/Dialog.tsx";
import { useMessages } from "../i18n/messages.tsx";
import type { ProjectEditor } from "../state/useProjectEditor.ts";
import { createPng } from "./createPng.ts";
import { createSvg } from "./createSvg.ts";

const FORMATS = ["png", "svg"] as const;

export interface ExportDialogProps {
  editor: ProjectEditor;
  /** Name of the file without extension */
  name: string;
  onClose(): void;
}

/** Saves the open diagram as an image. */
export function ExportDialog({ editor, name, onClose }: ExportDialogProps) {
  const messages = useMessages().export;
  const { getNodes, getEdges } = useReactFlow<FlowElement, FlowEdge>();
  const [format, setFormat] = useState<(typeof FORMATS)[number]>("png");
  const [isTransparent, setIsTransparent] = useState(false);

  const createFile = async () => {
    const canvas = document.querySelector(".pn-canvas");
    if (!canvas) throw new Error("Missing canvas");
    const svg = await createSvg({
      canvas,
      project: editor.project,
      elements: getNodes(),
      edges: getEdges(),
      images: editor.images,
      isTransparent,
    });
    return format === "svg" ? new TextEncoder().encode(svg.content) : createPng(svg);
  };

  return (
    <Dialog
      title={messages.title}
      onClose={onClose}
      actions={(close) => (
        <>
          <button type="button" onClick={close}>
            {messages.cancel}
          </button>
          <button
            type="button"
            className="pn-primary"
            onClick={() => {
              void editor.exportFile(`${name}.${format}`, createFile);
              close();
            }}
          >
            {messages.start}
          </button>
        </>
      )}
    >
      <fieldset className="pn-field">
        <legend className="pn-field-label">{messages.format}</legend>
        <div className="pn-choices">
          {FORMATS.map((option) => (
            <label key={option} className="pn-choice">
              <input
                type="radio"
                name="format"
                value={option}
                checked={format === option}
                onChange={() => setFormat(option)}
              />
              <span>
                <strong>{option.toUpperCase()}</strong>
                <br />
                {messages.formats[option]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="pn-choice">
        <input
          type="checkbox"
          name="transparent"
          checked={isTransparent}
          onChange={(event) => setIsTransparent(event.target.checked)}
        />
        {messages.transparentBackground}
      </label>
    </Dialog>
  );
}
