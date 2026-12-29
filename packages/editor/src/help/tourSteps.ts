import type { Project } from "@protonode/core";
import type { Messages } from "@protonode/i18n";

/** What the user sees and has done so far. */
export interface TourSituation {
  readonly project: Project;
  /** The open diagram */
  readonly diagram: string | null;
  readonly selectedIds: readonly string[];
}

export interface TourStep {
  readonly id: keyof Messages["tour"]["steps"];
  /** Part of the interface that is highlighted, see `editor.css` */
  readonly target: "inspector" | "palette" | "handles" | "diagram-label" | "diagram-path" | "save";
  /** Compares the situation with the one at the start of the step. */
  isDone(start: TourSituation, now: TourSituation): boolean;
}

/** The user tries out everything in the sample project. */
export const TOUR_STEPS: readonly TourStep[] = [
  {
    id: "select",
    target: "inspector",
    isDone: (_start, { project, selectedIds }) => project.nodes.some(({ id }) => selectedIds.includes(id)),
  },
  {
    id: "add",
    target: "palette",
    isDone: (start, now) => now.project.nodes.length > start.project.nodes.length,
  },
  { id: "rename", target: "inspector", isDone: hasChangedNode(({ name }) => name) },
  {
    id: "connect",
    target: "handles",
    isDone: (start, now) => now.project.connections.length > start.project.connections.length,
  },
  { id: "status", target: "inspector", isDone: hasChangedNode(({ stage }) => stage) },
  { id: "open", target: "diagram-label", isDone: (_start, { diagram }) => diagram !== null },
  { id: "back", target: "diagram-path", isDone: (_start, { diagram }) => diagram === null },
  { id: "finish", target: "save", isDone: () => true },
];

function hasChangedNode(read: (node: Project["nodes"][number]) => unknown): TourStep["isDone"] {
  return (start, now) => {
    const before = new Map(start.project.nodes.map((node) => [node.id, read(node)]));
    return now.project.nodes.some((node) => before.has(node.id) && before.get(node.id) !== read(node));
  };
}
