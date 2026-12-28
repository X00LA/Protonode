import { NODE_TYPES, type NodeChanges, type ProjectNode } from "@protonode/core";
import { useMessages } from "../i18n/messages.tsx";
import { AddField } from "./AddField.tsx";
import { DescriptionField } from "./DescriptionField.tsx";
import { ImagesField } from "./ImagesField.tsx";
import { SelectField } from "./SelectField.tsx";
import { TextField } from "./TextField.tsx";

export interface NodeFormProps {
  node: ProjectNode;
  onChange(changes: NodeChanges, editKey?: string): void;
  onAddImages(files: readonly File[]): void;
}

export function NodeForm({ node, onChange, onAddImages }: NodeFormProps) {
  const { nodeTypes, inspector: messages } = useMessages();

  return (
    <>
      <SelectField
        label={messages.type}
        value={node.type}
        options={NODE_TYPES}
        optionLabels={nodeTypes}
        onChange={(type) => onChange({ type })}
      />
      <TextField label={messages.name} value={node.name} onChange={(name, editKey) => onChange({ name }, editKey)} />
      <DescriptionField
        value={node.description}
        onChange={(description, editKey) => onChange({ description }, editKey)}
      />
      <ImagesField images={node.images} onAdd={onAddImages} onChange={(images) => onChange({ images })} />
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
  const messages = useMessages().inspector;

  return (
    <fieldset className="pn-field">
      <legend className="pn-field-label">{messages.tags}</legend>
      {tags.length > 0 && (
        <ul className="pn-tags">
          {tags.map((tag) => (
            <li key={tag} className="pn-tag">
              {tag}
              <button
                type="button"
                aria-label={messages.removeTag(tag)}
                onClick={() => onChange(tags.filter((other) => other !== tag))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <AddField label={messages.newTag} existing={tags} onAdd={(tag) => onChange([...tags, tag])} />
    </fieldset>
  );
}

interface PropertiesProps {
  properties: Readonly<Record<string, string>>;
  onChange(properties: Readonly<Record<string, string>>, editKey?: string): void;
}

function Properties({ properties, onChange }: PropertiesProps) {
  const messages = useMessages().inspector;
  const names = Object.keys(properties);

  const remove = (name: string) =>
    onChange(Object.fromEntries(Object.entries(properties).filter(([other]) => other !== name)));

  return (
    <fieldset className="pn-field">
      <legend className="pn-field-label">{messages.properties}</legend>
      {names.map((name) => (
        <TextField
          key={name}
          label={name}
          value={properties[name] ?? ""}
          onChange={(value, editKey) => onChange({ ...properties, [name]: value }, editKey)}
          onRemove={() => remove(name)}
        />
      ))}
      <AddField
        label={messages.newProperty}
        existing={names}
        onAdd={(name) => onChange({ ...properties, [name]: "" })}
      />
    </fieldset>
  );
}
