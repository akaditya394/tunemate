import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@tunemate/core": path.resolve(__dirname, "packages/core/src"),
      "@": path.resolve(__dirname, "src"),
    },
  },
  test: { include: ["src/**/*.test.ts", "packages/**/*.test.ts"] },
});
