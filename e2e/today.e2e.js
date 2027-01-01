import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("Today, focus replacement, Quick Add and shared side panel", async ({
  page,
  context,
}) => {
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.goto("./");
  await button("New project").click();
  await page.getByLabel("Project name").fill("Studio");
  await button("Create project").click();
  for (const title of ["First", "Second", "Third", "Fourth"]) {
    await page.getByLabel("Task title").fill(title);
    await page.getByLabel("Task title").press("Enter");
    await expect(page.getByRole("checkbox", { name: title })).toBeVisible();
  }
  await button("Manage First").click();
  await button("Add to focus").click();
  await page.getByRole("link", { name: "Today", exact: true }).click();
  await expect(page.locator(".my-focus")).toContainText("First");
  await page.setViewportSize({ width: 320, height: 640 });
  await button("Start").click();
  await expect(button("Finish")).toBeVisible();
  await button("Collapse").click();
  await button("Continue").click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Open project" })).toBeVisible();
  await button("Collapse").click();
  await page.locator(".day-title").click();
  await expect(page.getByLabel("Task title")).toHaveValue("First");
  await button("Cancel").click();
  for (const title of ["Second", "Third"]) {
    await button("Add to focus").click();
    await page.getByLabel("Search open tasks").fill(title);
    await page.locator(".choices button").click();
    await expect(page.locator(".my-focus")).toContainText(title);
  }
  await expect(button("Continue")).toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual(
    [],
  );
  const panel = await context.newPage();
  await panel.setViewportSize({ width: 320, height: 700 });
  await panel.goto("./?panel=1");
  await expect(panel.locator(".my-focus")).toContainText("Third");
  await context.setOffline(true);
  await page.keyboard.press("n");
  await expect(page.locator("dialog select")).toContainText("Studio");
  await page.getByLabel("Task title").fill("Capture");
  await page.getByLabel("Due date").fill("2020-01-01");
  await page.getByLabel("Task title").press("Enter");
  await button("Add to focus: Capture").click();
  await button("Cancel").click();
  await expect(page.locator(".my-focus")).toContainText("Third");
  await button("Add to focus: Capture").click();
  await page.locator(".choices button").filter({ hasText: "Third" }).click();
  await expect(panel.locator(".my-focus")).toContainText("Capture");
  await panel.getByRole("button", { name: "Finish First" }).click();
  await expect(page.locator(".completed-day")).toContainText(
    "1 completed today",
  );
  await page.locator(".completed-day summary").click();
  await button("Reopen First").click();
  await expect(page.locator(".completed-day")).toContainText(
    "0 completed today",
  );
  await context.setOffline(false);
  await page.reload();
  await expect(page.locator(".my-focus")).toContainText("Capture");
});

test("upgrade 1.4 boards, cross midnight and keep the original deadline", async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2027, 0, 1, 23, 58) });
  await page.route("**/focal/", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>1.4 fixture</title>",
    }),
  );
  await page.goto("./");
  await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open("focal", 20);
        request.onupgradeneeded = () => {
          const store = request.result.createObjectStore("projects", {
            keyPath: "id",
          });
          const base = {
            projectId: "a",
            description: "",
            status: "To do",
            due: "2027-01-01",
          };
          store.add({
            id: "a",
            name: "Client",
            description: "",
            archived: false,
            tasks: [
              { ...base, id: "1", title: "Review" },
              { ...base, id: "2", title: "Invoice" },
              {
                ...base,
                id: "3",
                title: "Notes",
                status: "Done",
                completedAt: new Date().toISOString(),
              },
            ],
          });
          store.add({
            id: "b",
            name: "Archive",
            description: "",
            archived: true,
            tasks: [{ ...base, id: "4", title: "Archived", projectId: "b" }],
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
  await page.reload();
  await expect(page.locator(".completed-day")).toContainText(
    "1 completed today",
  );
  await expect(page.locator(".day-row")).toHaveCount(3);
  await page.getByRole("button", { name: "Add to focus: Review" }).click();
  await expect(page.locator(".my-focus")).toContainText("Due today");
  await page.clock.fastForward(180000);
  await expect(page.locator(".my-focus")).toContainText("Overdue, Jan 1");
  await expect(page.locator(".completed-day")).toContainText(
    "0 completed today",
  );
  await expect(page.locator(".day-row")).toHaveCount(2);
  await page.locator(".my-focus .day-title").click();
  await expect(page.getByLabel("Due date")).toHaveValue("2027-01-01");
});
