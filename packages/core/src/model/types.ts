/** Types that every project has. Their names are translated. */
export const BUILT_IN_NODE_TYPES = [
  "generic",
  "character",
  "location",
  "item",
  "mechanic",
  "level",
  "story",
] as const;

export type BuiltInNodeType = (typeof BUILT_IN_NODE_TYPES)[number];

export const BUILT_IN_CONNECTION_TYPES = ["related", "requires", "unlocks", "located-in"] as const;

export type BuiltInConnectionType = (typeof BUILT_IN_CONNECTION_TYPES)[number];

/** A type for nodes that users have added to their project. */
export interface NodeType {
  readonly id: string;
  readonly name: string;
  /** Hex color such as "#1f6fe0" */
  readonly color: string;
  /** Names of the properties that every node of this type offers. */
  readonly fields: readonly string[];
}

/** A type for connections that users have added to their project. */
export interface ConnectionType {
  readonly id: string;
  readonly name: string;
  readonly color: string;
}

export function isBuiltInNodeType(type: string): type is BuiltInNodeType {
  return BUILT_IN_NODE_TYPES.some((id) => id === type);
}

export function isBuiltInConnectionType(type: string): type is BuiltInConnectionType {
  return BUILT_IN_CONNECTION_TYPES.some((id) => id === type);
}

export function isColor(text: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(text);
}
