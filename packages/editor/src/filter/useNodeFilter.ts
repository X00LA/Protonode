import {
  EMPTY_FILTER,
  isBuiltInNodeType,
  isFilterEmpty,
  matchesFilter,
  type NodeFilter,
  type Project,
} from "@protonode/core";
import type { Edge } from "@xyflow/react";
import { useMemo, useState } from "react";
import type { FlowNode } from "../canvas/flowElements.ts";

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

/** The filter belongs to the view. It is not saved, and never changes the project. */
export function useNodeFilter(project: Project): FilterState & {
  apply(nodes: FlowNode[], edges: Edge[]): { nodes: FlowNode[]; edges: Edge[] };
} {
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

  const others = useMemo(
    () =>
      new Set(
        project.nodes.filter((node) => filteredIds.has(node.id) && !matchesFilter(node, filter)).map(({ id }) => id),
      ),
    [project.nodes, filteredIds, filter],
  );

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
 */
function markOthers(nodes: FlowNode[], edges: Edge[], others: ReadonlySet<string>, hidesOthers: boolean) {
  const mark = hidesOthers ? hide : fade;
  const visible = new Set(nodes.filter(({ id, selected }) => selected || !others.has(id)).map(({ id }) => id));
  for (const { selected, source, target } of edges) {
    if (selected) visible.add(source).add(target);
  }
  return {
    nodes: nodes.map((node) => (visible.has(node.id) ? unmark(node) : mark(node))),
    edges: edges.map((edge) =>
      edge.selected || (visible.has(edge.source) && visible.has(edge.target)) ? unmark(edge) : mark(edge),
    ),
  };
}

const fade = createMark({ className: "pn-faded" });

// Not selectable, so that a selection by mouse never contains, and deletes, something hidden.
const hide = createMark({ className: "pn-hidden", selectable: false });

/** Changes by React Flow, such as a selection by the search, can bring marked copies back into the state. */
function unmark<T extends FlowNode | Edge>(element: T): T {
  return element.className === undefined ? element : show(element);
}

const show = createMark({ className: undefined, selectable: undefined });

/** The same element always gets the same copy, so that React Flow only updates what has changed. */
function createMark(changes: { className: string | undefined; selectable?: boolean | undefined }) {
  const copies = new WeakMap<object, object>();
  return <T extends FlowNode | Edge>(element: T): T => {
    let copy = copies.get(element) as T | undefined;
    if (!copy) {
      copy = { ...element, ...changes };
      copies.set(element, copy);
    }
    return copy;
  };
}
