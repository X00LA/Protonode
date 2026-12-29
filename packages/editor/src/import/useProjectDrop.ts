import { ARCHIVE_EXTENSION } from "@protonode/core";
import { useEffect, useRef } from "react";

/** Opens project files that are dropped anywhere in the window. Images are handled by the canvas. */
export function useProjectDrop(onImport: (file: File) => void): void {
  const latest = useRef(onImport);
  useEffect(() => {
    latest.current = onImport;
  });

  useEffect(() => {
    const allow = (event: DragEvent) => {
      const items = [...(event.dataTransfer?.items ?? [])];
      // The name is only known after dropping. The computer does not know a type for project files.
      const mayBeProject = items.length === 1 && items[0]!.kind === "file" && !items[0]!.type.startsWith("image/");
      if (!mayBeProject) return;
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer!.dropEffect = "copy";
    };
    const drop = (event: DragEvent) => {
      const files = [...(event.dataTransfer?.files ?? [])];
      const file = files.find(({ name }) => [ARCHIVE_EXTENSION, ".zip"].some((end) => name.toLowerCase().endsWith(end)));
      if (!file) return;
      event.preventDefault();
      event.stopPropagation();
      latest.current(file);
    };
    // Before the handlers of the canvas
    window.addEventListener("dragover", allow, true);
    window.addEventListener("drop", drop, true);
    return () => {
      window.removeEventListener("dragover", allow, true);
      window.removeEventListener("drop", drop, true);
    };
  }, []);
}
