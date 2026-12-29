import type { GroupChanges, ProjectGroup } from "@protonode/core";
import { useMessages } from "../i18n/messages.tsx";
import { ColorField } from "./ColorField.tsx";
import { TextField } from "./TextField.tsx";

export interface GroupFormProps {
  group: ProjectGroup;
  nodeCount: number;
  onChange(changes: GroupChanges, editKey?: string): void;
}

export function GroupForm({ group, nodeCount, onChange }: GroupFormProps) {
  const messages = useMessages();

  return (
    <>
      <p className="pn-hint">
        {messages.groups.title} · {messages.groups.nodeCount(nodeCount)}
      </p>
      <TextField
        label={messages.inspector.name}
        value={group.name}
        onChange={(name, editKey) => onChange({ name }, editKey)}
      />
      {/* Trying out colors is one undo step. */}
      <ColorField
        label={messages.types.color}
        value={group.color}
        onChange={(color) => onChange({ color }, `color ${group.id}`)}
      />
      <p className="pn-hint">{messages.groups.hint}</p>
    </>
  );
}
