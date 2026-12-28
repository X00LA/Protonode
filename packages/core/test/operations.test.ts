import { describe, expect, it } from "vitest";
import {
  applyOperation,
  applyStep,
  createConnection,
  createHistory,
  createImageName,
  createNode,
  createProject,
  imagesInHistory,
  OperationError,
  redo,
  removalOperations,
  undo,
  type History,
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

  it("changes a connection and restores it", () => {
    const changed = applyStep(createHistory(project), [
      { kind: "updateConnection", id: heroKey.id, changes: { type: "unlocks", label: "opens" } },
    ]);
    expect(changed.project.connections).toEqual([{ ...heroKey, type: "unlocks", label: "opens" }, keyDoor]);
    expect(undo(changed).project).toEqual(project);
  });

  it("drops redo steps after a new change", () => {
    const rename = (name: string) => [{ kind: "updateNode", id: hero.id, changes: { name } } as const];
    const undone = undo(applyStep(createHistory(project), rename("A")));
    const changed = applyStep(undone, rename("B"));
    expect(redo(changed)).toBe(changed);
  });

  it("undoes typing in one field as a single step", () => {
    const type = (history: History, name: string, editKey: string) =>
      applyStep(history, [{ kind: "updateNode", id: hero.id, changes: { name } }], editKey);
    let history = type(createHistory(project), "A", "first");
    history = type(history, "Ab", "first");
    history = type(history, "Abc", "second");

    const once = undo(history);
    expect(once.project.nodes[0]?.name).toBe("Ab");
    const twice = undo(once);
    expect(twice.project.nodes[0]?.name).toBe("Hero");
    expect(twice.undoSteps).toEqual([]);
    expect(redo(redo(twice)).project.nodes[0]?.name).toBe("Abc");

    // After undo, typing in the same field starts a new step.
    expect(undo(type(once, "Abx", "first")).project.nodes[0]?.name).toBe("Ab");
  });

  it("returns to the same revision only when the project is the same again", () => {
    const rename = (name: string) => [{ kind: "updateNode", id: hero.id, changes: { name } } as const];
    const start = createHistory(project);
    const saved = applyStep(start, rename("A"));
    const changed = applyStep(saved, rename("B"));
    expect(undo(changed).revision).toBe(saved.revision);
    expect(redo(undo(changed)).revision).toBe(changed.revision);
    expect(applyStep(undo(changed), rename("C")).revision).not.toBe(changed.revision);
  });

  it("knows the images that undo and redo can bring back", () => {
    const [first, second, third] = [1, 2, 3].map(() => createImageName("image/png")) as [string, string, string];
    const setImages = (images: string[]) => [{ kind: "updateNode", id: hero.id, changes: { images } } as const];
    let history = applyStep(createHistory(project), setImages([first, second]));
    history = applyStep(history, setImages([second]));
    expect(new Set(imagesInHistory(history))).toEqual(new Set([first, second]));

    history = applyStep(history, removalOperations(history.project, [hero.id]));
    expect(new Set(imagesInHistory(history))).toEqual(new Set([first, second]));

    history = undo(applyStep(undo(history), setImages([third])));
    expect(new Set(imagesInHistory(history))).toEqual(new Set([first, second, third]));
    expect(imagesInHistory(createHistory(history.project))).toEqual([second]);
  });

  it("does nothing when there is nothing to undo or redo", () => {
    const history = createHistory(project);
    expect(undo(history)).toBe(history);
    expect(redo(history)).toBe(history);
  });
});
