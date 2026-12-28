import { CONNECTION_TYPES, type ConnectionChanges, type ProjectConnection } from "@protonode/core";
import { useMessages } from "../i18n/messages.tsx";
import { SelectField } from "./SelectField.tsx";
import { TextField } from "./TextField.tsx";

export interface ConnectionFormProps {
  connection: ProjectConnection;
  fromName: string;
  toName: string;
  onChange(changes: ConnectionChanges, editKey?: string): void;
}

export function ConnectionForm({ connection, fromName, toName, onChange }: ConnectionFormProps) {
  const { connectionTypes, inspector: messages } = useMessages();

  return (
    <>
      <p className="pn-connection-ends">
        {fromName || messages.unnamed} → {toName || messages.unnamed}
      </p>
      <SelectField
        label={messages.connectionType}
        value={connection.type}
        options={CONNECTION_TYPES}
        optionLabels={connectionTypes}
        onChange={(type) => onChange({ type })}
      />
      <TextField
        label={messages.label}
        value={connection.label}
        // Without a label, the canvas shows the type.
        placeholder={connectionTypes[connection.type]}
        onChange={(label, editKey) => onChange({ label }, editKey)}
      />
    </>
  );
}
