import { searchProject, statusesOf, type Project, type SearchResult } from "@protonode/core";
import type { Messages } from "@protonode/i18n";
import { useReactFlow } from "@xyflow/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useMessages } from "../i18n/messages.tsx";
import { nodeTypeStyle } from "../settings/nodeColors.ts";
import { StatusIcons } from "../status/StatusIcon.tsx";

const MAX_RESULTS = 50;

/** Search field with a list of matching nodes and connections. Choosing one selects it and moves it into view. */
export function SearchBox({ project }: { project: Project }) {
  const messages = useMessages();
  const { setNodes, setEdges, fitView } = useReactFlow();
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  const results = isOpen ? searchProject(project, query, messages).slice(0, MAX_RESULTS) : [];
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
    const id = result.kind === "node" ? result.node.id : result.connection.id;
    const visibleNodes = result.kind === "node" ? [id] : [result.connection.from, result.connection.to];
    setNodes((nodes) => nodes.map((node) => ({ ...node, selected: node.id === id })));
    setEdges((edges) => edges.map((edge) => ({ ...edge, selected: edge.id === id })));
    void fitView({ nodes: visibleNodes.map((nodeId) => ({ id: nodeId })), maxZoom: 1, duration: 300 });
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
              key={result.kind === "node" ? result.node.id : result.connection.id}
              ref={index === activeIndex ? scrollIntoView : undefined}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              // Keeps the focus in the field, which would close the list before the click arrives.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(result)}
            >
              <ResultText result={result} project={project} messages={messages} />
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
}

function ResultText({ result, project, messages }: ResultTextProps) {
  if (result.kind === "node") {
    const { name, type } = result.node;
    return (
      <>
        <span className="pn-search-color" style={nodeTypeStyle(type)} />
        <span>{name || messages.inspector.unnamed}</span>
        <StatusIcons statuses={statusesOf(result.node)} />
        <span className="pn-search-type">{messages.nodeTypes[type]}</span>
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
      <span className="pn-search-type">{label || messages.connectionTypes[type]}</span>
    </>
  );
}

function scrollIntoView(element: HTMLElement | null): void {
  element?.scrollIntoView({ block: "nearest" });
}
