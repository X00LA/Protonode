import { describe, expect, it } from "vitest";
import {
  applyStep,
  compareProjects,
  createConnection,
  createHistory,
  createImageName,
  createNode,
  createNodeType,
  createProject,
  hasDifferences,
  imagesInHistory,
  isVersionId,
  timeOfVersion,
  undo,
  versionIdOf,
  versionsToRemove,
  type Project,
} from "../src/index.ts";

const now = new Date("2026-12-29T13:05:07.123Z");
const minutes = (count: number) => new Date(now.getTime() - count * 60_000);
const version = (time: Date, name = "") => ({ id: versionIdOf(time), name });

describe("version IDs", () => {
  it("contain the time", () => {
    expect(versionIdOf(now)).toBe("2026-12-29T13-05-07-123Z");
    expect(timeOfVersion(versionIdOf(now))).toEqual(now);
  });

  it("are checked, because they become file names", () => {
    expect(isVersionId(versionIdOf(now))).toBe(true);
    for (const id of ["", "../protonode", "2026-12-29T13-05-07-123Z/..", "2026-99-29T13-05-07-123Z", "names"]) {
      expect(isVersionId(id)).toBe(false);
    }
  });
});

describe("thinning out", () => {
  const HOUR = 60;
  const DAY = 24 * HOUR;

  it("keeps the latest 20, even if they were saved within a minute", () => {
    const quick = Array.from({ length: 20 }, (_, index) => version(minutes(index / 60)));
    expect(versionsToRemove(quick, now)).toEqual([]);
  });

  it("keeps fewer versions the older they are", () => {
    // Every 10 minutes for 100 days
    const all = Array.from({ length: 100 * 24 * 6 }, (_, index) => version(minutes(index * 10)));
    const removed = new Set(versionsToRemove(all, now));
    const kept = all.filter(({ id }) => !removed.has(id));
    const between = (from: number, to: number) =>
      kept.filter(({ id }) => {
        const age = (now.getTime() - timeOfVersion(id).getTime()) / 60_000;
        return age >= from && age < to;
      }).length;
    expect(between(0, 200)).toBe(20);
    expect(between(4 * HOUR, 23 * HOUR)).toBe(19);
    expect(between(2 * DAY, 29 * DAY)).toBeGreaterThanOrEqual(26);
    expect(between(2 * DAY, 29 * DAY)).toBeLessThanOrEqual(28);
    expect(between(31 * DAY, 100 * DAY)).toBeLessThanOrEqual(4);
    expect(between(31 * DAY, 100 * DAY)).toBeGreaterThanOrEqual(2);
  });

  it("changes nothing the second time", () => {
    const all = Array.from({ length: 500 }, (_, index) => version(minutes(index * 97)));
    const removed = new Set(versionsToRemove(all, now));
    expect(removed.size).toBeGreaterThan(300);
    expect(versionsToRemove(all.filter(({ id }) => !removed.has(id)), now)).toEqual([]);
  });

  it("never removes versions with a name", () => {
    const all = Array.from({ length: 60 }, (_, index) => version(minutes(index), "Important"));
    expect(versionsToRemove(all, now)).toEqual([]);
  });
});

const hero = { ...createNode("character", "Hero", { x: 0, y: 0 }), properties: { a: "1", b: "2" } };
const castle = createNode("location", "Castle", { x: 200, y: 0 });
const sword = createNode("item", "Sword", { x: 400, y: 0 });
const link = createConnection("related", hero.id, castle.id);
const before: Project = { ...createProject("Test"), nodes: [hero, castle], connections: [link] };

describe("comparing", () => {
  it("finds nodes that were added, removed and changed", () => {
    const villain = { ...hero, name: "Villain" };
    const differences = compareProjects(before, { ...before, nodes: [sword, villain], connections: [] });
    expect(differences).toEqual({
      onlyInFirst: [castle],
      onlyInSecond: [sword],
      changed: [villain],
      connectionCount: 1,
      hasOthers: false,
    });
  });

  it("does not list nodes that were only moved", () => {
    const moved = { ...before, nodes: [{ ...hero, position: { x: 5, y: 5 } }, castle] };
    expect(compareProjects(before, moved)).toMatchObject({ changed: [], hasOthers: true });
  });

  it("ignores the order", () => {
    const reordered = { ...before, nodes: [castle, { ...hero, properties: { b: "2", a: "1" } }] };
    expect(hasDifferences(compareProjects(before, reordered))).toBe(false);
  });

  it("notices different types", () => {
    const next = { ...before, nodeTypes: [createNodeType("#1f6fe0")] };
    expect(hasDifferences(compareProjects(before, next))).toBe(true);
  });
});

it("renaming a project can be undone", () => {
  const history = applyStep(createHistory(before), [{ kind: "renameProject", name: "Atlantis" }]);
  expect(history.project).toEqual({ ...before, name: "Atlantis" });
  expect(undo(history).project).toEqual(before);
});

describe("restoring", () => {
  it("is a single step that can be undone, and keeps the ID of the project", () => {
    const image = createImageName("image/png");
    const current: Project = { ...createProject("Now"), nodes: [{ ...sword, images: [image] }] };
    const { id: _id, ...contents } = before;
    const history = applyStep(createHistory(current), [{ kind: "replaceContents", contents }]);
    expect(history.project).toEqual({ ...before, id: current.id });
    expect(undo(history).project).toEqual(current);
    // Undo still needs the image.
    expect(imagesInHistory(history)).toEqual([image]);
  });
});
