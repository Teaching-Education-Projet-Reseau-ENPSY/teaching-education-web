import { defineConfig } from "vitest/config";

/** Tests unitaires : règles pures (pas de navigateur, pas de serveur). Les parcours sont dans tests/e2e. */
export default defineConfig({
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  test: { environment: "node", include: ["tests/unit/**/*.test.ts"] }
});
