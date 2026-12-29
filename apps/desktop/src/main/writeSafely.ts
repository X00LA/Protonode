import { mkdir, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

/** Writes to a temporary file first, so that a crash while saving cannot damage an existing file or leave half a file. */
export async function writeSafely(file: string, content: string | Uint8Array): Promise<void> {
  const temporaryFile = `${file}.tmp`;
  await mkdir(dirname(file), { recursive: true });
  await writeFile(temporaryFile, content);
  await rename(temporaryFile, file);
}
