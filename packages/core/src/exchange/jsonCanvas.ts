import { diagramContents } from "../diagrams/diagrams.ts";
import { ProjectFormatError } from "../format/projectFile.ts";
import { absolutePosition, placeOnCanvas, type SizeOf } from "../groups/groups.ts";
import { createConnection, createGroup, createNode, createProject } from "../model/factories.ts";
import type { Project, ProjectConnection } from "../model/project.ts";
import { isColor } from "../model/types.ts";
import {
  connectionsIn,
  connectionText,
  escapeMarkdown,
  linesOf,
  nodeDetails,
  unescapeMarkdown,
  type ExportTexts,
} from "./exportTexts.ts";
import { DEFAULT_GROUP_COLOR, type ImportedProject } from "./importedProject.ts";

// Description of the format: https://jsoncanvas.org/spec/1.0/

/** The format has six colors with a number. Programs choose the exact color themselves. */
const COLORS: Readonly<Record<string, string>> = {
  1: "#d92020",
  2: "#c2570c",
  3: "#a07800",
  4: "#2e8b57",
  5: "#0e8a8a",
  6: "#7c4dcc",
};

const MAX_NAME_LENGTH = 80;

/** One diagram. Images and the diagrams of nodes are left out. */
export function exportJsonCanvas(
  project: Project,
  diagram: string | null,
  sizeOf: SizeOf,
  texts: ExportTexts,
): string {
  const { groups, nodes } = diagramContents(project, diagram);
  const colors = new Map(project.nodeTypes.map(({ id, color }) => [id, color]));
  const canvas = {
    nodes: [
      ...groups.map(({ id, name, color, position, size }) => ({
        id,
        type: "group",
        ...toRectangle(position, size),
        color,
        label: name,
      })),
      ...nodes.map((node) => ({
        id: node.id,
        type: "text",
        ...toRectangle(absolutePosition(project, node), sizeOf(node.id)),
        ...(colors.has(node.type) ? { color: colors.get(node.type) } : {}),
        text: `# ${escapeMarkdown(node.name || texts.unnamed)}\n\n${nodeDetails(project, node, texts)}`,
      })),
    ],
    edges: connectionsIn(project, diagram).map((connection) => ({
      id: connection.id,
      fromNode: connection.from,
      fromSide: "right",
      toNode: connection.to,
      toSide: "left",
      label: connectionText(connection, texts),
    })),
  };
  return `${JSON.stringify(canvas, null, 2)}\n`;
}

export function importJsonCanvas(content: string, fileName: string): ImportedProject {
  const canvas = readCanvas(content);
  let skipped = 0;
  const rectangles = canvas.nodes.flatMap((node) => {
    const rectangle = readRectangle(node);
    if (rectangle) return [{ node, ...rectangle }];
    skipped++;
    return [];
  });

  // Smaller groups come last, so that nodes belong to the innermost one.
  const groups = rectangles
    .filter(({ node }) => node.type === "group")
    .sort((a, b) => b.size.width * b.size.height - a.size.width * a.size.height)
    .map(({ node, position, size }) => createGroup(textOf(node.label), colorOf(node.color), position, size));
  const empty: Project = { ...createProject(fileName), groups };

  const nodes = new Map(
    rectangles.flatMap(({ node, position, size }) => {
      const contents = readContents(node);
      if (contents) {
        const created = { ...createNode("generic", contents.name, position), description: contents.description };
        return [[node.id, { ...created, ...placeOnCanvas(empty, position, size) }] as const];
      }
      if (node.type !== "group") skipped++;
      return [];
    }),
  );
  const connections = canvas.edges.flatMap((edge): ProjectConnection[] => {
    const [from, to] = [nodes.get(edge.fromNode), nodes.get(edge.toNode)];
    if (from && to) return [{ ...createConnection("related", from.id, to.id), label: textOf(edge.label) }];
    skipped++;
    return [];
  });
  return { project: { ...empty, nodes: [...nodes.values()], connections }, skipped };
}

type JsonObject = Readonly<Record<string, unknown>>;

function readCanvas(content: string): { nodes: readonly JsonObject[]; edges: readonly JsonObject[] } {
  let canvas: unknown;
  try {
    canvas = JSON.parse(content);
  } catch {
    // Handled below
  }
  if (!isObject(canvas)) throw new ProjectFormatError("The file is not a valid JSON Canvas");
  const listOf = (value: unknown): JsonObject[] => {
    if (value === undefined) return [];
    if (Array.isArray(value) && value.every(isObject)) return value;
    throw new ProjectFormatError("The file is not a valid JSON Canvas");
  };
  return { nodes: listOf(canvas.nodes), edges: listOf(canvas.edges) };
}

function readRectangle({ x, y, width, height }: JsonObject) {
  if (![x, y, width, height].every((value) => typeof value === "number" && Number.isFinite(value))) return null;
  return { position: { x, y }, size: { width, height } } as {
    position: { x: number; y: number };
    size: { width: number; height: number };
  };
}

function readContents(node: JsonObject): { name: string; description: string } | null {
  switch (node.type) {
    case "text":
      return splitText(textOf(node.text));
    case "file":
      return { name: textOf(node.file).split("/").at(-1)!, description: textOf(node.file) + textOf(node.subpath) };
    case "link":
      return { name: textOf(node.url).replace(/^https?:\/\//, ""), description: textOf(node.url) };
    default:
      return null;
  }
}

/** The first line becomes the name if it is short enough. */
function splitText(text: string): { name: string; description: string } {
  const [first, ...others] = linesOf(text.trim());
  const name = unescapeMarkdown(first?.heading?.text ?? first?.line.replace(/^\*\*(.+)\*\*$/, "$1") ?? "");
  if (name.length > MAX_NAME_LENGTH) {
    return { name: `${name.slice(0, MAX_NAME_LENGTH).replace(/\s+\S*$/, "")} …`, description: text.trim() };
  }
  return { name, description: others.map(({ line }) => line).join("\n").trim() };
}

function toRectangle({ x, y }: { x: number; y: number }, { width, height }: { width: number; height: number }) {
  // The format only allows whole numbers.
  return { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) };
}

function colorOf(value: unknown): string {
  const color = COLORS[textOf(value)] ?? textOf(value);
  return isColor(color) ? color : DEFAULT_GROUP_COLOR;
}

function textOf(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
