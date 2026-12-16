import { createHash } from "node:crypto";
import { defineConfig } from "vite";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

function offlineAssets(): Plugin {
  return {
    name: "conceptlab-offline-assets",
    apply: "build",
    enforce: "post",
    generateBundle(_options, bundle) {
      const files = [...new Set(["index.html", "conceptlab.svg", "manifest.webmanifest", ...Object.keys(bundle)])].sort();
      const version = createHash("sha256").update(files.join("\n")).digest("hex").slice(0, 16);
      this.emitFile({
        type: "asset",
        fileName: "precache.js",
        source: "self.CONCEPTLAB_PRECACHE = " + JSON.stringify({ version, files }) + ";\n",
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), offlineAssets()],
  worker: { format: "es" },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
