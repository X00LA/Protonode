import { useMessages } from "../i18n/messages.tsx";

export interface EmptyProjectHintProps {
  onStartTour(): void;
  onOpenSample(): void;
}

/** Shows new users how to begin, as long as the project is empty. */
export function EmptyProjectHint({ onStartTour, onOpenSample }: EmptyProjectHintProps) {
  const messages = useMessages().help;

  return (
    <div className="pn-empty-hint nokey">
      <p>{messages.emptyProject}</p>
      <div>
        <button type="button" onClick={onStartTour}>
          {messages.startTour}
        </button>
        <button type="button" onClick={onOpenSample}>
          {messages.openSample}
        </button>
      </div>
    </div>
  );
}
