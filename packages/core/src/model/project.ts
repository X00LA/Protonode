import type { NodeFlag, NodeStage } from "./status.ts";
import type { ConnectionType, NodeType } from "./types.ts";

export interface Position {
  readonly x: number;
  readonly y: number;
}

export interface Size {
  readonly width: number;
  readonly height: number;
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
  /** ID of the node whose diagram contains this node, or `null` for the main diagram */
  readonly diagram: string | null;
  /** ID of the group that the node belongs to. It is in the same diagram. */
  readonly group: string | null;
  /** Relative to the group, or on the canvas if the node is in no group */
  readonly position: Position;
}

/** A frame with a name around nodes. */
export interface ProjectGroup {
  readonly id: string;
  readonly name: string;
  /** Hex color such as "#1f6fe0" */
  readonly color: string;
  /** ID of the node whose diagram contains this group, or `null` for the main diagram */
  readonly diagram: string | null;
  readonly position: Position;
  /** Size of the frame when the group is not collapsed */
  readonly size: Size;
  /** Only a small box is shown instead of the nodes. */
  readonly isCollapsed: boolean;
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
  /** Later groups are shown on top of earlier ones. */
  readonly groups: readonly ProjectGroup[];
  readonly nodes: readonly ProjectNode[];
  readonly connections: readonly ProjectConnection[];
}
