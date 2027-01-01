import { sampleWorkspace } from "./demo";
import Dexie, { type Table } from "dexie";

export const statuses = ["To do", "In progress", "Done"] as const;
export type Status = (typeof statuses)[number];
export type Project = {
  id: string;
  name: string;
  description: string;
  archived: boolean;
};
export const priorities = ["Low", "Medium", "High", "Urgent"] as const;
export type TaskDetails = {
  priority?: (typeof priorities)[number];
  labels?: string[];
  due?: string;
  subtasks?: { id: string; title: string; done: boolean }[];
};
export type Task = TaskDetails & {
  createdAt?: string;
  updatedAt?: string;
  completedAt?: string;
  lastWorkedAt?: string;
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: Status;
};
export type Dataset = { projects: Project[]; tasks: Task[]; focus?: string[] };

export type BoardRecord = Project & { tasks: Task[] };
const db = new Dexie(
  import.meta.env.MODE === "demo" ? "focal-demo-1.5" : "focal",
) as Dexie & {
  selections: Table<string[], string>;
  projects: Table<BoardRecord, string>;
};

function boards({ projects, tasks }: Dataset): BoardRecord[] {
  const groups = new Map(projects.map((p) => [p.id, [] as Task[]]));
  const ids = new Set<string>();
  for (const task of tasks) {
    const group = groups.get(task.projectId);
    if (!group || ids.has(task.id))
      throw Error("Invalid task reference or duplicate ID.");
    ids.add(task.id);
    group.push(task);
  }
  return projects.map(({ id, name, description, archived }) => ({
    id,
    name,
    description,
    archived,
    tasks: groups.get(id)!,
  }));
}

db.version(1).stores({ projects: "id", tasks: "id,projectId" });
// Keep a board in one record so a restore needs one write per project.
db.version(2)
  .stores({ tasks: null })
  .upgrade(async (tx) => {
    const projects = await tx.table<Project>("projects").toArray();
    const tasks = await tx.table<Task>("tasks").toArray();
    await tx.table("projects").bulkPut(boards({ projects, tasks }));
  });

db.version(3).stores({ selections: "" });

// Seed only the separate demo database on its first creation.
if (import.meta.env.MODE === "demo")
  db.on("populate", async (tx) => {
    const sample = sampleWorkspace();
    await tx.table("projects").bulkAdd(boards(sample));
    await tx.table("selections").put(sample.focus, "focus");
  });

async function removeSelections(ids: Set<string>) {
  const current = await db.selections.get("focus");
  if (current?.some((id) => ids.has(id)))
    await db.selections.put(
      current.filter((id) => !ids.has(id)),
      "focus",
    );
}

export function setFocus(task: Task, selected: boolean, replace?: string) {
  return db.transaction("rw", db.projects, db.selections, async () => {
    const board = await db.projects.get(task.projectId);
    if (
      !board ||
      board.archived ||
      board.tasks[taskIndex(board.tasks, task)].status === "Done"
    )
      throw Error("Choose an open task from an active project.");
    const ids = (await db.selections.get("focus")) ?? [];
    if (!selected) return removeSelections(new Set([task.id]));
    if (ids.includes(task.id)) return;
    if (replace !== undefined) {
      const slot = ids.indexOf(replace);
      if (slot < 0)
        throw Error("Your focus changed. Choose another task to replace.");
      ids[slot] = task.id;
    } else {
      if (ids.length >= 3)
        throw Error("Focus is full. Choose a task to replace.");
      ids.push(task.id);
    }
    await db.selections.put(ids, "focus");
  });
}

export function readAll(): Promise<Dataset> {
  return db.transaction("r", db.projects, db.selections, async () => {
    const focus = await db.selections.get("focus");
    const records = await db.projects.toArray();
    const projects: Project[] = [];
    const tasks: Task[] = [];
    for (const { tasks: items, ...project } of records) {
      projects.push(project);
      for (const task of items) tasks.push(task);
    }
    return { projects, tasks, ...(focus?.length ? { focus } : {}) };
  });
}

export function progress(tasks: Task[]) {
  const done = tasks.filter((t) => t.status === "Done").length;
  const running = tasks.filter((t) => t.status === "In progress").length;
  const open = tasks.length - done;
  return {
    done,
    running,
    open,
    todo: open - running,
    percent: tasks.length ? Math.round((done * 100) / tasks.length) : null,
  };
}

export async function saveProject(
  name: string,
  description: string,
  project?: Project,
) {
  if (!name.trim()) throw Error("Enter a project name.");
  if (project) {
    if (
      !(await db.projects.update(project.id, {
        name: name.trim(),
        description,
      }))
    )
      throw Error("Project no longer exists.");
  } else
    return db.projects.add({
      name: name.trim(),
      description,
      id: crypto.randomUUID(),
      archived: false,
      tasks: [],
    });
}

export async function archive(project: Project) {
  await db.transaction("rw", db.projects, db.selections, async () => {
    const board = await db.projects.get(project.id);
    if (!board) throw Error("Project no longer exists.");
    if (!project.archived)
      await removeSelections(new Set(board.tasks.map((t) => t.id)));
    await db.projects.update(project.id, { archived: !project.archived });
  });
}

function updateTasks<T>(
  projectId: string,
  operation: (tasks: Task[]) => T | Promise<T>,
) {
  return db.transaction("rw", db.projects, db.selections, async () => {
    const board = await db.projects.get(projectId);
    if (!board || board.archived) throw Error("Open an active project first.");
    const result = await operation(board.tasks);
    await db.projects.put(board);
    return result;
  });
}

function taskIndex(tasks: Task[], task: Task) {
  const index = tasks.findIndex(
    (item) => item.id === task.id && item.projectId === task.projectId,
  );
  if (index < 0) throw Error("Task no longer belongs to this project.");
  return index;
}

export function saveTask(
  projectId: string,
  title: string,
  description: string,
  task?: Task,
  details: TaskDetails = {},
) {
  return updateTasks(projectId, (tasks) => {
    if (!title.trim()) throw Error("Enter a task title.");
    const updatedAt = new Date().toISOString();
    if (task) {
      const index = taskIndex(tasks, task);
      tasks[index] = {
        ...tasks[index],
        ...details,
        updatedAt,
        title: title.trim(),
        description,
      };
    } else {
      tasks.push({
        id: crypto.randomUUID(),
        ...details,
        createdAt: updatedAt,
        updatedAt,
        projectId,
        title: title.trim(),
        description,
        status: "To do",
      });
    }
  });
}

export function changeStatus(
  task: Task,
  status: Status,
  beforeId?: string | null,
) {
  return updateTasks(task.projectId, async (tasks) => {
    const index = taskIndex(tasks, task);
    const item = tasks[index];
    const now = new Date().toISOString();
    if (item.status !== status) {
      item.status = status;
      if (status === "In progress") item.lastWorkedAt = now;
      if (status === "Done") {
        item.completedAt = now;
        await removeSelections(new Set([item.id]));
      } else delete item.completedAt;
    }
    item.updatedAt = now;
    if (beforeId !== undefined && beforeId !== item.id) {
      tasks.splice(index, 1);
      const target = tasks.findIndex((t) => t.id === beforeId);
      tasks.splice(target < 0 ? tasks.length : target, 0, item);
    }
  });
}

export function continueTask(task: Task) {
  return updateTasks(task.projectId, (tasks) => {
    const current = tasks[taskIndex(tasks, task)];
    if (current.status !== "In progress")
      throw Error("Task is no longer in progress.");
    current.lastWorkedAt = new Date().toISOString();
    return current;
  });
}

export function toggleSubtask(task: Task, id: string) {
  return updateTasks(task.projectId, (tasks) => {
    const current = tasks[taskIndex(tasks, task)];
    const sub = current.subtasks?.find((s) => s.id === id);
    if (!sub) throw Error("Subtask no longer exists.");
    sub.done = !sub.done;
    current.updatedAt = new Date().toISOString();
  });
}

export function deleteProject(snapshot: BoardRecord) {
  return db.transaction("rw", db.projects, db.selections, async () => {
    const current = await db.projects.get(snapshot.id);
    if (
      !current ||
      current.name !== snapshot.name ||
      current.archived !== snapshot.archived ||
      current.description !== snapshot.description ||
      JSON.stringify(current.tasks) !== JSON.stringify(snapshot.tasks)
    )
      throw Error(
        "Project changed. Close this dialog and review it before deleting.",
      );
    await removeSelections(new Set(current.tasks.map((t) => t.id)));
    await db.projects.delete(current.id);
    return current;
  });
}
export function restoreProject(board: BoardRecord) {
  return db.transaction("rw", db.projects, async () => {
    const ids = new Set(board.tasks.map((t) => t.id));
    const all = await db.projects.toArray();
    if (
      all.some((p) => p.id === board.id || p.tasks.some((t) => ids.has(t.id)))
    )
      throw Error("Restoring would duplicate a project or task.");
    await db.projects.add(board);
  });
}

export function deleteTask(task: Task) {
  return updateTasks(task.projectId, async (tasks) => {
    await removeSelections(new Set([task.id]));
    const index = taskIndex(tasks, task);
    const [removed] = tasks.splice(index, 1);
    return { removed, index };
  });
}

export type Deletion = Awaited<ReturnType<typeof deleteTask>>;
export function undoDelete({ removed, index }: Deletion) {
  return updateTasks(removed.projectId, (tasks) => {
    if (tasks.some((t) => t.id === removed.id))
      throw Error("Task already exists.");
    tasks.splice(index, 0, removed);
  });
}

export function parseBackup(text: string): Dataset {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw Error("Choose a valid focal JSON file.");
  }
  if (
    data?.version !== 1 ||
    !Array.isArray(data.projects) ||
    !Array.isArray(data.tasks)
  )
    throw Error("Choose a version 1 focal backup.");
  const valid = (value: unknown) =>
    typeof value === "string" && value.trim().length > 0;
  const projects = new Set<string>();
  const tasks = new Set<string>();
  for (const p of data.projects) {
    if (
      !valid(p?.id) ||
      /[\uD800-\uDFFF]/u.test(p.id) ||
      projects.has(p.id) ||
      !valid(p.name) ||
      typeof p.description !== "string" ||
      typeof p.archived !== "boolean"
    )
      throw Error("Invalid or duplicate project. Choose another backup.");
    projects.add(p.id);
  }
  for (const t of data.tasks) {
    if (
      !valid(t?.id) ||
      tasks.has(t.id) ||
      !valid(t.title) ||
      typeof t.description !== "string" ||
      !statuses.includes(t.status) ||
      (t.priority !== undefined && !priorities.includes(t.priority)) ||
      (t.labels !== undefined &&
        (!Array.isArray(t.labels) || !t.labels.every(valid))) ||
      (t.due !== undefined &&
        (typeof t.due !== "string" ||
          !/^\d{4}-\d{2}-\d{2}$/.test(t.due) ||
          !Number.isFinite(Date.parse(t.due)) ||
          new Date(t.due).toISOString().slice(0, 10) !== t.due)) ||
      [t.createdAt, t.updatedAt, t.completedAt, t.lastWorkedAt].some(
        (d) =>
          d !== undefined &&
          (typeof d !== "string" || !Number.isFinite(Date.parse(d))),
      ) ||
      (t.subtasks !== undefined &&
        (!Array.isArray(t.subtasks) ||
          !t.subtasks.every(
            (sub: NonNullable<Task["subtasks"]>[number]) =>
              valid(sub?.id) &&
              valid(sub.title) &&
              typeof sub.done === "boolean",
          ) ||
          new Set(t.subtasks.map((sub: { id: string }) => sub.id)).size !==
            t.subtasks.length)) ||
      !projects.has(t.projectId)
    )
      throw Error(
        "Invalid task, duplicate ID or missing project. Choose another backup.",
      );
    tasks.add(t.id);
  }
  validateFocus(data);
  return {
    projects: data.projects,
    tasks: data.tasks,
    ...(data.focus?.length ? { focus: data.focus } : {}),
  };
}

function validateFocus({ projects, tasks, focus }: Dataset) {
  if (focus === undefined) return;
  const active = new Set(projects.filter((p) => !p.archived).map((p) => p.id));
  const open = new Set(
    tasks
      .filter((t) => active.has(t.projectId) && t.status !== "Done")
      .map((t) => t.id),
  );
  if (
    !Array.isArray(focus) ||
    focus.length > 3 ||
    new Set(focus).size !== focus.length ||
    focus.some((id) => !open.has(id))
  )
    throw Error("Invalid focus selection. Choose another backup.");
}

export function replaceAll(data: Dataset) {
  return db.transaction("rw", db.projects, db.selections, async () => {
    const records = boards(data);
    validateFocus(data);
    await db.selections.put(data.focus ?? [], "focus");
    await db.projects.clear();
    await db.projects.bulkAdd(records);
  });
}
