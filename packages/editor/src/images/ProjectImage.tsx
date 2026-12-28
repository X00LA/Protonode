import { createContext, useContext, useEffect, useState } from "react";
import { useMessages } from "../i18n/messages.tsx";
import type { ImageStore } from "./ImageStore.ts";

/** Images of the open project */
export const ImagesContext = createContext<ImageStore | null>(null);

export interface ProjectImageProps {
  name: string;
  alt: string;
}

/** Shows an image of the project, or a note if its file is missing. */
export function ProjectImage({ name, alt }: ProjectImageProps) {
  const images = useContext(ImagesContext);
  const messages = useMessages().inspector;
  const [url, setUrl] = useState<string | null>(null);
  const [isMissing, setIsMissing] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    setUrl(null);
    setIsMissing(false);
    images?.url(name).then(
      (loaded) => isCurrent && setUrl(loaded),
      () => isCurrent && setIsMissing(true),
    );
    return () => {
      isCurrent = false;
    };
  }, [images, name]);

  if (isMissing) return <span className="pn-image pn-image-missing">{messages.imageMissing}</span>;
  // Not draggable, so that the node can be dragged by its image.
  return url ? <img className="pn-image" src={url} alt={alt} draggable={false} /> : <span className="pn-image" />;
}
