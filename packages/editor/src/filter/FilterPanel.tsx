import { NODE_FLAGS, NODE_STAGES, type Project } from "@protonode/core";
import { Panel } from "@xyflow/react";
import { useId, useState, type ReactNode } from "react";
import { useMessages } from "../i18n/messages.tsx";
import { SelectField } from "../inspector/SelectField.tsx";
import { TextField } from "../inspector/TextField.tsx";
import { typeStyle } from "../settings/nodeColors.ts";
import { StatusIcon } from "../status/StatusIcon.tsx";
import { useTypes } from "../types/projectTypes.tsx";
import type { FilterState } from "./useNodeFilter.ts";

export interface FilterPanelProps {
  project: Project;
  state: FilterState;
}

/** Button on the canvas that opens the filter. */
export function FilterPanel({ project, state }: FilterPanelProps) {
  const messages = useMessages().filter;
  const [isOpen, setIsOpen] = useState(false);
  const optionsId = useId();

  return (
    // "nokey" keeps React Flow from deleting nodes while a button in the panel has the focus.
    <Panel position="top-right" className="pn-filter nokey">
      <div className="pn-filter-bar">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={optionsId}
          data-active={state.isActive}
          onClick={() => setIsOpen(!isOpen)}
        >
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M2 3H14L9.5 8.5V13L6.5 11.5V8.5Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
          {messages.title}
          {state.isActive && <span>{messages.matches(state.matchCount, project.nodes.length)}</span>}
        </button>
        {state.isActive && (
          <button type="button" aria-label={messages.clear} title={messages.clear} onClick={state.clear}>
            ×
          </button>
        )}
      </div>
      {isOpen && (
        <div id={optionsId} className="pn-filter-options">
          <FilterOptions project={project} state={state} />
        </div>
      )}
    </Panel>
  );
}

function FilterOptions({ project, state: { filter, change, hidesOthers, setHidesOthers } }: FilterPanelProps) {
  const messages = useMessages();
  const { nodeTypes, nodeTypeNames } = useTypes();
  // Chosen entries stay in the list, even if no node has them anymore.
  const tags = sorted([...project.nodes.flatMap((node) => node.tags), ...filter.tags]);
  const properties = sorted([
    ...project.nodes.flatMap((node) => Object.keys(node.properties)),
    ...(filter.property ? [filter.property.name] : []),
  ]);

  return (
    <>
      <Checkboxes
        label={messages.inspector.type}
        options={[...nodeTypes.keys()]}
        chosen={filter.types}
        describe={(type) => (
          <>
            <span className="pn-search-color" style={typeStyle(nodeTypes.get(type)?.color)} />
            <span>{nodeTypeNames[type]}</span>
          </>
        )}
        onChange={(types) => change({ types })}
      />
      <Checkboxes
        label={messages.inspector.stage}
        options={NODE_STAGES}
        chosen={filter.stages}
        describe={(stage) => (
          <>
            <StatusIcon status={stage} />
            <span>{messages.statuses[stage]}</span>
          </>
        )}
        onChange={(stages) => change({ stages })}
      />
      <Checkboxes
        label={messages.inspector.flags}
        options={NODE_FLAGS}
        chosen={filter.flags}
        describe={(flag) => (
          <>
            <StatusIcon status={flag} />
            <span>{messages.statuses[flag]}</span>
          </>
        )}
        onChange={(flags) => change({ flags })}
      />
      {tags.length > 0 && (
        <Checkboxes
          label={messages.inspector.tags}
          className="pn-checks-tags"
          options={tags}
          chosen={filter.tags}
          describe={(tag) => <span>{tag}</span>}
          onChange={(chosen) => change({ tags: chosen })}
        />
      )}
      {properties.length > 0 && (
        <SelectField
          label={messages.filter.property}
          value={filter.property?.name ?? ""}
          options={["", ...properties]}
          optionLabels={{ ...Object.fromEntries(properties.map((name) => [name, name])), "": messages.filter.any }}
          onChange={(name) => change({ property: name === "" ? null : { name, value: "" } })}
        />
      )}
      {filter.property && (
        <TextField
          label={messages.filter.valueContains}
          value={filter.property.value}
          onChange={(value) => change({ property: filter.property && { ...filter.property, value } })}
        />
      )}
      <label className="pn-check pn-filter-hide">
        <input
          type="checkbox"
          name="hide-others"
          checked={hidesOthers}
          onChange={(event) => setHidesOthers(event.target.checked)}
        />
        <span>{messages.filter.hideOthers}</span>
      </label>
    </>
  );
}

interface CheckboxesProps<T extends string> {
  label: string;
  className?: string;
  options: readonly T[];
  chosen: readonly T[];
  describe(option: T): ReactNode;
  onChange(chosen: readonly T[]): void;
}

function Checkboxes<T extends string>({ label, className, options, chosen, describe, onChange }: CheckboxesProps<T>) {
  return (
    <fieldset className="pn-field">
      <legend className="pn-field-label">{label}</legend>
      <div className={className ? `pn-checks ${className}` : "pn-checks"}>
        {options.map((option) => (
          <label key={option} className="pn-check">
            <input
              type="checkbox"
              name={option}
              checked={chosen.includes(option)}
              onChange={(event) =>
                onChange(event.target.checked ? [...chosen, option] : chosen.filter((other) => other !== option))
              }
            />
            {describe(option)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function sorted(entries: readonly string[]): string[] {
  return [...new Set(entries)].sort((a, b) => a.localeCompare(b));
}
