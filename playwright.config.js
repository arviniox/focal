import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:48174/focal/";
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.js",
  use: { baseURL },
  globalSetup: "./e2e/preview.js",
  projects: [
    {
      name: "chrome",
      use: { ...devices["Desktop Chrome"], channel: "chrome" },
    },
    { name: "firefox", use: devices["Desktop Firefox"] },
    { name: "webkit", use: devices["Desktop Safari"] },
    {
      name: "android",
      use: { ...devices["Pixel 7"], channel: "chrome", colorScheme: "dark" },
    },
    { name: "iphone", use: { ...devices["iPhone 13"], colorScheme: "dark" } },
  ],
});
