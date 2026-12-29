import type { Project } from "@protonode/core";
import { useNodes } from "@xyflow/react";
import { useState } from "react";
import { useMessages } from "../i18n/messages.tsx";
import { HelpText } from "./HelpText.tsx";
import { TOUR_STEPS, type TourSituation } from "./tourSteps.ts";

export interface TourProps {
  project: Project;
  diagram: string | null;
  onEnd(): void;
}

/** Bar with the steps of the introduction. It notices when the user has done what a step asks for. */
export function Tour({ project, diagram, onEnd }: TourProps) {
  const messages = useMessages().tour;
  const selectedIds = useNodes().filter(({ selected }) => selected).map(({ id }) => id);
  const now: TourSituation = { project, diagram, selectedIds };
  const [progress, setProgress] = useState({ index: 0, start: now, isDone: false });

  const step = TOUR_STEPS[progress.index]!;
  const isLast = progress.index === TOUR_STEPS.length - 1;
  // A step stays done, even if the user undoes it.
  if (!progress.isDone && step.isDone(progress.start, now)) setProgress({ ...progress, isDone: true });

  const goOn = () => {
    if (isLast) onEnd();
    else setProgress({ index: progress.index + 1, start: now, isDone: false });
  };

  return (
    <section className="pn-tour" data-target={step.target} data-done={progress.isDone} aria-label={messages.title}>
      <span className="pn-tour-count">{messages.step(progress.index + 1, TOUR_STEPS.length)}</span>
      <p role="status">
        <HelpText text={messages.steps[step.id]} />
        {progress.isDone && !isLast && <span className="pn-tour-done"> ✓ {messages.done}</span>}
      </p>
      {!isLast && (
        <button type="button" onClick={onEnd}>
          {messages.end}
        </button>
      )}
      <button type="button" className={progress.isDone ? "pn-primary" : undefined} onClick={goOn}>
        {isLast ? messages.finish : progress.isDone ? messages.next : messages.skip}
      </button>
    </section>
  );
}
