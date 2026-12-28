import { CONNECTION_TYPES, type ConnectionChanges, type ProjectConnection } from "@protonode/core";
import { CONNECTION_TYPE_LABELS } from "../labels.ts";
import { SelectField } from "./SelectField.tsx";
import { TextField } from "./TextField.tsx";

export interface ConnectionFormProps {
  connection: ProjectConnection;
  fromName: string;
  toName: string;
  onChange(changes: ConnectionChanges, editKey?: string): void;
}

export function ConnectionForm({ connection, fromName, toName, onChange }: ConnectionFormProps) {
  return (
    <>
      <p className="pn-connection-ends">
        {fromName || "Unnamed"} → {toName || "Unnamed"}
      </p>
      <SelectField
        label="Connection type"
        value={connection.type}
        options={CONNECTION_TYPES}
        optionLabels={CONNECTION_TYPE_LABELS}
        onChange={(type) => onChange({ type })}
      />
      <TextField
        label="Label"
        value={connection.label}
        // Without a label, the canvas shows the type.
        placeholder={CONNECTION_TYPE_LABELS[connection.type]}
        onChange={(label, editKey) => onChange({ label }, editKey)}
      />
    </>
  );
}
