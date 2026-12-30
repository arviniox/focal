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
  await expect(page.locator(".project-link")).toBeVisible();
  await checkLayout(page);
  await activate(page.locator(".project-link"));
  await activate(button("New task"));
  await page.getByLabel("Task title").fill("Launch");
  await activate(button("Create task"));
  await expect(button("New task")).toBeFocused();
  await checkLayout(page);
  if (hasTouch) {
    await page.setViewportSize({ width: 320, height: 640 });
    await checkLayout(page);
  }
  const trigger = button("Change status of Launch");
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
  await expect(trigger).toHaveText("In progress");
  await expect(trigger).toBeFocused();
  await activate(button("Manage Launch"));
  await activate(button("Edit task"));
  await page.keyboard.press("Escape");
  await expect(button("Manage Launch")).toBeFocused();
  await activate(button("Manage Launch"));
  await activate(button("Delete task"));
  await expect(page.getByRole("dialog")).toContainText("Launch");
  await activate(button("Delete task"));
  await expect(page.locator(".featured")).toContainText("No tasks yet");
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
    await page.getByLabel("Change status of Launch").click();
    await page.getByRole("button", { name: "To do", exact: true }).click();
    await expect(page.getByLabel("Change status of Launch")).toHaveText(
      "To do",
    );
  } finally {
    await first.close();
  }
  const second = await launch();
  try {
    const page = await second.newPage();
    await page.goto("./#/project/old");
    await expect(page.locator(".project-link")).toHaveCount(0);
    await expect(page.locator("article")).toContainText("Launch");
    await expect(page.getByLabel("Change status of Launch")).toHaveText(
      "To do",
    );
  } finally {
    await second.close();
  }
});
