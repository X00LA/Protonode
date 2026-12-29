import { ARCHIVE_EXTENSION } from "@protonode/core";
import { useReactFlow } from "@xyflow/react";
import { useState } from "react";
import type { FlowEdge, FlowElement } from "../canvas/flowElements.ts";
import { Dialog } from "../dialog/Dialog.tsx";
import { useMessages } from "../i18n/messages.tsx";
import type { ProjectEditor } from "../state/useProjectEditor.ts";
import { createPng } from "./createPng.ts";
import { createSvg } from "./createSvg.ts";

const IMAGE_FORMATS = ["png", "svg"] as const;
type Format = (typeof IMAGE_FORMATS)[number] | "project";

export interface ExportDialogProps {
  editor: ProjectEditor;
  /** Names of the files, without extension */
  projectName: string;
  diagramName: string;
  /** Then there is nothing to show in an image. */
  isDiagramEmpty: boolean;
  onClose(): void;
}

/** Saves the open diagram as an image, or the whole project in one file. */
export function ExportDialog({ editor, projectName, diagramName, isDiagramEmpty, onClose }: ExportDialogProps) {
  const messages = useMessages().export;
  const { getNodes, getEdges } = useReactFlow<FlowElement, FlowEdge>();
  const [format, setFormat] = useState<Format>(isDiagramEmpty ? "project" : "png");
  const [isTransparent, setIsTransparent] = useState(false);

  const createImage = async () => {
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
              if (format === "project") {
                void editor.exportFile(`${projectName}${ARCHIVE_EXTENSION}`, editor.pack);
              } else {
                void editor.exportFile(`${diagramName}.${format}`, createImage);
              }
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
          {[...IMAGE_FORMATS, "project" as const].map((option) => (
            <label key={option} className={`pn-choice ${option === "project" ? "pn-choice-row" : ""}`}>
              <input
                type="radio"
                name="format"
                value={option}
                checked={format === option}
                disabled={isDiagramEmpty && option !== "project"}
                onChange={() => setFormat(option)}
              />
              <span>
                <strong>{option === "project" ? messages.project : option.toUpperCase()}</strong>
                <br />
                {messages.formats[option]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {format !== "project" && (
        <label className="pn-choice">
          <input
            type="checkbox"
            name="transparent"
            checked={isTransparent}
            onChange={(event) => setIsTransparent(event.target.checked)}
          />
          {messages.transparentBackground}
        </label>
      )}
    </Dialog>
  );
}
