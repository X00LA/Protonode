import { describe, expect, it } from "vitest";
import { createNode, statusChanges, statusesOf } from "../src/index.ts";

const node = createNode("mechanic", "Jump", { x: 0, y: 0 });

describe("status of nodes", () => {
  it("is empty for new nodes", () => {
    expect(statusesOf(node)).toEqual([]);
  });

  it("lists flags by importance, then the stage", () => {
    expect(statusesOf({ stage: "finished", flags: ["on-hold", "bugged"] })).toEqual(["bugged", "on-hold", "finished"]);
  });

  it("replaces the stage, because there is only one", () => {
    expect(statusChanges({ ...node, stage: "idea" }, "planned", true)).toEqual({ stage: "planned" });
  });

  it("only turns off the given stage", () => {
    expect(statusChanges({ ...node, stage: "idea" }, "idea", false)).toEqual({ stage: null });
    expect(statusChanges({ ...node, stage: "idea" }, "planned", false)).toEqual({ stage: "idea" });
  });

  it("combines flags without duplicates", () => {
    const flagged = { ...node, flags: ["on-hold"] as const };
    expect(statusChanges(flagged, "bugged", true)).toEqual({ flags: ["bugged", "on-hold"] });
    expect(statusChanges(flagged, "on-hold", true)).toEqual({ flags: ["on-hold"] });
    expect(statusChanges(flagged, "on-hold", false)).toEqual({ flags: [] });
  });
});
