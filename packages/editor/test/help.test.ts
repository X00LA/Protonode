import { applyOperation, createConnection, createNode, type Operation } from "@protonode/core";
import { MESSAGES } from "@protonode/i18n";
import { describe, expect, it } from "vitest";
import { splitHelpText } from "../src/help/splitHelpText.ts";
import { TOUR_STEPS, type TourSituation } from "../src/help/tourSteps.ts";
import { createSampleProject } from "../src/templates/sampleProject.ts";

describe("splitHelpText", () => {
  it("finds labels and keys", () => {
    expect(splitHelpText("Press [Ctrl+S] or {toolbar.save}.")).toEqual([
      { kind: "text", text: "Press " },
      { kind: "keys", keys: "Ctrl+S" },
      { kind: "text", text: " or " },
      { kind: "label", path: "toolbar.save" },
      { kind: "text", text: "." },
    ]);
  });
});

describe("steps of the introduction", () => {
  const project = createSampleProject(MESSAGES.en.templateTexts);
  const start: TourSituation = { project, diagram: null, selectedIds: [] };
  const [first, second] = project.nodes;
  const after = (operation: Operation): TourSituation => ({
    ...start,
    project: applyOperation(project, operation),
  });
  const isDone = (id: string, now: TourSituation, from = start) =>
    TOUR_STEPS.find((step) => step.id === id)?.isDone(from, now);

  const node = createNode("item", "Lamp", { x: 0, y: 0 });
  const inside: TourSituation = { ...start, diagram: first!.id };

  it.each([
    ["select", { ...start, selectedIds: [first!.id] }],
    ["add", after({ kind: "addNode", node })],
    ["rename", after({ kind: "updateNode", id: first!.id, changes: { name: "Anna" } })],
    ["connect", after({ kind: "addConnection", connection: createConnection("related", second!.id, first!.id) })],
    ["status", after({ kind: "updateNode", id: first!.id, changes: { stage: "planned" } })],
    ["open", inside],
  ])("%s is done after the right action, and not before", (id, now) => {
    expect(isDone(id, start)).toBe(false);
    expect(isDone(id, now)).toBe(true);
  });

  it("back is done in the main diagram", () => {
    expect(isDone("back", inside, inside)).toBe(false);
    expect(isDone("back", start, inside)).toBe(true);
  });

  it("selecting a connection or a group is not enough", () => {
    const [group] = project.groups;
    const [connection] = project.connections;
    expect(isDone("select", { ...start, selectedIds: [group!.id, connection!.id] })).toBe(false);
  });

  it("a new node does not count as renamed", () => {
    expect(isDone("rename", after({ kind: "addNode", node }))).toBe(false);
  });
});
