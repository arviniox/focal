import { chromium, expect } from "@playwright/test";
import path from "node:path";
import { env } from "node:process";
import { URL } from "node:url";

const dir = path.resolve(env.PANEL_DIR || "extension");
const channel = env.PANEL_BROWSER || "chromium";
// Branded Chrome no longer accepts --load-extension. Load the unpacked
// package over Playwright's local pipe in this disposable profile only.
const chrome = channel === "chrome";
const ctx = await chromium.launchPersistentContext("", {
  channel,
  headless: true,
  timeout: 15000,
  ignoreDefaultArgs: chrome ? ["--disable-extensions"] : undefined,
  args: chrome
    ? ["--enable-unsafe-extension-debugging"]
    : ["--load-extension=" + dir, "--disable-extensions-except=" + dir],
});
try {
  if (chrome) {
    const session = await ctx.browser().newBrowserCDPSession();
    await session.send("Extensions.loadUnpacked", { path: dir });
    await session.detach();
  }
  const worker =
    ctx.serviceWorkers()[0] ||
    (await ctx.waitForEvent("serviceworker", { timeout: 6000 }));
  expect(
    await worker.evaluate(() => globalThis.chrome.sidePanel.getPanelBehavior()),
  ).toEqual({ openPanelOnActionClick: true });
  if (env.PANEL_LOCAL === "1") {
    await ctx.route("https://arviniox.github.io/focal/**", (route) => {
      const pathname = new URL(route.request().url()).pathname;
      const asset = pathname.slice("/focal/".length) || "index.html";
      if (!/^(assets\/)?[\w.-]+$/.test(asset) || asset === "..")
        return route.abort();
      return route.fulfill({ path: path.resolve("dist", asset) });
    });
  }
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
  const badge = () =>
    worker.evaluate(() => globalThis.chrome.action.getBadgeText({}));
  await site.getByRole("button", { name: "Manage Check sharing" }).click();
  await site.getByRole("button", { name: "Add to focus" }).click();
  const page = await ctx.newPage();
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto(new URL("index.html", worker.url()).href);
  const panel = page.frameLocator("iframe");
  await expect(page.locator("section[role=status]")).toBeHidden();
  async function openProjects() {
    await expect(panel.getByRole("heading", { name: "Today" })).toBeVisible();
    await panel.getByRole("link", { name: "Projects", exact: true }).click();
  }
  await expect(panel.locator(".my-focus")).toContainText("Check sharing");
  const version = await worker.evaluate(
    () => globalThis.chrome.runtime.getManifest().version,
  );
  await expect(page.locator("iframe")).toHaveAttribute(
    "src",
    "https://arviniox.github.io/focal/?panel=1&v=" + version,
  );
  for (const width of [320, 360, 384, 400, 401, 450, 560, 720]) {
    await page.setViewportSize({ width, height: 700 });
    const logo = panel.locator("nav .brand span");
    const bar = panel.locator("nav");
    const initial = await logo.boundingBox();
    const height = (await bar.boundingBox()).height;
    const icons = () =>
      bar
        .locator(
          ":scope > a:not(.brand) svg, .theme-control, button:last-child",
        )
        .evaluateAll((items) =>
          items.map((item) => {
            const { x, y } = item.getBoundingClientRect();
            return [x, y];
          }),
        );
    const tabs = bar.locator(":scope > a:not(.brand)");
    await expect(tabs.locator("span:visible")).toHaveCount(3);
    const widths = await tabs.evaluateAll((items) =>
      items.map((item) => item.getBoundingClientRect().width),
    );
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);
    const positions = await icons();
    for (const name of ["Projects", "Archive", "Today"]) {
      await panel.getByRole("link", { name, exact: true }).click();
      await expect(panel.locator("nav [aria-current]")).toHaveAccessibleName(
        name,
      );
      expect(await logo.boundingBox()).toEqual(initial);
      expect((await bar.boundingBox()).height).toBe(height);
      expect(await icons()).toEqual(positions);
    }
  }
  await page.setViewportSize({ width: 320, height: 700 });
  await panel.getByRole("button", { name: "Start", exact: true }).click();
  await expect(site.locator(".working-label")).toBeVisible();
  await openProjects();
  const project = panel.getByRole("link", { name: /Portfolio redesign/ });
  await expect(project.locator(".percent")).toHaveText("0%");
  await expect(panel.locator(".gauge")).toBeVisible();
  expect((await panel.locator(".gauge").boundingBox()).height).toBeLessThan(
    115,
  );
  await expect(panel.locator(".percent")).toHaveCSS("grid-row-start", "2");
  await project.click();
  await site.locator(".task-title").click();
  await site.getByLabel("Due date").fill("2020-01-01");
  await site.getByRole("button", { name: "Save changes" }).click();
  await expect.poll(badge).toBe("1");
  await panel.getByRole("checkbox").click({ timeout: 5000 });
  await expect(site.getByRole("checkbox")).toBeChecked();
  await expect.poll(badge).toBe("");
  await page.getByRole("button", { name: "Reload" }).click();
  await expect(
    panel.getByRole("heading", { name: "Projects", exact: true }),
  ).toBeVisible();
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
  await expect(
    panel.getByRole("heading", { name: "Projects", exact: true }),
  ).toBeVisible();
  await expect(project.locator(".percent")).toHaveText("100%");
} finally {
  await ctx.close();
}
