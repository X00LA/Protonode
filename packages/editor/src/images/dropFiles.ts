import type { DragEvent } from "react";

/** Event handlers for an area where files can be dropped. `accepts` decides for the element under the pointer. */
export function dropFiles(accepts: (target: Element) => boolean, onDrop: (files: File[], target: Element) => void) {
  return {
    onDragOver: (event: DragEvent) => {
      if (!event.dataTransfer.types.includes("Files")) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = accepts(event.target as Element) ? "copy" : "none";
    },
    onDrop: (event: DragEvent) => {
      if (event.dataTransfer.files.length === 0) return;
      event.preventDefault();
      const target = event.target as Element;
      if (accepts(target)) onDrop([...event.dataTransfer.files], target);
    },
  };
}
