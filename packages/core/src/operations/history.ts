import type { Project } from "../model/project.ts";
import { applyOperation, invertOperation, type Operation } from "./operations.ts";

/** Operations that belong together and are undone in one step. */
type Step = readonly Operation[];

export interface History {
  readonly project: Project;
  readonly undoSteps: readonly Step[];
  readonly redoSteps: readonly Step[];
}

export function createHistory(project: Project): History {
  return { project, undoSteps: [], redoSteps: [] };
}

export function applyStep(history: History, step: Step): History {
  if (step.length === 0) return history;
  const { project, inverse } = run(history.project, step);
  return { project, undoSteps: [...history.undoSteps, inverse], redoSteps: [] };
}

export function undo(history: History): History {
  const step = history.undoSteps.at(-1);
  if (!step) return history;
  const { project, inverse } = run(history.project, step);
  return {
    project,
    undoSteps: history.undoSteps.slice(0, -1),
    redoSteps: [...history.redoSteps, inverse],
  };
}

export function redo(history: History): History {
  const step = history.redoSteps.at(-1);
  if (!step) return history;
  const { project, inverse } = run(history.project, step);
  return {
    project,
    undoSteps: [...history.undoSteps, inverse],
    redoSteps: history.redoSteps.slice(0, -1),
  };
}

function run(start: Project, step: Step): { project: Project; inverse: Step } {
  let project = start;
  const inverse: Operation[] = [];
  for (const operation of step) {
    inverse.unshift(invertOperation(project, operation));
    project = applyOperation(project, operation);
  }
  return { project, inverse };
}
