import "fake-indexeddb/auto";
import { it, expect, beforeEach } from "vitest";
import {
  archive,
  changeStatus,
  continueTask,
  deleteProject,
  deleteTask,
  parseBackup,
  readAll,
  replaceAll,
  saveTask,
  setFocus,
} from "./data";
import { daily, localDay } from "./daily";
import { sampleWorkspace } from "./demo";

beforeEach(async () => {
  await replaceAll(sampleWorkspace());
});

it("keeps three unique ordered selections across simultaneous writes and replacement", async () => {
  const { tasks } = await readAll();
  const results = await Promise.allSettled([
    setFocus(tasks[1], true),
    setFocus(tasks[2], true),
  ]);
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  await setFocus(tasks[0], true);
  expect((await readAll()).focus).toHaveLength(3);
  await setFocus(tasks[3], true, "diagrams");
  expect((await readAll()).focus?.[1]).toBe("font");
  await expect(setFocus(tasks[4], true, "diagrams")).rejects.toThrow();
  expect((await readAll()).tasks).toEqual(tasks);
});

it("clears slots on finish, deletion and archive without refilling on reopen", async () => {
  const { tasks, projects } = await readAll();
  await setFocus(tasks[1], true);
  await changeStatus(tasks[0], "Done");
  await changeStatus(tasks[0], "To do");
  expect((await readAll()).focus).toEqual(["diagrams", "invoice"]);
  await deleteTask(tasks[1]);
  await archive(projects[1]);
  expect((await readAll()).focus).toBeUndefined();
  await setFocus(tasks[0], true);
  await deleteProject({
    ...projects[0],
    tasks: (await readAll()).tasks.filter((t) => t.projectId === "0"),
  });
  expect((await readAll()).focus).toBeUndefined();
});

it("restores selection and work times, rejects invalid references and clears focus for older backups", async () => {
  const data = await readAll();
  const backup = (focus?: unknown) =>
    parseBackup(JSON.stringify({ ...data, version: 1, focus }));
  for (const bad of [
    ["login", "login"],
    ["missing"],
    ["docs"],
    ["login", "font", "release", "nav"],
    null,
  ])
    expect(() => backup(bad)).toThrow();
  await replaceAll(backup());
  expect((await readAll()).focus).toBeUndefined();
  await replaceAll(backup(data.focus));
  expect(await readAll()).toEqual(data);
});

it("does not infer work from editing or ambiguous legacy tasks", async () => {
  const data = await readAll();
  const [first, second] = data.tasks;
  delete first.lastWorkedAt;
  expect(daily(data).recent).toBe(first);
  second.status = "In progress";
  expect(daily(data).recent).toBeUndefined();
  await replaceAll(data);
  await continueTask(second);
  await saveTask(first.projectId, "Edited", "", first);
  expect(daily(await readAll()).recent?.id).toBe(second.id);
});

it("regroups at local midnight without changing dates or duplicating selections", () => {
  const data = sampleWorkspace();
  const today = daily(data);
  expect(today.done).toHaveLength(2);
  expect(today.late.map((t) => t.id)).toEqual(["invoice"]);
  expect(today.due.map((t) => t.id)).toEqual(["nav", "release"]);
  const next = new Date();
  next.setDate(next.getDate() + 1);
  const tomorrow = daily(data, localDay(next));
  expect(tomorrow.focus).toEqual(today.focus);
  expect(tomorrow.done).toHaveLength(0);
  expect(tomorrow.late).toHaveLength(3);
  expect(tomorrow.due).toHaveLength(0);
});
