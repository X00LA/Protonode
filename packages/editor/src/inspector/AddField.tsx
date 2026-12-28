import { useState } from "react";
import { useMessages } from "../i18n/messages.tsx";

export interface AddFieldProps {
  label: string;
  /** Entries that cannot be added again. */
  existing: readonly string[];
  onAdd(entry: string): void;
}

/** Input with a button that adds an entry to a list. */
export function AddField({ label, existing, onAdd }: AddFieldProps) {
  const messages = useMessages().inspector;
  const [text, setText] = useState("");
  const entry = text.trim();
  const canAdd = entry !== "" && !existing.includes(entry);

  return (
    <form
      className="pn-row"
      onSubmit={(event) => {
        event.preventDefault();
        if (!canAdd) return;
        onAdd(entry);
        setText("");
      }}
    >
      <input aria-label={label} placeholder={label} value={text} onChange={(event) => setText(event.target.value)} />
      <button type="submit" disabled={!canAdd}>
        {messages.add}
      </button>
    </form>
  );
}
