import type { NodeFlag, NodeStage } from "./status.ts";
import type { ConnectionType, NodeType } from "./types.ts";

export interface Position {
  readonly x: number;
  readonly y: number;
}

export interface ProjectNode {
  readonly id: string;
  /** A built-in type or the ID of a type of the project */
  readonly type: string;
  readonly name: string;
  readonly stage: NodeStage | null;
  readonly flags: readonly NodeFlag[];
  /** Markdown */
  readonly description: string;
  readonly tags: readonly string[];
  readonly properties: Readonly<Record<string, string>>;
  /** Names of image files that belong to the project. The first one is shown on the canvas. */
  readonly images: readonly string[];
  readonly position: Position;
}

/** A directed connection between two nodes. */
export interface ProjectConnection {
  readonly id: string;
  /** A built-in type or the ID of a type of the project */
  readonly type: string;
  readonly label: string;
  readonly from: string;
  readonly to: string;
}

/** Projects are never changed in place. Changes go through operations. */
export interface Project {
  readonly id: string;
  readonly name: string;
  readonly nodeTypes: readonly NodeType[];
  readonly connectionTypes: readonly ConnectionType[];
  readonly nodes: readonly ProjectNode[];
  readonly connections: readonly ProjectConnection[];
}
