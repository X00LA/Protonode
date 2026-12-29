import { isVersionId, PROJECT_FILE_NAME, versionIdOf, versionsToRemove, type ProjectVersion } from "@protonode/core";
import { readdir, readFile, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { writeSafely } from "./writeSafely.ts";

/** Contains `<ID>.json` with the project as it was, and `<ID>.txt` with the name if the version has one. */
const VERSION_FOLDER_NAME = "versions";

/** Newest first. */
export async function listVersions(folder: string): Promise<ProjectVersion[]> {
  const files = new Set(
    await readdir(join(folder, VERSION_FOLDER_NAME)).catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return [];
      throw error;
    }),
  );
  const ids = [...files]
    .filter((file) => file.endsWith(".json"))
    .map((file) => file.slice(0, -".json".length))
    .filter(isVersionId);
  return Promise.all(
    ids
      .sort()
      .reverse()
      .map(async (id) => ({ id, name: files.has(`${id}.txt`) ? await readFile(namePath(folder, id), "utf8") : "" })),
  );
}

export function readVersion(folder: string, id: string): Promise<string> {
  return readFile(versionPath(folder, id), "utf8");
}

/** An empty name removes the name. */
export async function renameVersion(folder: string, id: string, name: string): Promise<void> {
  if (name === "") return rm(namePath(folder, id), { force: true });
  await stat(versionPath(folder, id));
  await writeSafely(namePath(folder, id), name);
}

/** Keeps the project file as it is before it is replaced, unless there already is a version of it. */
export async function keepFormerProject(folder: string, nextContent: string): Promise<void> {
  const file = join(folder, PROJECT_FILE_NAME);
  const former = await readFile(file, "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  if (former === null || former === nextContent || projectIdOf(former) !== projectIdOf(nextContent)) return;
  const versions = await listVersions(folder);
  if (versions[0] && (await readVersion(folder, versions[0].id)) === former) return;
  await writeSafely(versionPath(folder, versionIdOf((await stat(file)).mtime)), former);
}

/** Keeps the saved project as the newest version, and deletes old versions that are no longer needed. */
export async function addVersion(folder: string, content: string, now = new Date()): Promise<void> {
  const versions = await listVersions(folder);
  const newest = versions[0] && (await readVersion(folder, versions[0].id));
  if (newest === content) return;

  const replacedId = newest === undefined ? null : projectIdOf(newest);
  // The user has replaced another project in this folder. Its versions do not belong to the new one.
  const isOtherProject = replacedId !== null && replacedId !== projectIdOf(content);
  const added = { id: versionIdOf(now), name: "" };
  await writeSafely(versionPath(folder, added.id), content);

  const unneeded = isOtherProject ? versions.map(({ id }) => id) : versionsToRemove([added, ...versions], now);
  // A version that cannot be deleted now is deleted with the next save.
  await Promise.allSettled(
    unneeded.flatMap((id) => [versionPath(folder, id), namePath(folder, id)]).map((file) => rm(file, { force: true })),
  );
}

/** Those of the `images` that appear in any version. Also works for versions that cannot be opened. */
export async function imagesInVersions(folder: string, images: readonly string[]): Promise<string[]> {
  const found = new Set<string>();
  if (images.length === 0) return [];
  for (const { id } of await listVersions(folder)) {
    const content = await readVersion(folder, id);
    for (const image of images) if (content.includes(image)) found.add(image);
  }
  return [...found];
}

/** `null` if the file is damaged. */
function projectIdOf(content: string): unknown {
  try {
    return (JSON.parse(content) as { id?: unknown } | null)?.id ?? null;
  } catch {
    return null;
  }
}

function versionPath(folder: string, id: string): string {
  return join(folder, VERSION_FOLDER_NAME, `${checked(id)}.json`);
}

function namePath(folder: string, id: string): string {
  return join(folder, VERSION_FOLDER_NAME, `${checked(id)}.txt`);
}

function checked(id: string): string {
  if (!isVersionId(id)) throw new Error("Invalid version");
  return id;
}
