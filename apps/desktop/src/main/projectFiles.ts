import { PROJECT_FILE_NAME } from "@protonode/core";
import { access, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";

export async function hasProjectFile(folder: string): Promise<boolean> {
  try {
    await access(join(folder, PROJECT_FILE_NAME));
    return true;
  } catch {
    return false;
  }
}

export async function readProjectFile(folder: string): Promise<string> {
  if (!(await hasProjectFile(folder))) {
    throw new Error(`The folder does not contain a Protonode project (${PROJECT_FILE_NAME})`);
  }
  return readFile(join(folder, PROJECT_FILE_NAME), "utf8");
}

/** Writes to a temporary file first, so that a crash while saving cannot damage the existing project. */
export async function writeProjectFile(folder: string, content: string): Promise<void> {
  const file = join(folder, PROJECT_FILE_NAME);
  const temporaryFile = `${file}.tmp`;
  await mkdir(folder, { recursive: true });
  await writeFile(temporaryFile, content, "utf8");
  await rename(temporaryFile, file);
}
