export type HelpTextPart =
  | { readonly kind: "text"; readonly text: string }
  /** A text of the interface, for example "toolbar.save" */
  | { readonly kind: "label"; readonly path: string }
  /** For example "Ctrl+S" */
  | { readonly kind: "keys"; readonly keys: string };

/** Help texts contain labels as `{toolbar.save}` and keys as `[Ctrl+S]`. */
export function splitHelpText(text: string): HelpTextPart[] {
  return text
    .split(/(\{[^}]+\}|\[[^\]]+\])/)
    .filter((part) => part !== "")
    .map((part) => {
      if (part.startsWith("{")) return { kind: "label", path: part.slice(1, -1) };
      if (part.startsWith("[")) return { kind: "keys", keys: part.slice(1, -1) };
      return { kind: "text", text: part };
    });
}
