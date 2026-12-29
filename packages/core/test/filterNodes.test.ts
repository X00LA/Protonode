import { describe, expect, it } from "vitest";
import { createNode, EMPTY_FILTER, isFilterEmpty, matchesFilter, type NodeFilter } from "../src/index.ts";

const position = { x: 0, y: 0 };
const nodes = [
  { ...createNode("character", "Mira", position), stage: "approved", flags: ["bugged"], tags: ["hero"], properties: { Home: "Übersee", Strength: "12", Mood: "good" } },
  { ...createNode("character", "Tom", position), stage: "idea", tags: ["villain"], properties: { Home: "", Strength: "1.5", Mood: "very good" } },
  { ...createNode("item", "Key", position), stage: "approved", tags: ["hero", "small"], properties: { Strength: "much" } },
  createNode("level", "Cave", position),
] as const;

const contains = (text: string) => ({ kind: "text", contains: text }) as const;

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
    ["existing properties", { property: { name: "Home", condition: contains("") } }, ["Mira", "Tom"]],
    ["part of a value, in any case", { property: { name: "Home", condition: contains(" über ") } }, ["Mira"]],
    ["only own properties", { property: { name: "toString", condition: contains("") } }, []],
    ["numbers from", { property: { name: "Strength", condition: { kind: "number", from: 2, to: null } } }, ["Mira"]],
    ["numbers up to", { property: { name: "Strength", condition: { kind: "number", from: null, to: 1.5 } } }, ["Tom"]],
    ["any number", { property: { name: "Strength", condition: { kind: "number", from: null, to: null } } }, ["Mira", "Tom", "Key"]],
    ["exact choices", { property: { name: "Mood", condition: { kind: "choice", options: ["good", "bad"] } } }, ["Mira"]],
    ["any choice", { property: { name: "Mood", condition: { kind: "choice", options: [] } } }, ["Mira", "Tom"]],
  ])("finds %s", (_case, filter, expected) => {
    expect(find(filter)).toEqual(expected);
  });

  it("knows whether it is empty", () => {
    expect(isFilterEmpty(EMPTY_FILTER)).toBe(true);
    expect(isFilterEmpty({ ...EMPTY_FILTER, tags: ["hero"] })).toBe(false);
    expect(isFilterEmpty({ ...EMPTY_FILTER, property: { name: "Home", condition: contains("") } })).toBe(false);
  });
});
