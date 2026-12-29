import {
  EMPTY_FILTER,
  isBuiltInNodeType,
  isFilterEmpty,
  matchesFilter,
  withOuterNodes,
  type NodeFilter,
  type Project,
} from "@protonode/core";
import { useMemo, useState } from "react";
import type { FlowEdge, FlowElement } from "../canvas/flowElements.ts";

export interface FilterState {
  filter: NodeFilter;
  isActive: boolean;
  /** Number of nodes that match. */
  matchCount: number;
  /** Other nodes are hidden completely instead of faded. */
  hidesOthers: boolean;
  change(changes: Partial<NodeFilter>): void;
  clear(): void;
  setHidesOthers(hidesOthers: boolean): void;
}

export interface AppliedFilter extends FilterState {
  apply(nodes: FlowElement[], edges: FlowEdge[]): { nodes: FlowElement[]; edges: FlowEdge[] };
}

/** The filter belongs to the view. It is not saved, and never changes the project. */
export function useNodeFilter(project: Project): AppliedFilter {
  const [chosenFilter, setFilter] = useState(EMPTY_FILTER);
  // Types that have been deleted in the meantime are left out.
  const filter = useMemo(() => {
    const exists = (type: string) => isBuiltInNodeType(type) || project.nodeTypes.some(({ id }) => id === type);
    return { ...chosenFilter, types: chosenFilter.types.filter(exists) };
  }, [chosenFilter, project.nodeTypes]);
  const [hidesOthers, setHidesOthers] = useState(false);
  // Nodes that are added later stay visible until the filter changes. Otherwise, they would vanish at once.
  const [filteredIds, setFilteredIds] = useState<ReadonlySet<string>>(new Set());
  const isActive = !isFilterEmpty(filter);

  const update = (next: NodeFilter) => {
    setFilter(next);
    setFilteredIds(new Set(project.nodes.map(({ id }) => id)));
  };

  const others = useMemo(() => {
    const matches = project.nodes.filter((node) => !filteredIds.has(node.id) || matchesFilter(node, filter));
    // Nodes with a match in their diagram lead the way to it.
    const wanted = withOuterNodes(project, matches.map(({ id }) => id));
    return new Set(project.nodes.filter(({ id }) => !wanted.has(id)).map(({ id }) => id));
  }, [project, filteredIds, filter]);

  return {
    filter,
    isActive,
    matchCount: useMemo(() => project.nodes.filter((node) => matchesFilter(node, filter)).length, [project.nodes, filter]),
    hidesOthers,
    change: (changes) => update({ ...filter, ...changes }),
    clear: () => update(EMPTY_FILTER),
    setHidesOthers,
    apply: (nodes, edges) => markOthers(nodes, edges, others, hidesOthers),
  };
}

/**
 * Fades or hides everything that does not match. The style sheet does this, because the export needs all elements.
 * Selected elements stay visible, so that nothing vanishes while it is edited or after it was found with the search.
 * Groups are visible as long as one of their nodes is, or if they are empty.
 */
function markOthers(nodes: FlowElement[], edges: FlowEdge[], others: ReadonlySet<string>, hidesOthers: boolean) {
  const mark = hidesOthers ? hide : fade;
  const projectNodes = nodes.filter(({ type }) => type === "project");
  const selected = new Set(nodes.filter((node) => node.selected).map(({ id }) => id));
  for (const edge of edges) if (edge.selected) selected.add(edge.source).add(edge.target);
  const isNodeVisible = (id: string) => selected.has(id) || !others.has(id);
  const isVisible = (element: FlowElement) => {
    if (element.type === "project" || selected.has(element.id)) return isNodeVisible(element.id);
    return (
      element.data.nodeCount === 0 ||
      projectNodes.some(({ id, parentId }) => parentId === element.id && isNodeVisible(id))
    );
  };
  return {
    nodes: nodes.map((node) => (isVisible(node) ? unmark(node) : mark(node))),
    edges: edges.map((edge) =>
      edge.selected || edge.data?.connections.some(({ from, to }) => isNodeVisible(from) && isNodeVisible(to))
        ? unmark(edge)
        : mark(edge),
    ),
  };
}

const fade = createMark({ className: "pn-faded" });

// Not selectable, so that a selection by mouse never contains, and deletes, something hidden.
const hide = createMark({ className: "pn-hidden", selectable: false });

/** Changes by React Flow, such as a selection by the search, can bring marked copies back into the state. */
function unmark<T extends FlowElement | FlowEdge>(element: T): T {
  return element.className === undefined ? element : show(element);
}

const show = createMark({ className: undefined, selectable: undefined });

/** The same element always gets the same copy, so that React Flow only updates what has changed. */
function createMark(changes: { className: string | undefined; selectable?: boolean | undefined }) {
  const copies = new WeakMap<object, object>();
  return <T extends FlowElement | FlowEdge>(element: T): T => {
    let copy = copies.get(element) as T | undefined;
    if (!copy) {
      copy = { ...element, ...changes };
      copies.set(element, copy);
    }
    return copy;
  };
}
