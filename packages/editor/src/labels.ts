import type { ConnectionType, NodeType } from "@protonode/core";

export const NODE_TYPE_LABELS: Record<NodeType, string> = {
  generic: "Node",
  character: "Character",
  location: "Location",
  item: "Item",
  mechanic: "Mechanic",
  level: "Level",
  story: "Story element",
};

export const CONNECTION_TYPE_LABELS: Record<ConnectionType, string> = {
  related: "is related to",
  requires: "requires",
  unlocks: "unlocks",
  "located-in": "is located in",
};
