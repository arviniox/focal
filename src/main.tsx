import { useEffect, useState, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  GripVertical,
  Undo2,
  CircleDashed,
  CircleDot,
  DatabaseBackup,
  Ellipsis,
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
  archive,
  changeStatus,
  progress,
  readAll,
  saveTask,
  statuses,
  type Dataset,
  type Project,
  type Status,
  type Task,
} from "./data";
import { Dialog, type Action } from "./Dialogs";
import "./style.css";

type Open = (action: Action) => void;
type Write = (operation: () => Promise<void>) => void;
const icons = [Orbit, PanelsTopLeft, Terminal, Leaf, Shapes];
function SymbolIcon({ id }: { id: string }) {
  const index = id.charCodeAt(0) % icons.length;
  const Icon = icons[index];
  return (
    <span className={"symbol tone" + index}>
      <Icon />
    </span>
  );
}

function Menu({
  label,
  trigger,
  children,
}: {
  label: string;
  trigger?: ReactNode;
  children: ReactNode;
}) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!visible) return;
    function dismiss(e: Event) {
      if (!ref.current?.contains(e.target as Node)) setVisible(false);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [visible]);
  return (
    <div
      ref={ref}
      className="relative shrink-0"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setVisible(false);
          ref.current?.querySelector("button")?.focus();
        }
      }}
    >
      <button
        aria-label={label}
        aria-expanded={visible}
        onClick={(event) => {
          event.currentTarget.focus();
          setVisible(!visible);
        }}
      >
        {trigger ?? <Ellipsis />}
      </button>
      {visible && (
        <div
          className={"popup " + (trigger ? "left-0" : "right-0")}
          onClick={() => {
            ref.current?.querySelector("button")?.focus();
            setVisible(false);
          }}
        >
          {children}
        </div>
      )}
    </div>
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
      <div style={{ width: (percent ?? 0) + "%" }} />
    </div>
  );
}

function Gauge({ tasks }: { tasks: Task[] }) {
  const { done, running, todo, percent, open } = progress(tasks);
  const parts = [
    { name: "Done", value: done, color: "var(--mint)" },
    { name: "In progress", value: running, color: "var(--deep)" },
    { name: "To do", value: todo, color: "var(--track)" },
  ];
  let offset = 0;
  return (
    <div className="panel gauge">
      <h2>Task progress</h2>
      <p>
        {open} open {open === 1 ? "task" : "tasks"} of {tasks.length} total
      </p>
      <div className="dial">
        <svg
          viewBox="0 0 212 110"
          fill="none"
          strokeWidth="26"
          aria-hidden="true"
        >
          <path d="M14 106 A92 92 0 0 1 198 106" stroke="var(--track)" />
          {parts.map((part) => {
            const length = tasks.length ? (part.value / tasks.length) * 100 : 0;
            const start = offset;
            offset += length;
            return (
              <path
                key={part.name}
                d="M14 106 A92 92 0 0 1 198 106"
                pathLength="100"
                stroke={part.color}
                strokeDasharray={length + " 110"}
                strokeDashoffset={-start}
              />
            );
          })}
        </svg>
        <strong>{percent === null ? "—" : percent + "%"}</strong>
      </div>
      {parts.map((part) => (
        <div className="legend" key={part.name}>
          <i style={{ background: part.color }} />
          {part.name}
          <b className="ml-auto">{part.value}</b>
        </div>
      ))}
    </div>
  );
}

function preference(key: string) {
  try {
    return localStorage.getItem("focal." + key);
  } catch {
    return null;
  }
}
function remember(key: string, value: string) {
  try {
    localStorage.setItem("focal." + key, value);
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
      {projects.length > 0 && (
        <header>
          <label className="search">
            <Search />
            <input
              placeholder="Search projects"
              aria-label="Search projects"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <span className="workspace">Personal workspace</span>
        </header>
      )}
      <main>
        <div className="heading">
          <h1>{archived ? "Archive" : "Projects"}</h1>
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
                : "Create a project, then add the tasks you need to finish it."}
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
                    <p>No matching projects</p>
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
                        <b>{project.name}</b>
                        <small>
                          {count} open {count === 1 ? "task" : "tasks"}
                        </small>
                      </div>
                      <div className="percent">
                        {percent === null ? (
                          "No tasks yet"
                        ) : (
                          <>
                            <Meter percent={percent} />
                            {percent}%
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
                      <Menu label={"Manage " + project.name}>
                        <button
                          onClick={() => open({ kind: "project", project })}
                        >
                          <Pencil />
                          Edit project
                        </button>
                        <button onClick={() => write(() => archive(project))}>
                          {archived ? (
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
                      </Menu>
                    </div>
                  );
                })}
              </div>
              {tasks.length > 0 && !query.trim() && <Gauge tasks={tasks} />}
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
  onCreated,
  write,
}: {
  board: boolean;
  autoFocus: boolean;
  projectId: string;
  onCreated: () => void;
  write: Write;
}) {
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <form
      className="task-entry"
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
            await saveTask(projectId, title, description);
            setTitle("");
            form.reset();
            form.querySelector("details")!.open = false;
            onCreated();
            input.current?.focus();
          } finally {
            setBusy(false);
          }
        });
      }}
    >
      <div className="flex gap-2">
        <input
          ref={input}
          autoFocus={autoFocus}
          aria-label="Task title"
          placeholder={board ? "Add to To do…" : "What needs doing?"}
          required
          readOnly={busy}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button className="primary" disabled={busy || !title.trim()}>
          <Plus />
          Add task
        </button>
      </div>
      <details>
        <summary>Task description (optional)</summary>
        <textarea
          name="description"
          aria-label="Task description"
          readOnly={busy}
          rows={2}
        />
      </details>
    </form>
  );
}

const statusIcons = [CircleDashed, CircleDot, CheckCircle2];
function Board({
  guide,
  project,
  tasks,
  open,
  write,
}: { project: Project; tasks: Task[] } & ViewProps) {
  const [board, setBoard] = useState(() => preference("view") === "Board");
  const [current, setCurrent] = useState<Status>(
    () =>
      statuses.find((status) => tasks.some((task) => task.status === status)) ??
      "To do",
  );
  const [expanded, setExpanded] = useState(false);
  const movedTask = useRef<string | null>(null);
  const [dragging, setDragging] = useState<Task>();
  const [target, setTarget] = useState<Status>();
  const [lastMove, setLastMove] = useState<{ task: Task; next: Status }>();
  const recent = tasks.find(
    (task) => task.id === lastMove?.task.id && task.status === lastMove.next,
  );
  useEffect(() => {
    if (!lastMove) return;
    const timeout = window.setTimeout(() => setLastMove(undefined), 10000);
    return () => window.clearTimeout(timeout);
  }, [lastMove]);
  function clearDrag() {
    setDragging(undefined);
    setTarget(undefined);
  }
  function move(task: Task, next: Status, undo = false) {
    if (task.status === next) return;
    write(async () => {
      await changeStatus(task, next);
      setLastMove(board && !undo ? { task, next } : undefined);
      movedTask.current = board ? task.id : null;
      setCurrent(next);
      if (next === "Done") setExpanded(true);
    });
  }
  function renderTask(task: Task) {
    const status = task.status;
    const done = status === "Done";
    const working = status === "In progress";
    const ActionIcon = done ? RotateCcw : working ? Check : Play;
    return (
      <article
        key={task.id}
        draggable={board}
        onDragStart={(event) => {
          if (!board || (event.target as Element).closest("button")) {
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
            board &&
            movedTask.current === task.id &&
            task.status === current
          ) {
            card.querySelector("button")?.focus();
            movedTask.current = null;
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
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {board && <GripVertical className="grip" aria-hidden="true" />}
            <h3 className={board ? "min-w-0 flex-1" : undefined}>
              {task.title}
            </h3>
            {!board && working && (
              <span className="working-label">
                <CircleDot />
                In progress
              </span>
            )}
          </div>
          {task.description && <p>{task.description}</p>}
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
            onClick={() =>
              move(
                task,
                done ? "To do" : status === "To do" ? "In progress" : "Done",
              )
            }
          >
            <ActionIcon />
            {done ? "Reopen" : status === "To do" ? "Start" : "Finish"}
          </button>
          <Menu label={"Manage " + task.title}>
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
            <button onClick={() => open({ kind: "task", task, project })}>
              <Pencil />
              Edit task
            </button>
            <button onClick={() => open({ kind: "delete", task })}>
              <Trash2 />
              Delete task
            </button>
          </Menu>
        </div>
      </article>
    );
  }
  const lanes = statuses.map((status, i) => {
    const items = tasks.filter((t) => t.status === status);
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
      <header>
        <a href="#/">
          <ArrowLeft />
          Projects
        </a>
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
        <div className="heading">
          <div className="flex min-w-0 items-center gap-3">
            <SymbolIcon id={project.id} />
            <h1>{project.name}</h1>
          </div>
        </div>
        {project.description && (
          <p className="description">{project.description}</p>
        )}
        {guide}
        <TaskEntry
          board={board}
          autoFocus={tasks.length === 0}
          projectId={project.id}
          write={write}
          onCreated={() => setCurrent("To do")}
        />
        {tasks.length === 0 ? (
          <div className="empty">
            <ListPlus />
            <h2 className="featured">No tasks yet</h2>
            <p>Enter a task above and press Enter or choose “Add task”.</p>
          </div>
        ) : (
          <>
            <Summary tasks={tasks} />
            {!board ? (
              <section className="task-list" aria-label="Tasks">
                {tasks.map(renderTask)}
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
                    const done = status === "Done";
                    return (
                      <section
                        className={current === status ? "current" : ""}
                        key={status}
                        data-target={target === status || undefined}
                        onDragOver={(event) => {
                          if (!dragging || dragging.status === status) return;
                          event.preventDefault();
                          event.dataTransfer.dropEffect = "move";
                          setTarget(status);
                        }}
                        onDragLeave={(event) => {
                          if (
                            !event.currentTarget.contains(
                              event.relatedTarget as Node,
                            )
                          )
                            setTarget(undefined);
                        }}
                        onDrop={(event) => {
                          event.preventDefault();
                          // WebKit can strip custom drag data, so use the card tracked by this board.
                          if (dragging) move(dragging, status);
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
                {recent && lastMove && (
                  <div className="move-notice">
                    <span role="status">
                      <strong>{recent.title}</strong> moved to {recent.status}
                    </span>
                    <button
                      onClick={() => move(recent, lastMove.task.status, true)}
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
          </>
        )}
      </main>
    </>
  );
}

function App() {
  const [hash, setHash] = useState(location.hash);
  const [action, setAction] = useState<Action>();
  const [error, setError] = useState("");
  useEffect(() => {
    function navigate() {
      setHash(location.hash);
      setAction(undefined);
      setError("");
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  const data = useLiveQuery(async () => {
    try {
      return await readAll();
    } catch {
      return null;
    }
  }, []);
  if (data === undefined) return <div className="empty">Loading projects…</div>;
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
  const write: Write = async (operation) => {
    setError("");
    try {
      await operation();
    } catch {
      setError("Could not save changes. Check browser storage and try again.");
    }
  };
  return (
    <div className="shell">
      <nav>
        <a className="brand" href="#/">
          focal<b>.</b>
        </a>
        <a href="#/" aria-current={!archived ? "page" : undefined}>
          <LayoutDashboard />
          Projects
        </a>
        <a href="#/archive" aria-current={archived ? "page" : undefined}>
          <Archive />
          Archive
        </a>
        <button
          aria-label="Local data and backups"
          onClick={() => setAction({ kind: "backup" })}
        >
          <DatabaseBackup />
          <span>Local data</span>
        </button>
      </nav>
      <div className="min-w-0">
        {error && <p role="alert">{error}</p>}
        {project ? (
          <Board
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
      {action && <Dialog action={action} close={() => setAction(undefined)} />}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
