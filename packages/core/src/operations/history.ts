import type { Project } from "../model/project.ts";
import { applyOperation, invertOperation, type Operation } from "./operations.ts";

/** Operations that belong together and are undone in one step. */
interface Step {
  readonly operations: readonly Operation[];
  /** Revision of the project after this step has been run. */
  readonly revision: number;
}

export interface History {
  readonly project: Project;
  /**
   * Number of the current state of the project. Undo and redo return to the earlier number,
   * so comparing it with the saved revision shows whether there are unsaved changes.
   */
  readonly revision: number;
  readonly lastRevision: number;
  readonly undoSteps: readonly Step[];
  readonly redoSteps: readonly Step[];
  /** Key of the edit that further changes can be merged into, see `applyStep`. */
  readonly openEdit: string | null;
}

export function createHistory(project: Project): History {
  return { project, revision: 0, lastRevision: 0, undoSteps: [], redoSteps: [], openEdit: null };
}

/**
 * Applies operations as one undo step.
 *
 * Changes with the same `editKey` in a row become a single undo step, for example while typing in a text field.
 * They all have to change the same values of the same node or connection.
 */
export function applyStep(
  history: History,
  operations: readonly Operation[],
  editKey: string | null = null,
): History {
  if (operations.length === 0) return history;
  const { project, inverse } = run(history.project, operations);
  const revision = history.lastRevision + 1;
  const continuesEdit = editKey !== null && editKey === history.openEdit;
  return {
    project,
    revision,
    lastRevision: revision,
    // The first undo step of an edit already leads back to the state before it.
    undoSteps: continuesEdit
      ? history.undoSteps
      : [...history.undoSteps, { operations: inverse, revision: history.revision }],
    redoSteps: [],
    openEdit: editKey,
  };
}

export function undo(history: History): History {
  const step = history.undoSteps.at(-1);
  if (!step) return history;
  const { project, inverse } = run(history.project, step.operations);
  return {
    ...history,
    project,
    revision: step.revision,
    undoSteps: history.undoSteps.slice(0, -1),
    redoSteps: [...history.redoSteps, { operations: inverse, revision: history.revision }],
    openEdit: null,
  };
}

export function redo(history: History): History {
  const step = history.redoSteps.at(-1);
  if (!step) return history;
  const { project, inverse } = run(history.project, step.operations);
  return {
    ...history,
    project,
    revision: step.revision,
    undoSteps: [...history.undoSteps, { operations: inverse, revision: history.revision }],
    redoSteps: history.redoSteps.slice(0, -1),
    openEdit: null,
  };
}

/** Images of all nodes, including those that undo or redo can still bring back. */
export function imagesInHistory({ project, undoSteps, redoSteps }: History): string[] {
  const operations = [...undoSteps, ...redoSteps].flatMap((step) => step.operations);
  return [
    ...new Set([
      ...project.nodes.flatMap(({ images }) => images),
      ...operations.flatMap((operation) => {
        if (operation.kind === "addNode") return operation.node.images;
        if (operation.kind === "replaceContents") return operation.contents.nodes.flatMap(({ images }) => images);
        if (operation.kind === "updateNode") return operation.changes.images ?? [];
        return [];
      }),
    ]),
  ];
}

function run(start: Project, operations: readonly Operation[]): { project: Project; inverse: Operation[] } {
  let project = start;
  const inverse: Operation[] = [];
  for (const operation of operations) {
    inverse.unshift(invertOperation(project, operation));
    project = applyOperation(project, operation);
  }
  return { project, inverse };
}
