import {
  DetailsFields,
  compareTasks,
  ProjectStats,
  readDetails,
  TaskMeta,
  TaskFilters,
  matches,
  overdue,
  emptyFilters,
} from "./TaskDetails";
import {
  useEffectEvent,
  useLayoutEffect,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import { useLiveQuery } from "dexie-react-hooks";
import {
  CalendarDays,
  Focus,
  Archive,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  ArchiveRestore,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  ChevronDown,
  GripVertical,
  Undo2,
  CircleDashed,
  CircleDot,
  DatabaseBackup,
  FolderPlus,
  ChevronRight,
  LayoutDashboard,
  Leaf,
  Orbit,
  PanelsTopLeft,
  Pencil,
  Plus,
  Play,
  Check,
  RotateCcw,
  Search,
  Shapes,
  Terminal,
  ListPlus,
  List,
  Columns3,
  X,
  Trash2,
} from "lucide-react";
import {
  setFocus,
  archive,
  undoDelete,
  restoreProject,
  type BoardRecord,
  type Deletion,
  changeStatus,
  toggleSubtask,
  progress,
  readAll,
  saveTask,
  statuses,
  type Dataset,
  type Project,
  type Status,
  type Task,
} from "./data";
import { Menu } from "./Menu";
import { Today, FocusPicker, useDay } from "./Today";
import { Destination, Dialog, type Action } from "./Dialogs";
import "./style.css";
import "./today.css";

type Open = (action: Action) => void;
type Write = (operation: () => Promise<void>) => void;
const icons = [Orbit, PanelsTopLeft, Terminal, Leaf, Shapes];
function SymbolIcon({ id }: { id: string }) {
  const index = id.charCodeAt(0) % icons.length;
  const Icon = icons[index];
  return (
    <span className="symbol">
      <Icon />
    </span>
  );
}

function Summary({ tasks }: { tasks: Task[] }) {
  const { percent, open, done } = progress(tasks);
  return (
    <div className="featured progress" aria-live="polite">
      <div className="flex items-center justify-between gap-2">
        <span>
          {done} of {tasks.length} done · {open} open
        </span>
        <strong>{percent}%</strong>
      </div>
      <Meter percent={percent} />
    </div>
  );
}

function Meter({ percent }: { percent: number | null }) {
  return (
    <div className="meter">
      <div style={{ transform: "scaleX(" + (percent ?? 0) / 100 + ")" }} />
    </div>
  );
}

function Gauge({
  tasks,
  projects,
  openTask,
}: {
  tasks: Task[];
  projects: Project[];
  openTask?: Open;
}) {
  const { done, running, todo, percent, open } = progress(tasks);
  const dated = tasks
    .filter((t) => t.status !== "Done" && t.due)
    .sort((a, b) => a.due!.localeCompare(b.due!));
  const late = dated.filter(overdue);
  const upcoming = dated.slice(late.length);
  const deadlines = [
    { label: "Overdue", items: late },
    { label: "Next due", items: upcoming },
  ];
  const parts = [
    { name: "Done", value: done, color: "var(--mint)" },
    { name: "In progress", value: running, color: "var(--in-progress)" },
    { name: "To do", value: todo, color: "var(--track)" },
  ];
  let offset = 0;
  return (
    <div className="panel gauge">
      <h2>Task progress</h2>
      <p className="progress-caption">
        {open === 0 ? (
          <>
            <CheckCircle2 /> All tasks complete
          </>
        ) : (
          <>
            {done} of {tasks.length} done · {open} open
          </>
        )}
      </p>
      <div className="progress-breakdown">
        <div className="dial">
          <svg
            viewBox="0 0 212 110"
            fill="none"
            strokeWidth="26"
            aria-hidden="true"
          >
            {parts.map((part) => {
              const length = tasks.length
                ? (part.value / tasks.length) * 100
                : 0;
              const start = offset;
              offset += length;
              return (
                <path
                  key={part.name}
                  d="M14 106 A92 92 0 0 1 198 106"
                  pathLength="100"
                  stroke={part.color}
                  strokeDasharray={
                    (offset < 99.999
                      ? length - Math.min(0.75, length / 4)
                      : length) + " 110"
                  }
                  strokeDashoffset={-start}
                />
              );
            })}
          </svg>
          <strong>{percent === null ? "—" : percent + "%"}</strong>
        </div>
        <div>
          {parts.map((part) => (
            <div className="legend" key={part.name}>
              <i style={{ background: part.color }} />
              {part.name}
              <b className="ml-auto">{part.value}</b>
            </div>
          ))}
        </div>
      </div>
      {openTask &&
        deadlines.map(({ label, items }) => {
          const task = items[0];
          if (!task) return null;
          const project = projects.find((p) => p.id === task.projectId)!;
          const date = new Date(task.due + "T00:00:00");
          return (
            <div className="deadline" key={label}>
              <h3>
                {label}
                {items === late && " (" + items.length + ")"}
              </h3>
              <button onClick={() => openTask({ kind: "task", task, project })}>
                <span>
                  <bdi>{task.title}</bdi>
                  <small dir="auto">{project.name}</small>
                </span>
                <time
                  className={items === late ? "late" : undefined}
                  dateTime={task.due}
                >
                  {date.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year:
                      date.getFullYear() !== new Date().getFullYear()
                        ? "numeric"
                        : undefined,
                  })}
                </time>
              </button>
            </div>
          );
        })}
    </div>
  );
}

const prefPrefix = import.meta.env.MODE === "demo" ? "focal-demo." : "focal.";
function preference(key: string) {
  try {
    return localStorage.getItem(prefPrefix + key);
  } catch {
    return null;
  }
}
function remember(key: string, value: string) {
  try {
    localStorage.setItem(prefPrefix + key, value);
  } catch {
    /* Preferences are optional. */
  }
}

function Guide({ data }: { data: Dataset }) {
  const [hidden, setHidden] = useState(() => preference("guide") === "done");
  const step = data.tasks.some((task) => task.status === "Done")
    ? 3
    : data.tasks.length
      ? 2
      : data.projects.length
        ? 1
        : 0;
  useEffect(() => {
    if (step === 3) remember("guide", "done");
  }, [step]);
  if (hidden || step === 3) return null;
  return (
    <aside aria-label="Getting started" className="guide">
      <ol>
        {["Create a project", "Add a task", "Complete a task"].map(
          (text, i) => (
            <li key={text} aria-current={step === i ? "step" : undefined}>
              {step > i ? (
                <CheckCircle2 aria-label="Completed" />
              ) : (
                <span>{i + 1}</span>
              )}
              {text}
            </li>
          ),
        )}
      </ol>
      <button
        aria-label="Dismiss guide"
        onClick={() => {
          setHidden(true);
          remember("guide", "done");
        }}
      >
        <X />
      </button>
    </aside>
  );
}

type ViewProps = { open: Open; write: Write; guide: ReactNode };
function ProjectMenu({
  project,
  tasks,
  open,
  write,
  inside = false,
}: {
  project: Project;
  tasks: Task[];
  open: Open;
  write: Write;
  inside?: boolean;
}) {
  function canLeave() {
    return (
      !document.querySelector(".task-entry[data-dirty]") ||
      confirm("Discard the unsaved task draft?")
    );
  }
  return (
    <Menu label={inside ? "Project options" : "Manage " + project.name}>
      <button onClick={() => open({ kind: "project", project })}>
        <Pencil />
        Edit project
      </button>
      <button
        onClick={() => {
          if (canLeave())
            write(async () => {
              await archive(project);
              if (inside) {
                document
                  .querySelector(".task-entry")
                  ?.removeAttribute("data-dirty");
                location.hash = "/";
              }
            });
        }}
      >
        {project.archived ? (
          <>
            <ArchiveRestore />
            Restore
          </>
        ) : (
          <>
            <Archive />
            Archive
          </>
        )}
      </button>
      <button
        className="delete-link"
        onClick={() => {
          if (canLeave())
            open({ kind: "deleteProject", board: { ...project, tasks } });
        }}
      >
        <Trash2 />
        Delete project
      </button>
    </Menu>
  );
}

function useDeletions<T>() {
  const [entries, setEntries] = useState<{ item: T; expires: number }[]>([]);
  const earliest = entries[0]?.expires;
  useEffect(() => {
    if (earliest === undefined) return;
    const timer = window.setTimeout(
      () =>
        setEntries((list) =>
          list.filter(
            (entry) => entry.expires > Math.max(earliest, Date.now()),
          ),
        ),
      Math.max(0, earliest - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [earliest]);
  const latest = entries.at(-1);
  function add(item: T) {
    const expires = Date.now() + 15000;
    setEntries((list) => [...list, { item, expires }]);
  }
  function dismiss() {
    setEntries((list) => list.filter((entry) => entry !== latest));
  }
  return { item: latest?.item, add, dismiss };
}

function Overview({
  guide,
  data,
  archived,
  open,
  write,
}: { data: Dataset; archived: boolean } & ViewProps) {
  const [query, setQuery] = useState("");
  const projects = data.projects.filter((p) => p.archived === archived);
  const groups = new Map(projects.map((p) => [p.id, [] as Task[]]));
  const tasks = data.tasks.filter((task) => groups.has(task.projectId));
  for (const task of tasks) groups.get(task.projectId)?.push(task);
  const visible = projects.filter((p) =>
    p.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const create = (
    <button className="primary" onClick={() => open({ kind: "project" })}>
      <Plus />
      New project
    </button>
  );
  return (
    <>
      <main
        className={!archived && !projects.length ? "empty-projects" : undefined}
      >
        <div className="heading">
          <h1>{archived ? "Archive" : "Projects"}</h1>
          {projects.length > 0 && (
            <label className="search">
              <Search />
              <input
                placeholder="Search projects"
                aria-label="Search projects"
                type="search"
                dir="auto"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          )}
          {!archived && projects.length > 0 && create}
        </div>
        {!archived && guide}
        {projects.length === 0 ? (
          <div className="empty">
            <FolderPlus />
            <h2>{archived ? "No archived projects" : "No projects yet"}</h2>
            <p>
              {archived
                ? "Projects you archive will appear here. You can restore them anytime."
                : "Each project has its own task board. Your work stays in this browser."}
            </p>
            {!archived && create}
          </div>
        ) : (
          <>
            <div className={tasks.length && !query.trim() ? "overview" : ""}>
              <div className="panel">
                <h2>
                  {query.trim()
                    ? "Search results"
                    : archived
                      ? "Archived projects"
                      : "Active projects"}{" "}
                  ({visible.length})
                </h2>
                {!visible.length && (
                  <div className="empty">
                    <Search />
                    <h2>No matching projects</h2>
                    <button
                      className="outline-btn"
                      onClick={() => setQuery("")}
                    >
                      Clear search
                    </button>
                  </div>
                )}
                {visible.map((project) => {
                  const { open: count, percent } = progress(
                    groups.get(project.id)!,
                  );
                  const content = (
                    <>
                      <SymbolIcon id={project.id} />
                      <div className="min-w-0 flex-1">
                        <b dir="auto">{project.name}</b>
                        <small>
                          {count} open {count === 1 ? "task" : "tasks"}
                        </small>
                        <ProjectStats tasks={groups.get(project.id)!} />
                      </div>
                      <div className="percent">
                        {percent === null ? (
                          "No tasks yet"
                        ) : (
                          <>
                            <Meter percent={percent} />
                            <span>{percent}%</span>
                          </>
                        )}
                      </div>
                    </>
                  );
                  return (
                    <div className="project-row" key={project.id}>
                      {archived ? (
                        <div className="project-link">{content}</div>
                      ) : (
                        <a
                          className="project-link"
                          href={"#/project/" + encodeURIComponent(project.id)}
                        >
                          {content}
                          <ChevronRight className="text-[var(--mint)]" />
                        </a>
                      )}
                      <ProjectMenu
                        project={project}
                        tasks={groups.get(project.id)!}
                        open={open}
                        write={write}
                      />
                    </div>
                  );
                })}
              </div>
              {tasks.length > 0 && !query.trim() && (
                <Gauge
                  tasks={tasks}
                  projects={projects}
                  openTask={archived ? undefined : open}
                />
              )}
            </div>
          </>
        )}
      </main>
    </>
  );
}

function TaskEntry({
  board,
  autoFocus,
  projectId,
  projects,
  onCreated,
  write,
}: {
  board: boolean;
  autoFocus: boolean;
  projectId: string;
  projects: Project[];
  onCreated: () => void;
  write: Write;
}) {
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [expanded, expand] = useState(false);
  function dismiss() {
    if (busy) return;
    const form = input.current?.form;
    if (form?.dataset.dirty && !confirm("Discard this new task?")) return;
    if (form) delete form.dataset.dirty;
    setTitle("");

    expand(false);
    input.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!expanded) return;
    const form = input.current!.form!;
    const media = matchMedia("(max-width:720px)");
    const outside: HTMLElement[] = [];
    for (
      let node: HTMLElement | null = form;
      node?.parentElement && node !== document.body;
      node = node.parentElement
    ) {
      for (const sibling of node.parentElement.children)
        if (
          sibling !== node &&
          sibling instanceof HTMLElement &&
          !sibling.inert
        )
          outside.push(sibling);
    }
    function lock() {
      for (const el of outside) el.inert = media.matches;
    }
    lock();
    media.addEventListener("change", lock);
    return () => {
      media.removeEventListener("change", lock);
      for (const el of outside) el.inert = false;
    };
  }, [expanded]);
  return (
    <form
      className="task-entry"
      onChange={(e) => {
        e.currentTarget.dataset.dirty = "true";
      }}
      aria-label="New task"
      data-open={expanded}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === "Escape") {
          e.preventDefault();
          dismiss();
        }
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          e.currentTarget.requestSubmit();
        }
      }}
      onSubmit={(event) => {
        event.preventDefault();
        if (busy || !title.trim()) return;
        const form = event.currentTarget;
        const description = String(
          new FormData(form).get("description") ?? "",
        ).trim();
        setBusy(true);
        write(async () => {
          try {
            await saveTask(
              String(new FormData(form).get("destination") ?? projectId),
              title,
              description,
              undefined,
              readDetails(new FormData(form)),
            );

            setTitle("");
            delete form.dataset.dirty;
            form.reset();
            expand(false);
            onCreated();
            input.current?.focus();
          } finally {
            setBusy(false);
          }
        });
      }}
    >
      <div className="composer-head">
        <button
          type="button"
          aria-label="Expand task details"
          onClick={() => {
            expand(true);
            input.current?.focus();
          }}
        >
          <Plus />
        </button>
        <input
          dir="auto"
          ref={input}
          autoFocus={autoFocus}
          aria-label="Task title"
          aria-keyshortcuts="N"
          placeholder={
            expanded
              ? board
                ? "New task in To do"
                : "What needs doing?"
              : "New task"
          }
          required
          readOnly={busy}
          value={title}
          onClick={() => expand(true)}
          onChange={(e) => {
            expand(true);
            setTitle(e.target.value);
          }}
        />
        {!expanded && <kbd aria-hidden="true">N</kbd>}
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={expanded ? "Close new task" : "New task"}
          onClick={() => {
            if (expanded) dismiss();
            else {
              expand(true);
              input.current?.focus();
            }
          }}
        >
          {expanded ? (
            <X />
          ) : (
            <>
              <ChevronDown />
              <Plus className="mobile-add hidden" />
            </>
          )}
        </button>
      </div>
      {expanded && (
        <div className="compose-body">
          <Destination projects={projects} current={projectId} />
          <textarea
            dir="auto"
            name="description"
            aria-label="Task description"
            placeholder="Add a description…"
            readOnly={busy}
            rows={2}
          />
          <DetailsFields />
          <div className="composer-actions">
            <button type="button" onClick={dismiss}>
              Cancel
            </button>
            <button className="primary" disabled={busy || !title.trim()}>
              <Plus />
              Add task
            </button>
          </div>
        </div>
      )}
    </form>
  );
}

const statusIcons = [CircleDashed, CircleDot, CheckCircle2];
function Board({
  projects,
  focus,
  toggle,
  guide,
  project,
  tasks,
  open,
  write,
}: {
  projects: Project[];
  focus: string[];
  toggle: (task: Task) => void;
  project: Project;
  tasks: Task[];
} & ViewProps) {
  const [board, setBoard] = useState(() => preference("view") === "Board");
  const [current, setCurrent] = useState<Status>(
    () =>
      statuses.find((status) => tasks.some((task) => task.status === status)) ??
      "To do",
  );
  const [filters, setFilters] = useState(emptyFilters);
  const visible = tasks
    .filter((t) => matches(t, filters))
    .sort((a, b) => compareTasks(filters.sort, a, b));
  const [insert, setInsert] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const movedTask = useRef<{ id: string; status: Status } | null>(null);
  const [dragging, setDragging] = useState<Task>();
  const [target, setTarget] = useState<Status>();
  const deletions = useDeletions<Deletion>();
  const deleted = deletions.item;
  function restore() {
    if (!deleted) return;
    write(async () => {
      await undoDelete(deleted);
      deletions.dismiss();
      setFilters(emptyFilters);
      setCurrent(deleted.removed.status);
      setExpanded(true);
    });
  }
  const [lastMove, setLastMove] = useState<{
    task: Task;
    next: Status;
    original?: string | null;
  }>();
  const recent = tasks.find(
    (task) => task.id === lastMove?.task.id && task.status === lastMove.next,
  );
  useEffect(() => {
    if (!lastMove) return;
    const timeout = window.setTimeout(() => setLastMove(undefined), 10000);
    return () => window.clearTimeout(timeout);
  }, [lastMove]);
  function clearDrag() {
    setInsert(null);
    setDragging(undefined);
    setTarget(undefined);
  }
  function move(
    task: Task,
    next: Status,
    undo = false,
    before?: string | null,
  ) {
    const original =
      tasks[tasks.findIndex((t) => t.id === task.id) + 1]?.id ?? null;
    if (
      task.status === next &&
      (before === undefined || before === original || before === task.id)
    )
      return;
    write(async () => {
      await changeStatus(task, next, before);

      setLastMove(
        board && !undo
          ? {
              task,
              next,
              original: before === undefined ? undefined : original,
            }
          : undefined,
      );
      movedTask.current = { id: task.id, status: next };
      setCurrent((filters.status as Status) || next);
      if (next === "Done") setExpanded(true);
    });
  }
  const shortcut = useEffectEvent((e: KeyboardEvent) => {
    if (
      e.defaultPrevented ||
      e.altKey ||
      e.isComposing ||
      document.querySelector("dialog[open]")
    )
      return;
    const target = e.target as HTMLElement;
    if (target.closest("textarea,input,select,[contenteditable]")) return;
    if (e.ctrlKey || e.metaKey) {
      if (
        deleted &&
        !(board && recent) &&
        !e.shiftKey &&
        e.key.toLowerCase() === "z"
      ) {
        e.preventDefault();
        restore();
        return;
      }
      if (
        !e.shiftKey &&
        e.key.toLowerCase() === "z" &&
        board &&
        recent &&
        lastMove
      ) {
        e.preventDefault();
        move(recent, lastMove.task.status, true, lastMove.original);
      }
      return;
    }
    if (e.key.toLowerCase() === "n") {
      e.preventDefault();
      const input =
        document.querySelector<HTMLInputElement>(".task-entry input");
      input?.click();
      input?.focus();
    }
    if (e.key === "/") {
      e.preventDefault();
      document.querySelector<HTMLInputElement>(".filter-row input")?.focus();
    }
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => shortcut(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  function renderTask(task: Task) {
    const status = task.status;
    const siblings = lanes.find((l) => l.status === status)!.items;
    const position = siblings.indexOf(task);
    const done = status === "Done";
    const working = status === "In progress";
    const ActionIcon = done ? RotateCcw : working ? Check : Play;
    return (
      <article
        key={task.id}
        data-task={task.id}
        data-insert={insert === task.id || undefined}
        draggable={board && !filters.sort}
        onClick={(e) => {
          if (
            !(e.target as HTMLElement).closest(
              "button,input,summary,label,.actions,.checklist",
            ) &&
            !window.getSelection()?.toString()
          )
            open({ kind: "task", task, project });
        }}
        onDragStart={(event) => {
          if (
            !board ||
            (event.target as Element).closest("button,input,summary,label")
          ) {
            event.preventDefault();
            return;
          }
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("application/x-focal-task", task.id);
          setDragging(task);
        }}
        onDragEnd={clearDrag}
        data-dragging={dragging?.id === task.id || undefined}
        data-state={done ? "finished" : working ? "working" : "ready"}
        ref={(card) => {
          if (
            card &&
            movedTask.current?.id === task.id &&
            task.status === movedTask.current.status
          ) {
            movedTask.current = null;
            if (board && task.status === current)
              card.querySelector<HTMLButtonElement>(".actions button")?.focus();
            if (matchMedia("(prefers-reduced-motion: no-preference)").matches) {
              card.animate(
                [
                  {
                    backgroundColor:
                      "color-mix(in srgb, var(--mint) 16%, var(--paper))",
                  },
                  { backgroundColor: "var(--paper)" },
                ],
                {
                  duration: done ? 320 : 240,
                  easing: "cubic-bezier(.22,1,.36,1)",
                },
              );
              if (done)
                card
                  .querySelector(".tick input")
                  ?.animate(
                    [{ transform: "scale(.8)" }, { transform: "scale(1)" }],
                    { duration: 160, easing: "cubic-bezier(.22,1,.36,1)" },
                  );
            }
          }
        }}
      >
        {!board && (
          <label className="tick">
            <input
              type="checkbox"
              checked={done}
              aria-label={task.title}
              onChange={() => move(task, done ? "To do" : "Done")}
            />
          </label>
        )}
        <div className="task-content min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {board && !filters.sort && (
              <GripVertical className="grip" aria-hidden="true" />
            )}
            <h3 className={board ? "min-w-0 flex-1" : undefined}>
              <button
                dir="auto"
                className="task-title"
                onClick={() => open({ kind: "task", task, project })}
              >
                {task.title}
              </button>
            </h3>
            {!board && working && (
              <span className="working-label">
                <CircleDot />
                In progress
              </span>
            )}
          </div>
          {task.description && <p dir="auto">{task.description}</p>}
          <TaskMeta
            task={task}
            toggle={(id) => write(() => toggleSubtask(task, id))}
          />
        </div>
        <div className="actions">
          {board && (
            <Menu
              label={"Change status of " + task.title}
              trigger={
                <>
                  Move
                  <ChevronDown />
                </>
              }
            >
              {statuses
                .filter((s) => s !== status)
                .map((next) => (
                  <button key={next} onClick={() => move(task, next)}>
                    {next}
                  </button>
                ))}
            </Menu>
          )}
          <button
            className="advance"
            onClick={() => {
              move(
                task,
                done ? "To do" : status === "To do" ? "In progress" : "Done",
              );
            }}
          >
            <ActionIcon />
            <span>
              {done ? "Reopen" : status === "To do" ? "Start" : "Finish"}
            </span>
          </button>
          <Menu label={"Manage " + task.title}>
            {board && !filters.sort && position > 0 && (
              <button
                onClick={() =>
                  move(task, status, false, siblings[position - 1].id)
                }
              >
                <ArrowUp />
                Move up
              </button>
            )}
            {board && !filters.sort && position < siblings.length - 1 && (
              <button
                onClick={() =>
                  move(task, status, false, siblings[position + 2]?.id ?? null)
                }
              >
                <ArrowDown />
                Move down
              </button>
            )}
            {!board && working && (
              <button onClick={() => move(task, "To do")}>
                <RotateCcw />
                Back to To do
              </button>
            )}
            {!board && done && (
              <button onClick={() => move(task, "In progress")}>
                <Play />
                Resume work
              </button>
            )}
            {!done && (
              <button onClick={() => toggle(task)}>
                <Focus />
                {focus.includes(task.id) ? "Remove from focus" : "Add to focus"}
              </button>
            )}
            <button onClick={() => open({ kind: "task", task, project })}>
              <Pencil />
              Edit task
            </button>
            <button
              onClick={() =>
                open({
                  kind: "delete",
                  task,
                  onDeleted: (d) => {
                    setLastMove(undefined);
                    deletions.add(d);
                  },
                })
              }
            >
              <Trash2 />
              Delete task
            </button>
          </Menu>
        </div>
      </article>
    );
  }
  const lanes = statuses.map((status, i) => {
    const items = visible.filter((t) => t.status === status);
    const Icon = statusIcons[i];
    return {
      status,
      items,
      label: (
        <>
          <Icon />
          {status}
          <span>{items.length}</span>
        </>
      ),
    };
  });
  return (
    <>
      <header className="project-header">
        <a href="#/" aria-label="Back to projects" title="Back to projects">
          <ArrowLeft />
        </a>
        <SymbolIcon id={project.id} />
        <h1 dir="auto" title={project.name}>
          {project.name}
        </h1>
        <ProjectMenu
          inside
          project={project}
          tasks={tasks}
          open={open}
          write={write}
        />
        <div className="switcher" role="group" aria-label="Task view">
          {["List", "Board"].map((view) => (
            <button
              key={view}
              aria-pressed={board === (view === "Board")}
              onClick={() => {
                setBoard(view === "Board");
                remember("view", view);
              }}
            >
              {view === "Board" ? <Columns3 /> : <List />}
              {view}
            </button>
          ))}
        </div>
      </header>
      <main>
        {project.description && (
          <details className="description">
            <summary>Project details</summary>
            <p dir="auto">{project.description}</p>
          </details>
        )}
        {guide}
        {!!tasks.length && <Summary tasks={tasks} />}
        <div className="tools">
          {!!tasks.length && (
            <TaskFilters
              tasks={tasks}
              value={filters}
              set={(f) => {
                setFilters(f);
                const first = tasks.find((t) => matches(t, f));
                if (
                  first &&
                  !tasks.some((t) => matches(t, f) && t.status === current)
                )
                  setCurrent(first.status);
              }}
              count={visible.length}
            />
          )}{" "}
          <TaskEntry
            board={board}
            autoFocus={tasks.length === 0}
            projects={projects}
            projectId={project.id}
            write={write}
            onCreated={() => {
              setFilters(emptyFilters);
              setCurrent("To do");
            }}
          />
        </div>{" "}
        {deleted && !(board && recent) && (
          <div className="move-notice">
            <span role="status">
              <strong>{deleted.removed.title}</strong> deleted
            </span>
            <button onClick={restore}>
              <Undo2 />
              Undo
            </button>
            <button
              aria-label="Dismiss notification"
              onClick={deletions.dismiss}
            >
              <X />
            </button>
          </div>
        )}
        {tasks.length === 0 ? (
          <div className="empty">
            <ListPlus />
            <h2 className="featured">No tasks yet</h2>
            <p>
              Type a task title above, then press Enter or choose “Add task”
            </p>
          </div>
        ) : (
          <>
            {!visible.length ? (
              <div className="empty">
                <Search />
                <h2>No matching tasks</h2>
                <p>Try another search or clear the filters above</p>
              </div>
            ) : !board ? (
              <section className="task-list" aria-label="Tasks">
                {visible.map(renderTask)}
              </section>
            ) : (
              <>
                <div className="tabs">
                  {lanes.map((lane) => (
                    <button
                      key={lane.status}
                      aria-pressed={current === lane.status}
                      onClick={() => setCurrent(lane.status)}
                    >
                      {lane.label}
                    </button>
                  ))}
                </div>
                <div className="lanes">
                  {lanes.map(({ status, items, label }) => {
                    function dropPosition(event: React.DragEvent<HTMLElement>) {
                      if (!dragging) return null;
                      const cards = Array.from(
                        event.currentTarget.querySelectorAll<HTMLElement>(
                          "article",
                        ),
                      ).filter((el) => el.dataset.task !== dragging.id);
                      const after = cards.find(
                        (el) =>
                          event.clientY <
                          el.getBoundingClientRect().top + el.offsetHeight / 2,
                      );
                      const last = cards.at(-1)?.dataset.task;
                      const nextHidden = last
                        ? items[items.findIndex((t) => t.id === last) + 1]?.id
                        : null;
                      return after?.dataset.task ?? nextHidden ?? null;
                    }
                    const done = status === "Done";
                    return (
                      <section
                        className={current === status ? "current" : ""}
                        key={status}
                        data-target={target === status || undefined}
                        data-append={
                          (target === status && !insert && items.length > 0) ||
                          undefined
                        }
                        onDragOver={(event) => {
                          if (!dragging) return;
                          setInsert(dropPosition(event));
                          event.preventDefault();
                          event.dataTransfer.dropEffect = "move";
                          setTarget(status);
                        }}
                        onDragLeave={(event) => {
                          if (
                            !event.currentTarget.contains(
                              event.relatedTarget as Node,
                            )
                          ) {
                            setTarget(undefined);
                            setInsert(null);
                          }
                        }}
                        onDrop={(event) => {
                          event.preventDefault();
                          // WebKit can strip custom drag data, so use the card tracked by this board.
                          if (dragging)
                            move(dragging, status, false, dropPosition(event));
                          clearDrag();
                        }}
                      >
                        <h2>{label}</h2>
                        {!items.length && (
                          <p className="lane-help">
                            {done
                              ? "Finished tasks appear here."
                              : status === "To do"
                                ? "Add a task above to get started."
                                : "Choose Start on a task to move it here."}
                          </p>
                        )}
                        {items
                          .slice(0, done && !expanded ? 3 : undefined)
                          .map(renderTask)}
                        {done && items.length > 3 && (
                          <button
                            className="w-full"
                            onClick={() => setExpanded(!expanded)}
                          >
                            {expanded
                              ? "Show less"
                              : "Show " + (items.length - 3) + " more"}
                          </button>
                        )}
                      </section>
                    );
                  })}
                </div>
              </>
            )}
            {board && recent && lastMove && (
              <div className="move-notice">
                <span role="status">
                  <strong>{recent.title}</strong>{" "}
                  {lastMove.task.status === recent.status
                    ? "reordered"
                    : "moved to " + recent.status}
                </span>
                <button
                  onClick={() =>
                    move(recent, lastMove.task.status, true, lastMove.original)
                  }
                >
                  <Undo2 />
                  Undo
                </button>
                <button
                  aria-label="Dismiss notification"
                  onClick={() => setLastMove(undefined)}
                >
                  <X />
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}

function RecentProjects({
  projects,
  current,
}: {
  projects: Project[];
  current?: string;
}) {
  const [ids, setIds] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(preference("recent") || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    if (!current) return;
    setIds((previous) =>
      [current, ...previous.filter((id) => id !== current)].slice(0, 5),
    );
  }, [current]);
  useEffect(() => remember("recent", JSON.stringify(ids)), [ids]);
  const recent = ids.flatMap((id) =>
    projects.filter((p) => !p.archived && id === p.id),
  );
  return recent.length ? (
    <div className="recent-projects">
      <small>Recent</small>
      {recent.map((p) => (
        <a
          key={p.id}
          href={"#/project/" + encodeURIComponent(p.id)}
          title={p.name}
          aria-label={"Open " + p.name}
          data-active={p.id === current}
        >
          <SymbolIcon id={p.id} />
          <span dir="auto">{p.name}</span>
        </a>
      ))}
    </div>
  ) : null;
}
const isPanel = new URLSearchParams(location.search).get("panel") === "1";
function initialRoute() {
  if (location.hash || !isPanel) return location.hash;
  const saved = preference("panelRoute");
  if (saved && ["#/", "#/archive", "#/today"].includes(saved)) {
    history.replaceState(null, "", saved);
    return saved;
  }
  return "";
}

function useStartup() {
  const [opening, setOpening] = useState(true);
  useLayoutEffect(() => {
    const start =
      performance.getEntriesByName("focal-startup")[0]?.startTime ?? 0;
    const remaining = start + 450 - performance.now();
    if (remaining <= 0) {
      setOpening(false);
      return;
    }
    const timer = window.setTimeout(() => setOpening(false), remaining);
    return () => window.clearTimeout(timer);
  }, []);
  return opening;
}

function WorkspaceSkeleton({
  hash,
  compact,
}: {
  hash: string;
  compact: boolean;
}) {
  const today = !hash || hash === "#/today";
  const rows = (count: number) =>
    Array.from({ length: count }, (_, i) => (
      <div className="placeholder-row" key={i}>
        <i />
        <span>
          <i />
          <i />
        </span>
        <i />
      </div>
    ));
  return (
    <div
      className={compact ? "shell skeleton compact" : "shell skeleton"}
      role="status"
      aria-label="Loading projects…"
    >
      <nav aria-hidden="true" inert>
        <a className="brand">
          <span>
            focal<b>.</b>
          </span>
        </a>
        <a>
          <CalendarDays />
          <span>Today</span>
        </a>
        <a>
          <LayoutDashboard />
          <span>Projects</span>
        </a>
        <a>
          <Archive />
          <span>Archive</span>
        </a>
        <span className="quick-slot" />
        <i className="theme-control" />
        <i />
      </nav>
      <main aria-hidden="true" className={today ? "today" : undefined}>
        <div className={today ? "day-column" : undefined}>
          <div className="daily-head">
            <div>
              {today ? (
                <h1>Today</h1>
              ) : (
                <h1>
                  {hash === "#/archive" ? (
                    "Archive"
                  ) : hash === "#/" ? (
                    "Projects"
                  ) : (
                    <i />
                  )}
                </h1>
              )}
              <i />
            </div>
            <i />
          </div>
          {today && (
            <section className="my-focus">
              <div className="daily-head">
                <h2>
                  <Focus />
                  My Focus
                </h2>
              </div>
              {rows(2)}
              <i />
            </section>
          )}
          {rows(3)}
        </div>
      </main>
    </div>
  );
}

function App() {
  const opening = useStartup();
  const day = useDay();
  const [picker, setPicker] = useState<{ candidate?: Task }>();
  const removed = useDeletions<BoardRecord>();
  const deletedProject = removed.item;
  const [theme, setTheme] = useState(() => {
    const saved = preference("theme");
    if (saved === "dark" || saved === "light") return saved;
    return matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });
  const [compact, setCompact] = useState(
    () => preference("sidebar") === "compact",
  );
  const nextTheme = theme === "dark" ? "light" : "dark";
  const ThemeIcon = nextTheme === "dark" ? Moon : Sun;
  const themeLabel = nextTheme === "dark" ? "Dark mode" : "Light mode";
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  const [saved, setSaved] = useState<{ project: string }>();
  useEffect(() => {
    if (!saved) return;
    const timer = window.setTimeout(() => setSaved(undefined), 4000);
    return () => window.clearTimeout(timer);
  }, [saved]);
  const [hash, setHash] = useState(initialRoute);
  const [action, setAction] = useState<Action>();
  const [error, setError] = useState("");
  useEffect(() => {
    function navigate(event: HashChangeEvent) {
      if (
        document.querySelector("form[data-dirty]") &&
        !confirm("Leave and discard unsaved changes?")
      ) {
        history.replaceState(null, "", event.oldURL);
        return;
      }
      setPicker(undefined);
      setSaved(undefined);
      setHash(location.hash);
      setAction(undefined);
      setError("");
      window.scrollTo(0, 0);
    }
    function warn(event: BeforeUnloadEvent) {
      if (document.querySelector("form[data-dirty]")) {
        event.preventDefault();
        event.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    window.addEventListener("hashchange", navigate);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("hashchange", navigate);
    };
  }, []);
  async function recover() {
    if (!deletedProject) return;
    try {
      await restoreProject(deletedProject);
      removed.dismiss();
      setError("");
    } catch {
      setError(
        "Could not restore this project. Check storage or conflicting records.",
      );
    }
  }
  const keyRecover = useEffectEvent(recover);
  useEffect(() => {
    if (!deletedProject) return;
    function onUndo(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.shiftKey &&
        e.key.toLowerCase() === "z" &&
        !document.querySelector("dialog[open],.project-header") &&
        !(e.target as HTMLElement).closest(
          "input,textarea,select,[contenteditable]",
        )
      ) {
        e.preventDefault();
        void keyRecover();
      }
    }
    document.addEventListener("keydown", onUndo);
    return () => document.removeEventListener("keydown", onUndo);
  }, [deletedProject]);
  const data = useLiveQuery(async () => {
    try {
      return await readAll();
    } catch {
      return null;
    }
  }, []);
  const active = data?.projects.filter((p) => !p.archived) ?? [];
  useEffect(() => {
    if (!data) return;
    if (isPanel) {
      const tab =
        hash === "#/archive"
          ? hash
          : hash === "#/" || hash.startsWith("#/project/")
            ? "#/"
            : "#/today";
      remember("panelRoute", tab);
    }
  }, [hash, data]);
  useEffect(() => {
    if (!data) return;
    const ids = new Set(
      data.projects.filter((p) => !p.archived).map((p) => p.id),
    );
    const count = data.tasks.filter(
      (t) =>
        ids.has(t.projectId) && t.status !== "Done" && t.due && t.due < day,
    ).length;
    document.documentElement.dataset.focalOverdue = String(count);
  }, [data, day]);
  function quick() {
    if (opening || !data) return;
    setSaved(undefined);
    if (!active.length) {
      setAction({ kind: "project" });
      return;
    }
    let recent: string[] = [];
    try {
      const saved = JSON.parse(preference("recent") ?? "[]");
      if (Array.isArray(saved)) recent = saved;
    } catch {
      /* Storage may be disabled. */
    }
    const current =
      active.length === 1
        ? active[0].id
        : recent.find((id) => active.some((p) => p.id === id));
    setAction({ kind: "quick", current });
  }
  const onQuick = useEffectEvent(quick);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        e.key.toLowerCase() !== "n" ||
        e.defaultPrevented ||
        e.isComposing ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector("dialog[open],.task-entry") ||
        (e.target as HTMLElement).closest(
          "input,textarea,select,[contenteditable]",
        )
      )
        return;
      e.preventDefault();
      onQuick();
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  if (opening && data !== null) return null;
  if (data === undefined)
    return <WorkspaceSkeleton hash={hash} compact={compact} />;
  if (!data)
    return (
      <div className="empty" role="alert">
        Cannot read local data. Check browser storage permissions.
        <button onClick={() => location.reload()}>Retry</button>
      </div>
    );
  const guide = (
    <Guide
      data={data}
      key={data.tasks.some((t) => t.status === "Done") ? "done" : "start"}
    />
  );
  const archived = hash === "#/archive";
  const project = data.projects.find(
    (p) => !p.archived && hash === "#/project/" + encodeURIComponent(p.id),
  );
  const today = active.length > 0 && (!hash || hash === "#/today");
  const focus = data.focus ?? [];
  function toggle(task: Task) {
    const selected = focus.includes(task.id);
    if (!selected && focus.length === 3) setPicker({ candidate: task });
    else write(() => setFocus(task, !selected));
  }
  const write: Write = async (operation) => {
    setError("");
    try {
      await operation();
    } catch {
      setError(
        "Changes weren’t saved. Check that this browser allows local storage and has space, then try again.",
      );
    }
  };
  return (
    <div className={compact ? "shell compact" : "shell"}>
      <nav>
        <a className="brand" href="#/today" aria-label="Focal" data-tip="Today">
          <span>
            focal<b>.</b>
          </span>
        </a>
        <button
          className="collapse-sidebar"
          aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
          title={compact ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => {
            remember("sidebar", compact ? "full" : "compact");
            setCompact(!compact);
          }}
        >
          {compact ? <PanelLeftOpen /> : <PanelLeftClose />}
        </button>
        <a
          href="#/today"
          data-tip="Today"
          aria-label="Today"
          aria-current={today ? "page" : undefined}
        >
          <CalendarDays />
          <span>Today</span>
        </a>
        <a
          href="#/"
          data-tip="Projects"
          aria-label="Projects"
          aria-current={!archived && !today ? "page" : undefined}
        >
          <LayoutDashboard />
          <span>Projects</span>
        </a>
        <a
          href="#/archive"
          data-tip="Archive"
          aria-label="Archive"
          aria-current={archived ? "page" : undefined}
        >
          <Archive />
          <span>Archive</span>
        </a>
        {!today && !project && (active.length > 0 || archived) ? (
          <button
            onClick={quick}
            aria-label={active.length ? "New task" : "New project"}
            data-tip={active.length ? "New task (N)" : "New project"}
            aria-keyshortcuts="N"
          >
            <Plus />
            <span>{active.length ? "New task" : "New project"}</span>
          </button>
        ) : (
          <span className="quick-slot" aria-hidden="true" />
        )}
        <RecentProjects projects={data.projects} current={project?.id} />
        <button
          type="button"
          className="theme-control"
          aria-label={"Switch to " + themeLabel.toLowerCase()}
          data-tip={"Switch to " + themeLabel.toLowerCase()}
          onClick={() => {
            remember("theme", nextTheme);
            setTheme(nextTheme);
          }}
        >
          <ThemeIcon key={theme} />
          <span>{themeLabel}</span>
        </button>
        <button
          aria-label="Local data and backups"
          data-tip="Local data and backups"
          onClick={() => setAction({ kind: "backup" })}
        >
          <DatabaseBackup />
          <span>Local data</span>
        </button>
      </nav>
      <div className="min-w-0">
        {error && <p role="alert">{error}</p>}
        {today ? (
          <Today
            day={day}
            open={setAction}
            data={data}
            write={write}
            quick={quick}
            pick={() => setPicker({})}
            toggle={toggle}
          />
        ) : project ? (
          <Board
            projects={active}
            focus={focus}
            toggle={toggle}
            key={project.id}
            project={project}
            tasks={data.tasks.filter((t) => t.projectId === project.id)}
            guide={guide}
            open={setAction}
            write={write}
          />
        ) : (
          <Overview
            key={hash}
            data={data}
            archived={archived}
            guide={guide}
            open={setAction}
            write={write}
          />
        )}
      </div>
      {!project && deletedProject && (
        <div className="move-notice">
          <span role="status">
            Project <strong>{deletedProject.name}</strong> deleted
          </span>
          <button onClick={recover}>
            <Undo2 />
            Undo
          </button>
          <button aria-label="Dismiss notification" onClick={removed.dismiss}>
            <X />
          </button>
        </div>
      )}
      <div role="status" className="save-notice">
        {saved && (
          <>
            <CheckCircle2 aria-hidden="true" />
            <span>
              Task added to <strong>{saved.project}</strong>
            </span>
          </>
        )}
      </div>
      {picker && (
        <FocusPicker
          data={data}
          candidate={picker.candidate}
          close={() => setPicker(undefined)}
        />
      )}
      {action && (
        <Dialog
          projects={active}
          action={action}
          onQuickSave={(project) => setSaved({ project })}
          onRemoved={(board) => {
            document
              .querySelector(".task-entry")
              ?.removeAttribute("data-dirty");
            removed.add(board);
            if (!board.archived) location.hash = "/";
          }}
          close={() => setAction(undefined)}
        />
      )}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
