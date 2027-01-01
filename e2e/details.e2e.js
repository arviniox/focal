import { test, expect } from "@playwright/test";
test("task details, filters and persistent board order", async ({
  page,
  hasTouch,
}) => {
  await page.goto("./");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("New project");
  await page.getByLabel("Project name").fill("Studio");
  await click("Create project");
  const title = page.getByLabel("Task title");
  await title.fill("Design");
  await expect(page.getByLabel("Due date")).toBeVisible();
  await page.getByRole("combobox", { name: "Priority" }).selectOption("High");
  await page.getByLabel("Labels", { exact: true }).fill("UI, Web");
  await page.getByLabel("Due date").fill("2025-05-10");
  await click("Add subtask");
  await page.getByLabel("Subtask 1", { exact: true }).fill("Palette");
  await click("Add task");
  await page.locator(".checklist summary").click();
  await page.getByLabel("Palette").click();
  await expect(page.getByLabel("Palette")).toBeChecked();
  await expect(page.locator(".checklist")).toContainText("1/1");
  await title.fill("Publish");
  await click("Add task");
  await click("Filters");
  await page.getByLabel("Filter by label").selectOption("UI");
  await page.getByLabel("Search tasks").fill("palette");
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.locator("article")).toContainText("Overdue");
  await click("Clear filters");
  await click("Manage Design");
  await click("Edit task");
  await expect(page.locator(".dates")).toContainText("Created");
  await page.locator("dialog select").selectOption("Urgent");
  await click("Save changes");
  await expect(page.locator("article").first()).toContainText("Urgent");
  await click("Board");
  await click("Manage Publish");
  await click("Move up");
  await expect(page.locator("article").first()).toContainText("Publish");
  await click("Undo");
  await expect(page.locator("article").first()).toContainText("Design");
  if (!hasTouch) {
    await page.setViewportSize({ width: 1280, height: 1100 });
    const cards = page.locator("article");
    async function dragCard(from, to, fraction) {
      const a = await from.boundingBox();
      const b = await to.boundingBox();
      const y = b.y + b.height * fraction;
      await page.mouse.move(a.x + 16, a.y + 22);
      await page.mouse.down();
      await page.mouse.move(b.x + 6, y, { steps: 25 });
      // WebKit needs another dragover on the final target before drop.
      await page.mouse.move(b.x + 8, y, { steps: 10 });
      await page.mouse.up();
    }
    await dragCard(cards.last(), cards.first(), 0.25);
    await expect(cards.first()).toContainText("Publish");
    await click("Undo");
    await expect(cards.first()).toContainText("Design");
    await dragCard(cards.first(), cards.last(), 0.75);
    await expect(cards.first()).toContainText("Publish");
  }
  await page.reload();
  await expect(page.locator("article").nth(hasTouch ? 0 : 1)).toContainText(
    "1/1",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("composer, quick edit, ordering, removable filters and shortcuts", async ({
  page,
}) => {
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("./");
  await click("New project");
  await page.getByLabel("Project name").fill("Demo");
  await click("Create project");
  await click("Board");
  await page.keyboard.press("n");
  const title = page.getByLabel("Task title", { exact: true });
  await expect(title).toBeFocused();
  await expect(page.getByLabel("Due date")).toBeVisible();
  await title.fill("Zebra");
  await page.getByLabel("Due date").fill("2024-01-01");
  await page.getByRole("combobox", { name: "Priority" }).selectOption("High");
  await title.press("Control+Enter");
  await expect(page.locator("article")).toHaveCount(1);
  await title.fill("Apple");
  await title.press("Enter");
  await expect(page.locator("article")).toHaveCount(2);
  await page.getByLabel("Sort tasks").selectOption("Title");
  await expect(page.locator("article").first()).toContainText("Apple");
  await click("Remove sort Title");
  await click("Filters");
  await click("Overdue");
  await expect(page.locator("article")).toHaveCount(1);
  await click("Remove due Overdue");
  await page.keyboard.press("/");
  await expect(page.getByLabel("Search tasks")).toBeFocused();
  await click("Zebra");
  const edit = page.locator("dialog input[required]");
  await edit.fill("Launch");
  await edit.press("Control+Enter");
  await expect(page.locator("article").first()).toContainText("Launch");
  await page.locator(".advance").first().click();
  await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();
  await page.keyboard.press("Control+z");
  await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0);
  await click("New task");
  await title.press("Escape");
  await expect(page.getByLabel("Due date")).toHaveCount(0);
  await page.locator("header a").click();
  await expect(page.locator(".project-stats")).toContainText("1 overdue");
  await expect(page.locator(".project-stats")).toContainText(
    "1 high-priority task",
  );
});

test("theme persistence, draft protection and pointer hold", async ({
  page,
  hasTouch,
}) => {
  await page.goto("./");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  const toggle = async (mode) => {
    const button = page.getByRole("button", {
      name: "Switch to " + mode + " mode",
    });
    if (hasTouch) await button.tap();
    else await button.click();
  };
  await expect(page.locator("nav select")).toHaveCount(0);
  await toggle("dark");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Switch to light mode" }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await expect(page.locator("main")).toHaveCSS(
    "background-color",
    "rgb(32, 33, 38)",
  );
  await toggle("light");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();
  await expect(page.locator("main")).toHaveCSS(
    "background-color",
    "rgb(248, 250, 249)",
  );
  if (!hasTouch) {
    await click("Collapse sidebar");
    await click("Expand sidebar");
  }
  await click("New project");
  await page.getByLabel("Project name").fill("Flight");
  await click("Create project");
  const title = page.getByLabel("Task title");
  await title.fill("Draft");
  page.once("dialog", (d) => d.dismiss());
  await title.press("Escape");
  await expect(title).toHaveValue("Draft");
  await title.press("Enter");
  await click("Manage Draft");
  await click("Delete task");
  const hold = page.locator(".hold-delete");
  await expect(hold).toHaveCSS("animation-duration", "2s");
  await expect(page.getByRole("dialog")).toContainText("Hold for 2 seconds");
  await hold.hover();
  await page.mouse.down();
  await expect(hold).toHaveAttribute("data-holding", "true");
  await page.mouse.move(0, 0);
  await expect(hold).toHaveAttribute("data-holding", "false");
  await page.mouse.up();
  await hold.hover();
  await page.mouse.down();
  await page.waitForTimeout(1600);
  await expect(hold).toBeVisible();
  await expect(page.locator("article")).toHaveCount(1);
  await expect(hold).toHaveCount(0, { timeout: 4000 });
  await page.mouse.up();
  await click("Undo");
  await expect(page.locator("article")).toContainText("Draft");
});

test("project deletion requires a full hold and undo recovers tasks", async ({
  page,
}) => {
  await page.goto("./");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("New project");
  await page.getByLabel("Project name").fill("Studio");
  await click("Create project");
  await page.getByLabel("Task title").fill("Review");
  await click("Add task");
  await expect(page.locator("article")).toContainText("Review");
  await click("Project options");
  await click("Delete project");
  await expect(page.getByRole("dialog")).toContainText("1 task");
  const hold = page.locator(".hold-delete");
  await expect(hold).toHaveCSS("animation-duration", "2s");
  await expect(page.getByRole("dialog")).toContainText("Hold for 2 seconds");
  await hold.click();
  await expect(page.locator("article")).toHaveCount(1);
  await hold.focus();
  await page.keyboard.down("Space");
  await expect(hold).toHaveCount(0, { timeout: 6000 });
  await page.keyboard.up("Space");
  await expect(page.locator(".project-link")).toHaveCount(0);
  await click("Undo");
  await page.locator(".project-link").click();
  await expect(page.locator("article")).toContainText("Review");
});
