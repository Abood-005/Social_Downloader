import { defineConfig, devices } from "@playwright/test";

const url = "http://127.0.0.1:3000";

export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: url },
  // Edge ships with Windows, so no extra browser download is needed.
  projects: [{ name: "edge", use: { ...devices["Desktop Edge"], channel: "msedge" } }],
  webServer: {
    command: "npm run dev",
    url,
    reuseExistingServer: true,
  },
});
