import { expect, it, vi } from "vitest";
import { findStartFile } from "../src/main/startFile.ts";

vi.mock("electron", () => ({ ipcMain: {} }));

it("finds the project file among the arguments", () => {
  expect(findStartFile(["--no-sandbox", "C:\\my games\\Town.protonode"])).toBe("C:\\my games\\Town.protonode");
  expect(findStartFile(["town.PROTONODE"])).toBe("town.PROTONODE");
});

it("ignores everything else", () => {
  expect(findStartFile([])).toBe(null);
  expect(findStartFile([".", "protonode.json", "--file=x.protonode"])).toBe(null);
});
