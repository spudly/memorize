import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright e2e for the Emindray web app (issue #30).
 *
 * Two projects, two in-job builds of the web package, both served by
 * `vite preview` (which also stands in for the Vercel edge proxy — see
 * vite.config.ts):
 *
 * The demo/proxy split is carried by spec tags (@demo / @proxy,
 * issue #108) and selected per project via `grep` below.
 *
 * - "demo" (port 4173): the default build. Without the gospel proxy
 *   the app uses the built-in DemoDataSource (there is no user API
 *   key, #101), so flows run fully offline against the demo verse set.
 * - "proxy" (port 4174): built with VITE_USE_GOSPEL_PROXY=1, so search
 *   goes through GospelEngineDataSource against /api/*. The specs
 *   intercept those requests and fulfill them with fixtures in the
 *   documented gospel-engine shapes (packages/client/docs/api-notes.md),
 *   which pins the API field mapping in CI. No test talks to the live
 *   engine or a real account.
 */
const DEMO_PORT = 4173;
const PROXY_PORT = 4174;

export default defineConfig({
  // Colocated e2e specs (issue #108): specs live next to the web source
  // file they exercise as <Base>.test.e2e.ts under packages/web/src.
  testDir: "./packages/web/src",
  testMatch: "**/*.test.e2e.ts",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  timeout: 30_000,
  use: {
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "demo",
      grep: /@demo/,
      use: {
        ...devices["Desktop Chrome"],
        baseURL: `http://127.0.0.1:${DEMO_PORT}`,
      },
    },
    {
      name: "proxy",
      grep: /@proxy/,
      use: {
        ...devices["Desktop Chrome"],
        baseURL: `http://127.0.0.1:${PROXY_PORT}`,
      },
    },
  ],
  webServer: [
    {
      cwd: "./packages/web",
      command:
        // Pin proxy mode OFF for the demo build: a shell env or .env.local
        // with VITE_USE_GOSPEL_PROXY=1 (the documented local setup) must
        // not leak into the offline demo project.
        "VITE_USE_GOSPEL_PROXY=0 npx vite build --outDir dist-e2e-demo && " +
        // --bypass-lock: Vite 8.4 locks a project root to one preview
        // process; the demo and proxy previews share this root on
        // different ports, so the second would refuse to start.
        `npx vite preview --bypass-lock --host 127.0.0.1 --port ${DEMO_PORT} --strictPort --outDir dist-e2e-demo`,
      port: DEMO_PORT,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
    {
      cwd: "./packages/web",
      command:
        "VITE_USE_GOSPEL_PROXY=1 npx vite build --outDir dist-e2e-proxy && " +
        `npx vite preview --bypass-lock --host 127.0.0.1 --port ${PROXY_PORT} --strictPort --outDir dist-e2e-proxy`,
      port: PROXY_PORT,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
});
