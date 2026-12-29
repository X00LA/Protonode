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
  diagramContents,
  diagramOf,
  diagramOfChange,
  diagramPath,
  idsInside,
  moveToDiagramOperations,
  OperationError,
  parseProject,
  ProjectFormatError,
  removalOperations,
  representativesIn,
  serializeProject,
  undo,
  withOuterNodes,
  type Operation,
  type Project,
} from "../src/index.ts";

const sizeOf = () => ({ width: 100, height: 40 });

// Main diagram: country, hermit. Country: town, forest. Town: market (group) with smith, and inn.
const country = createNode("location", "Country", { x: 0, y: 0 });
const hermit = createNode("character", "Hermit", { x: 300, y: 0 });
const town = { ...createNode("location", "Town", { x: 0, y: 0 }), diagram: country.id };
const forest = { ...createNode("location", "Forest", { x: 200, y: 0 }), diagram: country.id };
const market = {
  ...createGroup("Market", "#2f9e8f", { x: 100, y: 100 }, { width: 300, height: 200 }),
  diagram: town.id,
};
const smith = { ...createNode("character", "Smith", { x: 20, y: 60 }), diagram: town.id, group: market.id };
const inn = { ...createNode("location", "Inn", { x: 500, y: 0 }), diagram: town.id };
const connections = {
  neighbors: createConnection("related", town.id, forest.id),
  friends: createConnection("related", smith.id, hermit.id),
  hunts: createConnection("related", smith.id, forest.id),
  drinks: createConnection("related", smith.id, inn.id),
};
const project: Project = {
  ...createProject("Test"),
  groups: [market],
  nodes: [country, hermit, town, forest, smith, inn],
  connections: Object.values(connections),
};

function run(operations: readonly Operation[]): Project {
  const history = applyStep(createHistory(project), operations);
  const { project: undone } = undo(history);
  const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);
  expect(undone.nodes.toSorted(byId)).toEqual(project.nodes.toSorted(byId));
  expect(undone.groups).toEqual(project.groups);
  expect(undone.connections.toSorted(byId)).toEqual(project.connections.toSorted(byId));
  return history.project;
}

const find = (from: Project, { id }: { id: string }) => from.nodes.find((node) => node.id === id)!;

describe("nested diagrams", () => {
  it("only contain their own nodes and groups", () => {
    expect(diagramContents(project, null).nodes).toEqual([country, hermit]);
    expect(diagramContents(project, null).groups).toEqual([]);
    expect(diagramContents(project, town.id).nodes).toEqual([smith, inn]);
    expect(diagramContents(project, town.id).groups).toEqual([market]);
  });

  it("have a path from the main diagram", () => {
    expect(diagramPath(project, null)).toEqual([]);
    expect(diagramPath(project, town.id)).toEqual([country, town]);
  });

  it("contain everything on deeper levels", () => {
    expect(idsInside(project, [country.id])).toEqual(new Set([town, forest, smith, inn, market].map(({ id }) => id)));
    expect(idsInside(project, [hermit.id])).toEqual(new Set());
  });

  it("are reached through the outer nodes", () => {
    expect(withOuterNodes(project, [smith.id, hermit.id])).toEqual(new Set([smith, town, country, hermit].map(({ id }) => id)));
  });

  it("show the outer node in place of an inner one", () => {
    expect([null, country.id, town.id, "missing"].map((id) => representativesIn(project, id)(smith.id))).toEqual([
      country.id,
      town.id,
      smith.id,
      null,
    ]);
    expect(representativesIn(project, town.id)(hermit.id)).toBeNull();
  });

  it("show a connection where both ends are visible", () => {
    expect(diagramOf(project, connections.friends)).toBeNull();
    expect(diagramOf(project, connections.hunts)).toBe(country.id);
    expect(diagramOf(project, connections.drinks)).toBe(town.id);
  });
});

describe("undo and redo", () => {
  const after = (operation: Operation) => applyOperation(project, operation);

  it("lead to the diagram that has changed", () => {
    const renamed = after({ kind: "updateNode", id: inn.id, changes: { name: "Tavern" } });
    expect(diagramOfChange(project, renamed, null)).toBe(town.id);
    expect(diagramOfChange(project, renamed, town.id)).toBe(town.id);
    const separated = after({ kind: "removeConnection", id: connections.hunts.id });
    expect(diagramOfChange(project, separated, null)).toBe(country.id);
    const added = after({ kind: "addNode", node: { ...createNode("item", "Key", { x: 0, y: 0 }), diagram: town.id } });
    expect(diagramOfChange(added, project, null)).toBe(town.id);
  });

  it("stay where they are if nothing visible has changed", () => {
    expect(diagramOfChange(project, { ...project, name: "New" }, town.id)).toBe(town.id);
  });
});

describe("moving into another diagram", () => {
  it("keeps connections and leaves the group", () => {
    const result = run(moveToDiagramOperations(project, [smith.id], null, sizeOf));
    // Below country and hermit, which are 40 high
    expect(find(result, smith)).toMatchObject({ diagram: null, group: null, position: { x: 0, y: 100 } });
    expect(result.connections).toEqual(project.connections);
  });

  it("takes the nodes of a group along", () => {
    const result = run(moveToDiagramOperations(project, [market.id], country.id, sizeOf));
    expect(result.groups[0]).toMatchObject({ diagram: country.id, position: { x: 0, y: 100 } });
    expect(find(result, smith)).toEqual({ ...smith, diagram: country.id });
    expect(absolutePosition(result, find(result, smith))).toEqual({ x: 20, y: 160 });
    expect(find(result, inn).diagram).toBe(town.id);
  });

  it("keeps the positions in an empty diagram", () => {
    const result = run(moveToDiagramOperations(project, [town.id, forest.id], hermit.id, sizeOf));
    expect(find(result, forest)).toEqual({ ...forest, diagram: hermit.id });
    expect(find(result, smith)).toEqual(smith);
  });

  it("is not possible into the own diagram", () => {
    expect(moveToDiagramOperations(project, [country.id], country.id, sizeOf)).toEqual([]);
    expect(moveToDiagramOperations(project, [country.id], town.id, sizeOf)).toEqual([]);
    for (const diagram of [country.id, town.id, "missing"]) {
      expect(() =>
        applyOperation(project, { kind: "updateNode", id: country.id, changes: { diagram } }),
      ).toThrow(OperationError);
    }
  });

  it("does nothing for nodes that are already there", () => {
    expect(moveToDiagramOperations(project, [town.id], country.id, sizeOf)).toEqual([]);
  });
});

describe("removing a node with a diagram", () => {
  it("removes everything inside", () => {
    const result = run(removalOperations(project, [country.id]));
    expect(result.nodes).toEqual([hermit]);
    expect(result.groups).toEqual([]);
    expect(result.connections).toEqual([]);
  });

  it("is rejected as a single operation as long as the diagram is not empty", () => {
    const { nodes } = project;
    const alone = { ...project, connections: [], nodes };
    expect(() => applyOperation(alone, { kind: "removeNode", id: town.id })).toThrow(OperationError);
  });
});

describe("project file with nested diagrams", () => {
  const change = (edit: (data: any) => void) => {
    const data = JSON.parse(serializeProject(project));
    edit(data);
    return JSON.stringify(data);
  };

  it("keeps them", () => {
    expect(parseProject(serializeProject(project))).toEqual(project);
  });

  it.each<[string, (data: any) => void]>([
    ["a missing node", (data) => (data.nodes[1].diagram = "missing")],
    ["a node in its own diagram", (data) => (data.nodes[1].diagram = data.nodes[1].id)],
    ["nodes inside of each other", (data) => (data.nodes[0].diagram = data.nodes[2].id)],
    ["a group in the diagram of a missing node", (data) => {
      data.nodes[4].group = null;
      data.groups[0].diagram = "missing";
    }],
    ["a node in a group of another diagram", (data) => (data.nodes[5].group = market.id, data.nodes[5].diagram = null)],
  ])("rejects %s", (_, edit) => {
    expect(() => parseProject(change(edit))).toThrow(ProjectFormatError);
  });
});
