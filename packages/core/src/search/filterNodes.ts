import type { ProjectNode } from "../model/project.ts";
import type { NodeFlag, NodeStage } from "../model/status.ts";
import { parseNumber } from "../model/types.ts";
import { normalize } from "./normalize.ts";

/**
 * A node has to match every part that is not empty.
 * Within a list, one match is enough: two types show the nodes of both.
 */
export interface NodeFilter {
  readonly types: readonly string[];
  readonly stages: readonly NodeStage[];
  readonly flags: readonly NodeFlag[];
  readonly tags: readonly string[];
  /** The node has the property, and its value meets the condition. */
  readonly property: { readonly name: string; readonly condition: PropertyCondition } | null;
}

/** Empty conditions accept every value. */
export type PropertyCondition =
  | { readonly kind: "text"; readonly contains: string }
  | { readonly kind: "number"; readonly from: number | null; readonly to: number | null }
  | { readonly kind: "choice"; readonly options: readonly string[] };

export const EMPTY_FILTER: NodeFilter = { types: [], stages: [], flags: [], tags: [], property: null };

export function isFilterEmpty({ types, stages, flags, tags, property }: NodeFilter): boolean {
  return property === null && [types, stages, flags, tags].every((list) => list.length === 0);
}

export function matchesFilter(node: ProjectNode, { types, stages, flags, tags, property }: NodeFilter): boolean {
  return (
    containsAny(types, [node.type]) &&
    containsAny(stages, node.stage ? [node.stage] : []) &&
    containsAny(flags, node.flags) &&
    containsAny(tags, node.tags) &&
    (property === null ||
      (Object.hasOwn(node.properties, property.name) &&
        meetsCondition(node.properties[property.name] ?? "", property.condition)))
  );
}

function meetsCondition(value: string, condition: PropertyCondition): boolean {
  switch (condition.kind) {
    case "text":
      return normalize(value).includes(normalize(condition.contains.trim()));
    case "number": {
      const { from, to } = condition;
      if (from === null && to === null) return true;
      const number = parseNumber(value);
      return number !== null && number >= (from ?? -Infinity) && number <= (to ?? Infinity);
    }
    case "choice":
      return containsAny(condition.options, [value]);
  }
}

function containsAny<T>(wanted: readonly T[], existing: readonly T[]): boolean {
  return wanted.length === 0 || wanted.some((entry) => existing.includes(entry));
}
