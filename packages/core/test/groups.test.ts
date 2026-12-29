import { describe, expect, it } from "vitest";
import {
  absolutePosition,
  applyOperation,
  applyStep,
  createConnection,
  createGroup,
  createHistory,
  createNode,
  createProject,
  frameOperations,
  groupNodesOperations,
  moveOperations,
  newGroupOperations,
  OperationError,
  placeOnCanvas,
  removalOperations,
  searchProject,
  undo,
  type Operation,
  type Project,
} from "../src/index.ts";

const SIZE = { width: 100, height: 40 };
const sizeOf = () => SIZE;

const town = createGroup("Town", "#2f9e8f", { x: 100, y: 100 }, { width: 300, height: 200 });
const smith = { ...createNode("character", "Smith", { x: 20, y: 60 }), group: town.id };
const mayor = { ...createNode("character", "Mayor", { x: 180, y: 60 }), group: town.id };
const hermit = createNode("character", "Hermit", { x: 600, y: 100 });
const project: Project = {
  ...createProject("Test"),
  groups: [town],
  nodes: [smith, mayor, hermit],
  connections: [createConnection("related", smith.id, hermit.id)],
};

/** Applies the operations as one step, checks that they can be undone, and returns the new project. */
function run(operations: readonly Operation[], start = project): Project {
  const history = applyStep(createHistory(start), operations);
  const { project: undone } = undo(history);
  const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);
  expect(undone.nodes.toSorted(byId)).toEqual(start.nodes.toSorted(byId));
  expect(undone.groups.toSorted(byId)).toEqual(start.groups.toSorted(byId));
  return history.project;
}

const move = (id: string, x: number, y: number, start = project) =>
  run(moveOperations(start, new Map([[id, { x, y }]]), sizeOf), start);

const find = (from: Project, { id }: { id: string }) => from.nodes.find((node) => node.id === id)!;

/** Where the node is on the canvas, and in which group */
const placeOf = (from: Project, node: { id: string }) => {
  const found = find(from, node);
  return { ...absolutePosition(from, found), group: found.group };
};

describe("moving", () => {
  it("lets a node join the group that it is dropped on, without a jump", () => {
    const result = move(hermit.id, 250, 200);
    expect(find(result, hermit)).toMatchObject({ group: town.id, position: { x: 150, y: 100 } });
    expect(placeOf(result, hermit)).toEqual({ x: 250, y: 200, group: town.id });
  });

  it("lets a node leave its group", () => {
    // Relative to the group
    expect(placeOf(move(smith.id, 400, 0), smith)).toEqual({ x: 500, y: 100, group: null });
  });

  it("keeps a node in its group as long as its center is inside", () => {
    expect(placeOf(move(smith.id, 240, 60), smith)).toEqual({ x: 340, y: 160, group: town.id });
    expect(placeOf(move(smith.id, 260, 60), smith).group).toBeNull();
  });

  it("moves the nodes of a group with one operation", () => {
    const operations = moveOperations(project, new Map([[town.id, { x: 0, y: 500 }]]), sizeOf);
    expect(operations).toHaveLength(1);
    expect(placeOf(run(operations), smith)).toEqual({ x: 20, y: 560, group: town.id });
  });

  it("lets nodes join a group that is moved over them", () => {
    const result = move(town.id, 500, 50);
    expect(placeOf(result, hermit)).toEqual({ x: 600, y: 100, group: town.id });
    expect(placeOf(result, smith)).toEqual({ x: 520, y: 110, group: town.id });
  });

  it("does nothing if nothing has moved", () => {
    expect(moveOperations(project, new Map([[town.id, town.position], [smith.id, smith.position]]), sizeOf)).toEqual([]);
  });

  it("ignores the frames of collapsed groups", () => {
    const collapsed = { ...project, groups: [{ ...town, isCollapsed: true }] };
    expect(placeOf(move(hermit.id, 250, 200, collapsed), hermit).group).toBeNull();
  });
});

describe("overlapping groups", () => {
  const market = createGroup("Market", "#d6457a", { x: 200, y: 100 }, { width: 300, height: 200 });
  const both = { ...project, groups: [town, market] };

  it("use the one on top, but nodes stay in their group", () => {
    expect(placeOnCanvas(both, { x: 250, y: 200 }, SIZE).group).toBe(market.id);
    expect(placeOnCanvas(both, { x: 250, y: 200 }, SIZE, town.id).group).toBe(town.id);
  });
});

describe("changing the frame", () => {
  it("leaves the nodes where they are, also when the top left corner moves", () => {
    const result = run(
      frameOperations(project, town.id, { position: { x: 60, y: 80 }, size: { width: 340, height: 220 } }, sizeOf),
    );
    expect(placeOf(result, smith)).toEqual(placeOf(project, smith));
    expect(placeOf(result, mayor)).toEqual(placeOf(project, mayor));
  });

  it("lets nodes join and leave", () => {
    const larger = run(frameOperations(project, town.id, { size: { width: 700, height: 200 } }, sizeOf));
    expect(placeOf(larger, hermit)).toEqual({ x: 600, y: 100, group: town.id });
    const smaller = run(frameOperations(project, town.id, { size: { width: 160, height: 200 } }, sizeOf));
    expect(placeOf(smaller, mayor)).toEqual({ x: 280, y: 160, group: null });
    expect(placeOf(smaller, smith).group).toBe(town.id);
  });

  it("collapses and expands without moving anything", () => {
    const collapsed = run(frameOperations(project, town.id, { isCollapsed: true }, sizeOf));
    expect(collapsed.nodes).toEqual(project.nodes);
    expect(run(frameOperations(collapsed, town.id, { isCollapsed: false }, sizeOf), collapsed)).toEqual(project);
  });

  it("does nothing if nothing has changed", () => {
    expect(frameOperations(project, town.id, { position: town.position, size: town.size }, sizeOf)).toEqual([]);
  });
});

describe("new groups", () => {
  const group = createGroup("New", "#c77d0a", { x: 0, y: 0 }, { width: 200, height: 200 });

  it("take in the nodes inside of their frame that are in no other group", () => {
    const result = run(newGroupOperations(project, { ...group, position: { x: 500, y: 50 } }, sizeOf));
    expect(placeOf(result, hermit)).toEqual({ x: 600, y: 100, group: group.id });
    expect(placeOf(result, smith).group).toBe(town.id);
  });

  it("surround the chosen nodes, also those of other groups", () => {
    const result = run(groupNodesOperations(project, [mayor.id, hermit.id], group, sizeOf, 20));
    expect(placeOf(result, mayor)).toEqual({ x: 280, y: 160, group: group.id });
    expect(placeOf(result, hermit)).toEqual({ x: 600, y: 100, group: group.id });
    expect(placeOf(result, smith).group).toBe(town.id);
    const { position, size } = result.groups[1]!;
    for (const value of [position.x, position.y, size.width, size.height]) expect(value % 20).toBe(0);
    expect(position.y).toBeLessThanOrEqual(40);
    expect(position.x + size.width).toBeGreaterThanOrEqual(730);
  });

  it("need at least one node to surround", () => {
    expect(groupNodesOperations(project, [], group, sizeOf, 20)).toEqual([]);
  });
});

describe("removing", () => {
  it("keeps the nodes of a group in their place", () => {
    const result = run(removalOperations(project, [town.id]));
    expect(result.groups).toEqual([]);
    expect(placeOf(result, smith)).toEqual({ x: 120, y: 160, group: null });
    expect(result.connections).toEqual(project.connections);
  });

  it("removes nodes that are chosen together with their group", () => {
    const result = run(removalOperations(project, [town.id, smith.id]));
    expect(result.nodes.map(({ id }) => id)).toEqual([mayor.id, hermit.id]);
    expect(result.connections).toEqual([]);
  });

  it("rejects changes that would break the project", () => {
    expect(() => applyOperation(project, { kind: "removeGroup", id: town.id })).toThrow(OperationError);
    expect(() => applyOperation(project, { kind: "addGroup", group: { ...town, id: smith.id } })).toThrow(OperationError);
    expect(() =>
      applyOperation(project, { kind: "updateNode", id: smith.id, changes: { group: "missing" } }),
    ).toThrow(OperationError);
  });
});

it("finds groups by their name", () => {
  const names = { nodeTypes: {}, connectionTypes: {}, statuses: {} as never };
  expect(searchProject(project, "town", names)).toEqual([{ kind: "group", group: town }]);
});
