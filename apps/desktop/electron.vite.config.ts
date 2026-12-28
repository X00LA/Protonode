import react from "@vitejs/plugin-react";
import { defineConfig } from "electron-vite";
import type { Plugin } from "vite";

/** Only for builds: in development, Vite needs inline scripts for live updates. */
const contentSecurityPolicy: Plugin = {
  name: "content-security-policy",
  apply: "build",
  transformIndexHtml: () => [
    {
      tag: "meta",
      attrs: {
        "http-equiv": "Content-Security-Policy",
        content: "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:",
      },
      injectTo: "head-prepend",
    },
  ],
};

export default defineConfig({
  main: {},
  preload: {
    build: {
      // Sandboxed preload scripts have to be CommonJS.
      rolldownOptions: { output: { format: "cjs", entryFileNames: "[name].cjs" } },
    },
  },
  renderer: {
    plugins: [react(), contentSecurityPolicy],
    // Collects the license texts of all libraries in the bundle. They have to be part of the finished app.
    build: { license: { fileName: "licenses.md" } },
  },
});
