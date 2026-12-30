import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import {
  archive,
  changeStatus,
  deleteTask,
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
