import { strFromU8 } from "fflate";
import { ProjectFormatError } from "../format/projectFile.ts";
import { ARCHIVE_EXTENSION, unpackProject, type UnpackedProject } from "../format/projectArchive.ts";
import type { ImportedProject } from "./importedProject.ts";
import { importJsonCanvas } from "./jsonCanvas.ts";
import { importMarkdown } from "./markdown.ts";
import { importMermaid } from "./mermaid.ts";

const TEXT_FORMATS: Readonly<Record<string, (content: string, fileName: string) => ImportedProject>> = {
  ".canvas": importJsonCanvas,
  ".mmd": importMermaid,
  ".mermaid": importMermaid,
  ".md": importMarkdown,
  ".markdown": importMarkdown,
};

/** Files that `importProject` can read */
export const IMPORT_EXTENSIONS: readonly string[] = [ARCHIVE_EXTENSION, ".zip", ...Object.keys(TEXT_FORMATS)];

/** Creates a project from a file. Throws a `ProjectFormatError` if its content is not valid. */
export function importProject(fileName: string, content: Uint8Array): UnpackedProject & ImportedProject {
  const extension = /\.[^.]*$/.exec(fileName)?.[0].toLowerCase() ?? "";
  if (!IMPORT_EXTENSIONS.includes(extension)) throw new ProjectFormatError("Unknown kind of file");
  const read = TEXT_FORMATS[extension];
  if (!read) return { ...unpackProject(content), skipped: 0 };
  const text = strFromU8(content).replace(/^\uFEFF/, "");
  return { ...read(text, fileName.slice(0, -extension.length)), images: new Map() };
}
