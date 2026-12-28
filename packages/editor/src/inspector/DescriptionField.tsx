import { useState } from "react";
import { useMessages } from "../i18n/messages.tsx";
import { Markdown } from "../markdown/Markdown.tsx";
import { TextField } from "./TextField.tsx";

export interface DescriptionFieldProps {
  value: string;
  onChange(value: string, editKey: string): void;
}

/** Shows an existing description formatted, and as a text field for editing. */
export function DescriptionField({ value, onChange }: DescriptionFieldProps) {
  const messages = useMessages().inspector;
  const [isEditing, setIsEditing] = useState(false);
  const showsText = isEditing || value === "";

  return (
    <div className="pn-description">
      {showsText ? (
        <TextField
          label={messages.description}
          placeholder={messages.descriptionHint}
          multiline
          value={value}
          onChange={(next, editKey) => {
            setIsEditing(true);
            onChange(next, editKey);
          }}
        />
      ) : (
        <div className="pn-field">
          <span className="pn-field-label">{messages.description}</span>
          <Markdown text={value} />
        </div>
      )}
      {value !== "" && (
        <button type="button" className="pn-description-switch" onClick={() => setIsEditing(!isEditing)}>
          {isEditing ? messages.preview : messages.edit}
        </button>
      )}
    </div>
  );
}
