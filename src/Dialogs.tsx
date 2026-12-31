import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DatabaseBackup, FolderPlus, ListPlus, Trash2, X } from "lucide-react";
import {
  deleteTask,
  parseBackup,
  readAll,
  replaceAll,
  saveProject,
  saveTask,
  type Dataset,
  type Project,
  type Task,
} from "./data";

export type Action =
  | { kind: "project"; project?: Project }
  | { kind: "task"; project: Project; task: Task }
  | { kind: "delete"; task: Task }
  | { kind: "backup" };

export function Dialog({
  action,
  close,
}: {
  action: Action;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [backup, setBackup] = useState<Dataset>();
  const item =
    action.kind === "project"
      ? action.project
      : action.kind === "task"
        ? action.task
        : undefined;
  const [name, setName] = useState(
    action.kind === "project"
      ? (action.project?.name ?? "")
      : action.kind === "task"
        ? (action.task?.title ?? "")
        : "",
  );
  const [description, setDescription] = useState(item?.description ?? "");
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLInputElement>("input[required]")?.focus();
    return () => dialog.close();
  }, []);
  let title: string, submit: string, fields: ReactNode;
  const Icon = {
    project: FolderPlus,
    task: ListPlus,
    delete: Trash2,
    backup: DatabaseBackup,
  }[action.kind];
  async function run(operation: () => Promise<void>, finish = true) {
    setBusy(true);
    setError("");
    try {
      await operation();
      if (finish) close();
    } catch (e) {
      setError(
        e instanceof Error && e.name === "Error"
          ? e.message
          : "Could not access local data. Check browser storage and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    switch (action.kind) {
      case "project": {
        const id = await saveProject(name, description.trim(), action.project);
        if (id) location.hash = "/project/" + encodeURIComponent(id);
        return;
      }
      case "task":
        await saveTask(
          action.project.id,
          name,
          description.trim(),
          action.task,
        );
        return;
      case "delete":
        return deleteTask(action.task);
      case "backup": {
        if (backup) {
          await replaceAll(backup);
          location.hash = "/";
          return;
        }
        const data = await readAll();
        const url = URL.createObjectURL(
          new Blob([JSON.stringify({ version: 1, ...data })], {
            type: "application/json",
          }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download = "focal-backup.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
    }
  }
  if (action.kind === "delete") {
    title = "Delete task?";
    submit = "Delete task";
    fields = (
      <p>
        This permanently deletes <strong>“{action.task.title}”</strong>.
      </p>
    );
  } else if (action.kind === "backup") {
    title = "Local data";
    submit = backup ? "Replace data" : "Export backup";
    fields = (
      <>
        <p>
          Projects live in this browser profile on this site. Backups contain
          readable project and task data, including archived projects.
        </p>
        <label>
          Restore from a backup
          <input
            type="file"
            accept=".json,application/json"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) {
                setBackup(undefined);
                void run(
                  async () => setBackup(parseBackup(await file.text())),
                  false,
                );
              }
            }}
          />
        </label>
        {backup && (
          <p>
            Replace all local projects and tasks with {backup.projects.length}{" "}
            {backup.projects.length === 1 ? "project" : "projects"} and{" "}
            {backup.tasks.length} {backup.tasks.length === 1 ? "task" : "tasks"}
            ? This cannot be undone.
          </p>
        )}
      </>
    );
  } else {
    const project = action.kind === "project";
    title = (item ? "Edit " : "New ") + action.kind;
    submit = item ? "Save changes" : "Create " + action.kind;
    fields = (
      <>
        <label>
          {project ? "Project name" : "Task title"}
          <input
            autoFocus
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              project ? "e.g. Studio website" : "e.g. Write the homepage"
            }
          />
        </label>
        <details open={!!item}>
          <summary>Description (optional)</summary>
          <textarea
            aria-label="Description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              project
                ? "What is this project about?"
                : "Add details about this task…"
            }
          />
        </details>
      </>
    );
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) void run(save);
        }}
      >
        <fieldset disabled={busy}>
          <div className="flex items-center gap-3">
            <span className="symbol">
              <Icon />
            </span>
            <div className="min-w-0">
              <h2 id="dialog-title">{title}</h2>
              {action.kind === "task" && (
                <small>
                  {action.project.name} · {action.task.status}
                </small>
              )}
            </div>
            <button
              type="button"
              className="ml-auto"
              aria-label="Close"
              onClick={close}
            >
              <X />
            </button>
          </div>
          {fields}
          {error && <p role="alert">{error}</p>}
          <div className="flex justify-end gap-2">
            <button className="outline-btn" type="button" onClick={close}>
              Cancel
            </button>
            <button
              disabled={
                (action.kind === "project" || action.kind === "task") &&
                !name.trim()
              }
              className={
                action.kind === "delete" || backup ? "danger" : "primary"
              }
            >
              {busy ? "Working…" : submit}
            </button>
          </div>
        </fieldset>
      </form>
    </dialog>
  );
}
