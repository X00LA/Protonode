import { PROJECT_FILE_NAME } from "@protonode/core";
import { access, mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";

export async function hasProjectFile(folder: string): Promise<boolean> {
  try {
    await access(join(folder, PROJECT_FILE_NAME));
    return true;
  } catch {
    return false;
  }
}

/** All folders with a project directly inside `parent`. */
export async function listProjectFolders(parent: string): Promise<string[]> {
  const names = await readdir(parent).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  const folders = names.map((name) => join(parent, name));
  const areProjects = await Promise.all(folders.map(hasProjectFile));
  return folders.filter((_folder, index) => areProjects[index]);
}

export function readProjectFile(folder: string): Promise<string> {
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
