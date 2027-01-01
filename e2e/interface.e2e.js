import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { join } from "node:path";

async function checkLayout(page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    violations.map((v) => [
      v.id,
      v.nodes.map((n) => [n.target, n.failureSummary]),
    ]),
  ).toEqual([]);
}

test("keyboard and touch navigation, focus and contrast", async ({
  page,
  hasTouch,
}) => {
  const button = (name) => page.getByRole("button", { name, exact: true });
  const activate = async (locator) => {
    if (hasTouch) await locator.tap();
    else await locator.press("Enter");
  };
  await page.goto("./");
  await activate(button("New project"));
  await expect(page.getByLabel("Project name")).toBeFocused();
  await page.keyboard.type("Orbit");
  await checkLayout(page);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Orbit" })).toBeVisible();
  await activate(page.locator("header a"));
  await expect(page.locator(".project-link")).toBeVisible();
  await checkLayout(page);
  const search = page.getByRole("searchbox");
  await search.fill("Missing");
  await expect(page.getByText("No matching projects")).toBeVisible();
  await activate(button("Clear search"));
  await expect(search).toHaveValue("");
  await activate(page.locator(".project-link"));
  await page.getByLabel("Task title").fill("Launch");
  await activate(button("Add task"));
  await expect(page.getByLabel("Task title")).toBeFocused();
  await checkLayout(page);
  if (hasTouch) {
    await page.setViewportSize({ width: 320, height: 640 });
    await checkLayout(page);
  }
  const trigger = button("Change status of Launch");
  await expect(button("List")).toHaveAttribute("aria-pressed", "true");
  const checkbox = page.getByRole("checkbox", { name: "Launch" });
  await expect(page.getByLabel("Getting started")).toBeVisible();
  await activate(button("Start"));
  await expect(page.locator(".working-label")).toBeVisible();
  await checkLayout(page);
  await activate(button("Finish"));
  await expect(checkbox).toBeChecked();
  await activate(button("Reopen"));
  await expect(checkbox).not.toBeChecked();
  if (hasTouch) await checkbox.tap();
  else await checkbox.press("Space");
  await expect(checkbox).toBeChecked();
  await expect(button("Reopen")).toBeVisible();
  await expect(page.getByLabel("Getting started")).toHaveCount(0);
  await checkbox.click();
  await expect(checkbox).not.toBeChecked();
  await expect(button("Start")).toBeVisible();
  await expect(page.getByLabel("Getting started")).toHaveCount(0);
  await activate(button("Board"));
  const lane = (name) =>
    page
      .locator(".lanes section")
      .filter({ has: page.locator("h2").filter({ hasText: name }) });
  await checkLayout(page);
  if (!hasTouch) {
    await page.locator("article").dragTo(lane("Done"), { steps: 15 });
    await expect(lane("Done").locator("article")).toContainText("Launch");
    await activate(button("Undo"));
    await expect(lane("To do").locator("article")).toContainText("Launch");
  }
  await activate(button("Start"));
  await expect(lane("In progress").locator("article")).toContainText("Launch");
  await activate(button("Undo"));
  await expect(lane("To do").locator("article")).toContainText("Launch");
  await activate(button("Start"));
  await activate(button("Finish"));
  await expect(lane("Done").locator("article")).toContainText("Launch");
  await activate(button("Reopen"));
  await expect(lane("To do").locator("article")).toContainText("Launch");
  await activate(trigger);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await activate(trigger);
  if (hasTouch) await button("In progress").tap();
  else {
    await page.keyboard.press("Tab");
    await expect(button("In progress")).toBeFocused();
    await page.keyboard.press("Enter");
  }
  await expect(lane("In progress").locator("article")).toContainText("Launch");
  await expect(trigger).toBeFocused();
  await page.reload();
  await expect(button("Board")).toHaveAttribute("aria-pressed", "true");
  await expect(trigger).toBeVisible();
  await expect(lane("In progress").locator("article")).toContainText("Launch");
  await activate(button("Manage Launch"));
  await activate(button("Edit task"));
  await page.keyboard.press("Escape");
  await expect(button("Manage Launch")).toBeFocused();
  await activate(button("Manage Launch"));
  await activate(button("Delete task"));
  await expect(page.getByRole("dialog")).toContainText("Launch");
  const hold = button("Hold to delete (2s)");
  await activate(hold);
  await expect(page.getByRole("dialog")).toBeVisible();
  await hold.focus();
  await page.keyboard.down("Space");
  await expect(hold).toHaveAttribute("data-holding", "true");
  await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: 6000 });
  await page.keyboard.up("Space");
  await expect(page.locator(".featured")).toContainText("No tasks yet");
  await button("Undo").click();
  await expect(page.locator("article")).toContainText("Launch");
});

test("persistent profile survives browser exit and database upgrade", async ({
  baseURL,
  browser,
  hasTouch,
}, info) => {
  test.skip(hasTouch, "Persistent profiles run on desktop engines");
  const launch = () =>
    browser
      .browserType()
      .launchPersistentContext(
        join(info.project.outputDir, "p" + info.workerIndex),
        {
          ...info.project.use.launchOptions,
          channel: info.project.use.channel,
          baseURL,
        },
      );
  const first = await launch();
  try {
    const page = await first.newPage();
    await page.route("**/focal/", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: "<title>Fixture</title>",
      }),
    );
    await page.goto("./");
    // Reproduce the original Dexie v1 schema (native version 10).
    await page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const request = indexedDB.open("focal", 10);
          request.onupgradeneeded = () => {
            const db = request.result;
            db.createObjectStore("projects", { keyPath: "id" }).add({
              id: "old",
              name: "Orbit",
              description: "",
              archived: false,
            });
            const tasks = db.createObjectStore("tasks", { keyPath: "id" });
            tasks.createIndex("projectId", "projectId");
            tasks.add({
              id: "task",
              title: "Launch",
              description: "",
              projectId: "old",
              status: "Done",
            });
          };
          request.onsuccess = () => {
            request.result.close();
            resolve();
          };
          request.onerror = () => reject(request.error);
        }),
    );
    await page.unrouteAll();
    await page.goto("./#/project/old");
    await page.reload();
    await expect(page.locator(".featured")).toContainText("100%");
    const completed = page.getByRole("checkbox", { name: "Launch" });
    await expect(completed).toBeChecked();
    await completed.click();
    await expect(completed).not.toBeChecked();
    await expect(
      page.getByRole("button", { name: "Start", exact: true }),
    ).toBeVisible();
  } finally {
    await first.close();
  }
  const second = await launch();
  try {
    const page = await second.newPage();
    await page.goto("./#/project/old");
    await expect(page.locator(".project-link")).toHaveCount(0);
    await expect(page.locator("article")).toContainText("Launch");
    await expect(
      page.getByRole("button", { name: "Start", exact: true }),
    ).toBeVisible();
  } finally {
    await second.close();
  }
});

test("startup respects reduced motion and ends when projects are ready", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  let resume;
  const ready = new Promise((resolve) => {
    resume = resolve;
  });
  await page.route("**/assets/*.js", async (route) => {
    await ready;
    await route.continue();
  });
  await page.goto("./", { waitUntil: "commit" });
  const status = page.getByRole("status", { name: "Loading projects…" });
  try {
    await expect(status).toBeVisible();
    await expect(status.locator(".focus-mark path")).toHaveCSS(
      "animation-name",
      "none",
    );
  } finally {
    resume();
  }
  await expect(page.getByRole("link", { name: "Focal" })).toBeVisible();
  await expect(status).toBeHidden();
});

test("slow storage shows the skeleton without accepting shortcuts", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const open = globalThis.IDBFactory.prototype.open;
    globalThis.IDBFactory.prototype.open = function (...args) {
      const request = open.apply(this, args);
      request.addEventListener(
        "success",
        (event) => {
          event.stopImmediatePropagation();
          globalThis.addEventListener(
            "resume-storage",
            () => request.dispatchEvent(new globalThis.Event("success")),
            { once: true },
          );
        },
        { capture: true, once: true },
      );
      globalThis.IDBFactory.prototype.open = open;
      return request;
    };
  });
  await page.goto("./#/today");
  await expect(page.locator(".skeleton .my-focus")).toBeVisible();
  await expect(page.locator(".startup")).toBeHidden();
  await page.keyboard.press("n");
  await page.evaluate(() =>
    globalThis.dispatchEvent(new globalThis.Event("resume-storage")),
  );
  await expect(page.getByRole("link", { name: "Focal" })).toBeVisible();
  await expect(page.locator(".skeleton")).toHaveCount(0);
  await expect(page.locator("dialog[open]")).toHaveCount(0);
});

test("narrow navigation keeps the logo beside the wordmark", async ({
  page,
}) => {
  await page.goto("./?panel=1");
  const brand = page.locator("nav .brand");
  const positions = new Map();
  async function checkBrand() {
    for (const width of [320, 360, 365, 384, 390, 400, 401, 768, 1920]) {
      await page.setViewportSize({ width, height: 700 });
      await expect(brand.locator("span")).toBeVisible();
      await expect
        .poll(() =>
          brand.evaluate((el) => {
            const icon = globalThis.getComputedStyle(el, "::before");
            return (
              icon.display !== "none" &&
              icon.backgroundImage !== "none" &&
              parseFloat(icon.width) > 0 &&
              el.parentElement.scrollWidth <= el.parentElement.clientWidth
            );
          }),
        )
        .toBe(true);
      const bounds = await brand.locator("span").boundingBox();
      if (positions.has(width)) expect(bounds).toEqual(positions.get(width));
      else positions.set(width, bounds);
    }
  }
  await checkBrand();
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Project name").fill("Example");
  await page.getByRole("button", { name: "Create project" }).click();
  await page.locator("header a").click();
  await expect(page.locator("nav [aria-keyshortcuts]")).toBeVisible();
  await checkBrand();
  for (const name of ["Today", "Archive"]) {
    await page.getByRole("link", { name, exact: true }).click();
    await expect(page.locator("nav [aria-current]")).toHaveAccessibleName(name);
    await checkBrand();
  }
});
