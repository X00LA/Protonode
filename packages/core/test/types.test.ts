import { describe, expect, it } from "vitest";
import {
  applyOperation,
  applyStep,
  connectionTypeRemoval,
  createConnection,
  createConnectionType,
  createHistory,
  createNode,
  createNodeType,
  createProject,
  nodeTypeRemoval,
  OperationError,
  undo,
  type Project,
} from "../src/index.ts";

const quest = { ...createNodeType("#1f6fe0"), name: "Quest", fields: ["Reward"] };
const rivals = { ...createConnectionType("#d92020"), name: "rivals" };
const start = { ...createNode(quest.id, "Find the key", { x: 0, y: 0 }), properties: { Reward: "Gold" } };
const cave = createNode("level", "Cave", { x: 200, y: 0 });
const link = createConnection(rivals.id, start.id, cave.id);
const project: Project = {
  ...createProject("Test"),
  nodeTypes: [quest],
  connectionTypes: [rivals],
  nodes: [start, cave],
  connections: [link],
};

describe("types of a project", () => {
  it("can be added, changed and undone", () => {
    const before = createHistory(createProject("Empty"));
    const added = applyStep(before, [{ kind: "addNodeType", nodeType: quest }]);
    const renamed = applyStep(added, [{ kind: "updateNodeType", id: quest.id, changes: { name: "Task" } }]);
    expect(renamed.project.nodeTypes).toEqual([{ ...quest, name: "Task" }]);
    expect(undo(renamed).project.nodeTypes).toEqual([quest]);
    expect(undo(undo(renamed)).project).toEqual(before.project);
  });

  it("keep their nodes when deleted, and undo restores everything", () => {
    const deleted = applyStep(createHistory(project), nodeTypeRemoval(project, quest.id));
    expect(deleted.project.nodeTypes).toEqual([]);
    expect(deleted.project.nodes).toEqual([{ ...start, type: "generic" }, cave]);
    expect(undo(deleted).project).toEqual(project);
  });

  it("keep their connections when deleted, and undo restores everything", () => {
    const deleted = applyStep(createHistory(project), connectionTypeRemoval(project, rivals.id));
    expect(deleted.project.connectionTypes).toEqual([]);
    expect(deleted.project.connections).toEqual([{ ...link, type: "related" }]);
    expect(undo(deleted).project).toEqual(project);
  });

  it.each([
    ["deleting a node type in use", { kind: "removeNodeType", id: quest.id }],
    ["deleting a connection type in use", { kind: "removeConnectionType", id: rivals.id }],
    ["a node with an unknown type", { kind: "addNode", node: createNode("spaceship", "X", { x: 0, y: 0 }) }],
    ["changing to an unknown type", { kind: "updateNode", id: cave.id, changes: { type: "spaceship" } }],
    ["changing a connection to an unknown type", { kind: "updateConnection", id: link.id, changes: { type: "level" } }],
    ["adding the same type again", { kind: "addNodeType", nodeType: quest }],
    ["replacing a built-in type", { kind: "addNodeType", nodeType: { ...quest, id: "level" } }],
  ] as const)("rejects %s", (_case, operation) => {
    expect(() => applyOperation(project, operation)).toThrow(OperationError);
  });
});
