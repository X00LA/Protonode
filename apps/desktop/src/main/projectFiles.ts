import { PROJECT_FILE_NAME } from "@protonode/core";
import { access, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { writeSafely } from "./writeSafely.ts";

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

export function writeProjectFile(folder: string, content: string): Promise<void> {
  return writeSafely(join(folder, PROJECT_FILE_NAME), content);
}
