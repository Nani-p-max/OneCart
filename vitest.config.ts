import { defineConfig } from "vitest/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const canonicalRoot = fs.realpathSync.native(
  fileURLToPath(new URL(".", import.meta.url))
);
if (process.cwd() !== canonicalRoot) {
  process.chdir(canonicalRoot);
}

export default defineConfig({
  root: canonicalRoot,
  test: {
    environment: "node",
    pool: "vmThreads",
    include: ["src/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": path.join(canonicalRoot, "src"),
    },
  },
});
