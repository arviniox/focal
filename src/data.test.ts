import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import {
  archive,
  changeStatus,
  deleteTask,
  deleteProject,
  restoreProject,
  parseBackup,
  progress,
  readAll,
  replaceAll,
  saveProject,
  saveTask,
} from "./data";

beforeEach(async () => {
  await replaceAll({ projects: [], tasks: [] });
});

it("rejects malformed backups before replacement", async () => {
  await saveProject("Original", "");
  const original = await readAll();
  const project = original.projects[0];
  const task = {
    id: "1",
    projectId: project.id,
    title: "Test",
    description: "",
    status: "Done",
  };
  expect(() => parseBackup("{")).toThrow();
  for (const data of [
    { projects: [{ ...project, id: "\ud800" }] },
    { projects: [{ ...project, description: null }] },
    { tasks: [task, task] },
    { tasks: [{ ...task, status: "unknown" }] },
    { tasks: [{ ...task, title: " " }] },
  ]) {
    expect(() =>
      parseBackup(JSON.stringify({ version: 1, ...original, ...data })),
    ).toThrow();
  }
  expect(await readAll()).toEqual(original);
});

it("protects a restored task from stale actions in another tab", async () => {
  await saveProject("First", "");
  await saveProject("Second", "");
  const { projects } = await readAll();
  await saveTask(projects[0].id, "Original", "");
  const [task] = (await readAll()).tasks;
  const restored = {
    projects,
    tasks: [{ ...task, projectId: projects[1].id }],
  };
  await replaceAll(restored);
  await expect(deleteTask(task)).rejects.toThrow();
  await expect(changeStatus(task, "Done")).rejects.toThrow();
  await expect(saveTask(task.projectId, "Edited", "", task)).rejects.toThrow();
  expect(await readAll()).toEqual(restored);
});

it("updates progress across completion, reopening and deletion", async () => {
  await saveProject("Orbit", "");
  const [project] = (await readAll()).projects;
  await saveTask(project.id, "One", "");
  await saveTask(project.id, "Two", "");
  const [a, b] = (await readAll()).tasks;
  await changeStatus(a, "Done");
  await changeStatus(b, "In progress");
  expect(progress((await readAll()).tasks)).toMatchObject({
    percent: 50,
    open: 1,
    running: 1,
  });
  await changeStatus(b, "Done");
  expect(progress((await readAll()).tasks).percent).toBe(100);
  await changeStatus(a, "To do");
  expect(progress((await readAll()).tasks).open).toBe(1);
  await deleteTask(a);
  await deleteTask(b);
  expect(progress((await readAll()).tasks)).toMatchObject({
    percent: null,
    open: 0,
  });
});

it("preserves task links and statuses through archive, export and recovery", async () => {
  await saveProject("Orbit", "");
  const [project] = (await readAll()).projects;
  await saveTask(project.id, "One", "");
  await archive(project);
  const original = await readAll();
  const file = JSON.stringify({ ...original, version: 1 });
  await replaceAll({ projects: [], tasks: [] });
  await replaceAll(parseBackup(file));
  expect(await readAll()).toEqual(original);
  await archive(original.projects[0]);
  expect((await readAll()).projects[0].archived).toBe(false);
});

it("rejects invalid files and rolls back a failed replacement", async () => {
  await saveProject("Original", "");
  const original = await readAll();
  const duplicate = {
    projects: [...original.projects, ...original.projects],
    tasks: [],
  };
  expect(() =>
    parseBackup(JSON.stringify({ ...duplicate, version: 1 })),
  ).toThrow();
  expect(() =>
    parseBackup(JSON.stringify({ ...original, version: 2 })),
  ).toThrow();
  expect(() =>
    parseBackup(
      JSON.stringify({
        ...original,
        version: 1,
        tasks: [
          {
            id: "a",
            title: "Task",
            description: "",
            status: "Done",
            projectId: "missing",
          },
        ],
      }),
    ),
  ).toThrow();
  await expect(replaceAll(duplicate)).rejects.toThrow();
  expect(await readAll()).toEqual(original);
});

it("keeps details and completion times across backup and clears completion on reopen", async () => {
  const id = await saveProject("Studio", "");
  await saveTask(id!, "Plan", "", undefined, {
    priority: "High",
    labels: ["UI"],
    due: "2027-01-01",
    subtasks: [{ id: "a", title: "Draft", done: false }],
  });
  const [task] = (await readAll()).tasks;
  expect(task.createdAt).toBeTruthy();
  await changeStatus(task, "Done");
  const data = await readAll();
  expect(data.tasks[0].completedAt).toBeTruthy();
  await replaceAll(parseBackup(JSON.stringify({ version: 1, ...data })));
  expect(await readAll()).toEqual(data);
  await changeStatus(task, "To do");
  expect((await readAll()).tasks[0].completedAt).toBeUndefined();
  for (const invalid of [
    { priority: "X" },
    { labels: [2] },
    { due: "2026-02-31" },
    { subtasks: [null] },
  ]) {
    expect(() =>
      parseBackup(
        JSON.stringify({
          ...data,
          version: 1,
          tasks: [{ ...task, ...invalid }],
        }),
      ),
    ).toThrow();
  }
});

it("refuses stale project deletes and restores complete archived projects without overwriting", async () => {
  const id = (await saveProject("Studio", "Notes"))!;
  const stale = (await readAll()).projects[0];
  await saveTask(id, "Draft", "Details", undefined, {
    labels: ["Design"],
    subtasks: [{ id: "s1", done: true, title: "Logo" }],
  });
  await expect(deleteProject({ ...stale, tasks: [] })).rejects.toThrow();
  await archive(stale);
  const original = await readAll();
  const removed = await deleteProject({
    ...original.projects[0],
    tasks: original.tasks,
  });
  expect(await readAll()).toEqual({ projects: [], tasks: [] });
  await restoreProject(removed);
  await expect(restoreProject(removed)).rejects.toThrow();
  expect(await readAll()).toEqual(original);
});
