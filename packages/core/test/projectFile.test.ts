import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  createConnection,
  createImageName,
  createNode,
  createProject,
  parseProject,
  ProjectFormatError,
  serializeProject,
  type Project,
} from "../src/index.ts";

const hero = {
  ...createNode("character", "Hero", { x: 1.5, y: -20 }),
  description: "**Brave** knight\nfrom the north",
  tags: ["main"],
  properties: { age: "32" },
  images: [createImageName("image/png"), createImageName("image/jpeg")],
};
const castle = createNode("location", "Schloss Übersee", { x: 300, y: 0 });
const project: Project = {
  ...createProject("Test"),
  nodes: [hero, castle],
  connections: [createConnection("located-in", hero.id, castle.id)],
};

function change(edit: (data: any) => void): string {
  const data = JSON.parse(serializeProject(project));
  edit(data);
  return JSON.stringify(data);
}

describe("project file", () => {
  it("keeps all data when saved and loaded", () => {
    expect(parseProject(serializeProject(project))).toEqual(project);
  });

  it("converts projects of version 1", () => {
    const old = change((data) => {
      data.formatVersion = 1;
      for (const node of data.nodes) delete node.images;
    });
    const nodes = project.nodes.map((node) => ({ ...node, images: [] }));
    expect(parseProject(old)).toEqual({ ...project, nodes });
  });

  it("matches the example in the documentation", () => {
    const text = readFileSync(new URL("../../../docs/FILE_FORMAT.md", import.meta.url), "utf8");
    const example = /```json\r?\n(.*?)```/s.exec(text)?.[1] ?? "";
    expect(JSON.parse(serializeProject(parseProject(example)))).toEqual(JSON.parse(example));
  });

  it.each([
    ["broken JSON", "{"],
    ["a list instead of a project", "[]"],
    ["a newer format version", change((data) => (data.formatVersion = 3))],
    ["an unknown node type", change((data) => (data.nodes[0].type = "spaceship"))],
    ["an image outside of the project", change((data) => (data.nodes[0].images = ["../secret.png"]))],
    ["a missing position", change((data) => delete data.nodes[0].position)],
    ["duplicate IDs", change((data) => (data.nodes[1].id = data.nodes[0].id))],
    ["a connection to a missing node", change((data) => (data.connections[0].to = "missing"))],
  ])("rejects %s", (_case, content) => {
    expect(() => parseProject(content)).toThrow(ProjectFormatError);
  });
});
