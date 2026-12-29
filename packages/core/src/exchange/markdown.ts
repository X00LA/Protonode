import { createNode, createProject } from "../model/factories.ts";
import type { Project, ProjectNode } from "../model/project.ts";
import { escapeMarkdown, linesOf, nodeDetails, unescapeMarkdown, type ExportTexts } from "./exportTexts.ts";
import type { ImportedProject } from "./importedProject.ts";
import { layoutBlocks } from "./layout.ts";

const NODE_SIZE = { width: 230, height: 90 };

/** The whole project as a document. Every node has a heading, and what is in its diagram comes below it. */
export function exportMarkdown(project: Project, name: string, texts: ExportTexts): string {
  const nameOf = new Map(project.nodes.map((node) => [node.id, node.name.trim() || texts.unnamed]));
  const inDiagram = Map.groupBy(project.nodes, ({ diagram }) => diagram);
  const outgoing = Map.groupBy(project.connections, ({ from }) => from);
  const parts = [`# ${escapeMarkdown(name)}`];

  const addDiagram = (diagram: string | null, level: number) => {
    for (const node of inDiagram.get(diagram) ?? []) {
      parts.push(`${"#".repeat(Math.min(level, 6))} ${escapeMarkdown(nameOf.get(node.id)!)}`);
      parts.push(nodeDetails(project, node, texts));
      const connections = outgoing.get(node.id) ?? [];
      if (connections.length > 0) {
        const lines = connections.map(({ type, label, to }) => {
          const text = `- ${texts.connectionTypes[type] ?? type}: **${escapeMarkdown(nameOf.get(to)!)}**`;
          return label ? `${text} (${escapeMarkdown(label)})` : text;
        });
        parts.push(lines.join("\n"));
      }
      addDiagram(node.id, level + 1);
    }
  };
  addDiagram(null, 2);
  return `${parts.join("\n\n")}\n`;
}

interface Section {
  readonly level: number;
  readonly name: string;
  readonly lines: string[];
}

/** Every heading becomes a node. Headings below it are nodes in its diagram. */
export function importMarkdown(content: string, fileName: string): ImportedProject {
  // Without the block with properties at the start, which some programs add
  const markdown = content.replace(/^---\r?\n[^]*?\r?\n---[ \t]*(\r?\n|$)/, "");
  const start: Section = { level: 0, name: fileName, lines: [] };
  const sections = [start];
  for (const { line, heading } of linesOf(markdown)) {
    if (heading) sections.push({ level: heading.level, name: unescapeMarkdown(heading.text), lines: [] });
    else sections.at(-1)!.lines.push(line);
  }

  // A single heading above all others is the title of the document. Its text still becomes a node.
  const [, first, second] = sections;
  const isTitle = first?.level === 1 && second !== undefined && sections.slice(2).every(({ level }) => level > 1);
  const nodes: ProjectNode[] = [];
  const path: { level: number; id: string }[] = [];
  for (const section of sections) {
    const description = section.lines.join("\n").trim();
    const isOptional = section === start || (isTitle && section === first);
    if (isOptional && description === "") continue;
    while (path.length > 0 && path.at(-1)!.level >= section.level) path.pop();
    const node = {
      ...createNode("generic", section.name, { x: 0, y: 0 }),
      description,
      diagram: path.at(-1)?.id ?? null,
    };
    nodes.push(node);
    if (!isOptional) path.push({ level: section.level, id: node.id });
  }

  const positions = new Map(
    [...Map.groupBy(nodes, ({ diagram }) => diagram).values()].flatMap((inside) => [
      ...layoutBlocks(inside.map(({ id }) => ({ id, size: NODE_SIZE })), []),
    ]),
  );
  return {
    project: {
      ...createProject(isTitle ? first.name : fileName),
      nodes: nodes.map((node) => ({ ...node, position: positions.get(node.id)! })),
    },
    skipped: 0,
  };
}
