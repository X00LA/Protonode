import { strToU8, unzipSync, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  createImageName,
  createNode,
  createProject,
  packProject,
  ProjectFormatError,
  serializeProject,
  unpackProject,
  type Project,
} from "../src/index.ts";

const [first, second] = [createImageName("image/png"), createImageName("image/webp")];
const project: Project = {
  ...createProject("Schloss Übersee 城"),
  nodes: [{ ...createNode("character", "Hero", { x: 1, y: 2 }), images: [first, second] }],
};
const image = new Uint8Array([1, 2, 3]);
const json = strToU8(serializeProject(project));

describe("a project in one file", () => {
  it("contains the project and its images", () => {
    const unpacked = unpackProject(packProject(project, new Map([[first, image], [second, image]])));
    expect(unpacked.project).toEqual(project);
    expect([...unpacked.images]).toEqual([[first, image], [second, image]]);
  });

  it("is a ZIP archive with the same contents as a project folder", () => {
    const files = unzipSync(packProject(project, new Map([[first, image]])));
    expect(files).toEqual({ "protonode.json": json, [`images/${first}`]: image });
  });

  it("can be opened without some of its images", () => {
    expect(unpackProject(packProject(project, new Map([[second, image]]))).images.size).toBe(1);
  });

  it("can be a zipped project folder", () => {
    const folder = {
      "game/protonode.json": json,
      [`game/images/${first}`]: image,
      "game/versions/2026-12-29T13-05-07-123Z.json": strToU8("{"),
    };
    const unpacked = unpackProject(zipSync(folder));
    expect(unpacked.project).toEqual(project);
    expect([...unpacked.images.keys()]).toEqual([first]);
  });

  it("does not bring along other files", () => {
    const others = { "images/../../evil.exe": image, "images/holiday.png": image, [`other/${first}`]: image };
    expect(unpackProject(zipSync({ "protonode.json": json, ...others })).images.size).toBe(0);
  });
});

describe("invalid files", () => {
  const packed = packProject(project, new Map([[first, image]]));
  it.each([
    ["no archive", strToU8("Hello")],
    ["an empty file", new Uint8Array()],
    ["half a file", packed.slice(0, packed.length / 2)],
    ["another archive", zipSync({ "readme.txt": image })],
    ["several projects", zipSync({ "a/protonode.json": json, "b/protonode.json": json })],
    ["an invalid project", zipSync({ "protonode.json": strToU8("{}") })],
  ])("rejects %s", (_name, content) => {
    expect(() => unpackProject(content)).toThrow(ProjectFormatError);
  });

  it("rejects contents that would fill the memory", () => {
    // Pretends that the project file has 2 MB and becomes 1.9 GB, which is possible for ZIP archives.
    const content = zipSync({ "protonode.json": json, other: [new Uint8Array(2_000_000), { level: 0 }] });
    const view = new DataView(content.buffer, content.byteOffset);
    const listOfContents = view.getUint32(content.length - 6, true);
    view.setUint32(listOfContents + 20, 1_900_000, true);
    view.setUint32(listOfContents + 24, 1_900_000_000, true);
    expect(() => unpackProject(content)).toThrow("too large");
  });

  it("leaves out images that are too large", () => {
    const large = packProject(project, new Map([[first, new Uint8Array(20 * 1024 * 1024 + 1)], [second, image]]));
    expect([...unpackProject(large).images.keys()]).toEqual([second]);
  });
});
