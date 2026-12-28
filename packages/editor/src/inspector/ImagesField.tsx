import { IMAGE_TYPES } from "@protonode/core";
import { useRef } from "react";
import { useMessages } from "../i18n/messages.tsx";
import { dropFiles } from "../images/dropFiles.ts";
import { ProjectImage } from "../images/ProjectImage.tsx";

export interface ImagesFieldProps {
  /** Names of the images. The first one is also shown on the canvas. */
  images: readonly string[];
  onAdd(files: readonly File[]): void;
  onChange(images: readonly string[]): void;
}

export function ImagesField({ images, onAdd, onChange }: ImagesFieldProps) {
  const messages = useMessages().inspector;
  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <fieldset className="pn-field" {...dropFiles(() => true, onAdd)}>
      <legend className="pn-field-label">{messages.images}</legend>
      {images.length > 0 && (
        <ul className="pn-images">
          {images.map((name, index) => {
            const others = images.filter((other) => other !== name);
            return (
              <li key={name}>
                <ProjectImage name={name} alt={messages.image(index + 1)} />
                <span className="pn-image-actions">
                  {index > 0 && (
                    <IconButton
                      icon="★"
                      label={messages.showOnNode(index + 1)}
                      onClick={() => onChange([name, ...others])}
                    />
                  )}
                  <IconButton icon="×" label={messages.removeImage(index + 1)} onClick={() => onChange(others)} />
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <button type="button" onClick={() => fileInput.current?.click()}>
        {messages.addImages}
      </button>
      <input
        ref={fileInput}
        type="file"
        accept={IMAGE_TYPES.join()}
        multiple
        hidden
        onChange={(event) => {
          onAdd([...(event.target.files ?? [])]);
          // Otherwise, choosing the same file again would not be noticed.
          event.target.value = "";
        }}
      />
    </fieldset>
  );
}

function IconButton({ icon, label, onClick }: { icon: string; label: string; onClick(): void }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick}>
      {icon}
    </button>
  );
}
