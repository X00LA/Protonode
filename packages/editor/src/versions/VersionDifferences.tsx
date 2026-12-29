import { compareProjects, hasDifferences, type Project, type ProjectNode } from "@protonode/core";
import { useMemo } from "react";
import { useMessages } from "../i18n/messages.tsx";

/** Lists what is different in a version compared to the open project. */
export function VersionDifferences({ version, project }: { version: Project; project: Project }) {
  const messages = useMessages().versions;
  const differences = useMemo(() => compareProjects(version, project), [version, project]);
  if (!hasDifferences(differences)) return <p className="pn-version-text">{messages.same}</p>;

  return (
    <>
      <NodeNames title={messages.onlyInVersion} nodes={differences.onlyInFirst} />
      <NodeNames title={messages.onlyInProject} nodes={differences.onlyInSecond} />
      <NodeNames title={messages.changed} nodes={differences.changed} />
      {differences.connectionCount > 0 && (
        <p className="pn-version-text">{messages.connections(differences.connectionCount)}</p>
      )}
      {differences.hasOthers && <p className="pn-version-text">{messages.others}</p>}
    </>
  );
}

function NodeNames({ title, nodes }: { title: string; nodes: readonly ProjectNode[] }) {
  const { unnamed } = useMessages().inspector;
  if (nodes.length === 0) return null;
  return (
    <div className="pn-field">
      <span className="pn-field-label">
        {title} ({nodes.length})
      </span>
      <ul className="pn-tags">
        {nodes.map(({ id, name }) => (
          <li key={id} className="pn-tag pn-version-node">
            {name || unnamed}
          </li>
        ))}
      </ul>
    </div>
  );
}
