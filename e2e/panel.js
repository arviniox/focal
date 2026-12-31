import { chromium, expect } from "@playwright/test";
import path from "node:path";
import { env } from "node:process";
import { URL } from "node:url";

const dir = path.resolve("extension");
const ctx = await chromium.launchPersistentContext("", {
  channel: env.PANEL_BROWSER || "chromium",
  headless: true,
  timeout: 15000,
  args: ["--load-extension=" + dir, "--disable-extensions-except=" + dir],
});
try {
  const worker =
    ctx.serviceWorkers()[0] ||
    (await ctx.waitForEvent("serviceworker", { timeout: 6000 }));
  expect(
    await worker.evaluate(() => globalThis.chrome.sidePanel.getPanelBehavior()),
  ).toEqual({ openPanelOnActionClick: true });
  const site = ctx.pages()[0];
  await site.goto("https://arviniox.github.io/focal/");
  await site
    .getByRole("button", { name: "New project" })
    .click({ timeout: 8000 });
  await site.getByLabel("Project name").fill("Portfolio redesign");
  await site.getByRole("button", { name: "Create project" }).click();
  await site.getByLabel("Task title").fill("Check sharing");
  await site.getByLabel("Task title").press("Enter");
  await expect(site.getByRole("checkbox")).toBeVisible();
  const page = await ctx.newPage();
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto(new URL("index.html", worker.url()).href);
  const panel = page.frameLocator("iframe");
  await expect(page.locator("section[role=status]")).toBeHidden();
  const project = panel.getByRole("link", { name: /Portfolio redesign/ });
  await expect(project.locator(".percent")).toHaveText("0%");
  await expect(panel.locator(".gauge")).toBeVisible();
  expect((await panel.locator(".gauge").boundingBox()).height).toBeLessThan(
    115,
  );
  await expect(panel.locator(".percent")).toHaveCSS("grid-row-start", "2");
  await project.click();
  await panel.getByRole("checkbox").click({ timeout: 5000 });
  await expect(site.getByRole("checkbox")).toBeChecked();
  await page.getByRole("button", { name: "Reload" }).click();
  await expect(project.locator(".percent")).toHaveText("100%");
  await site.getByLabel("Task title").fill("Review mobile layout");
  await site.getByLabel("Task title").press("Enter");
  await expect(project.locator(".percent")).toHaveText("50%");
  await page.screenshot({ path: "test-results/panel.png" });
  await page.setViewportSize({ width: 400, height: 720 });
  await page.emulateMedia({ colorScheme: "dark" });
  await project.click();
  await expect(panel.getByRole("checkbox")).toHaveCount(2);
  await page.screenshot({ path: "test-results/panel-dark.png" });
  await ctx.setOffline(true);
  await panel.getByRole("checkbox", { name: "Review mobile layout" }).click();
  await expect(
    site.getByRole("checkbox", { name: "Review mobile layout" }),
  ).toBeChecked();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "You're offline" }),
  ).toBeVisible();
  await expect(page.locator("body")).not.toHaveCSS("color", "rgb(0, 0, 0)");
  await ctx.setOffline(false);
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(project.locator(".percent")).toHaveText("100%");
} finally {
  await ctx.close();
}
