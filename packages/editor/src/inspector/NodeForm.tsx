import {
  statusesOf,
  type NodeChanges,
  type NodeStatus,
  type Operation,
  type ProjectNode,
  type TypeField,
} from "@protonode/core";
import type { ReactNode } from "react";
import { useMessages } from "../i18n/messages.tsx";
import { StatusIcon } from "../status/StatusIcon.tsx";
import { useTypes } from "../types/projectTypes.tsx";
import { AddField } from "./AddField.tsx";
import { DescriptionField } from "./DescriptionField.tsx";
import { ImagesField } from "./ImagesField.tsx";
import { PropertyField } from "./PropertyField.tsx";
import { SelectField } from "./SelectField.tsx";
import { StatusField } from "./StatusField.tsx";
import { TagList } from "./TagList.tsx";
import { TextField } from "./TextField.tsx";

export interface NodeFormProps {
  node: ProjectNode;
  onChange(changes: NodeChanges, editKey?: string): void;
  onChangeStatus(operations: readonly Operation[]): void;
  onAddImages(files: readonly File[]): void;
  /** Fields for the diagram */
  children: ReactNode;
}

export function NodeForm({ node, onChange, onChangeStatus, onAddImages, children }: NodeFormProps) {
  const messages = useMessages().inspector;
  const { nodeTypes, nodeTypeNames } = useTypes();

  return (
    <>
      <SelectField
        label={messages.type}
        value={node.type}
        options={[...nodeTypes.keys()]}
        optionLabels={nodeTypeNames}
        onChange={(type) => onChange({ type })}
      />
      <TextField label={messages.name} value={node.name} onChange={(name, editKey) => onChange({ name }, editKey)} />
      <StatusField nodes={[node]} onChange={onChangeStatus} />
      <DescriptionField
        value={node.description}
        onChange={(description, editKey) => onChange({ description }, editKey)}
      />
      <ImagesField images={node.images} onAdd={onAddImages} onChange={(images) => onChange({ images })} />
      <Tags statuses={statusesOf(node)} tags={node.tags} onChange={(tags) => onChange({ tags })} />
      <Properties
        fields={nodeTypes.get(node.type)?.fields ?? []}
        properties={node.properties}
        onChange={(properties, editKey) => onChange({ properties }, editKey)}
      />
      {children}
    </>
  );
}

interface TagsProps {
  /** Shown as tags as well. They follow the status and cannot be removed here. */
  statuses: readonly NodeStatus[];
  tags: readonly string[];
  onChange(tags: readonly string[]): void;
}

function Tags({ statuses, tags, onChange }: TagsProps) {
  const { statuses: statusNames, inspector: messages } = useMessages();

  return (
    <fieldset className="pn-field">
      <legend className="pn-field-label">{messages.tags}</legend>
      <TagList
        tags={tags}
        removeLabel={messages.removeTag}
        onRemove={(tag) => onChange(tags.filter((other) => other !== tag))}
      >
        {statuses.map((status) => (
          <li key={`status ${status}`} className="pn-tag pn-tag-status" title={messages.statusTag(statusNames[status])}>
            <StatusIcon status={status} />
            {statusNames[status]}
          </li>
        ))}
      </TagList>
      <AddField
        label={messages.newTag}
        existing={[...statuses.map((status) => statusNames[status]), ...tags]}
        onAdd={(tag) => onChange([...tags, tag])}
      />
    </fieldset>
  );
}

interface PropertiesProps {
  /** Properties that belong to the type. They are always shown, even without a value. */
  fields: readonly TypeField[];
  properties: Readonly<Record<string, string>>;
  onChange(properties: Readonly<Record<string, string>>, editKey?: string): void;
}

function Properties({ fields, properties, onChange }: PropertiesProps) {
  const messages = useMessages().inspector;
  const fieldNames = fields.map(({ name }) => name);
  const otherNames = Object.keys(properties).filter((name) => !fieldNames.includes(name));

  const remove = (name: string) =>
    onChange(Object.fromEntries(Object.entries(properties).filter(([other]) => other !== name)));

  return (
    <fieldset className="pn-field">
      <legend className="pn-field-label">{messages.properties}</legend>
      {fields.map((field) => (
        <PropertyField
          key={field.name}
          field={field}
          value={properties[field.name] ?? ""}
          onChange={(value, editKey) => onChange({ ...properties, [field.name]: value }, editKey)}
        />
      ))}
      {otherNames.map((name) => (
        <TextField
          key={name}
          label={name}
          value={properties[name] ?? ""}
          onChange={(value, editKey) => onChange({ ...properties, [name]: value }, editKey)}
          onRemove={() => remove(name)}
          removeLabel={messages.removeProperty(name)}
        />
      ))}
      <AddField
        label={messages.newProperty}
        existing={[...fieldNames, ...otherNames]}
        onAdd={(name) => onChange({ ...properties, [name]: "" })}
      />
    </fieldset>
  );
}
