/** New types and groups get these colors in turn. */
const NEW_COLORS = ["#d6457a", "#2f9e8f", "#c77d0a", "#5b63d3", "#7a9a1f", "#a34fc0", "#3a8fc7", "#b5533c"];

/** A color that is not in use yet, as long as there is one. */
export function nextColor(existing: readonly { readonly color: string }[]): string {
  const unused = NEW_COLORS.find((color) => existing.every((other) => other.color !== color));
  return unused ?? NEW_COLORS[existing.length % NEW_COLORS.length] ?? "#6b7080";
}
