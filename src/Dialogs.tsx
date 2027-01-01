import { version } from "../package.json";
import { HoldDelete, holdSeconds } from "./HoldDelete";
import { DetailsFields, readDetails } from "./TaskDetails";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DatabaseBackup, FolderPlus, ListPlus, Trash2, X } from "lucide-react";
import {
  deleteTask,
  deleteProject,
  type BoardRecord,
  type Deletion,
  parseBackup,
  readAll,
  replaceAll,
  saveProject,
  saveTask,
  type Dataset,
  type Project,
  type Task,
} from "./data";

export function Destination({
  projects,
  current,
}: {
  projects: Project[];
  current?: string;
}) {
  const [chosen, setChosen] = useState(current ?? "");
  return (
    <label className="destination">
      Project
      <select
        name="destination"
        required
        value={projects.some((p) => p.id === chosen) ? chosen : ""}
        onChange={(e) => setChosen(e.target.value)}
      >
        <option disabled value="">
          Select a project
        </option>
        {projects.map((project) => (
          <option value={project.id} key={project.id}>
            {project.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export type Action =
  | { kind: "quick"; current?: string }
  | { kind: "project"; project?: Project }
  | { kind: "task"; project: Project; task: Task }
  | { kind: "delete"; task: Task; onDeleted: (d: Deletion) => void }
  | { kind: "deleteProject"; board: BoardRecord }
  | { kind: "backup" };

export function Dialog({
  action,
  onRemoved,
  onQuickSave,
  projects,
  close,
}: {
  action: Action;
  projects: Project[];
  onQuickSave: (project: string) => void;
  onRemoved: (board: BoardRecord) => void;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  function dismiss() {
    const dirty = ref.current?.querySelector("form[data-dirty]");
    if (!busy && (!dirty || window.confirm("Discard unsaved changes?")))
      close();
  }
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
    quick: ListPlus,
    project: FolderPlus,
    task: ListPlus,
    delete: Trash2,
    deleteProject: Trash2,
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
        if (id && ref.current)
          delete ref.current.querySelector("form")!.dataset.dirty;
        if (id) location.hash = "/project/" + encodeURIComponent(id);
        return;
      }
      case "quick": {
        const form = new FormData(ref.current!.querySelector("form")!);
        const destination = projects.find(
          (p) => p.id === form.get("destination"),
        );
        if (!destination) throw Error("Choose an active project.");
        await saveTask(
          destination.id,
          name,
          description.trim(),
          undefined,
          readDetails(form),
        );
        onQuickSave(destination.name);
        return;
      }
      case "task":
        await saveTask(
          action.project.id,
          name,
          description.trim(),
          action.task,
          readDetails(new FormData(ref.current!.querySelector("form")!)),
        );
        return;
      case "deleteProject":
        onRemoved(await deleteProject(action.board));
        return;
      case "delete":
        action.onDeleted(await deleteTask(action.task));
        return;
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
  const deleting = action.kind === "delete" || action.kind === "deleteProject";
  if (action.kind === "deleteProject") {
    const { name, tasks } = action.board;
    title = "Delete project?";
    submit = "Delete project";
    fields = (
      <>
        <p>
          Hold for {holdSeconds} seconds to delete <strong>“{name}”</strong> and{" "}
          {tasks.length} {tasks.length === 1 ? "task" : "tasks"}, including all
          subtasks.
        </p>
        <p>
          You can undo for 15 seconds on this page. After that, deletion is
          permanent.
        </p>
      </>
    );
  } else if (action.kind === "delete") {
    title = "Delete task?";
    submit = "Delete task";
    fields = (
      <p>
        Hold for {holdSeconds} seconds to delete{" "}
        <strong>“{action.task.title}”</strong>. Release early to cancel.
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
        <small>Focal v{version}</small>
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
    const quick = action.kind === "quick";
    title = quick ? "New task" : (item ? "Edit " : "New ") + action.kind;
    submit = quick
      ? "Add task"
      : item
        ? "Save changes"
        : "Create " + action.kind;
    fields = (
      <>
        <label>
          {project ? "Project name" : "Task title"}
          <input
            autoFocus
            required
            dir="auto"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              project ? "e.g. Studio website" : "e.g. Write the homepage"
            }
          />
        </label>
        {quick && (
          <>
            <Destination projects={projects} current={action.current} />
            <label>
              Due date
              <input type="date" max="9999-12-31" name="due" />
            </label>
          </>
        )}
        <details open={!!item}>
          <summary>Description (optional)</summary>
          <textarea
            dir="auto"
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
        {action.kind === "task" && <DetailsFields task={action.task} />}
      </>
    );
  }
  return (
    <dialog
      ref={ref}
      className={
        action.kind === "task"
          ? "editor"
          : action.kind === "quick"
            ? "quick"
            : undefined
      }
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
    >
      <form
        onChange={(e) => {
          if (
            action.kind === "quick" ||
            action.kind === "project" ||
            action.kind === "task"
          ) {
            e.currentTarget.dataset.dirty = "true";
          }
        }}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest(".sub-row button")) {
            e.currentTarget.dataset.dirty = "true";
          }
        }}
        onKeyDown={(e) => {
          if (
            action.kind === "task" &&
            (e.ctrlKey || e.metaKey) &&
            e.key === "Enter"
          ) {
            e.preventDefault();
            e.currentTarget.requestSubmit();
          }
        }}
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy && !deleting) void run(save);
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
              onClick={dismiss}
            >
              <X />
            </button>
          </div>
          {fields}
          {error && <p role="alert">{error}</p>}
          <div className="flex justify-end gap-2">
            <button className="outline-btn" type="button" onClick={dismiss}>
              Cancel
            </button>
            {deleting ? (
              <HoldDelete remove={() => void run(save)} />
            ) : (
              <button
                disabled={
                  (action.kind === "project" ||
                    action.kind === "task" ||
                    action.kind === "quick") &&
                  !name.trim()
                }
                className={backup ? "danger" : "primary"}
              >
                {busy ? "Working…" : submit}
              </button>
            )}
          </div>
        </fieldset>
      </form>
    </dialog>
  );
}
