import { strFromU8, strToU8, unzipSync, zipSync, type UnzipFileInfo, type Zippable } from "fflate";
import { MAX_IMAGE_SIZE } from "../model/images.ts";
import type { Project } from "../model/project.ts";
import { parseProject, PROJECT_FILE_NAME, ProjectFormatError, serializeProject } from "./projectFile.ts";

/** A whole project in one file: a ZIP archive with the same contents as a project folder. */
export const ARCHIVE_EXTENSION = ".protonode";

export interface UnpackedProject {
  readonly project: Project;
  /** Contents by name. Images that are missing in the archive are left out. */
  readonly images: ReadonlyMap<string, Uint8Array<ArrayBuffer>>;
}

/** Protects against files that are small, but would fill the whole memory when unpacked. */
const MAX_UNPACKED_SIZE = 1024 * 1024 * 1024;

export function packProject(project: Project, images: ReadonlyMap<string, Uint8Array>): Uint8Array {
  const files: Zippable = { [PROJECT_FILE_NAME]: strToU8(serializeProject(project)) };
  // Images are already compressed.
  for (const [name, content] of images) files[`images/${name}`] = [content, { level: 0 }];
  return zipSync(files);
}

/** Throws a `ProjectFormatError` if the content is not valid. */
export function unpackProject(content: Uint8Array): UnpackedProject {
  const path = findProjectFile(content);
  const project = parseProject(strFromU8(unzip(content, ({ name }) => name === path)[path]!));

  // Everything else is ignored, for example earlier versions in a zipped project folder.
  const folder = `${path.slice(0, -PROJECT_FILE_NAME.length)}images/`;
  const used = new Set(project.nodes.flatMap(({ images }) => images));
  const files = unzip(
    content,
    ({ name, originalSize }) =>
      name.startsWith(folder) && used.has(name.slice(folder.length)) && originalSize <= MAX_IMAGE_SIZE,
  );
  return {
    project,
    images: new Map(Object.entries(files).map(([name, image]) => [name.slice(folder.length), image])),
  };
}

/** At the top, or in a single folder as in a zipped project folder. */
function findProjectFile(content: Uint8Array): string {
  const paths: string[] = [];
  unzip(content, ({ name }) => {
    if (name === PROJECT_FILE_NAME || /^[^/]+\/protonode\.json$/.test(name)) paths.push(name);
    return false;
  });
  const path = paths.includes(PROJECT_FILE_NAME) ? PROJECT_FILE_NAME : paths[0];
  if (path === undefined || (path !== PROJECT_FILE_NAME && paths.length > 1)) {
    throw new ProjectFormatError("The file does not contain exactly one project");
  }
  return path;
}

function unzip(content: Uint8Array, isWanted: (file: UnzipFileInfo) => boolean) {
  let size = 0;
  const filter = (file: UnzipFileInfo) => {
    if (!isWanted(file)) return false;
    size += file.originalSize;
    if (size > MAX_UNPACKED_SIZE) throw new ProjectFormatError("The project is too large");
    return true;
  };
  try {
    return unzipSync(content, { filter });
  } catch (error) {
    if (error instanceof ProjectFormatError) throw error;
    throw new ProjectFormatError("The file is damaged or not a project file");
  }
}
