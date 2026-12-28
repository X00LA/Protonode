import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { hasProjectFile, readProjectFile, writeProjectFile } from "../src/main/projectFiles.ts";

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

it("explains when a folder contains no project", async () => {
  expect(await hasProjectFile(folder)).toBe(false);
  await expect(readProjectFile(folder)).rejects.toThrow("does not contain a Protonode project");
});
