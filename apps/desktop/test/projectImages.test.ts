import { createImageName } from "@protonode/core";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { listImages, readImage, removeUnusedImages, writeImage } from "../src/main/projectImages.ts";

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "protonode-test-"));
});

afterEach(() => rm(folder, { recursive: true }));

it("writes and reads images", async () => {
  const name = createImageName("image/webp");
  expect(await listImages(folder)).toEqual([]);
  await writeImage(folder, name, new Uint8Array([1, 2, 3]));
  expect(await listImages(folder)).toEqual([name]);
  expect([...(await readImage(folder, name))]).toEqual([1, 2, 3]);
});

it("deletes unused images, but no files of the user", async () => {
  const [used, unused] = [createImageName("image/png"), createImageName("image/png")];
  await writeImage(folder, used, new Uint8Array([1]));
  await writeImage(folder, unused, new Uint8Array([2]));
  await writeFile(join(folder, "images", "holiday.png"), "photo");
  await removeUnusedImages(folder, [used]);
  expect((await readdir(join(folder, "images"))).sort()).toEqual([used, "holiday.png"].sort());
});

it.each(["../protonode.json", "..\\secret.png", "holiday.png", ""])("rejects the name %j", async (name) => {
  expect(() => readImage(folder, name)).toThrow();
  await expect(writeImage(folder, name, new Uint8Array())).rejects.toThrow();
  expect(await readdir(folder)).toEqual([]);
});
