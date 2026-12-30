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
