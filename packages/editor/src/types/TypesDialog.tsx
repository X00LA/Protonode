import {
  connectionTypeRemoval,
  createConnectionType,
  createNodeType,
  FIELD_KINDS,
  nodeTypeRemoval,
  type ConnectionType,
  type FieldKind,
  type NodeType,
  type Operation,
  type Project,
  type TypeField,
} from "@protonode/core";
import { useState, type ReactNode } from "react";
import { Dialog } from "../dialog/Dialog.tsx";
import { useMessages } from "../i18n/messages.tsx";
import { AddField } from "../inspector/AddField.tsx";
import { TagList } from "../inspector/TagList.tsx";
import { TextField } from "../inspector/TextField.tsx";
import { typeStyle } from "../settings/nodeColors.ts";

/** New types get these colors in turn. */
const NEW_TYPE_COLORS = ["#d6457a", "#2f9e8f", "#c77d0a", "#5b63d3", "#7a9a1f", "#a34fc0", "#3a8fc7", "#b5533c"];

export interface TypesDialogProps {
  project: Project;
  onChange(operations: readonly Operation[], editKey?: string): void;
  onClose(): void;
}

/** Adds, changes and deletes the types of the project. Every change takes effect at once and can be undone. */
export function TypesDialog({ project, onChange, onClose }: TypesDialogProps) {
  const messages = useMessages();
  // The name of a new type can be typed right away.
  const [newId, setNewId] = useState<string | null>(null);

  const addNodeType = () => {
    const nodeType = createNodeType(nextColor(project.nodeTypes));
    setNewId(nodeType.id);
    onChange([{ kind: "addNodeType", nodeType }]);
  };
  const addConnectionType = () => {
    const connectionType = createConnectionType(nextColor(project.connectionTypes));
    setNewId(connectionType.id);
    onChange([{ kind: "addConnectionType", connectionType }]);
  };

  return (
    <Dialog
      title={messages.types.title}
      onClose={onClose}
      actions={(close) => (
        <button type="button" className="pn-primary" onClick={close}>
          {messages.settings.close}
        </button>
      )}
    >
      <fieldset className="pn-field pn-types">
        <legend className="pn-field-label">{messages.types.nodeTypes}</legend>
        {project.nodeTypes.map((type) => (
          <TypeForm
            key={type.id}
            type={type}
            isNew={type.id === newId}
            onChange={(changes, editKey) => onChange([{ kind: "updateNodeType", id: type.id, changes }], editKey)}
            onRemove={() => onChange(nodeTypeRemoval(project, type.id))}
          >
            <Fields
              type={type}
              onChange={(fields) => onChange([{ kind: "updateNodeType", id: type.id, changes: { fields } }])}
            />
          </TypeForm>
        ))}
        <button type="button" onClick={addNodeType}>
          + {messages.types.addNodeType}
        </button>
      </fieldset>
      <fieldset className="pn-field pn-types">
        <legend className="pn-field-label">{messages.types.connectionTypes}</legend>
        {project.connectionTypes.map((type) => (
          <TypeForm
            key={type.id}
            type={type}
            isNew={type.id === newId}
            onChange={(changes, editKey) => onChange([{ kind: "updateConnectionType", id: type.id, changes }], editKey)}
            onRemove={() => onChange(connectionTypeRemoval(project, type.id))}
          />
        ))}
        <button type="button" onClick={addConnectionType}>
          + {messages.types.addConnectionType}
        </button>
      </fieldset>
      <p className="pn-hint">{messages.types.removeHint}</p>
    </Dialog>
  );
}

interface TypeFormProps {
  type: ConnectionType;
  isNew: boolean;
  onChange(changes: { name?: string; color?: string }, editKey: string): void;
  onRemove(): void;
  children?: ReactNode;
}

/** Name and color, which both kinds of types have. */
function TypeForm({ type, isNew, onChange, onRemove, children }: TypeFormProps) {
  const messages = useMessages();

  return (
    <div className="pn-type" style={typeStyle(type.color)}>
      <div className="pn-type-head">
        <label className="pn-field">
          <span className="pn-field-label">{messages.types.color}</span>
          <input
            type="color"
            value={type.color}
            // Trying out colors is one undo step.
            onChange={(event) => onChange({ color: event.target.value }, `color ${type.id}`)}
          />
        </label>
        <TextField
          label={messages.inspector.name}
          value={type.name}
          autoFocus={isNew}
          onChange={(name, editKey) => onChange({ name }, editKey)}
          onRemove={onRemove}
          removeLabel={messages.types.remove(type.name || messages.inspector.unnamed)}
        />
      </div>
      {children}
    </div>
  );
}

function Fields({ type: { fields }, onChange }: { type: NodeType; onChange(fields: readonly TypeField[]): void }) {
  const messages = useMessages().types;

  return (
    <fieldset className="pn-field">
      <legend className="pn-field-label">{messages.fields}</legend>
      {fields.map((field) => (
        <FieldForm
          key={field.name}
          field={field}
          onChange={(next) => onChange(fields.map((other) => (other === field ? next : other)))}
          onRemove={() => onChange(fields.filter((other) => other !== field))}
        />
      ))}
      <AddField
        label={messages.newField}
        existing={fields.map(({ name }) => name)}
        onAdd={(name) => onChange([...fields, { name, kind: "text" }])}
      />
    </fieldset>
  );
}

interface FieldFormProps {
  field: TypeField;
  onChange(field: TypeField): void;
  onRemove(): void;
}

function FieldForm({ field, onChange, onRemove }: FieldFormProps) {
  const messages = useMessages().types;
  const { name, kind } = field;

  return (
    <div className="pn-type-field">
      <div className="pn-row">
        <span className="pn-type-field-name">{name}</span>
        <select
          aria-label={messages.kindOf(name)}
          value={kind}
          onChange={(event) => onChange(fieldOfKind(name, event.target.value as FieldKind))}
        >
          {FIELD_KINDS.map((option) => (
            <option key={option} value={option}>
              {messages.kinds[option]}
            </option>
          ))}
        </select>
        <button type="button" aria-label={messages.removeField(name)} title={messages.removeField(name)} onClick={onRemove}>
          ×
        </button>
      </div>
      {kind === "choice" && (
        <>
          <TagList
            tags={field.options}
            removeLabel={messages.removeOption}
            onRemove={(option) => onChange({ ...field, options: field.options.filter((other) => other !== option) })}
          />
          <AddField
            label={messages.newOption(name)}
            existing={field.options}
            onAdd={(option) => onChange({ ...field, options: [...field.options, option] })}
          />
        </>
      )}
    </div>
  );
}

function fieldOfKind(name: string, kind: FieldKind): TypeField {
  return kind === "choice" ? { name, kind, options: [] } : { name, kind };
}

function nextColor(types: readonly { readonly color: string }[]): string {
  const unused = NEW_TYPE_COLORS.find((color) => types.every((type) => type.color !== color));
  return unused ?? NEW_TYPE_COLORS[types.length % NEW_TYPE_COLORS.length] ?? "#6b7080";
}
