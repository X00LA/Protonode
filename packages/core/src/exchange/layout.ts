import type { Position, Size } from "../model/project.ts";

export interface LayoutBlock {
  readonly id: string;
  readonly size: Size;
}

const GAP = { x: 90, y: 40 };

/** Longer connections would need too much space. */
const MAX_PASSED_COLUMNS = 10;

/**
 * Places blocks that have no positions yet, so that connections lead from left to right.
 * Blocks without connections are put into a grid below.
 */
export function layoutBlocks(
  blocks: readonly LayoutBlock[],
  connections: readonly { readonly from: string; readonly to: string }[],
): Map<string, Position> {
  const known = new Set(blocks.map(({ id }) => id));
  const edges = connections.filter(({ from, to }) => from !== to && known.has(from) && known.has(to));
  const connected = new Set(edges.flatMap(({ from, to }) => [from, to]));
  const isolated = blocks.filter(({ id }) => !connected.has(id));

  const placed = placeColumns(columnsOf(blocks.filter(({ id }) => connected.has(id)), edges), 0);
  const columnCount = Math.ceil(Math.sqrt(isolated.length));
  const grid = Array.from({ length: columnCount }, (_, column) =>
    isolated.filter((_block, index) => index % columnCount === column),
  );
  return new Map([...placed.positions, ...placeColumns(grid, placed.height).positions]);
}

/** Every block is in a column to the right of those that lead to it. Circles are cut open somewhere. */
function columnsOf(blocks: readonly LayoutBlock[], edges: readonly { from: string; to: string }[]): LayoutBlock[][] {
  const before = Map.groupBy(edges, ({ to }) => to);
  const after = Map.groupBy(edges, ({ from }) => from);
  const waitingFor = new Map(blocks.map(({ id }) => [id, before.get(id)?.length ?? 0]));
  const columnOf = new Map<string, number>();
  const ready = blocks.filter(({ id }) => waitingFor.get(id) === 0).map(({ id }) => id);

  const placeReady = () => {
    // The list grows while it is worked off.
    for (const id of ready) {
      if (columnOf.has(id)) continue;
      const columns = (before.get(id) ?? []).map(({ from }) => columnOf.get(from) ?? -1);
      columnOf.set(id, Math.max(-1, ...columns) + 1);
      for (const { to } of after.get(id) ?? []) {
        waitingFor.set(to, waitingFor.get(to)! - 1);
        if (waitingFor.get(to) === 0) ready.push(to);
      }
    }
    ready.length = 0;
  };
  placeReady();
  for (const { id } of blocks) {
    if (columnOf.has(id)) continue;
    ready.push(id);
    placeReady();
  }

  const columns: LayoutBlock[][] = [];
  for (const block of blocks) (columns[columnOf.get(block.id)!] ??= []).push(block);

  // Connections that pass other columns get an empty place there. Otherwise, they could run behind a block.
  for (const [index, { from, to }] of edges.entries()) {
    const [start, end] = [columnOf.get(from)!, columnOf.get(to)!];
    if (end - start - 1 > MAX_PASSED_COLUMNS) continue;
    let previous = from;
    for (let column = start + 1; column < end; column++) {
      const id = `${index} passes ${column}`;
      columns[column]!.unshift({ id, size: { width: 0, height: 50 } });
      before.set(id, [{ from: previous, to: id }]);
      previous = id;
    }
    if (previous !== from) before.set(to, [...before.get(to)!, { from: previous, to }]);
  }

  // Next to the blocks that lead to them, so that fewer connections cross.
  const rowOf = new Map<string, number>();
  return Array.from(columns, (column = []) => {
    const rank = ({ id }: LayoutBlock) => {
      const rows = (before.get(id) ?? []).flatMap(({ from }) => rowOf.get(from) ?? []);
      return rows.length === 0 ? Infinity : rows.reduce((sum, row) => sum + row, 0) / rows.length;
    };
    const ranks = new Map(column.map((block) => [block.id, rank(block)]));
    const sorted = column.toSorted((a, b) => {
      const [first, second] = [ranks.get(a.id)!, ranks.get(b.id)!];
      return first === second ? 0 : first - second;
    });
    sorted.forEach(({ id }, row) => rowOf.set(id, row / sorted.length));
    return sorted;
  });
}

function placeColumns(columns: readonly LayoutBlock[][], top: number) {
  const positions = new Map<string, Position>();
  let x = 0;
  let height = top;
  for (const column of columns) {
    let y = top;
    for (const { id, size } of column) {
      positions.set(id, { x, y });
      y += size.height + GAP.y;
    }
    x += Math.max(0, ...column.map(({ size }) => size.width)) + GAP.x;
    height = Math.max(height, y);
  }
  return { positions, height };
}
