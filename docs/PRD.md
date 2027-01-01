# Focal product requirements

**Keep projects in focus.**

Focal helps independent developers, freelancers and students decide what to work on next across personal projects. The goal is to identify the next action within seconds of opening Focal.

[Current guide](GUIDE.md) | [1.5.4 release notes](RELEASE.md) | [Roadmap through 2.0](ROADMAP.md)

## Product principles

- Put the next action first. Keep secondary details available on demand.
- Keep projects and tasks local by default. External services are optional.
- Keep planning, editing, completing work and recovering local data usable without an account.

## Shipped baseline — 1.4.0

The website and the manually installed Chrome side panel previously opened **Projects**. The following behavior remains required except where the 1.5 criteria change the entry point or extend a workflow.

| Area | Baseline behavior |
| --- | --- |
| Projects | Create and edit a project with a required name and optional description. Search by name, visit recent active projects, archive and restore with tasks intact. Completing all tasks leaves the project active. |
| Dashboard | Summarize active projects and progress. Show the overdue count, oldest overdue task and next deadline including today. Open the featured tasks for editing. |
| Tasks | Each task has a nonblank title and one project. Support descriptions, priority, due dates, labels, checklists, search, filters and sorting. New tasks start in To do. |
| List and Board | Share tasks and manual order. Support To do, In progress and Done, including Start, Finish and Reopen. Offer drag and drop on desktop, accessible menu actions and status tabs on narrow boards. Remember the selected view. |
| Progress | Count each parent task once. Open means To do or In progress. Divide Done by total tasks and round to a whole percent. An empty project has zero open tasks and shows No tasks yet. Filters and checklist items never change the denominator. |
| Deletion | Require a two-second hold for project or task deletion. Offer Undo for 15 seconds in the relevant view. Reloading loses undo history. Archiving is reversible separately. |
| Appearance | Use English UI, Gregorian dates, locally served IBM Plex Sans and light and dark themes. Follow the system initially and remember a manual choice. |
| Storage | Dexie schema 2 stores projects with their tasks in IndexedDB per origin and browser profile. The published site and panel share data in the same Chrome profile. Loading requires a connection. Once loaded, edits, export and restore work offline. |
| Backups | Version 1 JSON contains active and archived projects and their tasks. Explain that exported files are readable. Validate format, fields, statuses, unique IDs and references. Preview counts and require confirmation before transactional replacement. |

Clearing site data, ending a private session or browser eviction can remove local records. Export a backup before changing browsers or clearing storage. See [local data and recovery](GUIDE.md#local-data-and-recovery).

## 1.5 — Focus

**Status** Released in 1.5.0. The criteria below cover the five approved decisions.

1. Open Today by default on the web and in the Chrome side panel.
2. Place My Focus inside Today with up to three active tasks.
3. Keep unfinished selections across days and preserve their actual deadlines.
4. Make Quick Add available across the app. Every task belongs to one project.
5. Review future GitHub links at the architecture level only.

### Daily workflow

Open Today, continue an existing task or choose up to three tasks, then Start or Finish directly from the list. Capture interruptions with Quick Add without losing the current view. Return later to the same unfinished choices.

Today gathers relevant work across active projects. My Focus records a deliberate choice independent of priority and deadline. Projects remains the place to review overall progress and manage the full backlog.

### Acceptance criteria for 1.5.0

Each ID describes an observable outcome to verify before release.

#### Entry and daily list

- **T01 — Entry.** With an active project, opening the site root or launching or reloading the panel opens Today. A direct project link still opens that project. Projects and Archive remain reachable. With no active projects, offer project creation and access to Archive. Creating a project opens it.
- **T02 — Membership.** Across active projects, show unfinished selections, one eligible continuation, overdue tasks and tasks due today. Exclude archived projects. Future and undated tasks appear only if selected or suggested for continuation. Priority alone never adds a task.
- **T03 — One row per task.** Display My Focus first, then Continue working when needed, Overdue, Due today and a collapsed Completed today list. The first matching active section owns the row. Keep the project name and any due or overdue indication visible there. Section counts describe their own rows.
- **T04 — Overdue.** A due date before the device's local calendar day is overdue. Today starts at local midnight. Show up to three overdue rows initially, oldest deadline first, breaking ties by higher priority. Make all remaining rows accessible. Never reschedule work on the user's behalf.
- **T05 — Empty and error states.** An empty Focus offers Choose tasks. With no daily work, offer Browse projects. Keep completed work accessible. Distinguish loading from an empty result. A failed read shows an explanation and Retry. A failed write preserves input for retry and never reports success.

#### Selection and continuation

- **F01 — Choose.** Add an open task from Today, List, Board or a searchable picker covering all active projects, including tasks without dates. The same task can occupy only one slot. Show occupied slots out of three in selection order.
- **F02 — Capacity.** At three selections, adding a fourth requires choosing a task to replace. Cancel preserves all three. Removing or replacing a selection leaves the task, status, project order, priority and due date unchanged. Concurrent selections from two views must also respect the limit.
- **F03 — Carry over.** After midnight, reload or several days away, retain unfinished selections in order. A selected task due yesterday stays in Focus with its original date marked overdue. Other unfinished work never fills free slots automatically.
- **F04 — Remove stale selections.** Finishing or deleting a selected task or archiving or deleting its project frees the slot. Restoring a project or reopening a task never displaces a current selection.
- **F05 — Continue.** Offer Continue for the most recently started, resumed or explicitly continued task still In progress in an active project. Editing text, checking a subtask or merely viewing another task must not change that choice. If already selected, show Continue on its Focus row.
- **F06 — Legacy work.** When no eligible task has a recorded work time, suggest the sole In progress task if there is exactly one. If several are eligible, omit the suggestion until the user explicitly resumes work. Never invent historical timestamps.
- **F07 — Act in place.** Start moves a task to In progress. Both Start and Continue expand the row in Today with its available description, interactive checklist, Finish and Open project. Opening another task collapses the previous one. Collapse preserves status. Select the title or Edit task in the menu to edit. Finish marks it Done and immediately updates Today, List, Board and project progress. Selecting a task alone never starts it.

#### Capture and completion

- **Q01 — Capture anywhere.** Offer Quick Add on Today, Projects, Archive and both project views, including on mobile and in the panel. N opens it outside editable fields and dialogs. Preserve existing drafts and return to the originating view after save or cancel.
- **Q02 — Destination.** Require a nonblank title and exactly one active project. Show the destination before saving and allow changing it. Prefer the current active project, then the sole or most recently used active project. Otherwise require selection. Offer creation if none exists.
- **Q03 — Defaults.** Enter or Add task creates one To do task. Escape cancels without writing after confirmation if the draft changed. Confirm the destination after a successful save. Date and other details are optional. A new task defaults to no date and never takes a Focus slot automatically.
- **C01 — Count.** Count unique Done parent tasks in active projects whose recorded completion time falls today in device local time. Include completions from any view. Exclude checklist items and records without a completion time. Expanding the count reveals the matching tasks and projects.
- **C02 — Reopen.** Finish, reopen and finish the same task today. Its contribution must be one, zero and one respectively. Editing a completed task must not move its completion date.
- **C03 — Date boundaries.** Recompute due groups and completion counts at local midnight and on return from sleep or a time zone change. Test a completion near midnight where UTC and local dates differ. A date-only deadline keeps its original calendar date.

#### Interaction and data integrity

- **U01 — Layout.** Preserve the existing navigation, typography and themes. Use a single task list with the first Focus action visible without scrolling at 320 × 640 on mobile and 320 × 700 in the panel. Allow long titles to wrap without horizontal scrolling. In the panel, allow deadline groups to collapse while keeping counts visible.
- **U02 — Access.** Complete selection, replacement, capture, continuation and completion with keyboard alone and touch alone. Provide visible focus, accessible control names, readable contrast, text equivalents for color cues and at least 44 × 44 CSS pixel touch targets. No action requires hover or dragging. Respect reduced motion.
- **D01 — Local operation.** After loading, disconnect the network and complete the daily workflow, export and restore without authentication. Require no new extension permissions. In the same Chrome profile, verify changes flow both ways between the published site and panel without manual reload.
- **D02 — Upgrade.** Open existing 1.4.0 data with active and archived projects. Preserve IDs, relationships, task order, details, dates, statuses and progress. Start with empty Focus when no selections exist. Test database upgrade separately from JSON import.
- **D03 — Recovery.** Restore a valid version 1 backup without Focus metadata, clearing unrelated previous selections. Round-trip new backups with ordered selections and continuation information. Validate new references and capacity. Reject invalid or unsupported files before writing. Cancellation or failure preserves the previous dataset. Successful replacement refreshes all views.
- **D04 — Future links.** Document how a local task could reference a GitHub Issue while retaining its own ID. Cover unlinking, duplicate references and future PR links. No GitHub requests, credentials, remote writes or integration UI in 1.5.

### Release verification

Use a fixture with three active projects and one archived project. Include an overdue selection, an undated task in progress, a task due today, a future task and a completed task. Verify the criteria above across a day boundary, including the fourth-selection conflict and a backup round trip.

Run the [development checks](DEVELOPMENT.md), including Chrome, Firefox, WebKit and the panel smoke test. Check keyboard and screen reader behavior, both themes, touch and backup downloads on physical Android and iOS devices. With 50 projects and 2,000 tasks, record delays and interaction failures for opening Today, Projects and Board, choosing work, changing status and backup recovery. This workload is a test target, not a storage limit.

## Direction after 1.5

The [roadmap](ROADMAP.md) defines the proposed sequence. Prioritize offline access and recovery in 1.6, workspace customization in 1.7, optional read-only GitHub context in 1.8, configurable progress automation in 1.9 and a unified developer workspace in 2.0. Preserve a complete local workflow at every milestone.
