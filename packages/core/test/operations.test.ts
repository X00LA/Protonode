import { describe, expect, it } from "vitest";
import {
  applyOperation,
  applyStep,
  createConnection,
  createHistory,
  createNode,
  createProject,
  OperationError,
  redo,
  removalOperations,
  undo,
  type Project,
} from "../src/index.ts";

const hero = createNode("character", "Hero", { x: 0, y: 0 });
const key = createNode("item", "Key", { x: 100, y: 0 });
const door = createNode("mechanic", "Door", { x: 200, y: 0 });
const heroKey = createConnection("requires", hero.id, key.id);
const keyDoor = createConnection("unlocks", key.id, door.id);
const project: Project = {
  ...createProject("Test"),
  nodes: [hero, key, door],
  connections: [heroKey, keyDoor],
};

describe("operations", () => {
  it("leave the original project unchanged", () => {
    const before = structuredClone(project);
    applyOperation(project, { kind: "updateNode", id: hero.id, changes: { name: "Villain" } });
    expect(project).toEqual(before);
  });

  it("reject changes that would break the project", () => {
    expect(() => applyOperation(project, { kind: "addNode", node: hero })).toThrow(OperationError);
    expect(() => applyOperation(project, { kind: "removeNode", id: key.id })).toThrow(OperationError);
    expect(() => applyOperation(project, { kind: "removeConnection", id: "missing" })).toThrow(OperationError);
    expect(() =>
      applyOperation(project, {
        kind: "addConnection",
        connection: createConnection("related", hero.id, "missing"),
      }),
    ).toThrow(OperationError);
  });

  it("remove a node together with its connections", () => {
    const { project: result } = applyStep(createHistory(project), removalOperations(project, [key.id]));
    expect(result.nodes).toEqual([hero, door]);
    expect(result.connections).toEqual([]);
  });
});

describe("history", () => {
  it("undoes and redoes a step as a whole", () => {
    const step = [
      { kind: "updateNode", id: hero.id, changes: { name: "Villain", position: { x: 5, y: 5 } } } as const,
      ...removalOperations(project, [door.id]),
    ];
    const changed = applyStep(createHistory(project), step);
    const undone = undo(changed);
    expect(undone.project.nodes).toEqual(project.nodes);
    expect(undone.project.connections).toEqual(project.connections);
    expect(redo(undone).project).toEqual(changed.project);
  });

  it("drops redo steps after a new change", () => {
    const rename = (name: string) => [{ kind: "updateNode", id: hero.id, changes: { name } } as const];
    const undone = undo(applyStep(createHistory(project), rename("A")));
    const changed = applyStep(undone, rename("B"));
    expect(redo(changed)).toBe(changed);
  });

  it("does nothing when there is nothing to undo or redo", () => {
    const history = createHistory(project);
    expect(undo(history)).toBe(history);
    expect(redo(history)).toBe(history);
  });
});
