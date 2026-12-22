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

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  reporter: "line",
  use: {
    baseURL: "http://localhost:3100",
    trace: "retain-on-failure",
    ...(storageState ? { storageState } : {}),
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev -- -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
