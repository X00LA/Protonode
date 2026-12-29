import { ARCHIVE_EXTENSION, exportJsonCanvas, exportMarkdown, exportMermaid, type ExportTexts } from "@protonode/core";
import { useReactFlow } from "@xyflow/react";
import { useState } from "react";
import type { FlowEdge, FlowElement } from "../canvas/flowElements.ts";
import { useNodeSize } from "../canvas/useNodeSize.ts";
import { Dialog } from "../dialog/Dialog.tsx";
import { useMessages } from "../i18n/messages.tsx";
import type { ProjectEditor } from "../state/useProjectEditor.ts";
import { useTypes } from "../types/projectTypes.tsx";
import { createPng } from "./createPng.ts";
import { createSvg } from "./createSvg.ts";

/** `isWhole` formats contain the whole project, the others only the open diagram. */
const FORMATS = {
  png: { name: "PNG", extension: ".png", isWhole: false },
  svg: { name: "SVG", extension: ".svg", isWhole: false },
  canvas: { name: "JSON Canvas", extension: ".canvas", isWhole: false },
  mermaid: { name: "Mermaid", extension: ".mmd", isWhole: false },
  markdown: { name: "Markdown", extension: ".md", isWhole: true },
  project: { name: null, extension: ARCHIVE_EXTENSION, isWhole: true },
} as const;

type Format = keyof typeof FORMATS;

export interface ExportDialogProps {
  editor: ProjectEditor;
  /** Names of the files, without extension */
  projectName: string;
  diagramName: string;
  /** The open diagram, or `null` for the main diagram */
  diagram: string | null;
  isDiagramEmpty: boolean;
  onClose(): void;
}

/** Saves the open diagram as an image or for other programs, or the whole project in one file. */
export function ExportDialog(props: ExportDialogProps) {
  const { editor, projectName, diagramName, diagram, isDiagramEmpty, onClose } = props;
  const allMessages = useMessages();
  const messages = allMessages.export;
  const { nodeTypeNames, connectionTypeNames } = useTypes();
  const sizeOf = useNodeSize();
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

  const createFile = async (): Promise<Uint8Array> => {
    const { project } = editor;
    const texts: ExportTexts = {
      nodeTypes: nodeTypeNames,
      connectionTypes: connectionTypeNames,
      statuses: allMessages.statuses,
      tags: allMessages.inspector.tags,
      group: allMessages.groups.title,
      unnamed: allMessages.inspector.unnamed,
    };
    const encode = (text: string) => new TextEncoder().encode(text);
    switch (format) {
      case "png":
      case "svg":
        return createImage();
      case "canvas":
        return encode(exportJsonCanvas(project, diagram, sizeOf, texts));
      case "mermaid":
        return encode(exportMermaid(project, diagram, texts));
      case "markdown":
        return encode(exportMarkdown(project, projectName, texts));
      case "project":
        return editor.pack();
    }
  };

  return (
    <Dialog
      title={messages.title}
      isWide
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
              const { extension, isWhole } = FORMATS[format];
              void editor.exportFile(`${isWhole ? projectName : diagramName}${extension}`, createFile);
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
        <div className="pn-choices pn-choices-short">
          {(Object.keys(FORMATS) as Format[]).map((option) => (
            <label key={option} className="pn-choice">
              <input
                type="radio"
                name="format"
                value={option}
                checked={format === option}
                disabled={isDiagramEmpty && !FORMATS[option].isWhole}
                onChange={() => setFormat(option)}
              />
              <span>
                <strong>{FORMATS[option].name ?? messages.project}</strong>
                <br />
                {messages.formats[option]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {(format === "png" || format === "svg") && (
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
