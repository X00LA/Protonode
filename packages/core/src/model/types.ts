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

export const FIELD_KINDS = ["text", "number", "choice"] as const;

export type FieldKind = (typeof FIELD_KINDS)[number];

/** A property that every node of a type offers. The value of a node is always stored as text. */
export type TypeField =
  | { readonly name: string; readonly kind: "text" | "number" }
  | { readonly name: string; readonly kind: "choice"; readonly options: readonly string[] };

/** A type for nodes that users have added to their project. */
export interface NodeType {
  readonly id: string;
  readonly name: string;
  /** Hex color such as "#1f6fe0" */
  readonly color: string;
  readonly fields: readonly TypeField[];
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

/** Reads the value of a number field, such as "-1.5". Returns `null` if it is not a number. */
export function parseNumber(text: string): number | null {
  return /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(text.trim()) ? Number(text) : null;
}

export function isColor(text: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(text);
}
