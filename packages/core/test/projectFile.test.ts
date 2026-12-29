import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  createConnection,
  createConnectionType,
  createGroup,
  createImageName,
  createNode,
  createNodeType,
  createProject,
  parseProject,
  ProjectFormatError,
  serializeProject,
  type Project,
} from "../src/index.ts";

const hero = {
  ...createNode("character", "Hero", { x: 1.5, y: -20 }),
  description: "**Brave** knight\nfrom the north",
  stage: "approved" as const,
  flags: ["bugged", "on-hold"] as const,
  tags: ["main"],
  properties: { age: "32" },
  images: [createImageName("image/png"), createImageName("image/jpeg")],
};
const castle = createNode("location", "Schloss Übersee", { x: 300, y: 0 });
const north = { ...createGroup("North", "#2f9e8f", { x: -40, y: 260 }, { width: 400, height: 200 }), isCollapsed: true };
const quest = {
  ...createNodeType("#1f6fe0"),
  name: "Quest",
  fields: [
    { name: "Giver", kind: "text" },
    { name: "Reward", kind: "number" },
    { name: "Difficulty", kind: "choice", options: ["easy", "hard"] },
  ] as const,
};
const rivals = { ...createConnectionType("#d92020"), name: "rivals" };
const search = { ...createNode(quest.id, "Search", { x: 40, y: 40 }), group: north.id };
const project: Project = {
  ...createProject("Test"),
  nodeTypes: [quest],
  connectionTypes: [rivals],
  groups: [north],
  nodes: [hero, castle, search],
  connections: [createConnection("located-in", hero.id, castle.id), createConnection(rivals.id, hero.id, search.id)],
};
/** Without anything that older versions did not have */
const simple: Project = {
  ...project,
  nodeTypes: [],
  connectionTypes: [],
  groups: [],
  nodes: [hero, castle],
  connections: project.connections.slice(0, 1),
};

function change(edit: (data: any) => void, from = project): string {
  const data = JSON.parse(serializeProject(from));
  edit(data);
  return JSON.stringify(data);
}

describe("project file", () => {
  it("keeps all data when saved and loaded", () => {
    expect(parseProject(serializeProject(project))).toEqual(project);
  });

  it("reads projects without groups, which builds between 0.2.0 and 0.3.0 have saved", () => {
    const old = change((data) => {
      delete data.groups;
      for (const node of data.nodes) delete node.group;
    }, simple);
    expect(parseProject(old)).toEqual(simple);
  });

  it.each<[string, (data: any) => void]>([
    ["a missing group", (data) => (data.nodes[0].group = "missing")],
    ["the ID of a node for a group", (data) => (data.groups[0].id = data.nodes[0].id)],
    ["a group without a size", (data) => delete data.groups[0].size],
    ["a wrong color", (data) => (data.groups[0].color = "red")],
  ])("rejects groups with %s", (_, edit) => {
    expect(() => parseProject(change(edit))).toThrow(ProjectFormatError);
  });

  it("converts projects of version 1", () => {
    const old = change((data) => {
      data.formatVersion = 1;
      for (const node of data.nodes) {
        delete node.images;
        delete node.stage;
        delete node.flags;
      }
      delete data.nodeTypes;
      delete data.connectionTypes;
    }, simple);
    const nodes = simple.nodes.map((node) => ({ ...node, stage: null, flags: [], images: [] }));
    expect(parseProject(old)).toEqual({ ...simple, nodes });
  });

  it("converts projects of version 2", () => {
    const old = change((data) => {
      data.formatVersion = 2;
      delete data.nodeTypes;
      delete data.connectionTypes;
    }, simple);
    expect(parseProject(old)).toEqual(simple);
  });

  it("opens projects without a status, and puts flags in order", () => {
    const file = change((data) => {
      data.nodes[0].flags = ["on-hold", "bugged", "on-hold"];
      delete data.nodes[1].stage;
      delete data.nodes[1].flags;
    });
    expect(parseProject(file)).toEqual(project);
  });

  it("reads fields that are only names as text fields", () => {
    const file = change((data) => (data.nodeTypes[0].fields = ["Giver", "Giver"]));
    expect(parseProject(file).nodeTypes[0]?.fields).toEqual([{ name: "Giver", kind: "text" }]);
  });

  it("matches the example in the documentation", () => {
    const text = readFileSync(new URL("../../../docs/FILE_FORMAT.md", import.meta.url), "utf8");
    const example = /```json\r?\n(.*?)```/s.exec(text)?.[1] ?? "";
    expect(JSON.parse(serializeProject(parseProject(example)))).toEqual(JSON.parse(example));
  });

  it.each([
    ["broken JSON", "{"],
    ["a list instead of a project", "[]"],
    ["a newer format version", change((data) => (data.formatVersion = 4))],
    ["an unknown node type", change((data) => (data.nodes[0].type = "spaceship"))],
    ["an unknown connection type", change((data) => (data.connections[0].type = quest.id))],
    ["a type with an invalid color", change((data) => (data.nodeTypes[0].color = "red;background:url(x)"))],
    ["an unknown kind of field", change((data) => (data.nodeTypes[0].fields[0].kind = "date"))],
    ["a choice without options", change((data) => delete data.nodeTypes[0].fields[2].options)],
    ["a type that replaces a built-in one", change((data) => (data.nodeTypes[0].id = "level"))],
    ["an unknown stage", change((data) => (data.nodes[0].stage = "bugged"))],
    ["an unknown flag", change((data) => (data.nodes[0].flags = ["idea"]))],
    ["an image outside of the project", change((data) => (data.nodes[0].images = ["../secret.png"]))],
    ["a missing position", change((data) => delete data.nodes[0].position)],
    ["duplicate IDs", change((data) => (data.nodes[1].id = data.nodes[0].id))],
    ["a connection to a missing node", change((data) => (data.connections[0].to = "missing"))],
  ])("rejects %s", (_case, content) => {
    expect(() => parseProject(content)).toThrow(ProjectFormatError);
  });
});
