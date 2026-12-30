import React, { useEffect, useState, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  CircleDot,
  DatabaseBackup,
  Ellipsis,
  FolderPlus,
  Folders,
  LayoutDashboard,
  Leaf,
  Orbit,
  PanelsTopLeft,
  Pencil,
  Plus,
  Search,
  Shapes,
  Terminal,
  Timer,
  Trash2,
} from "lucide-react";
import {
  archive,
  changeStatus,
  progress,
  readAll,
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

function Summary({ tasks, count }: { tasks: Task[]; count?: number }) {
  const stats = progress(tasks);
  const board = count === undefined;
  return (
    <div className={"stats " + (board ? "boardstats" : "")} aria-live="polite">
      <div className="stat featured">
        {board ? (
          <>
            <div className="flex items-center justify-between gap-2">
              Project progress
              <strong>
                {stats.percent === null ? "No tasks yet" : stats.percent + "%"}
              </strong>
            </div>
            <Meter percent={stats.percent} />
          </>
        ) : (
          <>
            <Folders />
            Total projects<strong>{count}</strong>
          </>
        )}
      </div>
      <div className="stat">
        <CircleDashed />
        Open tasks<strong>{stats.open}</strong>
      </div>
      {!board && (
        <div className="stat">
          <Timer />
          In progress<strong>{stats.running}</strong>
        </div>
      )}
      <div className="stat">
        <CheckCircle2 />
        Completed<strong>{stats.done}</strong>
      </div>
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
  const { done, running, todo, percent } = progress(tasks);
  const parts = [
    { name: "Done", value: done, color: "var(--mint)" },
    { name: "In progress", value: running, color: "var(--deep)" },
    { name: "To do", value: todo, color: "var(--track)" },
  ];
  let offset = 0;
  return (
    <div className="panel gauge">
      <h2>Task progress</h2>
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

type ViewProps = { open: Open; write: Write };
function Overview({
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
      <main>
        <div className="heading">
          <h1>{archived ? "Archive" : "Projects"}</h1>
          {!archived && projects.length > 0 && create}
        </div>
        {projects.length === 0 ? (
          <div className="empty">
            <FolderPlus />
            <h2>{archived ? "No archived projects" : "No projects yet"}</h2>
            {!archived && create}
          </div>
        ) : (
          <>
            <Summary tasks={tasks} count={projects.length} />
            <div className="overview">
              <div className="panel">
                <h2>{archived ? "Archived projects" : "Active projects"}</h2>
                {!visible.length && <p>No matching projects</p>}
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
              <Gauge tasks={tasks} />
            </div>
          </>
        )}
      </main>
    </>
  );
}

const statusIcons = [CircleDashed, CircleDot, CheckCircle2];
function Board({
  project,
  tasks,
  open,
  write,
}: { project: Project; tasks: Task[] } & ViewProps) {
  const [current, setCurrent] = useState<Status>("To do");
  const [expanded, setExpanded] = useState(false);
  const movedTask = useRef<string | null>(null);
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
        Task board
      </header>
      <main>
        <div className="heading">
          <div className="flex min-w-0 items-center gap-3">
            <SymbolIcon id={project.id} />
            <h1>{project.name}</h1>
          </div>
          <button
            className="primary"
            onClick={(event) => {
              event.currentTarget.focus();
              open({
                kind: "task",
                project,
                onCreated: () => setCurrent("To do"),
              });
            }}
          >
            <Plus />
            New task
          </button>
        </div>
        {project.description && (
          <p className="description">{project.description}</p>
        )}
        <Summary tasks={tasks} />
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
              >
                <h2>{label}</h2>
                {!items.length && <p className="text-center">No tasks here</p>}
                {items
                  .slice(0, done && !expanded ? 3 : undefined)
                  .map((task) => (
                    <article
                      key={task.id}
                      ref={(card) => {
                        if (
                          card &&
                          movedTask.current === task.id &&
                          task.status === current
                        ) {
                          card.querySelector("button")?.focus();
                          movedTask.current = null;
                        }
                      }}
                    >
                      <h3>{task.title}</h3>
                      {task.description && <p>{task.description}</p>}
                      <div className="actions">
                        <Menu
                          label={"Change status of " + task.title}
                          trigger={
                            <>
                              {React.createElement(
                                statusIcons[statuses.indexOf(status)],
                              )}
                              {status}
                              <ChevronDown />
                            </>
                          }
                        >
                          {statuses
                            .filter((s) => s !== status)
                            .map((next) => (
                              <button
                                key={next}
                                onClick={() =>
                                  write(async () => {
                                    await changeStatus(task, next);
                                    movedTask.current = task.id;
                                    setCurrent(next);
                                    if (next === "Done") setExpanded(true);
                                  })
                                }
                              >
                                {next}
                              </button>
                            ))}
                        </Menu>
                        <Menu label={"Manage " + task.title}>
                          <button
                            onClick={() =>
                              open({ kind: "task", task, project })
                            }
                          >
                            <Pencil />
                            Edit task
                          </button>
                          <button
                            onClick={() => open({ kind: "delete", task })}
                          >
                            <Trash2 />
                            Delete task
                          </button>
                        </Menu>
                      </div>
                    </article>
                  ))}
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
            open={setAction}
            write={write}
          />
        ) : (
          <Overview
            key={hash}
            data={data}
            archived={archived}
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
