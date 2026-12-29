import { strToU8 } from "fflate";
import { describe, expect, it } from "vitest";
import {
  absolutePosition,
  createConnection,
  createGroup,
  createNode,
  createProject,
  exportJsonCanvas,
  exportMarkdown,
  exportMermaid,
  importProject,
  parseProject,
  ProjectFormatError,
  serializeProject,
  type ExportTexts,
  type Project,
} from "../src/index.ts";

const texts: ExportTexts = {
  nodeTypes: { generic: "Node", character: "Character", location: "Location", item: "Item" },
  connectionTypes: { related: "is related to", requires: "requires" },
  statuses: {
    idea: "Idea",
    considered: "Considered",
    planned: "Planned",
    approved: "Approved",
    finished: "Finished",
    bugged: "Bugged",
    "needs-testing": "Needs testing",
    "needs-discussion": "Needs discussion",
    "on-hold": "On hold",
  },
  tags: "Tags",
  group: "Group",
  unnamed: "Unnamed",
};

const court = createGroup("Court", "#1f6fe0", { x: 100, y: 100 }, { width: 400, height: 300 });
const king = {
  ...createNode("character", 'King "Karl" #1', { x: 30, y: 60 }),
  group: court.id,
  stage: "planned" as const,
  flags: ["bugged"] as const,
  description: "Rules the *land*.\n\n# Past\n\n```\n# no heading\n```",
  tags: ["noble", "old"],
  properties: { Age: "60", Empty: "" },
};
const town = createNode("location", "Town", { x: 700, y: 100 });
const smith = { ...createNode("character", "Smith_1", { x: 0, y: 0 }), diagram: town.id };
const sword = createNode("item", "", { x: 700.4, y: 400 });
const project: Project = {
  ...createProject("World"),
  groups: [court],
  nodes: [king, town, smith, sword],
  connections: [
    { ...createConnection("related", king.id, smith.id), label: "knows" },
    createConnection("requires", king.id, sword.id),
  ],
};

const read = (name: string, content: string) => {
  const result = importProject(name, strToU8(content));
  // What was imported can be saved and opened again.
  expect(parseProject(serializeProject(result.project))).toEqual(result.project);
  return result;
};
const names = ({ nodes }: Project) => nodes.map(({ name }) => name);
const links = ({ nodes, connections }: Project) =>
  connections.map(({ from, to, label }) => {
    const [first, second] = [from, to].map((id) => nodes.find((node) => node.id === id)!.name);
    return `${first} -${label}-> ${second}`;
  });
const groupNames = ({ nodes, groups }: Project) =>
  Object.fromEntries(nodes.map(({ name, group }) => [name, groups.find(({ id }) => id === group)?.name]));

function expectNoOverlap(imported: Project) {
  const boxes = imported.nodes.map((node) => ({ diagram: node.diagram, ...absolutePosition(imported, node) }));
  for (const [index, a] of boxes.entries()) {
    for (const b of boxes.slice(index + 1)) {
      if (a.diagram === b.diagram) expect(Math.abs(a.x - b.x) >= 230 || Math.abs(a.y - b.y) >= 90).toBe(true);
    }
  }
}

describe("Markdown", () => {
  it("contains the whole project", () => {
    expect(exportMarkdown(project, "World", texts)).toBe(`# World

## King "Karl" #1

*Character · Bugged · Planned · Group: Court*

Rules the *land*.

**Past**

\`\`\`
# no heading
\`\`\`

- **Age:** 60
- **Tags:** noble, old

- is related to: **Smith\\_1** (knows)
- requires: **Unnamed**

## Town

*Location*

### Smith\\_1

*Character*

## Unnamed

*Item*
`);
  });

  it("can be imported again with its structure", () => {
    const { project: imported } = read("export.md", exportMarkdown(project, "World", texts));
    expect(imported.name).toBe("World");
    expect(names(imported)).toEqual(['King "Karl" #1', "Town", "Smith_1", "Unnamed"]);
    expect(imported.nodes[2]!.diagram).toBe(imported.nodes[1]!.id);
    expectNoOverlap(imported);
  });

  it("turns headings into nodes and keeps all text", () => {
    const { project: imported } = read("Notes.md", "---\ntags: x\n---\nIntro\r\n\r\n## A\n\nText\n#### B ##\nMore\n## C\n#no heading");
    expect(imported.name).toBe("Notes");
    expect(imported.nodes.map(({ name, description }) => [name, description])).toEqual([
      ["Notes", "Intro"],
      ["A", "Text"],
      ["B", "More"],
      ["C", "#no heading"],
    ]);
    expect(imported.nodes.map(({ diagram }) => diagram)).toEqual([null, null, imported.nodes[1]!.id, null]);
  });

  it("keeps the text below the title", () => {
    const { project: imported } = read("a.md", "# Title\nWelcome\n## One\n## Two");
    expect(imported.name).toBe("Title");
    expect(names(imported)).toEqual(["Title", "One", "Two"]);
    expect(imported.nodes.every(({ diagram }) => diagram === null)).toBe(true);
  });

  it("can have several main headings or none", () => {
    expect(names(read("a.md", "# One\n# Two").project)).toEqual(["One", "Two"]);
    expect(names(read("a.md", "# One").project)).toEqual(["One"]);
    expect(names(read("a.md", "Only text").project)).toEqual(["a"]);
    expect(names(read("a.md", "").project)).toEqual([]);
  });
});

describe("Mermaid", () => {
  it("contains one diagram", () => {
    expect(exportMermaid(project, null, texts)).toBe(`flowchart LR
  subgraph g1["Court"]
    n1["King #34;Karl#34; #35;1"]
  end
  n2["Town"]
  n3["Unnamed"]
  n1 -->|"knows"| n2
  n1 -->|"requires"| n3
`);
    expect(exportMermaid(project, town.id, texts)).toBe('flowchart LR\n  n1["Smith_1"]\n');
  });

  it("can be imported again", () => {
    const { project: imported, skipped } = read("World.mmd", exportMermaid(project, null, texts));
    expect(names(imported)).toEqual(['King "Karl" #1', "Town", "Unnamed"]);
    expect(links(imported)).toEqual(['King "Karl" #1 -knows-> Town', 'King "Karl" #1 -requires-> Unnamed']);
    expect(groupNames(imported)['King "Karl" #1']).toBe("Court");
    expect(skipped).toBe(0);
  });

  it("understands the usual ways to write flowcharts", () => {
    const { project: imported, skipped } = read(
      "a.mmd",
      `---
title: Quest
---
%%{init: {"theme": "dark"}}%%
graph TD; A[Start] --> B(Middle); B -->|yes| C{Choice?}
  %% comment
  C -- "no; never" --> D((End))
  C-.maybe.->D & E
  my-node ==> E([Pill])
  E --- F[(Store)] --o G[/Slanted/]
  G ~~~ A
  H@{ shape: rect, label: "New way" } --> I:::special
  J["Line<br/>break (1) [2]"]
  classDef special fill:#f00
  class A,B special
  linkStyle 0 stroke:red`,
    );
    expect(skipped).toBe(0);
    expect(links(imported)).toEqual([
      "Start --> Middle",
      "Middle -yes-> Choice?",
      "Choice? -no; never-> End",
      "Choice? -maybe-> End",
      "Choice? -maybe-> Pill",
      "my-node --> Pill",
      "Pill --> Store",
      "Store --> Slanted",
      "New way --> I",
    ]);
    expect(names(imported)).toContain("Line break (1) [2]");
    expectNoOverlap(imported);
  });

  it("puts nodes into the innermost group", () => {
    const { project: imported, skipped } = read(
      "a.mmd",
      `flowchart LR
subgraph world [The world]
  subgraph north["The North"]
    A --> B
  end
  C
end
subgraph Empty
end
B --> C
D --> north
??? broken`,
    );
    expect(groupNames(imported)).toEqual({ A: "The North", B: "The North", C: "The world", D: undefined });
    expect(imported.groups).toHaveLength(2);
    // The connection to a group and the last line
    expect(skipped).toBe(2);
    expectNoOverlap(imported);
  });

  it("does not hide long connections behind nodes", () => {
    const { project: imported } = read("a.mmd", "graph LR\nA --> B --> C\nA --> C");
    const [a, b, c] = imported.nodes.map(({ position }) => position);
    expect(a!.y === b!.y && b!.y === c!.y).toBe(false);
    expect(read("a.mmd", 'graph LR\nA["#1; #35;"]').project.nodes[0]!.name).toBe("#1; #");
  });

  it("copes with circles and long chains", () => {
    const chain = Array.from({ length: 3000 }, (_, index) => `a${index} --> a${(index + 1) % 3000}`).join("\n");
    const { project: imported } = read("a.mmd", `graph LR\n${chain}`);
    expect(imported.nodes).toHaveLength(3000);
    expect(new Set(imported.nodes.map(({ position }) => position.x)).size).toBe(3000);
  });

  it("rejects other diagrams", () => {
    expect(() => read("a.mmd", "sequenceDiagram\nA->>B: Hi")).toThrow("flowcharts");
    expect(() => read("a.mmd", "")).toThrow(ProjectFormatError);
  });
});

describe("JSON Canvas", () => {
  const size = { width: 140, height: 52 };

  it("contains one diagram", () => {
    const canvas = JSON.parse(exportJsonCanvas(project, null, () => size, texts));
    expect(canvas.nodes.map(({ type, x, y }: { type: string; x: number; y: number }) => [type, x, y])).toEqual([
      ["group", 100, 100],
      ["text", 130, 160],
      ["text", 700, 100],
      ["text", 700, 400],
    ]);
    expect(canvas.nodes[0]).toMatchObject({ label: "Court", color: "#1f6fe0", width: 400, height: 300 });
    expect(canvas.nodes[2].text).toBe("# Town\n\n*Location*");
    expect(canvas.edges[0]).toMatchObject({ fromNode: king.id, toNode: town.id, label: "knows" });
  });

  it("can be imported again", () => {
    const { project: imported, skipped } = read("World.canvas", exportJsonCanvas(project, null, () => size, texts));
    expect(skipped).toBe(0);
    expect(imported.name).toBe("World");
    expect(names(imported)).toEqual(['King "Karl" #1', "Town", "Unnamed"]);
    expect(imported.nodes.map((node) => absolutePosition(imported, node))).toEqual([
      { x: 130, y: 160 },
      { x: 700, y: 100 },
      { x: 700, y: 400 },
    ]);
    expect(groupNames(imported)['King "Karl" #1']).toBe("Court");
    expect(links(imported)[0]).toBe('King "Karl" #1 -knows-> Town');
  });

  it("supports files, links and groups inside of each other", () => {
    const box = (x: number, width: number) => ({ x, y: 0, width, height: width });
    const { project: imported, skipped } = read(
      "a.canvas",
      JSON.stringify({
        nodes: [
          { id: "in", type: "group", label: "Inner", color: "4", ...box(10, 200) },
          { id: "out", type: "group", ...box(0, 900) },
          { id: "a", type: "file", file: "World/Town.md", ...box(20, 50) },
          { id: "b", type: "link", url: "https://example.org", ...box(500, 50) },
          { id: "c", type: "text", text: `${"long ".repeat(30)}\nend`, ...box(2000, 50) },
          { id: "d", type: "future", ...box(0, 10) },
          { id: "e", type: "text", text: "No place" },
        ],
        edges: [
          { id: "1", fromNode: "a", toNode: "b" },
          { id: "2", fromNode: "a", toNode: "in" },
        ],
      }),
    );
    expect(groupNames(imported)).toMatchObject({ "Town.md": "Inner", "example.org": "" });
    expect(imported.groups.map(({ color }) => color)).toEqual(["#6b7280", "#2e8b57"]);
    expect(imported.nodes[2]!.name.length).toBeLessThan(90);
    expect(imported.nodes[2]!.description).toContain("end");
    // An unknown kind, a node without a place and a connection to a group
    expect(skipped).toBe(3);
  });

  it("can be empty, but not something else", () => {
    expect(read("a.canvas", "{}").project.nodes).toEqual([]);
    for (const content of ["", "[]", '{"nodes": 1}', '{"nodes": [1]}']) {
      expect(() => read("a.canvas", content)).toThrow(ProjectFormatError);
    }
  });
});

it("rejects unknown files", () => {
  expect(() => read("a.docx", "")).toThrow("Unknown kind of file");
  expect(() => read("canvas", "")).toThrow("Unknown kind of file");
});
