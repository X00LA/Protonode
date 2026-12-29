import { frameOperations, searchProject, statusesOf, type Operation, type Project, type SearchResult } from "@protonode/core";
import type { Messages } from "@protonode/i18n";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useNodeSize } from "../canvas/useNodeSize.ts";
import { useSelect } from "../canvas/useSelect.ts";
import { useMessages } from "../i18n/messages.tsx";
import { typeStyle } from "../settings/nodeColors.ts";
import { StatusIcons } from "../status/StatusIcon.tsx";
import { useTypes, type ShownTypes } from "../types/projectTypes.tsx";

const MAX_RESULTS = 50;

export interface SearchBoxProps {
  project: Project;
  onChange(operations: readonly Operation[]): void;
}

/** Search field with a list of matching nodes, groups and connections. Choosing one selects it and moves it into view. */
export function SearchBox({ project, onChange }: SearchBoxProps) {
  const messages = useMessages();
  const types = useTypes();
  const select = useSelect();
  const sizeOf = useNodeSize();
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  const names = {
    nodeTypes: types.nodeTypeNames,
    connectionTypes: types.connectionTypeNames,
    statuses: messages.statuses,
  };
  const results = isOpen ? searchProject(project, query, names).slice(0, MAX_RESULTS) : [];
  const isListVisible = isOpen && query.trim() !== "";

  useEffect(() => {
    const focusOnShortcut = (event: globalThis.KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "f") return;
      if (event.target instanceof Element && event.target.closest("dialog")) return;
      event.preventDefault();
      input.current?.select();
    };
    window.addEventListener("keydown", focusOnShortcut);
    return () => window.removeEventListener("keydown", focusOnShortcut);
  }, []);

  const choose = (result: SearchResult) => {
    const id = idOf(result);
    const elements = result.kind === "connection" ? [result.connection.from, result.connection.to] : [id];
    // The result might be hidden in a collapsed group.
    const groups = project.nodes.filter((node) => elements.includes(node.id)).map(({ group }) => group);
    onChange(
      project.groups
        .filter((group) => group.isCollapsed && groups.includes(group.id))
        .flatMap(({ id }) => frameOperations(project, id, { isCollapsed: false }, sizeOf)),
    );
    select(id, elements);
    setIsOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const active = results[activeIndex];
    if (event.key === "ArrowDown") setActiveIndex(Math.min(activeIndex + 1, results.length - 1));
    else if (event.key === "ArrowUp") setActiveIndex(Math.max(activeIndex - 1, 0));
    else if (event.key === "Enter" && active) choose(active);
    else if (event.key === "Escape") setIsOpen(false);
    else return;
    event.preventDefault();
  };

  return (
    <div className="pn-search">
      <input
        ref={input}
        type="search"
        role="combobox"
        aria-label={messages.search.label}
        aria-keyshortcuts="Control+F"
        aria-expanded={isListVisible}
        aria-controls={listId}
        aria-activedescendant={results.length > 0 ? `${listId}-${activeIndex}` : undefined}
        placeholder={messages.search.label}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActiveIndex(0);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setIsOpen(false)}
        onKeyDown={onKeyDown}
      />
      {isListVisible && (
        <ul id={listId} className="pn-search-results" role="listbox" aria-label={messages.search.results}>
          {results.map((result, index) => (
            <li
              key={idOf(result)}
              ref={index === activeIndex ? scrollIntoView : undefined}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              // Keeps the focus in the field, which would close the list before the click arrives.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(result)}
            >
              <ResultText result={result} project={project} messages={messages} types={types} />
            </li>
          ))}
          {results.length === 0 && <li className="pn-hint">{messages.search.noResults}</li>}
        </ul>
      )}
    </div>
  );
}

interface ResultTextProps {
  result: SearchResult;
  project: Project;
  messages: Messages;
  types: ShownTypes;
}

function ResultText({ result, project, messages, types }: ResultTextProps) {
  if (result.kind === "node") {
    const { name, type } = result.node;
    return (
      <>
        <span className="pn-search-color" style={typeStyle(types.nodeTypes.get(type)?.color)} />
        <span>{name || messages.inspector.unnamed}</span>
        <StatusIcons statuses={statusesOf(result.node)} />
        <span className="pn-search-type">{types.nodeTypeNames[type]}</span>
      </>
    );
  }
  if (result.kind === "group") {
    return (
      <>
        <span className="pn-search-color" style={typeStyle(result.group.color)} />
        <span>{result.group.name}</span>
        <span className="pn-search-type">{messages.groups.title}</span>
      </>
    );
  }
  const { from, to, type, label } = result.connection;
  const nameOf = (id: string) => project.nodes.find((node) => node.id === id)?.name || messages.inspector.unnamed;
  return (
    <>
      <span>
        {nameOf(from)} → {nameOf(to)}
      </span>
      <span className="pn-search-type">{label || types.connectionTypeNames[type]}</span>
    </>
  );
}

function idOf(result: SearchResult): string {
  switch (result.kind) {
    case "node":
      return result.node.id;
    case "group":
      return result.group.id;
    case "connection":
      return result.connection.id;
  }
}

function scrollIntoView(element: HTMLElement | null): void {
  element?.scrollIntoView({ block: "nearest" });
}
