import { representativesIn } from "../diagrams/diagrams.ts";
import type { Project, ProjectConnection, ProjectNode } from "../model/project.ts";
import { statusesOf, type NodeStatus } from "../model/status.ts";

/** Texts in the language of the user, and the names of types by ID */
export interface ExportTexts {
  readonly nodeTypes: Readonly<Record<string, string>>;
  readonly connectionTypes: Readonly<Record<string, string>>;
  readonly statuses: Readonly<Record<NodeStatus, string>>;
  readonly tags: string;
  readonly group: string;
  readonly unnamed: string;
}

/** The text next to a connection, as on the canvas */
export function connectionText({ label, type }: ProjectConnection, texts: ExportTexts): string {
  return label || (texts.connectionTypes[type] ?? "");
}

/** Everything about a node except its name and connections, as Markdown */
export function nodeDetails(project: Project, node: ProjectNode, texts: ExportTexts): string {
  const group = project.groups.find(({ id }) => id === node.group);
  const facts = [
    texts.nodeTypes[node.type],
    ...statusesOf(node).map((status) => texts.statuses[status]),
    ...(group ? [`${texts.group}: ${group.name || texts.unnamed}`] : []),
  ].filter((fact) => fact !== undefined);
  const list = [
    ...Object.entries(node.properties).filter(([, value]) => value !== ""),
    ...(node.tags.length > 0 ? [[texts.tags, node.tags.join(", ")] as const] : []),
  ];
  return [
    `*${facts.map(escapeMarkdown).join(" · ")}*`,
    withoutHeadings(node.description).trim(),
    list.map(([name, value]) => `- **${escapeMarkdown(name)}:** ${escapeMarkdown(value)}`).join("\n"),
  ]
    .filter((part) => part !== "")
    .join("\n\n");
}

/** Connections as they are shown in a diagram, where nodes stand for the ones in their own diagrams. */
export function connectionsIn(project: Project, diagram: string | null): ProjectConnection[] {
  const representative = representativesIn(project, diagram);
  return project.connections.flatMap((connection) => {
    const [from, to] = [representative(connection.from), representative(connection.to)];
    return from === null || to === null || from === to ? [] : [{ ...connection, from, to }];
  });
}

export function escapeMarkdown(text: string): string {
  return text.replace(/[\\`*_[\]<]/g, "\\$&").replace(/\s+/g, " ").trim();
}

export function unescapeMarkdown(text: string): string {
  return text.replace(/\\([\\`*_[\]<>#])/g, "$1");
}

/** Headings in a description would look like further nodes. */
function withoutHeadings(markdown: string): string {
  return linesOf(markdown)
    .map(({ line, heading }) => (heading ? `**${heading.text}**` : line))
    .join("\n");
}

export interface MarkdownLine {
  readonly line: string;
  /** `null` for all other lines, also for those in blocks of code */
  readonly heading: { readonly level: number; readonly text: string } | null;
}

export function linesOf(markdown: string): MarkdownLine[] {
  let fence: string | null = null;
  return markdown.split(/\r?\n/).map((line) => {
    const mark = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence !== null) {
      if (mark?.startsWith(fence) && line.trim() === mark) fence = null;
      return { line, heading: null };
    }
    if (mark !== undefined) fence = mark;
    const match = /^ {0,3}(#{1,6})[ \t]+(.*)$/.exec(line);
    const text = match?.[2]!.replace(/[ \t]+#+[ \t]*$/, "").trim();
    return { line, heading: match && text ? { level: match[1]!.length, text } : null };
  });
}
