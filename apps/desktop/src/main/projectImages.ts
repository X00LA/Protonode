import { isImageName } from "@protonode/core";
import { mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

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

/** Writes to a temporary file first, so that a crash cannot leave half an image. */
export async function writeImage(folder: string, name: string, content: Uint8Array): Promise<void> {
  const file = imagePath(folder, name);
  await mkdir(join(folder, IMAGE_FOLDER_NAME), { recursive: true });
  await writeFile(`${file}.tmp`, content);
  await rename(`${file}.tmp`, file);
}

/** Deletes images that are not in `used`. Files that Protonode did not create itself are kept. */
export async function removeUnusedImages(folder: string, used: readonly string[]): Promise<void> {
  const unused = (await listImages(folder)).filter((name) => !used.includes(name));
  // The project is already saved. An image that cannot be deleted now is deleted with the next save.
  await Promise.allSettled(unused.map((name) => rm(imagePath(folder, name))));
}

function imagePath(folder: string, name: string): string {
  if (!isImageName(name)) throw new Error("Invalid image name");
  return join(folder, IMAGE_FOLDER_NAME, name);
}
