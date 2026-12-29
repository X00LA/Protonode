import type { ProjectNode } from "./project.ts";

/** How far a node is. Each node has one stage at most. */
export const NODE_STAGES = ["idea", "considered", "planned", "approved", "finished"] as const;

export type NodeStage = (typeof NODE_STAGES)[number];

/** What needs attention, most important first. A node can have any number of flags. */
export const NODE_FLAGS = ["bugged", "needs-testing", "needs-discussion", "on-hold"] as const;

export type NodeFlag = (typeof NODE_FLAGS)[number];

export type NodeStatus = NodeStage | NodeFlag;

/** Flags and stage of a node, most important first. */
export function statusesOf({ stage, flags }: Pick<ProjectNode, "stage" | "flags">): NodeStatus[] {
  return [...sortFlags(flags), ...(stage ? [stage] : [])];
}

/** The changes that turn a status on or off. A new stage replaces the old one. */
export function statusChanges(
  { stage, flags }: Pick<ProjectNode, "stage" | "flags">,
  status: NodeStatus,
  isOn: boolean,
): Partial<Pick<ProjectNode, "stage" | "flags">> {
  if (isStage(status)) {
    if (isOn) return { stage: status };
    return { stage: stage === status ? null : stage };
  }
  return { flags: isOn ? sortFlags([...flags, status]) : flags.filter((flag) => flag !== status) };
}

/** Puts flags in their fixed order, without duplicates. */
export function sortFlags(flags: readonly NodeFlag[]): NodeFlag[] {
  return NODE_FLAGS.filter((flag) => flags.includes(flag));
}

function isStage(status: NodeStatus): status is NodeStage {
  return NODE_STAGES.some((stage) => stage === status);
}
