import { createId } from "@protonode/core";
import { useId, useRef } from "react";
import { useMessages } from "../i18n/messages.tsx";

export interface TextFieldProps {
  label: string;
  value: string;
  placeholder?: string;
  multiline?: boolean;
  /** `editKey` stays the same while the field has the focus, so that typing becomes one undo step. */
  onChange(value: string, editKey: string): void;
  /** Shows a button to remove the field. */
  onRemove?(): void;
}

export function TextField({ label, value, placeholder, multiline = false, onChange, onRemove }: TextFieldProps) {
  const messages = useMessages().inspector;
  const id = useId();
  const editKey = useRef("");
  const Input = multiline ? "textarea" : "input";

  return (
    <div className="pn-field">
      <label className="pn-field-label" htmlFor={id}>
        {label}
      </label>
      <div className="pn-row">
        <Input
          id={id}
          value={value}
          placeholder={placeholder}
          onFocus={() => {
            editKey.current = createId();
          }}
          onChange={(event) => onChange(event.target.value, editKey.current)}
        />
        {onRemove && (
          <button type="button" aria-label={messages.removeProperty(label)} onClick={onRemove}>
            ×
          </button>
        )}
      </div>
    </div>
  );
}
