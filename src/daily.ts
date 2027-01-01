import { priorities, type Dataset, type Task } from "./data";

export function localDay(date = new Date()) {
  return [
    date.getFullYear().toString().padStart(4, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function daily(data: Dataset, day = localDay(), keepInGroup?: string) {
  const projects = new Map(
    data.projects.filter((p) => !p.archived).map((p) => [p.id, p]),
  );
  const active = data.tasks.filter((t) => projects.has(t.projectId));
  const open = active.filter((t) => t.status !== "Done");
  const done = active
    .filter(
      (t) =>
        t.status === "Done" &&
        t.completedAt &&
        localDay(new Date(t.completedAt)) === day,
    )
    .sort((a, b) => Date.parse(b.completedAt!) - Date.parse(a.completedAt!));
  const focus = (data.focus ?? []).flatMap((id) =>
    open.filter((t) => t.id === id),
  );
  const running = open.filter((t) => t.status === "In progress");
  const recent =
    running
      .filter((t) => t.lastWorkedAt)
      .sort(
        (a, b) => Date.parse(b.lastWorkedAt!) - Date.parse(a.lastWorkedAt!),
      )[0] ?? (running.length === 1 ? running[0] : undefined);
  // Starting a dated row should not move it while the user works in place.
  const continuation =
    recent &&
    !focus.includes(recent) &&
    !(recent.id === keepInGroup && recent.due && recent.due <= day)
      ? [recent]
      : [];
  const remaining = open.filter(
    (t) => !focus.includes(t) && !continuation.includes(t),
  );
  const byPriority = (a: Task, b: Task) =>
    priorities.indexOf(b.priority ?? "Low") -
    priorities.indexOf(a.priority ?? "Low");
  const late = remaining
    .filter((t) => t.due && t.due < day)
    .sort((a, b) => a.due!.localeCompare(b.due!) || byPriority(a, b));
  const due = remaining.filter((t) => t.due === day).sort(byPriority);
  return { projects, open, done, focus, recent, continuation, late, due };
}
