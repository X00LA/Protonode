import { IMPORT_EXTENSIONS } from "@protonode/core";
import { useRef } from "react";
import { useMessages } from "../i18n/messages.tsx";

/** Lets the user choose a project file or one of another program. */
export function ImportButton({ onImport }: { onImport(file: File): void }) {
  const messages = useMessages().toolbar;
  const input = useRef<HTMLInputElement>(null);

  return (
    <>
      <button type="button" onClick={() => input.current?.click()}>
        {messages.import}
      </button>
      <input
        ref={input}
        type="file"
        accept={IMPORT_EXTENSIONS.join()}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          // So that the same file can be chosen again.
          event.target.value = "";
          if (file) onImport(file);
        }}
      />
    </>
  );
}
