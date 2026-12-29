import { createId } from "@protonode/core";
import { useId, useRef } from "react";

export interface TextFieldProps {
  label: string;
  value: string;
  placeholder?: string;
  multiline?: boolean;
  autoFocus?: boolean;
  /** `editKey` stays the same while the field has the focus, so that typing becomes one undo step. */
  onChange(value: string, editKey: string): void;
  /** Shows a button to remove the field. */
  onRemove?(): void;
  removeLabel?: string;
  /** What is wrong with the value */
  error?: string;
}

export function TextField(props: TextFieldProps) {
  const { label, value, placeholder, multiline = false, autoFocus = false, onChange, onRemove, removeLabel, error } = props;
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
          autoFocus={autoFocus}
          aria-invalid={error !== undefined}
          aria-describedby={error === undefined ? undefined : `${id}-error`}
          onFocus={() => {
            editKey.current = createId();
          }}
          onChange={(event) => onChange(event.target.value, editKey.current)}
        />
        {onRemove && (
          <button type="button" aria-label={removeLabel} title={removeLabel} onClick={onRemove}>
            ×
          </button>
        )}
      </div>
      {error !== undefined && (
        <span id={`${id}-error`} className="pn-field-error">
          {error}
        </span>
      )}
    </div>
  );
}
