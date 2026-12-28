import { expect, it } from "vitest";
import { createConnection, createNode, createProject, searchProject, type Project, type TypeNames } from "../src/index.ts";

const position = { x: 0, y: 0 };
const castle = { ...createNode("location", "Schloss Übersee", position), description: "Home of Mira" };
const mira = { ...createNode("character", "Mira", position), tags: ["hero"], properties: { Age: "32" } };
const key = createNode("item", "Rusty key", position);
const opens = { ...createConnection("unlocks", key.id, castle.id), label: "opens the gate" };
const project: Project = { ...createProject("Test"), nodes: [castle, mira, key], connections: [opens] };

const typeNames: TypeNames = {
  nodeTypes: {
    generic: "Knoten",
    character: "Charakter",
    location: "Ort",
    item: "Gegenstand",
    mechanic: "Mechanik",
    level: "Level",
    story: "Story-Element",
  },
  connectionTypes: {
    related: "hängt zusammen mit",
    requires: "benötigt",
    unlocks: "schaltet frei",
    "located-in": "befindet sich in",
  },
};

const search = (query: string) =>
  searchProject(project, query, typeNames).map((result) =>
    result.kind === "node" ? result.node.name : result.connection.label,
  );

it.each([
  ["name matches before other matches", "mira", ["Mira", "Schloss Übersee"]],
  ["upper and lower case, also with umlauts", "ÜBERSEE", ["Schloss Übersee"]],
  ["tags", "hero", ["Mira"]],
  ["property names and values", "age 32", ["Mira"]],
  ["type names", "gegenstand", ["Rusty key"]],
  ["connections by label", "gate", ["opens the gate"]],
  ["connections by type", "schaltet", ["opens the gate"]],
  ["all words, in any order", "key rusty", ["Rusty key"]],
  ["nothing if one word is missing", "rusty sword", []],
  ["nothing for an empty query", "  ", []],
])("finds %s", (_case, query, expected) => {
  expect(search(query)).toEqual(expected);
});
