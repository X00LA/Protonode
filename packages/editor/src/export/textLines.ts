export interface TextLine {
  readonly text: string;
  /** Position in the window */
  readonly bounds: DOMRect;
  /** Distance from the top of `bounds` to the baseline, without zoom */
  readonly ascent: number;
}

/** Splits the text of an element into lines, exactly where the browser has wrapped it. */
export function textLines(element: Element): TextLine[] {
  const node = element.firstChild;
  if (!(node instanceof Text)) return [];
  const ascent = ascentOf(element);
  const lines: { text: string; bounds: DOMRect }[] = [];
  const range = document.createRange();

  for (const { segment, index } of new Intl.Segmenter().segment(node.data)) {
    range.setStart(node, index);
    range.setEnd(node, index + segment.length);
    const bounds = range.getBoundingClientRect();
    const line = lines.at(-1);
    // Spaces at the end of a line have no size of their own.
    if (line && (bounds.width === 0 || bounds.top < line.bounds.bottom - bounds.height / 2)) line.text += segment;
    else if (bounds.width > 0) lines.push({ text: segment, bounds });
  }
  return lines.map(({ text, bounds }) => ({ text: text.trimEnd(), bounds, ascent }));
}

function ascentOf(element: Element): number {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) throw new Error("Out of memory");
  const { fontWeight, fontSize, fontFamily } = getComputedStyle(element);
  context.font = `${fontWeight} ${fontSize} ${fontFamily}`;
  return context.measureText("x").fontBoundingBoxAscent;
}
