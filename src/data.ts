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

const db = new Dexie("focal") as Dexie & {
  projects: Table<Project, string>;
  tasks: Table<Task, string>;
};
db.version(1).stores({ projects: "id", tasks: "id,projectId" });

export function readAll() {
  return db.transaction(
    "r",
    db.projects,
    db.tasks,
    async (): Promise<Dataset> => ({
      projects: await db.projects.toArray(),
      tasks: await db.tasks.toArray(),
    }),
  );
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
    await db.projects.add({
      name: name.trim(),
      description,
      id: crypto.randomUUID(),
      archived: false,
    });
}

export async function archive(project: Project) {
  if (!(await db.projects.update(project.id, { archived: !project.archived })))
    throw Error("Project no longer exists.");
}

async function checkTask(task: Task, projectId: string) {
  const stored = await db.tasks.get(task.id);
  if (stored?.projectId !== projectId || task.projectId !== projectId)
    throw Error("Task no longer belongs to this project.");
}

function withActiveProject(
  projectId: string,
  operation: () => Promise<unknown>,
) {
  return db.transaction("rw", db.projects, db.tasks, async () => {
    const project = await db.projects.get(projectId);
    if (!project || project.archived)
      throw Error("Open an active project first.");
    await operation();
  });
}

export function saveTask(
  projectId: string,
  title: string,
  description: string,
  task?: Task,
) {
  return withActiveProject(projectId, async () => {
    if (!title.trim()) throw Error("Enter a task title.");
    if (task) {
      await checkTask(task, projectId);
      await db.tasks.update(task.id, { title: title.trim(), description });
    } else
      await db.tasks.add({
        id: crypto.randomUUID(),
        projectId,
        title: title.trim(),
        description,
        status: "To do",
      });
  });
}

export function changeStatus(task: Task, status: Status) {
  return withActiveProject(task.projectId, async () => {
    await checkTask(task, task.projectId);
    await db.tasks.update(task.id, { status });
  });
}

export function deleteTask(task: Task) {
  return withActiveProject(task.projectId, async () => {
    await checkTask(task, task.projectId);
    await db.tasks.delete(task.id);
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
  return db.transaction("rw", db.projects, db.tasks, async () => {
    await db.projects.clear();
    await db.tasks.clear();
    await db.projects.bulkAdd(data.projects);
    await db.tasks.bulkAdd(data.tasks);
  });
}
