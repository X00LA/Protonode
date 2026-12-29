import type { Messages } from "@protonode/i18n";
import { useState } from "react";
import { Dialog } from "../dialog/Dialog.tsx";
import { useMessages } from "../i18n/messages.tsx";
import { HelpText, Keys } from "./HelpText.tsx";

export interface HelpDialogProps {
  onStartTour(): void;
  onOpenSample(): void;
  onClose(): void;
}

type Topic = keyof Messages["help"]["topics"];

/** Explains Protonode by topic, and leads to the introduction and the sample project. */
export function HelpDialog({ onStartTour, onOpenSample, onClose }: HelpDialogProps) {
  const messages = useMessages();
  const { topics } = messages.help;
  const [chosen, setChosen] = useState<Topic | "shortcuts">("nodes");

  const titleOf = (topic: typeof chosen) => (topic === "shortcuts" ? messages.help.shortcuts : topics[topic].title);
  const topicButton = (topic: typeof chosen) => (
    <li key={topic}>
      <button type="button" aria-current={topic === chosen ? "true" : undefined} onClick={() => setChosen(topic)}>
        {titleOf(topic)}
      </button>
    </li>
  );

  return (
    <Dialog
      title={messages.help.title}
      isWide
      onClose={onClose}
      actions={(close) => (
        <>
          <button
            type="button"
            onClick={() => {
              close();
              onOpenSample();
            }}
          >
            {messages.help.openSample}
          </button>
          <button
            type="button"
            onClick={() => {
              close();
              onStartTour();
            }}
          >
            {messages.help.startTour}
          </button>
          <button type="button" className="pn-primary" onClick={close}>
            {messages.settings.close}
          </button>
        </>
      )}
    >
      <div className="pn-help">
        <ul className="pn-help-topics">
          {(Object.keys(topics) as Topic[]).map(topicButton)}
          {topicButton("shortcuts")}
        </ul>
        {/* A new key, so that every topic starts at the top. It can be scrolled with the keyboard. */}
        <div key={chosen} className="pn-help-text" role="region" aria-label={titleOf(chosen)} tabIndex={0}>
          {chosen === "shortcuts" ? (
            <Shortcuts />
          ) : (
            <>
              <h3>{topics[chosen].title}</h3>
              {topics[chosen].texts.map((text) => (
                <p key={text}>
                  <HelpText text={text} />
                </p>
              ))}
            </>
          )}
        </div>
      </div>
    </Dialog>
  );
}

function Shortcuts() {
  const { toolbar, help, search, groups } = useMessages();
  const shortcuts: readonly [keys: readonly string[], action: string][] = [
    [["Ctrl+N"], toolbar.new],
    [["Ctrl+O"], toolbar.open],
    [["Ctrl+S"], toolbar.save],
    [["Ctrl+Z"], toolbar.undo],
    [["Ctrl+Y", "Ctrl+Shift+Z"], toolbar.redo],
    [["Ctrl+F"], search.label],
    [["Ctrl+G"], groups.groupNodes],
    [["Shift+drag"], help.actions.selectSeveral],
    [["Ctrl+click"], help.actions.addToSelection],
    [["↑", "↓", "←", "→"], help.actions.moveSelection],
    [["Delete"], help.actions.deleteSelection],
    [["F1"], help.title],
  ];

  return (
    <>
      <h3>{help.shortcuts}</h3>
      <table>
        <tbody>
          {shortcuts.map(([combinations, action]) => (
            <tr key={action}>
              <th scope="row">{action}</th>
              <td>
                {combinations.map((keys) => (
                  <span key={keys} className="pn-keys">
                    <Keys keys={keys} />
                  </span>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
