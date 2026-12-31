import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

const button = (page, name) => page.getByRole("button", { name, exact: true });
const backups = (page) => button(page, "Local data and backups");

async function upload(page, contents) {
  await backups(page).click();
  await page.locator("input[type=file]").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(contents),
  });
}

async function download(page) {
  await backups(page).click();
  const pending = page.waitForEvent("download");
  await button(page, "Export backup").click();
  return readFile(await (await pending).path(), "utf8");
}

test("failed write retains input for retry, failed read reports an error", async ({
  page,
}) => {
  await page.goto("./");
  await button(page, "New project").click();
  const name = page.getByLabel("Project name");
  await name.fill("Orbit");
  const interruptNextAdd = () =>
    page.evaluate(() => {
      const add = IDBObjectStore.prototype.add;
      IDBObjectStore.prototype.add = function (...args) {
        IDBObjectStore.prototype.add = add;
        const request = add.apply(this, args);
        this.transaction.abort();
        return request;
      };
    });
  await interruptNextAdd();
  await button(page, "Create project").click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(name).toHaveValue("Orbit");
  await button(page, "Create project").click();
  await expect(page.getByRole("heading", { name: "Orbit" })).toBeVisible();
  const saved = JSON.parse(await download(page));
  const replacement = structuredClone(saved);
  replacement.projects[0].name = "Replacement";
  await upload(page, JSON.stringify(replacement));
  await interruptNextAdd();
  await button(page, "Replace data").click();
  await expect(page.getByRole("alert")).toBeVisible();
  await button(page, "Cancel").click();
  expect(JSON.parse(await download(page))).toEqual(saved);
  await page.addInitScript(() => {
    IDBObjectStore.prototype.getAll = () => {
      throw new DOMException("Blocked", "SecurityError");
    };
  });
  await page.reload();
  await expect(button(page, "Retry")).toBeVisible();
  await expect(page.getByText("No projects yet")).toHaveCount(0);
});

test("offline workflow, direct link, archive and clean recovery", async ({
  page,
  context,
  browser,
}) => {
  await page.goto("./");
  await expect(button(page, "New project")).toBeVisible();
  await context.setOffline(true);
  await button(page, "New project").click();
  await page.getByLabel("Project name").fill("Orbit");
  await button(page, "Create project").click();
  await expect(page.getByRole("heading", { name: "Orbit" })).toBeVisible();
  for (const title of ["First", "Second"]) {
    await page.getByLabel("Task title").fill(title);
    await page.getByLabel("Task title").press("Enter");
    await expect(page.getByText(title, { exact: true })).toBeVisible();
  }
  await page.getByRole("checkbox", { name: "First", exact: true }).click();
  await expect(page.locator(".featured")).toContainText("50%");
  const link = page.url();
  await page.close();
  await context.setOffline(false);
  page = await context.newPage();
  await page.goto(link);
  await expect(page.locator(".featured")).toContainText("50%");
  await page.locator("header a").click();
  await expect(page.locator(".project-link")).toContainText("1 open task");
  await button(page, "Manage Orbit").click();
  await button(page, "Archive").click();
  await expect(page.getByText("No projects yet")).toBeVisible();
  await page.getByRole("link", { name: "Archive" }).click();
  await button(page, "Manage Orbit").click();
  await button(page, "Restore").click();
  await expect(page.getByText("No archived projects")).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("link", { name: "Projects", exact: true }).click();
  await button(page, "New project").click();
  await page.getByLabel("Project name").fill("History");
  await button(page, "Create project").click();
  await page.locator("header a").click();
  await button(page, "Manage History").click();
  await button(page, "Archive").click();
  await expect(page.locator(".project-link")).toHaveCount(1);
  const original = await download(page);
  expect(
    JSON.parse(original).projects.some(
      (p) => p.name === "History" && p.archived,
    ),
  ).toBe(true);
  page = await browser.newPage();
  await page.goto("./");
  await expect(page.getByText("No projects yet")).toBeVisible();
  await page.context().setOffline(true);
  await upload(page, original);
  await expect(page.getByText(/2 projects and 2 tasks/)).toBeVisible();
  await button(page, "Cancel").click();
  await expect(page.getByText("No projects yet")).toBeVisible();
  await upload(page, original);
  await button(page, "Replace data").click();
  await expect(page.locator(".project-link")).toContainText("50%");
  await upload(page, "{");
  await expect(page.getByRole("alert")).toBeVisible();
  await button(page, "Cancel").click();
  expect(JSON.parse(await download(page))).toEqual(JSON.parse(original));
  await page.close();
});

test("50 projects and 2000 tasks", async ({ page }, info) => {
  test.setTimeout(90000);
  const projects = Array.from({ length: 50 }, (_, i) => ({
    id: String(i),
    name: "Project " + i,
    description: "",
    archived: false,
  }));
  const tasks = Array.from({ length: 2000 }, (_, i) => ({
    id: String(i),
    projectId: String(i % 50),
    title: "Task " + i,
    description: "",
    status: "To do",
  }));
  await page.goto("./");
  const start = Date.now();
  await upload(page, JSON.stringify({ version: 1, projects, tasks }));
  await button(page, "Replace data").click();
  await expect(page.locator(".project-link")).toHaveCount(50, {
    timeout: 60000,
  });
  const list = Date.now();
  await page.locator(".project-link").first().click();
  await expect(page.locator("article:visible")).toHaveCount(40);
  const board = Date.now();
  await page.getByRole("checkbox", { name: "Task 0", exact: true }).click();
  await expect(page.locator(".featured")).toContainText("3%");
  const changed = Date.now();
  const result = JSON.parse(await download(page));
  expect(result.tasks).toHaveLength(2000);
  expect(result.tasks.find((t) => t.id === "0").status).toBe("Done");
  console.log(info.project.name, {
    restore: list - start,
    board: board - list,
    change: changed - board,
    export: Date.now() - changed,
  });
});
