import { createImageName, createProject, serializeProject } from "@protonode/core";
import { mkdtemp, readdir, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { writeProjectFile } from "../src/main/projectFiles.ts";
import { listImages, removeUnusedImages, writeImage } from "../src/main/projectImages.ts";
import {
  addVersion,
  keepFormerProject,
  listVersions,
  readVersion,
  renameVersion,
} from "../src/main/projectVersions.ts";

let folder: string;
const project = createProject("First");
const first = serializeProject(project);
const second = serializeProject({ ...project, name: "Second" });
const time = (minute: number) => new Date(Date.UTC(2026, 11, 29, 13, minute));
const names = async () => (await listVersions(folder)).map(({ name }) => name);

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "protonode-test-"));
});

afterEach(() => rm(folder, { recursive: true }));

it("keeps saved projects, newest first", async () => {
  expect(await listVersions(folder)).toEqual([]);
  await addVersion(folder, first, time(1));
  await addVersion(folder, second, time(2));
  const versions = await listVersions(folder);
  expect(versions.map(({ id }) => id)).toEqual(["2026-12-29T13-02-00-000Z", "2026-12-29T13-01-00-000Z"]);
  expect(await readVersion(folder, versions[0]!.id)).toBe(second);
  expect(await readVersion(folder, versions[1]!.id)).toBe(first);
});

it("adds nothing if the project is saved again without changes", async () => {
  await addVersion(folder, first, time(1));
  await addVersion(folder, first, time(2));
  expect(await listVersions(folder)).toHaveLength(1);
});

it("ignores other files", async () => {
  await addVersion(folder, first, time(1));
  await writeFile(join(folder, "versions", "notes.json"), "{}");
  await writeFile(join(folder, "versions", "2026-12-29T13-05-00-000Z.json.tmp"), "{");
  expect(await listVersions(folder)).toHaveLength(1);
});

it("deletes old versions, but none with a name", async () => {
  await addVersion(folder, second, time(0));
  await renameVersion(folder, (await listVersions(folder))[0]!.id, "Prototype");
  for (let minute = 1; minute < 40; minute++) await addVersion(folder, minute % 2 ? first : second, time(minute));
  expect(await names()).toEqual([...Array(20).fill(""), "Prototype"]);
});

describe("names", () => {
  it("can be changed and removed", async () => {
    await addVersion(folder, first, time(1));
    const { id } = (await listVersions(folder))[0]!;
    await renameVersion(folder, id, "Für Müller");
    expect(await names()).toEqual(["Für Müller"]);
    await renameVersion(folder, id, "");
    expect(await names()).toEqual([""]);
    expect(await readdir(join(folder, "versions"))).toEqual([`${id}.json`]);
  });

  it("need an existing version", async () => {
    await expect(renameVersion(folder, "2026-12-29T13-05-00-000Z", "Name")).rejects.toThrow();
    expect(await readdir(folder)).toEqual([]);
  });
});

describe("the former project file", () => {
  it("becomes a version if there is none of it, for example from Protonode 0.3", async () => {
    await writeProjectFile(folder, first);
    await utimes(join(folder, "protonode.json"), time(1), time(1));
    await keepFormerProject(folder, second);
    expect((await listVersions(folder)).map(({ id }) => id)).toEqual(["2026-12-29T13-01-00-000Z"]);
    await keepFormerProject(folder, second);
    expect(await listVersions(folder)).toHaveLength(1);
  });

  it("is not kept if it is the same or another project", async () => {
    await keepFormerProject(folder, first);
    await writeProjectFile(folder, first);
    await keepFormerProject(folder, first);
    await keepFormerProject(folder, serializeProject(createProject("Other")));
    expect(await listVersions(folder)).toEqual([]);
  });
});

it("deletes the versions of a project that was replaced by another one", async () => {
  await addVersion(folder, first, time(1));
  await renameVersion(folder, (await listVersions(folder))[0]!.id, "Prototype");
  await addVersion(folder, serializeProject(createProject("Other")), time(2));
  expect(await names()).toEqual([""]);
});

it("keeps images of versions, even of damaged ones", async () => {
  const [inVersion, inDamaged, unused] = [1, 2, 3].map(() => createImageName("image/png")) as [string, string, string];
  for (const image of [inVersion, inDamaged, unused]) await writeImage(folder, image, new Uint8Array([1]));
  await addVersion(folder, `{ "images": ["${inVersion}"] }`, time(1));
  await writeFile(join(folder, "versions", "2026-12-29T13-05-00-000Z.json"), `{ "images": ["${inDamaged}"`);
  await removeUnusedImages(folder, []);
  expect((await listImages(folder)).sort()).toEqual([inVersion, inDamaged].sort());
});

it.each(["../protonode", "..\\protonode", "", "2026-12-29T13-05-00-000Z/../x"])("rejects the ID %j", async (id) => {
  expect(() => readVersion(folder, id)).toThrow();
  await expect(renameVersion(folder, id, "Name")).rejects.toThrow();
  await expect(renameVersion(folder, id, "")).rejects.toThrow();
});
