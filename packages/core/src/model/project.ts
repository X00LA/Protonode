import type { NodeFlag, NodeStage } from "./status.ts";

export const NODE_TYPES = [
  "generic",
  "character",
  "location",
  "item",
  "mechanic",
  "level",
  "story",
] as const;

export type NodeType = (typeof NODE_TYPES)[number];

export const CONNECTION_TYPES = ["related", "requires", "unlocks", "located-in"] as const;

export type ConnectionType = (typeof CONNECTION_TYPES)[number];

export interface Position {
  readonly x: number;
  readonly y: number;
}

export interface ProjectNode {
  readonly id: string;
  readonly type: NodeType;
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
  readonly type: ConnectionType;
  readonly label: string;
  readonly from: string;
  readonly to: string;
}

/** Projects are never changed in place. Changes go through operations. */
export interface Project {
  readonly id: string;
  readonly name: string;
  readonly nodes: readonly ProjectNode[];
  readonly connections: readonly ProjectConnection[];
}
