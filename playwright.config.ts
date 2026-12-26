import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Load .env.local so `npm run test:e2e` works directly against local Supabase without manual env exports.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
try {
  const host = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : "";
  if (host === "127.0.0.1" || host === "localhost") process.env.RUN_LOCAL_BOARD_E2E ??= "1";
} catch {
  // Invalid URL: leave RUN_LOCAL_BOARD_E2E unset.
}

const storageState = process.env.PLAYWRIGHT_STORAGE_STATE;
// E2E_PROD=1 (npm run test:e2e:full) serves the production build once and runs suites side by side; every spec makes
// its own throwaway users, so they do not share data. Without it, the dev server and one worker, for working on one suite.
const prod = process.env.E2E_PROD === "1";
const port = prod ? 3200 : 3100;
// Specs that build absolute URLs or origins read this, so they talk to the server under test.
process.env.E2E_BASE_URL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: prod ? 4 : 1,
  // A few timing-sensitive tests (drag and drop, caret, slow-load chips) can lose a race when four workers share the
  // machine. One retry keeps the run green; Playwright still lists them as "flaky", so they stay visible.
  retries: prod ? 1 : 0,
  reporter: "line",
  use: {
    baseURL: process.env.E2E_BASE_URL,
    trace: "on-first-retry",
    ...(storageState ? { storageState } : {}),
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: prod ? `npx next start -p ${port}` : `npm run dev -- -p ${port}`,
    url: process.env.E2E_BASE_URL,
    reuseExistingServer: !prod, // a production server left running would serve an older build
    timeout: 120_000,
  },
});
