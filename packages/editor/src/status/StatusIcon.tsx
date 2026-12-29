import type { NodeStatus } from "@protonode/core";
import { useMessages } from "../i18n/messages.tsx";
import { STATUS_LOOKS, statusStyle } from "./statusStyle.ts";

/** Colored icon of a status. The export draws the same shapes. */
export function StatusIcon({ status }: { status: NodeStatus }) {
  return (
    <svg className="pn-status-icon" viewBox="0 0 16 16" style={statusStyle(status)} aria-hidden="true">
      <circle cx={8} cy={8} r={8} />
      <path d={STATUS_LOOKS[status].icon} />
    </svg>
  );
}

/** Icons that show their names to screen readers and under the mouse pointer. */
export function StatusIcons({ statuses }: { statuses: readonly NodeStatus[] }) {
  const names = useMessages().statuses;
  if (statuses.length === 0) return null;

  return (
    <span className="pn-status-icons">
      {statuses.map((status) => (
        <span key={status} role="img" aria-label={names[status]} title={names[status]}>
          <StatusIcon status={status} />
        </span>
      ))}
    </span>
  );
}
