import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3100";

export const webServer = {
  command: "npm run build && npm run start -- --hostname 127.0.0.1 --port 3100",
  url: baseURL,
  reuseExistingServer: false,
  timeout: 180_000,
};

export default defineConfig({
  testDir: "./tests/e2e",
  forbidOnly: true,
  retries: 0,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
  webServer: { ...webServer, env: { DATABASE_URL: "" } },
});
