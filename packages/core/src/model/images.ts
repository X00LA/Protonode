import { createId } from "./factories.ts";

/** Supported image formats, with the file extension used in projects. */
const IMAGE_FORMATS = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
} as const;

export type ImageType = keyof typeof IMAGE_FORMATS;

export const IMAGE_TYPES = Object.keys(IMAGE_FORMATS) as readonly ImageType[];

/** Largest allowed image, in bytes. */
export const MAX_IMAGE_SIZE = 20 * 1024 * 1024;

export function isImageType(type: string): type is ImageType {
  return Object.hasOwn(IMAGE_FORMATS, type);
}

/** Creates the file name for a new image. Names never change, and never belong to another image. */
export function createImageName(type: ImageType): string {
  return `${createId()}.${IMAGE_FORMATS[type]}`;
}

/** Only names made by `createImageName` are valid, so a name can never point to another file or folder. */
export function isImageName(name: string): boolean {
  return /^[0-9a-f]{32}\.(png|jpg|gif|webp)$/.test(name);
}

export function imageTypeOf(name: string): ImageType {
  const extension = name.split(".").at(-1);
  const type = IMAGE_TYPES.find((candidate) => IMAGE_FORMATS[candidate] === extension);
  if (!type) throw new TypeError(`Unknown image format: ${name}`);
  return type;
}
