import type { Dataset, Task } from "./data";
import { localDay } from "./daily";

export function sampleWorkspace(): Dataset {
  const today = localDay();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const now = new Date().toISOString();
  const projects = ["Client Website", "University", "Focal"].map((name, i) => ({
    name,
    id: String(i),
    description: "",
    archived: false,
  }));
  const task = (
    id: string,
    projectId: string,
    title: string,
    extra: Partial<Task> = {},
  ): Task => ({
    id,
    projectId,
    title,
    status: "To do",
    description: "",
    ...extra,
  });
  return {
    projects,
    focus: ["login", "diagrams"],
    tasks: [
      task("login", "0", "Fix login redirect", {
        status: "In progress",
        lastWorkedAt: now,
        description:
          "Return users to the page they requested after signing in.",
        subtasks: [
          { id: "1", title: "Reproduce in a private window", done: true },
          { id: "2", title: "Preserve the original path", done: true },
          { id: "3", title: "Test expired sessions", done: false },
        ],
      }),
      task("invoice", "0", "Send December invoice", {
        due: localDay(yesterday),
        priority: "High",
      }),
      task("nav", "0", "Review mobile navigation", { due: today }),
      task("font", "0", "Adjust checkout typography"),
      task("diagrams", "1", "Prepare database diagrams", { due: today }),
      task("release", "2", "Write release notes", { due: today }),
      task("docs", "2", "Update installation guide", {
        status: "Done",
        completedAt: now,
      }),
      task("review", "1", "Review lecture notes", {
        status: "Done",
        completedAt: now,
      }),
    ],
  };
}
