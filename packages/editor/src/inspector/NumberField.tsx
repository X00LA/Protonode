import { parseNumber } from "@protonode/core";
import { useMessages } from "../i18n/messages.tsx";
import { TextField } from "./TextField.tsx";

export interface NumberFieldProps {
  label: string;
  value: string;
  onChange(value: string, editKey: string): void;
}

/**
 * Text field that points out values that are not numbers. It never drops what was typed,
 * unlike the number field of the browser, which also ignores decimal commas in some languages.
 */
export function NumberField({ label, value, onChange }: NumberFieldProps) {
  const messages = useMessages().inspector;
  const isInvalid = value.trim() !== "" && parseNumber(value) === null;

  return (
    <TextField
      label={label}
      value={value}
      {...(isInvalid && { error: messages.notANumber })}
      onChange={(text, editKey) => onChange(text.replace(",", "."), editKey)}
    />
  );
}
