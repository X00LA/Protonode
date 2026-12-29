import type { ReactNode } from "react";

export interface TagListProps {
  tags: readonly string[];
  removeLabel(tag: string): string;
  onRemove(tag: string): void;
  /** List items that are shown first. */
  children?: ReactNode;
}

/** Short texts in a row, each with a button to remove it. */
export function TagList({ tags, removeLabel, onRemove, children }: TagListProps) {
  return (
    // Without entries, the style sheet hides the list.
    <ul className="pn-tags">
      {children}
      {tags.map((tag) => (
        <li key={`tag ${tag}`} className="pn-tag">
          {tag}
          <button type="button" aria-label={removeLabel(tag)} onClick={() => onRemove(tag)}>
            ×
          </button>
        </li>
      ))}
    </ul>
  );
}
