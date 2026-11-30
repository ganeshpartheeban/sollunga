import { defineConfig } from "vitest/config";
import path from "node:path";

// Unit tests for the keyless logic (lib/). `npm test`.
export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname) } },
  test: { include: ["tests/unit/**/*.test.ts"], environment: "node" },
});
