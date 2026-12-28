import { NODE_TYPES, type NodeChanges, type ProjectNode } from "@protonode/core";
import { NODE_TYPE_LABELS } from "../labels.ts";
import { AddField } from "./AddField.tsx";
import { SelectField } from "./SelectField.tsx";
import { TextField } from "./TextField.tsx";

export interface NodeFormProps {
  node: ProjectNode;
  onChange(changes: NodeChanges, editKey?: string): void;
}

export function NodeForm({ node, onChange }: NodeFormProps) {
  return (
    <>
      <SelectField
        label="Type"
        value={node.type}
        options={NODE_TYPES}
        optionLabels={NODE_TYPE_LABELS}
        onChange={(type) => onChange({ type })}
      />
      <TextField label="Name" value={node.name} onChange={(name, editKey) => onChange({ name }, editKey)} />
      <TextField
        label="Description"
        multiline
        value={node.description}
        onChange={(description, editKey) => onChange({ description }, editKey)}
      />
      <Tags tags={node.tags} onChange={(tags) => onChange({ tags })} />
      <Properties
        properties={node.properties}
        onChange={(properties, editKey) => onChange({ properties }, editKey)}
      />
    </>
  );
}

interface TagsProps {
  tags: readonly string[];
  onChange(tags: readonly string[]): void;
}

function Tags({ tags, onChange }: TagsProps) {
  return (
    <fieldset className="pn-field">
      <legend className="pn-field-label">Tags</legend>
      {tags.length > 0 && (
        <ul className="pn-tags">
          {tags.map((tag) => (
            <li key={tag} className="pn-tag">
              {tag}
              <button
                type="button"
                aria-label={`Remove tag ${tag}`}
                onClick={() => onChange(tags.filter((other) => other !== tag))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <AddField label="New tag" existing={tags} onAdd={(tag) => onChange([...tags, tag])} />
    </fieldset>
  );
}

interface PropertiesProps {
  properties: Readonly<Record<string, string>>;
  onChange(properties: Readonly<Record<string, string>>, editKey?: string): void;
}

function Properties({ properties, onChange }: PropertiesProps) {
  const names = Object.keys(properties);

  const remove = (name: string) =>
    onChange(Object.fromEntries(Object.entries(properties).filter(([other]) => other !== name)));

  return (
    <fieldset className="pn-field">
      <legend className="pn-field-label">Properties</legend>
      {names.map((name) => (
        <TextField
          key={name}
          label={name}
          value={properties[name] ?? ""}
          onChange={(value, editKey) => onChange({ ...properties, [name]: value }, editKey)}
          onRemove={() => remove(name)}
        />
      ))}
      <AddField label="New property" existing={names} onAdd={(name) => onChange({ ...properties, [name]: "" })} />
    </fieldset>
  );
}
