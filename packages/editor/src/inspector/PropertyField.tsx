import type { TypeField } from "@protonode/core";
import { NumberField } from "./NumberField.tsx";
import { SelectField } from "./SelectField.tsx";
import { TextField } from "./TextField.tsx";

export interface PropertyFieldProps {
  field: TypeField;
  value: string;
  onChange(value: string, editKey?: string): void;
}

/** Input for a field of a type, depending on its kind. */
export function PropertyField({ field, value, onChange }: PropertyFieldProps) {
  const { name } = field;
  if (field.kind !== "choice") {
    const Input = field.kind === "number" ? NumberField : TextField;
    return <Input label={name} value={value} onChange={onChange} />;
  }

  // A value that is not an option, for example because the option was removed, is kept until another one is chosen.
  const options = [...new Set(["", ...field.options, value])];
  return (
    <SelectField
      label={name}
      value={value}
      options={options}
      optionLabels={{ ...Object.fromEntries(options.map((option) => [option, option])), "": "–" }}
      onChange={(option) => onChange(option)}
    />
  );
}
