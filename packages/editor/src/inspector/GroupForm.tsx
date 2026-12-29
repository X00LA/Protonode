import type { GroupChanges, ProjectGroup } from "@protonode/core";
import type { ReactNode } from "react";
import { useMessages } from "../i18n/messages.tsx";
import { ColorField } from "./ColorField.tsx";
import { TextField } from "./TextField.tsx";

export interface GroupFormProps {
  group: ProjectGroup;
  nodeCount: number;
  onChange(changes: GroupChanges, editKey?: string): void;
  /** Further fields */
  children: ReactNode;
}

export function GroupForm({ group, nodeCount, onChange, children }: GroupFormProps) {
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
      {children}
      <p className="pn-hint">{messages.groups.hint}</p>
    </>
  );
}
