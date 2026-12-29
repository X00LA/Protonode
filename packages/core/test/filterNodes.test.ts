import { describe, expect, it } from "vitest";
import { createNode, EMPTY_FILTER, isFilterEmpty, matchesFilter, type NodeFilter } from "../src/index.ts";

const position = { x: 0, y: 0 };
const nodes = [
  { ...createNode("character", "Mira", position), stage: "approved", flags: ["bugged"], tags: ["hero"], properties: { Home: "Übersee" } },
  { ...createNode("character", "Tom", position), stage: "idea", tags: ["villain"], properties: { Home: "" } },
  { ...createNode("item", "Key", position), stage: "approved", tags: ["hero", "small"] },
  createNode("level", "Cave", position),
] as const;

const find = (filter: Partial<NodeFilter>) =>
  nodes.filter((node) => matchesFilter(node, { ...EMPTY_FILTER, ...filter })).map(({ name }) => name);

describe("filter for nodes", () => {
  it.each<[string, Partial<NodeFilter>, string[]]>([
    ["all nodes without a filter", {}, ["Mira", "Tom", "Key", "Cave"]],
    ["one type", { types: ["item"] }, ["Key"]],
    ["several types", { types: ["item", "level"] }, ["Key", "Cave"]],
    ["stages", { stages: ["approved"] }, ["Mira", "Key"]],
    ["flags", { flags: ["bugged", "on-hold"] }, ["Mira"]],
    ["stage and flag together", { stages: ["idea"], flags: ["bugged"] }, []],
    ["any of the tags", { tags: ["small", "villain"] }, ["Tom", "Key"]],
    ["type and tag together", { types: ["character"], tags: ["hero"] }, ["Mira"]],
    ["existing properties", { property: { name: "Home", value: "" } }, ["Mira", "Tom"]],
    ["part of a value, in any case", { property: { name: "Home", value: " über " } }, ["Mira"]],
    ["only own properties", { property: { name: "toString", value: "" } }, []],
  ])("finds %s", (_case, filter, expected) => {
    expect(find(filter)).toEqual(expected);
  });

  it("knows whether it is empty", () => {
    expect(isFilterEmpty(EMPTY_FILTER)).toBe(true);
    expect(isFilterEmpty({ ...EMPTY_FILTER, tags: ["hero"] })).toBe(false);
    expect(isFilterEmpty({ ...EMPTY_FILTER, property: { name: "Home", value: "" } })).toBe(false);
  });
});
