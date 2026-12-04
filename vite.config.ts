import { defineConfig } from "vitest/config";

// base "./" lets the built site work under https://USER.github.io/REPO/
export default defineConfig({
  base: "./",
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
