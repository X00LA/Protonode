import { diagramContents } from "../diagrams/diagrams.ts";
import { ProjectFormatError } from "../format/projectFile.ts";
import type { Project } from "../model/project.ts";
import { connectionsIn, connectionText, type ExportTexts } from "./exportTexts.ts";
import { projectFromGraph, type ImportedProject } from "./importedProject.ts";

/** One diagram as a flowchart. It contains only names, groups and connections. */
export function exportMermaid(project: Project, diagram: string | null, texts: ExportTexts): string {
  const { groups, nodes } = diagramContents(project, diagram);
  // Short IDs keep the text readable.
  const ids = new Map(nodes.map(({ id }, index) => [id, `n${index + 1}`]));
  const toLine = ({ id, name }: { id: string; name: string }) => `${ids.get(id)}${quote(name || texts.unnamed)}`;
  const lines = [
    ...groups.flatMap((group, index) => {
      const members = nodes.filter((node) => node.group === group.id);
      if (members.length === 0) return [];
      return [
        `subgraph g${index + 1}${quote(group.name || texts.unnamed)}`,
        ...members.map((node) => `  ${toLine(node)}`),
        "end",
      ];
    }),
    ...nodes.filter(({ group }) => group === null).map(toLine),
    ...connectionsIn(project, diagram).map((connection) => {
      const text = encode(connectionText(connection, texts));
      return `${ids.get(connection.from)} -->${text && `|"${text}"|`} ${ids.get(connection.to)}`;
    }),
  ];
  return ["flowchart LR", ...lines.map((line) => `  ${line}`), ""].join("\n");
}

function quote(text: string): string {
  return `["${encode(text)}"]`;
}

/** Characters with a special meaning are written as numbers. Backticks would switch on Markdown. */
function encode(text: string): string {
  return text
    .replace(/["#&<>`\\]/g, (character) => `#${character.charCodeAt(0)};`)
    .replace(/\s+/g, " ")
    .trim();
}

function decode(text: string): string {
  const names: Readonly<Record<string, string>> = { quot: '"', amp: "&", lt: "<", gt: ">", nbsp: " " };
  return text
    .trim()
    .replace(/^"([^]*)"$/, "$1")
    .replace(/^`([^]*)`$/, "$1")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/[#&]#?(\w+);/g, (entity, code: string) => {
      // Smaller numbers are control characters.
      if (/^\d+$/.test(code) && Number(code) >= 32 && Number(code) <= 0x10ffff) return String.fromCodePoint(Number(code));
      return names[code] ?? entity;
    })
    .replace(/\s+/g, " ")
    .trim();
}

/** Longer brackets first */
const SHAPES: readonly (readonly [open: string, ...close: string[]])[] = [
  ["(((", ")))"],
  ["((", "))"],
  ["([", "])"],
  ["(", ")"],
  ["[[", "]]"],
  ["[(", ")]"],
  ["[/", "/]", "\\]"],
  ["[\\", "\\]", "/]"],
  ["[", "]"],
  ["{{", "}}"],
  ["{", "}"],
  [">", "]"],
];

const ID = /\s*([\p{L}\p{N}_](?:[\p{L}\p{N}_.]|-(?=[\p{L}\p{N}_]))*)/uy;
const LINK = /\s*[<ox]?(-{2,}>|-{2,}[ox](?=[\s|])|-{3,}|={2,}>|={2,}[ox](?=[\s|])|={3,}|-\.+->|-\.+-[ox](?=[\s|])|-\.+-|~{3,})/y;
const LINK_WITH_TEXT = /\s*[<ox]?(?:--(.+?)-{2,}[>ox]?|==(.+?)={2,}[>ox]?|-\.(.+?)\.+-[>ox]?)/y;
const LINK_TEXT = /\s*\|("[^"]*"|[^|]*)\|/y;
const WITHOUT_CONTENT = /^(classDef|class|style|linkStyle|click|direction|accTitle|accDescr|title)\b/;

/** Reads flowcharts, the only kind of Mermaid diagram that consists of nodes and connections. */
export function importMermaid(content: string, fileName: string): ImportedProject {
  const [head = "", ...statements] = statementsOf(content);
  const kind = /^(?:graph|flowchart(?:-elk)?)(?=\s|$)\s*(?:TB|TD|BT|RL|LR)?\s*(.*)$/.exec(head);
  if (!kind) throw new ProjectFormatError("Only flowcharts can be imported from Mermaid");
  if (kind[1]) statements.unshift(kind[1]);

  const nodes = new Map<string, { name: string; group: string | null }>();
  const groups = new Map<string, string>();
  const connections: { from: string; to: string; label: string }[] = [];
  const openGroups: string[] = [];
  let skipped = 0;

  for (const statement of statements) {
    const subgraph = /^subgraph\b\s*(.*)$/.exec(statement);
    if (subgraph) {
      const { id, title } = readSubgraph(subgraph[1]!, groups.size);
      groups.set(id, title);
      openGroups.push(id);
    } else if (statement === "end") {
      openGroups.pop();
    } else if (!WITHOUT_CONTENT.test(statement)) {
      const result = readStatement(statement);
      if (!result) {
        skipped++;
        continue;
      }
      for (const { id, name } of result.nodes) {
        const known = nodes.get(id);
        nodes.set(id, { name: name ?? known?.name ?? id, group: known?.group ?? openGroups.at(-1) ?? null });
      }
      connections.push(...result.connections);
    }
  }

  // Groups cannot have connections in Protonode.
  for (const id of groups.keys()) nodes.delete(id);
  const possible = connections.filter(({ from, to }) => nodes.has(from) && nodes.has(to));
  skipped += connections.length - possible.length;
  return { project: projectFromGraph(fileName, { nodes, groups, connections: possible }), skipped };
}

/** Lines, or parts of them between semicolons. Without comments and settings. */
function statementsOf(content: string): string[] {
  return content
    .replace(/^\s*---\r?\n[^]*?\r?\n---[ \t]*\r?\n/, "")
    .replace(/%%\{[^]*?\}%%/g, "")
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith("%%"))
    // Semicolons in quotes or at the end of a character such as "#35;" belong to the text.
    .flatMap((line) => line.match(/(?:"[^"]*"|[#&]#?\w+;|[^;])+/g) ?? [])
    .map((statement) => statement.trim())
    .filter((statement) => statement !== "");
}

function readSubgraph(text: string, index: number): { id: string; title: string } {
  const withId = /^([^\s["]+)\s*\[(.*)\]$/.exec(text);
  if (withId) return { id: withId[1]!, title: decode(withId[2]!) };
  const title = decode(text);
  return { id: title || `group ${index}`, title };
}

interface FoundNode {
  readonly id: string;
  /** `null` if only the ID is mentioned */
  readonly name: string | null;
}

/** Reads nodes and connections such as `A[Hero] -->|owns| B & C`. Returns `null` if something is not understood. */
function readStatement(statement: string) {
  let position = 0;
  const match = (pattern: RegExp) => {
    pattern.lastIndex = position;
    const result = pattern.exec(statement);
    if (result) position = pattern.lastIndex;
    return result;
  };

  const readNode = (): FoundNode | null => {
    const id = match(ID)?.[1];
    if (id === undefined) return null;
    let name: string | null = null;
    const settings = match(/@\{([^}]*)\}/y);
    const shape = SHAPES.find(([open]) => statement.startsWith(open, position));
    if (settings) {
      const label = /\blabel:\s*("[^"]*"|[^,]+)/.exec(settings[1]!)?.[1];
      if (label !== undefined) name = decode(label);
    } else if (shape) {
      const [open, ...closes] = shape;
      const start = position + open.length;
      const quoted = /\s*"[^"]*"\s*/y;
      quoted.lastIndex = start;
      const searchFrom = quoted.test(statement) ? quoted.lastIndex : start;
      const ends = closes.map((close) => statement.indexOf(close, searchFrom)).filter((end) => end >= 0);
      if (ends.length === 0) return null;
      const end = Math.min(...ends);
      name = decode(statement.slice(start, end)) || null;
      position = end + closes[0]!.length;
    }
    match(/:::[\w-]+/y);
    return { id, name };
  };

  const readNodes = (): FoundNode[] | null => {
    const found: FoundNode[] = [];
    do {
      const node = readNode();
      if (!node) return null;
      found.push(node);
    } while (match(/\s*&/y));
    return found;
  };

  let current = readNodes();
  if (!current) return null;
  const nodes = [...current];
  const connections: { from: string; to: string; label: string }[] = [];
  while (statement.slice(position).trim() !== "") {
    const link = match(LINK);
    const withText = link ? null : match(LINK_WITH_TEXT);
    if (!link && !withText) return null;
    const text = withText ? (withText[1] ?? withText[2] ?? withText[3]) : match(LINK_TEXT)?.[1];
    const next = readNodes();
    if (!next) return null;
    nodes.push(...next);
    // "~~~" only influences the layout.
    if (!link?.[1]!.startsWith("~")) {
      const label = decode(text ?? "");
      for (const from of current) for (const to of next) connections.push({ from: from.id, to: to.id, label });
    }
    current = next;
  }
  return { nodes, connections };
}
