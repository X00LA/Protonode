import { type ConnectionChanges, type ProjectConnection } from "@protonode/core";
import { useMessages } from "../i18n/messages.tsx";
import { useTypes } from "../types/projectTypes.tsx";
import { SelectField } from "./SelectField.tsx";
import { TextField } from "./TextField.tsx";

export interface ConnectionFormProps {
  connection: ProjectConnection;
  fromName: string;
  toName: string;
  onChange(changes: ConnectionChanges, editKey?: string): void;
}

export function ConnectionForm({ connection, fromName, toName, onChange }: ConnectionFormProps) {
  const messages = useMessages().inspector;
  const { connectionTypeNames } = useTypes();

  return (
    <>
      <p className="pn-connection-ends">
        {fromName || messages.unnamed} → {toName || messages.unnamed}
      </p>
      <SelectField
        label={messages.connectionType}
        value={connection.type}
        options={Object.keys(connectionTypeNames)}
        optionLabels={connectionTypeNames}
        onChange={(type) => onChange({ type })}
      />
      <TextField
        label={messages.label}
        value={connection.label}
        // Without a label, the canvas shows the type.
        placeholder={connectionTypeNames[connection.type] ?? ""}
        onChange={(label, editKey) => onChange({ label }, editKey)}
      />
    </>
  );
}
