import {
  useEffectEvent,
  useState,
  useEffect,
  useRef,
  useLayoutEffect,
} from "react";
import {
  ChevronUp,
  Pencil,
  ArrowUpRight,
  Check,
  ChevronDown,
  Circle,
  CircleCheck,
  CircleDot,
  Focus,
  Plus,
  Search,
  X,
  Play,
  Undo2,
} from "lucide-react";
import {
  changeStatus,
  continueTask,
  toggleSubtask,
  setFocus,
  type Dataset,
  type Task,
} from "./data";
import { Menu } from "./Menu";
import { daily, localDay } from "./daily";
import type { Action } from "./Dialogs";

export function useDay() {
  const [day, setDay] = useState(localDay);
  // A time zone change can reclassify completions even on the same date.
  const [, setZone] = useState(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  useEffect(() => {
    let timer: number;
    function refresh() {
      const now = new Date();
      setDay(localDay(now));
      setZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
      const next = new Date(now);
      next.setHours(24, 0, 0, 0);
      clearTimeout(timer);
      timer = window.setTimeout(refresh, Math.min(60000, +next - +now + 10));
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  return day;
}

export function FocusPicker({
  data,
  candidate,
  close,
}: {
  data: Dataset;
  candidate?: Task;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [query, search] = useState("");
  const [selectedId, choose] = useState(candidate?.id);
  const [error, fail] = useState("");
  const [busy, setBusy] = useState(false);
  const { projects, focus, open } = daily(data);
  const selected = open.find((t) => t.id === selectedId);
  const replacing =
    !!selected && !focus.includes(selected) && focus.length === 3;
  // A second tab can finish the candidate, select it or free a slot.
  if (selectedId && !replacing) {
    choose(undefined);
    search("");
    fail(
      !selected
        ? "That task is no longer open. Choose another task."
        : focus.includes(selected)
          ? "That task is already in focus."
          : "A focus slot opened. Choose a task to add.",
    );
  }
  const options = replacing
    ? focus
    : open.filter(
        (t) =>
          !focus.includes(t) &&
          (t.title + " " + projects.get(t.projectId)?.name)
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      );
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useLayoutEffect(() => {
    const target = replacing ? ".choices button" : "input";
    ref.current?.querySelector<HTMLElement>(target)?.focus();
  }, [replacing]);
  async function pick(task: Task) {
    if (!replacing && focus.length === 3) {
      choose(task.id);
      fail("");
      return;
    }
    setBusy(true);
    try {
      await setFocus(
        replacing ? selected! : task,
        true,
        replacing ? task.id : undefined,
      );
      close();
    } catch {
      fail("Could not update focus. Check the current tasks and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={ref}
      className="focus-picker"
      aria-labelledby="picker-heading"
      onCancel={close}
    >
      <div className="daily-head">
        <h2 id="picker-heading">
          {replacing ? "Replace a task" : "Add to focus"}
        </h2>
        <button onClick={close} aria-label="Cancel">
          <X />
        </button>
      </div>
      {replacing ? (
        <p>
          Choose a task to replace with <strong>{selected.title}</strong>.
        </p>
      ) : (
        <label className="search">
          <Search />
          <input
            aria-label="Search open tasks"
            placeholder="Search tasks or projects"
            type="search"
            dir="auto"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="choices" key={String(replacing)}>
        {options.map((t) => (
          <button key={t.id} disabled={busy} onClick={() => pick(t)}>
            <span>
              <bdi>{t.title}</bdi>
              <small dir="auto">{projects.get(t.projectId)?.name}</small>
            </span>
            {replacing ? <Undo2 /> : <Plus />}
          </button>
        ))}
        {!options.length && <p>No other open tasks found.</p>}
      </div>
    </dialog>
  );
}

type Props = {
  data: Dataset;
  day: string;
  open: (action: Action) => void;
  write: (operation: () => Promise<void>) => void;
  toggle: (task: Task) => void;
  pick: () => void;
  quick: () => void;
};
export function Today({ data, day, open, write, toggle, pick, quick }: Props) {
  const [expanded, setExpanded] = useState<string>();
  const [keepInGroup, keep] = useState<string>();
  const { projects, focus, recent, late, due, done, continuation } = daily(
    data,
    day,
    keepInGroup,
  );
  const summary = useRef<HTMLElement>(null);
  const previousCount = useRef(done.length);
  useEffect(() => {
    if (
      done.length > previousCount.current &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      summary.current
        ?.querySelector("svg")
        ?.animate(
          [
            { transform: "scale(.8)" },
            { transform: "scale(1.2)" },
            { transform: "scale(1)" },
          ],
          { duration: 320, easing: "ease-out" },
        );
    }
    previousCount.current = done.length;
  }, [done.length]);
  const reconcile = useEffectEvent(() => {
    if (
      expanded &&
      !data.tasks.some(
        (t) =>
          t.id === expanded &&
          t.status === "In progress" &&
          projects.has(t.projectId),
      )
    )
      setExpanded(undefined);
  });
  useEffect(() => {
    reconcile();
  }, [data]);
  const [all, showAll] = useState(false);
  const panel = new URLSearchParams(location.search).get("panel") === "1";
  const next = continuation;
  const date = new Date(day + "T12:00:00");
  function row(task: Task) {
    const project = projects.get(task.projectId)!;
    const selected = focus.includes(task);
    const working = task.status === "In progress";
    const active = working && expanded === task.id;
    const steps = task.subtasks ?? [];
    const finished = task.status === "Done";
    const late = task.due && task.due < day;
    const label = finished ? "Reopen" : "Finish";
    const Status = finished ? CircleCheck : working ? CircleDot : Circle;
    const focusLabel = selected ? "Remove from focus" : "Add to focus";
    function edit(current: Task) {
      open({ kind: "task", task: current, project });
    }
    return (
      <li key={task.id} className="day-row" data-state={task.status}>
        <button
          title={label}
          aria-label={label + " " + task.title}
          className="day-status"
          onClick={() =>
            write(() => changeStatus(task, finished ? "To do" : "Done"))
          }
        >
          <Status />
          <Check />
        </button>
        <button className="day-title" onClick={() => edit(task)}>
          <span dir="auto">{task.title}</span>
          <small>
            <bdi>{project.name}</bdi>
            {!finished && task.due && (
              <span className={late ? "day-late" : ""}>
                {late ? "Overdue, " : ""}
                {task.due === day
                  ? "Due today"
                  : new Date(task.due + "T12:00:00").toLocaleDateString(
                      "en-US",
                      {
                        month: "short",
                        day: "numeric",
                        ...(task.due.slice(0, 4) !== day.slice(0, 4)
                          ? { year: "numeric" }
                          : {}),
                      },
                    )}
              </span>
            )}
          </small>
        </button>
        {!finished && (
          <>
            <button
              aria-expanded={active}
              className={
                "day-work " +
                (active ? "collapse-work" : recent === task ? "primary" : "")
              }
              onClick={() =>
                active
                  ? setExpanded(undefined)
                  : write(async () => {
                      if (working) await continueTask(task);
                      else await changeStatus(task, "In progress");
                      keep(
                        !selected && !next.includes(task) ? task.id : undefined,
                      );
                      setExpanded(task.id);
                    })
              }
            >
              {active ? (
                <>
                  <ChevronUp />
                  Collapse
                </>
              ) : working ? (
                "Continue"
              ) : (
                <>
                  <Play />
                  Start
                </>
              )}
            </button>
            {active ? (
              <Menu label={"Manage " + task.title}>
                <button onClick={() => edit(task)}>
                  <Pencil />
                  Edit task
                </button>
                <button onClick={() => toggle(task)}>
                  <Focus />
                  {focusLabel}
                </button>
              </Menu>
            ) : (
              <button
                aria-label={focusLabel + ": " + task.title}
                title={focusLabel}
                className="day-focus"
                onClick={() => toggle(task)}
              >
                {selected ? <X /> : <Focus />}
              </button>
            )}
            {active && (
              <div className="work-session">
                {task.description && <p dir="auto">{task.description}</p>}
                {!!steps.length && (
                  <fieldset>
                    <legend>
                      Checklist{" "}
                      <span>
                        {steps.filter((s) => s.done).length} / {steps.length}
                      </span>
                    </legend>
                    {steps.map((step) => (
                      <label key={step.id}>
                        <input
                          type="checkbox"
                          checked={step.done}
                          onChange={() =>
                            write(() => toggleSubtask(task, step.id))
                          }
                        />
                        <span dir="auto">{step.title}</span>
                      </label>
                    ))}
                  </fieldset>
                )}
                <div>
                  <button
                    className="primary"
                    onClick={() => write(() => changeStatus(task, "Done"))}
                  >
                    <Check />
                    Finish
                  </button>
                  <a href={"#/project/" + encodeURIComponent(project.id)}>
                    Open project
                    <ArrowUpRight />
                  </a>
                </div>
              </div>
            )}
          </>
        )}
      </li>
    );
  }
  function section(title: string, items: Task[], limit = false) {
    if (!items.length) return null;
    return (
      <details
        className="daily-group"
        open={!panel || title === "Continue working"}
      >
        <summary>
          {title}
          <span>{items.length}</span>
          <ChevronDown />
        </summary>
        <ul>{(limit && !all ? items.slice(0, 3) : items).map(row)}</ul>
        {limit && items.length > 3 && (
          <button className="more-days" onClick={() => showAll(!all)}>
            {all ? "Show less" : "Show " + (items.length - 3) + " more"}
          </button>
        )}
      </details>
    );
  }
  return (
    <main className="today">
      <div className="day-column">
        <div className="daily-head">
          <div>
            <h1>Today</h1>
            <p>
              {date.toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
          <button className="primary" onClick={quick} aria-keyshortcuts="N">
            <Plus />
            New task
          </button>
        </div>
        <section className="my-focus" aria-labelledby="my-focus">
          <div className="daily-head">
            <h2 id="my-focus">
              <Focus />
              My Focus
            </h2>
            <span role="status" aria-label={focus.length + " of 3 selected"}>
              {focus.length} / 3
            </span>
          </div>
          {!!focus.length && <ul>{focus.map(row)}</ul>}
          {!focus.length && <p>Choose up to three tasks to focus on.</p>}
          <button className="choose" onClick={pick}>
            <Plus />
            {focus.length === 3
              ? "Replace a task"
              : focus.length
                ? "Add to focus"
                : "Choose tasks"}
          </button>
        </section>
        {section("Continue working", next)}
        {section("Overdue", late, true)}
        {section("Due today", due)}
        {!focus.length && !next.length && !late.length && !due.length && (
          <p className="caught">
            You’re all caught up for today. <a href="#/">Browse projects</a>
          </p>
        )}
        <details className="daily-group completed-day">
          <summary ref={summary}>
            <CircleCheck />
            <span aria-live="polite">{done.length} completed today</span>
            {!!done.length && <ChevronDown />}
          </summary>
          {done.length ? (
            <ul>{done.map(row)}</ul>
          ) : (
            <p>Finished tasks will appear here.</p>
          )}
        </details>
      </div>
    </main>
  );
}
