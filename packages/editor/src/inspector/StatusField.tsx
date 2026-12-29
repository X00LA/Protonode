import {
  NODE_FLAGS,
  NODE_STAGES,
  statusChanges,
  statusesOf,
  type NodeStatus,
  type Operation,
  type ProjectNode,
} from "@protonode/core";
import { useMessages } from "../i18n/messages.tsx";
import { StatusIcon } from "../status/StatusIcon.tsx";

export interface StatusFieldProps {
  /** One or more nodes, which are changed together. */
  nodes: readonly ProjectNode[];
  onChange(operations: readonly Operation[]): void;
}

/** Checkboxes for the stage and the flags. Choosing a stage clears the previous one. */
export function StatusField({ nodes, onChange }: StatusFieldProps) {
  const { statuses: names, inspector: messages } = useMessages();

  const checkbox = (status: NodeStatus) => {
    const count = nodes.filter((node) => statusesOf(node).includes(status)).length;
    return (
      <label key={status} className="pn-status">
        <input
          type="checkbox"
          name={status}
          checked={count === nodes.length}
          ref={(input) => {
            // Only some of the nodes have it. Not available as an attribute.
            if (input) input.indeterminate = count > 0 && count < nodes.length;
          }}
          onChange={(event) =>
            onChange(
              nodes
                .filter((node) => statusesOf(node).includes(status) !== event.target.checked)
                .map((node) => ({
                  kind: "updateNode",
                  id: node.id,
                  changes: statusChanges(node, status, event.target.checked),
                })),
            )
          }
        />
        <StatusIcon status={status} />
        <span>{names[status]}</span>
      </label>
    );
  };

  return (
    <>
      <fieldset className="pn-field">
        <legend className="pn-field-label">{messages.stage}</legend>
        <div className="pn-statuses">{NODE_STAGES.map(checkbox)}</div>
      </fieldset>
      <fieldset className="pn-field">
        <legend className="pn-field-label">{messages.flags}</legend>
        <div className="pn-statuses">{NODE_FLAGS.map(checkbox)}</div>
      </fieldset>
    </>
  );
}
