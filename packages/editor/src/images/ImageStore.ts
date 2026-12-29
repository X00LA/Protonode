import { createImageName, imageTypeOf, isImageType, MAX_IMAGE_SIZE } from "@protonode/core";

/** Keeps the images of the open project: new ones until they are saved, stored ones once they have been shown. */
export class ImageStore {
  readonly #loadStored: (name: string) => Promise<Uint8Array<ArrayBuffer>>;
  readonly #images = new Map<string, Promise<Blob>>();
  readonly #urls = new Map<string, Promise<string>>();

  constructor(loadStored: (name: string) => Promise<Uint8Array<ArrayBuffer>>) {
    this.#loadStored = loadStored;
  }

  /** Returns the name of the new image, or `null` if the file is not a supported image. */
  async add(file: Blob): Promise<string | null> {
    if (!isImageType(file.type) || file.size > MAX_IMAGE_SIZE) return null;
    try {
      // The type only comes from the file extension. This checks whether the content really is an image.
      (await createImageBitmap(file)).close();
    } catch {
      return null;
    }
    const name = createImageName(file.type);
    // A copy, because the original file might be changed or deleted before the project is saved.
    this.#images.set(name, Promise.resolve(new Blob([await file.arrayBuffer()], { type: file.type })));
    return name;
  }

  /** Adds an image of a project that was not opened from the storage. */
  put(name: string, content: Uint8Array<ArrayBuffer>): void {
    this.#images.set(name, Promise.resolve(new Blob([content], { type: imageTypeOf(name) })));
  }

  /** Fails if the image is missing in the stored project. */
  load(name: string): Promise<Blob> {
    let image = this.#images.get(name);
    if (!image) {
      image = this.#loadStored(name).then((content) => new Blob([content], { type: imageTypeOf(name) }));
      this.#images.set(name, image);
      // Not kept, so that it can be tried again.
      image.catch(() => this.#images.delete(name));
    }
    return image;
  }

  /** Address to show the image with. */
  url(name: string): Promise<string> {
    let url = this.#urls.get(name);
    if (!url) {
      url = this.load(name).then((image) => URL.createObjectURL(image));
      this.#urls.set(name, url);
      url.catch(() => this.#urls.delete(name));
    }
    return url;
  }

  /** Content of an image that is already in memory, otherwise `null`. */
  async read(name: string): Promise<Uint8Array | null> {
    const image = await this.#images.get(name)?.catch(() => null);
    return image ? new Uint8Array(await image.arrayBuffer()) : null;
  }

  /** Frees the memory. The store cannot be used afterwards. */
  dispose(): void {
    for (const url of this.#urls.values()) url.then(URL.revokeObjectURL, () => {});
    this.#urls.clear();
    this.#images.clear();
  }
}
