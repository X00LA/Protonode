import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { hasProjectFile, listProjectFolders, readProjectFile, writeProjectFile } from "../src/main/projectFiles.ts";

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "protonode-test-"));
});

afterEach(() => rm(folder, { recursive: true }));

it("writes, replaces and reads a project file without leaving other files", async () => {
  await writeProjectFile(folder, "old");
  await writeProjectFile(folder, "Schloss Übersee");
  expect(await readProjectFile(folder)).toBe("Schloss Übersee");
  expect(await readdir(folder)).toEqual(["protonode.json"]);
});

it("creates a missing folder", async () => {
  const newFolder = join(folder, "my-game");
  await writeProjectFile(newFolder, "content");
  expect(await hasProjectFile(newFolder)).toBe(true);
});

it("lists only folders with a project", async () => {
  await writeProjectFile(join(folder, "a"), "content");
  await writeProjectFile(join(folder, "b"), "content");
  await mkdir(join(folder, "empty"));
  await writeFile(join(folder, "file.txt"), "content");
  expect(await listProjectFolders(folder)).toEqual([join(folder, "a"), join(folder, "b")]);
  expect(await listProjectFolders(join(folder, "missing"))).toEqual([]);
});

it("recognizes a folder without a project", async () => {
  expect(await hasProjectFile(folder)).toBe(false);
});
