import { createContext } from "react";

/** Shows the diagram of a node, or the main diagram for `null`. */
export const OpenDiagramContext = createContext<(nodeId: string | null) => void>(() => {});
