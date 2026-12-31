import { env } from "node:process";
import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:48174/focal/";
// Multi-step WebKit flows run considerably slower on shared Linux runners.
const webkitTiming = env.CI ? { timeout: 90000 } : {};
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
    {
      name: "firefox",
      use: {
        ...devices["Desktop Firefox"],
        launchOptions: {
          firefoxUserPrefs: {
            "network.proxy.no_proxies_on": "localhost,127.0.0.1",
            "network.proxy.allow_hijacking_localhost": false,
          },
        },
      },
    },
    { name: "webkit", ...webkitTiming, use: devices["Desktop Safari"] },
    {
      name: "android",
      use: { ...devices["Pixel 7"], channel: "chrome", colorScheme: "dark" },
    },
    {
      name: "iphone",
      ...webkitTiming,
      use: { ...devices["iPhone 13"], colorScheme: "dark" },
    },
  ],
});
