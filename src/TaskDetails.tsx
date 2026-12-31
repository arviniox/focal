import { useState } from "react";
import {
  CalendarDays,
  Flag,
  Plus,
  X,
  ListChecks,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { priorities, statuses, type Task, type TaskDetails } from "./data";

export function readDetails(form: FormData): TaskDetails {
  const priority = priorities.find((p) => p === form.get("priority"));
  const labels = [
    ...new Set(
      String(form.get("labels") ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
  const subtasks = form
    .getAll("subId")
    .map((value) => {
      const id = String(value);
      return {
        id,
        title: String(form.get("title-" + id) ?? "").trim(),
        done: form.has("done-" + id),
      };
    })
    .filter((s) => s.title);
  return {
    priority,
    labels,
    subtasks,
    due: String(form.get("due") || "") || undefined,
  };
}

export function DetailsFields({ task }: { task?: Task }) {
  const [rows, setRows] = useState(task?.subtasks ?? []);
  return (
    <div className="details-fields">
      <div className="field-pair">
        <label>
          Priority
          <select name="priority" defaultValue={task?.priority ?? ""}>
            <option value="">None</option>
            {priorities.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          Due date
          <input
            name="due"
            type="date"
            max="9999-12-31"
            defaultValue={task?.due}
          />
        </label>
      </div>
      <label>
        Labels
        <input
          name="labels"
          placeholder="Bug, UI, Feature"
          defaultValue={task?.labels?.join(", ")}
        />
      </label>
      {rows.map((sub, i) => (
        <div key={sub.id} className="sub-row">
          <input type="hidden" name="subId" value={sub.id} />
          <input
            aria-label={"Complete subtask " + (i + 1)}
            type="checkbox"
            name={"done-" + sub.id}
            defaultChecked={sub.done}
          />
          <input
            aria-label={"Subtask " + (i + 1)}
            name={"title-" + sub.id}
            defaultValue={sub.title}
            placeholder="Subtask title"
            autoFocus={!sub.title}
          />
          <button
            type="button"
            aria-label={"Remove subtask " + (i + 1)}
            onClick={() => setRows(rows.filter((s) => s.id !== sub.id))}
          >
            <X />
          </button>
        </div>
      ))}
      <button
        className="add-sub"
        type="button"
        onClick={() =>
          setRows([
            ...rows,
            { id: crypto.randomUUID(), title: "", done: false },
          ])
        }
      >
        <Plus />
        Add subtask
      </button>
      {task && (
        <div className="dates">
          {[
            ["Created", task.createdAt],
            ["Updated", task.updatedAt],
            ["Completed", task.completedAt],
          ].map(
            ([label, date]) =>
              date && (
                <small key={label}>
                  {label} · {new Date(date).toLocaleString()}
                </small>
              ),
          )}
        </div>
      )}
    </div>
  );
}

export function TaskMeta({
  task: t,
  toggle,
}: {
  task: Task;
  toggle: (id: string) => void;
}) {
  const due = t.due ? new Date(t.due + "T00:00:00") : null;
  const late =
    due &&
    t.status !== "Done" &&
    due.getTime() < new Date().setHours(0, 0, 0, 0);
  return (
    <>
      {t.priority || t.labels?.length || due ? (
        <div className="chips">
          {t.priority && (
            <span data-priority={t.priority}>
              <Flag />
              {t.priority}
            </span>
          )}
          {t.labels?.slice(0, 3).map((l, i) => (
            <span key={i}>{l}</span>
          ))}
          {t.labels && t.labels.length > 3 && (
            <span title={t.labels.slice(3).join(", ")}>
              +{t.labels.length - 3}
            </span>
          )}
          {due && (
            <time dateTime={t.due} className={late ? "late" : ""}>
              <CalendarDays />
              {late ? "Overdue · " : ""}
              {due.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year:
                  due.getFullYear() === new Date().getFullYear()
                    ? undefined
                    : "numeric",
              })}
            </time>
          )}
        </div>
      ) : null}
      {!!t.subtasks?.length && (
        <details className="checklist">
          <summary>
            <ListChecks />
            {t.subtasks.filter((s) => s.done).length}/{t.subtasks.length}{" "}
            subtasks{" "}
            <progress
              aria-label="Subtask progress"
              value={t.subtasks.filter((s) => s.done).length}
              max={t.subtasks.length}
            />
          </summary>
          {t.subtasks.map((s) => (
            <label key={s.id}>
              <input
                type="checkbox"
                checked={s.done}
                onChange={() => toggle(s.id)}
              />
              {s.title}
            </label>
          ))}
        </details>
      )}
    </>
  );
}

export const emptyFilters = {
  query: "",
  due: "",
  sort: "",
  priority: "",
  label: "",
  status: "",
};
type Filters = typeof emptyFilters;

function overdue(t: Task) {
  return (
    t.status !== "Done" &&
    !!t.due &&
    new Date(t.due + "T00:00:00").getTime() < new Date().setHours(0, 0, 0, 0)
  );
}
export function ProjectStats({ tasks }: { tasks: Task[] }) {
  const unfinished = tasks.filter((t) => t.status !== "Done");
  const late = unfinished.filter(overdue).length;
  const high = unfinished.filter(
    (t) => t.priority === "High" || t.priority === "Urgent",
  ).length;
  const due = unfinished
    .flatMap((t) => (t.due && !overdue(t) ? [t.due] : []))
    .sort()[0];
  const updated = tasks
    .map((t) => t.updatedAt ?? "")
    .sort()
    .at(-1);
  const date = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return (
    <span className="project-stats">
      {!!late && <span className="late">{late} overdue</span>}
      {!!high && <span>{high} high or urgent</span>}
      {due && <span>Next due {date(due + "T00:00:00")}</span>}
      {updated && (
        <span title={new Date(updated).toLocaleString()}>
          Updated {date(updated)}
        </span>
      )}
    </span>
  );
}
export function compareTasks(sort: string, a: Task, b: Task) {
  switch (sort) {
    case "Priority":
      return priorities.indexOf(b.priority!) - priorities.indexOf(a.priority!);
    case "Due date":
      return (a.due ?? "9999-99-99").localeCompare(b.due ?? "9999-99-99");
    case "Updated":
      return (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
    case "Title":
      return a.title.localeCompare(b.title);
    default:
      return 0;
  }
}
export function matches(t: Task, f: Filters) {
  return (
    (!f.due || overdue(t)) &&
    (!f.priority || t.priority === f.priority) &&
    (!f.status || t.status === f.status) &&
    (!f.label || t.labels?.includes(f.label)) &&
    [
      t.title,
      t.description,
      ...(t.labels ?? []),
      ...(t.subtasks?.map((s) => s.title) ?? []),
    ]
      .join(" ")
      .toLowerCase()
      .includes(f.query.trim().toLowerCase())
  );
}
export function TaskFilters({
  tasks,
  value,
  set,
  count,
}: {
  tasks: Task[];
  value: Filters;
  set: (f: Filters) => void;
  count: number;
}) {
  const [show, expand] = useState(false);
  const labels = [...new Set(tasks.flatMap((t) => t.labels ?? []))].sort();
  const active = [value.due, value.status, value.priority, value.label].filter(
    Boolean,
  ).length;
  return (
    <div className="filters">
      <div className="filter-row">
        <label>
          <Search />
          <input
            type="search"
            aria-label="Search tasks"
            placeholder="Search tasks…"
            value={value.query}
            onChange={(e) => set({ ...value, query: e.target.value })}
          />
        </label>
        <button aria-expanded={show} onClick={() => expand(!show)}>
          <SlidersHorizontal />
          Filters {active || ""}
        </button>
        <select
          aria-label="Sort tasks"
          value={value.sort}
          onChange={(e) => set({ ...value, sort: e.target.value })}
        >
          <option value="">Sort</option>
          {["Priority", "Due date", "Updated", "Title"].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </div>
      {show && (
        <div className="filter-options">
          {(["priority", "label", "status"] as const).map((k) => (
            <select
              key={k}
              aria-label={"Filter by " + k}
              value={value[k]}
              onChange={(e) => set({ ...value, [k]: e.target.value })}
            >
              <option value="">
                {k === "status"
                  ? "All statuses"
                  : k === "priority"
                    ? "All priorities"
                    : "All labels"}
              </option>
              {(k === "status"
                ? statuses
                : k === "priority"
                  ? priorities
                  : labels
              ).map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          ))}
          <button
            aria-pressed={!!value.due}
            onClick={() => set({ ...value, due: value.due ? "" : "Overdue" })}
          >
            Overdue
          </button>
        </div>
      )}
      {!!(active || value.query || value.sort) && (
        <div className="filter-result">
          <span role="status">
            {count} of {tasks.length} tasks
          </span>
          {(["priority", "status", "label", "due", "sort"] as const).map(
            (k) =>
              value[k] && (
                <button
                  key={k}
                  aria-label={"Remove " + k + " " + value[k]}
                  onClick={() => set({ ...value, [k]: "" })}
                >
                  {value[k]} <X />
                </button>
              ),
          )}
          <button onClick={() => set(emptyFilters)}>Clear filters</button>
        </div>
      )}
    </div>
  );
}
