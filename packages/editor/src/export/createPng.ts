import type { SvgImage } from "./createSvg.ts";

/** Pixels per unit of the canvas, so that texts are still sharp when zoomed in. */
const SCALE = 2;

/** Limits of the browser for the length of a side, and a limit for the memory that is needed. */
const MAX_SIDE = 16_384;
const MAX_PIXELS = 100_000_000;

/** Very large projects get fewer pixels per unit. */
export async function createPng({ content, width, height }: SvgImage): Promise<Uint8Array> {
  const scale = Math.min(SCALE, MAX_SIDE / Math.max(width, height), Math.sqrt(MAX_PIXELS / (width * height)));
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(width * scale);
  canvas.height = Math.floor(height * scale);

  const url = URL.createObjectURL(new Blob([content], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  } finally {
    URL.revokeObjectURL(url);
  }

  const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!png) throw new Error("Out of memory");
  return new Uint8Array(await png.arrayBuffer());
}
