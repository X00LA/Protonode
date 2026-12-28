import { Editor } from "@protonode/editor";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createDesktopStorage } from "./desktopStorage.ts";
import "./page.css";

const storage = createDesktopStorage(window.desktopBridge);
const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

createRoot(root).render(
  <StrictMode>
    <Editor storage={storage} onAppearanceChange={window.desktopBridge.setAppearance} />
  </StrictMode>,
);
