import type { NodeType, ProjectNode } from "../model/project.ts";
import type { NodeFlag, NodeStage } from "../model/status.ts";
import { normalize } from "./normalize.ts";

/**
 * A node has to match every part that is not empty.
 * Within a list, one match is enough: two types show the nodes of both.
 */
export interface NodeFilter {
  readonly types: readonly NodeType[];
  readonly stages: readonly NodeStage[];
  readonly flags: readonly NodeFlag[];
  readonly tags: readonly string[];
  /** The node has the property, and its value contains the text. */
  readonly property: { readonly name: string; readonly value: string } | null;
}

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
        normalize(node.properties[property.name] ?? "").includes(normalize(property.value.trim()))))
  );
}

function containsAny<T>(wanted: readonly T[], existing: readonly T[]): boolean {
  return wanted.length === 0 || wanted.some((entry) => existing.includes(entry));
}
