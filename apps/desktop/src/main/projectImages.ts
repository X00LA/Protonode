import { isImageName } from "@protonode/core";
import { readdir, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { imagesInVersions } from "./projectVersions.ts";
import { writeSafely } from "./writeSafely.ts";

const IMAGE_FOLDER_NAME = "images";

export async function listImages(folder: string): Promise<string[]> {
  try {
    return (await readdir(join(folder, IMAGE_FOLDER_NAME))).filter(isImageName);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export function readImage(folder: string, name: string): Promise<Uint8Array> {
  return readFile(imagePath(folder, name));
}

export async function writeImage(folder: string, name: string, content: Uint8Array): Promise<void> {
  await writeSafely(imagePath(folder, name), content);
}

/** Deletes images that are neither in `used` nor in a version of the project. Files that Protonode did not create itself are kept. */
export async function removeUnusedImages(folder: string, used: readonly string[]): Promise<void> {
  const candidates = (await listImages(folder)).filter((name) => !used.includes(name));
  const inVersions = await imagesInVersions(folder, candidates);
  const unused = candidates.filter((name) => !inVersions.includes(name));
  // The project is already saved. An image that cannot be deleted now is deleted with the next save.
  await Promise.allSettled(unused.map((name) => rm(imagePath(folder, name))));
}

function imagePath(folder: string, name: string): string {
  if (!isImageName(name)) throw new Error("Invalid image name");
  return join(folder, IMAGE_FOLDER_NAME, name);
}
