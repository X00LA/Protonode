import type { Project } from "../model/project.ts";

export interface StoredProject {
  readonly project: Project;
  /** Where the project is stored. Only the storage itself knows what the value means. */
  readonly location: string;
}

/**
 * The editor loads and saves only through this interface.
 * The desktop app implements it with local files, the team server will implement it over the network.
 */
export interface ProjectStorage {
  /** Lets the user choose a project. Returns `null` if they cancel. */
  open(): Promise<StoredProject | null>;

  /**
   * Saves to `location`, or lets the user choose one if it is `null`.
   * Returns the location used, or `null` if the user cancels.
   */
  save(project: Project, location: string | null): Promise<string | null>;
}
