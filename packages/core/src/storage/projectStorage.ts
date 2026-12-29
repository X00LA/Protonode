import type { Project } from "../model/project.ts";
import type { ProjectVersion } from "../versions/versions.ts";

export interface StoredProject {
  readonly project: Project;
  /** Where the project is stored. Only the storage itself knows what the value means. */
  readonly location: string;
}

/** Gives the storage access to the images while a project is saved. */
export interface ImagesToSave {
  /** Images that undo or redo can still bring back are included. Stored images that are not listed can be deleted. */
  readonly names: readonly string[];
  /** Returns `null` for images that the editor has not loaded. They are already stored or missing. */
  read(name: string): Promise<Uint8Array | null>;
}

/**
 * The editor loads and saves only through this interface.
 * The desktop app implements it with local files, the team server will implement it over the network.
 */
export interface ProjectStorage {
  /** Lets the user choose a project. Returns `null` if they cancel. */
  open(): Promise<StoredProject | null>;

  /** Content of the project file (`.protonode`) that the app was opened with, if any. It is only returned once. */
  startFile(): Promise<Uint8Array | null>;

  /** Loads an image of a stored project. */
  loadImage(name: string, location: string): Promise<Uint8Array<ArrayBuffer>>;

  /**
   * Saves to `location`, or lets the user choose one if it is `null`. The saved state is also kept as a version.
   * Returns the location used, or `null` if the user cancels.
   */
  save(project: Project, location: string | null, images: ImagesToSave): Promise<string | null>;

  /** Versions of a stored project, newest first. The first one is usually the last saved state. */
  listVersions(location: string): Promise<ProjectVersion[]>;

  /** `loadImage` also loads the images of versions. */
  loadVersion(id: string, location: string): Promise<Project>;

  /** Versions with a name are never deleted automatically. An empty name removes the name. */
  renameVersion(id: string, name: string, location: string): Promise<void>;

  /** Lets the user choose where to put an exported file. Does nothing if they cancel. */
  exportFile(name: string, content: Uint8Array): Promise<void>;

  /** Templates that the user has saved. `loadImage` also loads their images. */
  listTemplates(): Promise<StoredProject[]>;

  saveTemplate(project: Project, images: ImagesToSave): Promise<void>;

  removeTemplate(location: string): Promise<void>;
}
