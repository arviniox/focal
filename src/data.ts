import Dexie, { type Table } from "dexie";

export const statuses = ["To do", "In progress", "Done"] as const;
export type Status = (typeof statuses)[number];
export type Project = {
  id: string;
  name: string;
  description: string;
  archived: boolean;
};
export type Task = {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: Status;
};
export type Dataset = { projects: Project[]; tasks: Task[] };

type BoardRecord = Project & { tasks: Task[] };
const db = new Dexie("focal") as Dexie & {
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

export async function readAll(): Promise<Dataset> {
  const records = await db.projects.toArray();
  const projects: Project[] = [];
  const tasks: Task[] = [];
  for (const { tasks: items, ...project } of records) {
    projects.push(project);
    for (const task of items) tasks.push(task);
  }
  return { projects, tasks };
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
  if (!(await db.projects.update(project.id, { archived: !project.archived })))
    throw Error("Project no longer exists.");
}

function updateTasks(projectId: string, operation: (tasks: Task[]) => void) {
  return db.transaction("rw", db.projects, async () => {
    const board = await db.projects.get(projectId);
    if (!board || board.archived) throw Error("Open an active project first.");
    operation(board.tasks);
    await db.projects.put(board);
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
) {
  return updateTasks(projectId, (tasks) => {
    if (!title.trim()) throw Error("Enter a task title.");
    if (task) {
      const index = taskIndex(tasks, task);
      tasks[index] = { ...tasks[index], title: title.trim(), description };
    } else {
      tasks.push({
        id: crypto.randomUUID(),
        projectId,
        title: title.trim(),
        description,
        status: "To do",
      });
    }
  });
}

export function changeStatus(task: Task, status: Status) {
  return updateTasks(task.projectId, (tasks) => {
    tasks[taskIndex(tasks, task)].status = status;
  });
}

export function deleteTask(task: Task) {
  return updateTasks(task.projectId, (tasks) => {
    tasks.splice(taskIndex(tasks, task), 1);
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
      !projects.has(t.projectId)
    )
      throw Error(
        "Invalid task, duplicate ID or missing project. Choose another backup.",
      );
    tasks.add(t.id);
  }
  return { projects: data.projects, tasks: data.tasks };
}

export function replaceAll(data: Dataset) {
  return db.transaction("rw", db.projects, async () => {
    const records = boards(data);
    await db.projects.clear();
    await db.projects.bulkAdd(records);
  });
}
