import {
  diagramContents,
  diagramOf,
  frameOperations,
  representativesIn,
  type Operation,
  type Project,
  type SearchResult,
} from "@protonode/core";
import { useNodeSize } from "../canvas/useNodeSize.ts";
import { useSelect } from "../canvas/useSelect.ts";

/** Returns a function that opens the diagram of a search result, selects the result and moves it into view. */
export function useReveal(
  project: Project,
  openDiagram: (diagram: string | null) => void,
  onChange: (operations: readonly Operation[]) => void,
): (result: SearchResult) => void {
  const sizeOf = useNodeSize();
  const select = useSelect();

  const show = (diagram: string | null, id: string, elements: readonly string[]) => {
    const contents = diagramContents(project, diagram);
    const hidingGroups = contents.nodes.filter((node) => elements.includes(node.id)).map(({ group }) => group);
    onChange(
      contents.groups
        .filter((group) => group.isCollapsed && hidingGroups.includes(group.id))
        .flatMap((group) => frameOperations(contents, group.id, { isCollapsed: false }, sizeOf)),
    );
    openDiagram(diagram);
    select(id, elements);
  };

  return (result) => {
    if (result.kind === "node") return show(result.node.diagram, result.node.id, [result.node.id]);
    if (result.kind === "group") return show(result.group.diagram, result.group.id, [result.group.id]);

    const { connection } = result;
    const diagram = diagramOf(project, connection);
    const representative = representativesIn(project, diagram);
    const ends = [representative(connection.from), representative(connection.to)].filter((id) => id !== null);
    const [first, second] = ends;
    // A connection between a node and something in its own diagram has no line.
    show(diagram, first !== undefined && first === second ? first : connection.id, ends);
  };
}
