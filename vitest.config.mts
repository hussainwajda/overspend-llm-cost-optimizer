import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Tests run in Node (no browser). The "@" alias matches tsconfig.json,
// so test files can import "@/lib/..." the same way the app does.
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
