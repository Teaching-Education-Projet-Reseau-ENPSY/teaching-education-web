import { defineConfig, devices } from "@playwright/test";

/**
 * Tests de bout en bout : le serveur standalone de `next build` (celui que déploie le Dockerfile),
 * un faux Kernel et une fausse API (tests/e2e/faux-services.mjs). Lancer : `npm run test:e2e`.
 * Navigateur : Chromium de Playwright (`npx playwright install chromium`), ou le Chrome installé
 * avec PLAYWRIGHT_CHANNEL=chrome.
 */
const PORT = 3107;
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1, // le faux Kernel a un état partagé (journal, durée des jetons)
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "fr-FR",
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined
  },
  webServer: [
    { command: "node tests/e2e/faux-services.mjs", url: "http://localhost:9101/_test/journal", reuseExistingServer: false },
    {
      command: "node tests/e2e/demarrer-standalone.mjs",
      url: `http://localhost:${PORT}/connexion`,
      reuseExistingServer: false,
      env: {
        PORT: String(PORT),
        HOSTNAME: "0.0.0.0",
        KERNEL_BASE_URL: "http://localhost:9101",
        KERNEL_CLIENT_ID: "teaching-education-web-test",
        KERNEL_API_KEY: "cle-de-test",
        KERNEL_TENANT_ID: "t",
        TE_API_URL: "http://localhost:9102",
        YOWAUTH_URL: "http://localhost:9103",
        YOWAUTH_REDIRECT_URI: `http://localhost:${PORT}/auth/callback`
      }
    }
  ]
});
