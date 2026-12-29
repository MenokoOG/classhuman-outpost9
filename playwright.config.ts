import { defineConfig, devices } from "@playwright/test";
import { BASE_PATH } from "./src/lib/site-config";

const PORT = 4173;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    // Tests run against the static export, served under the base path
    // exactly as GitHub Pages serves a project site.
    baseURL: `http://127.0.0.1:${PORT}${BASE_PATH}/`,
    trace: "retain-on-failure",
    // Most tests run without the service worker, so each one sees the server's files directly.
    // The offline tests turn it on with test.use({ serviceWorkers: "allow" }).
    serviceWorkers: "block",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `node scripts/serve-out.mjs ${PORT}`,
    // Wait for the server's own "listening" line instead of probing the port.
    // On WSL with mirrored networking, a probe of a closed local port can hang
    // for over 2 minutes before it fails.
    wait: { stdout: /serve-out: http/ },
    timeout: 30_000,
  },
});
