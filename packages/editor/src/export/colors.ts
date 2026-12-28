let context: CanvasRenderingContext2D | null = null;

/**
 * Color of an element as it is shown, or `null` if it is transparent.
 * The result is always a plain hex color, because many programs do not know newer CSS colors such as `color-mix`.
 */
export function colorOf(element: Element, property: string): string | null {
  context ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Out of memory");
  context.clearRect(0, 0, 1, 1);
  context.fillStyle = getComputedStyle(element).getPropertyValue(property);
  context.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0, alpha = 0] = context.getImageData(0, 0, 1, 1).data;
  if (alpha === 0) return null;
  return `#${[red, green, blue].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}
