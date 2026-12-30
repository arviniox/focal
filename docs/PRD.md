# focal. Product Requirements

**Status** Approved MVP scope · Release candidate verification

**Tagline** Less noise. More progress.

## Purpose

focal. helps independent developers, students, and others managing personal software projects decide what to work on next and see how much they have finished. The first release serves one person using one browser profile on a personal device. Core use requires no account, backend, or external database.

The daily workflow starts in the project list. The user opens a project, chooses a task, changes its status, and sees the project progress update. They can come back later or restore their work from a backup.

## Required behavior

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| P1 | Start on the active project list | Show each active project's name, progress, and open task count. An empty list offers a way to create a project. |
| P2 | Create and edit projects | Require a nonblank name and allow an optional description. Saving an edit preserves the project's tasks. |
| P3 | Archive and restore projects | Archiving removes a project from the active list. Users can find and restore it with all its tasks and their statuses intact. |
| P4 | Keep completion under user control | Finishing the last task leaves the project active. Users decide when to archive it and can add more tasks. |
| T1 | Manage tasks within a project | Each task belongs to one project and has a nonblank title, optional description, and status. Users can create, edit, and delete tasks. Deletion clearly identifies the affected task and requires confirmation. |
| T2 | Show a board for each project | Display three fixed columns in order, labeled **To do**, **In progress**, and **Done**. A new task defaults to **To do**. Users can move a task to either other status, including reopening completed work, from a card menu using touch, mouse, or keyboard. |
| T3 | Show current progress | Update the open count and progress after task creation, status changes, deletion, and recovery. The board and project list must agree. |

### Progress rules

All tasks have equal weight. Open tasks are those in **To do** or **In progress**. For a nonempty project, progress is the number of **Done** tasks divided by the total number of tasks, expressed as a percentage. A project with zero tasks shows **No tasks yet** and zero open tasks.

For example, a project with two completed tasks, one in progress, and one to do shows 50% progress and two open tasks. Reopening one completed task changes those values to 25% and three open tasks.

## Local data and recovery

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| D1 | Save locally | Use versioned IndexedDB storage with a migration path. After a successful save, reopening the app in the same browser profile at the same origin restores the saved state. An upgrade preserves existing records and relationships. |
| D2 | Handle storage failures | Distinguish loading, empty, saved, and error states. If a write fails, explain the failure, preserve unsaved input for retry, and avoid reporting success. A failed read must never appear to be an empty database. |
| D3 | Export a complete backup | Produce a versioned JSON file containing active and archived projects, all tasks, their relationships, and their statuses. Explain where data lives and that the downloaded file contains readable project data. |
| D4 | Validate before restoring | Check the file format, supported version, required fields, valid statuses, unique record IDs, and project references. Reject invalid or unsupported files with an actionable message and preserve existing data. |
| D5 | Restore by full replacement | Show project and task counts and explain which local data will be replaced. Require explicit confirmation. Apply the replacement in one transaction. Cancellation or failure preserves the previous dataset. A successful restore refreshes all affected views. |

Browser storage is specific to the site origin and browser profile. Clearing site data, ending a private session, or browser eviction can remove records. Users need an exported file to recover independently of browser storage or transfer data to another origin or device.

Once the interface has loaded, project and task operations and JSON backup and recovery must work without network access. Reopening or reloading the application while offline is outside the MVP.

## Interface and quality

- **Language and appearance.** Use English UI text and the Gregorian calendar for any dates shown. Follow the system's light or dark preference. Keep layouts minimal and consistent. Visual branding, typography, and colors remain open design decisions.
- **Accessibility.** Support the full workflow with a keyboard, visible focus, labeled controls, and readable contrast in both themes. Convey status and errors through text. Keep actions accessible on touch screens.
- **Compatibility.** Verify the main workflow in current mainstream desktop and mobile browsers. Check the project list and board at narrow and wide viewport sizes.
- **Responsiveness.** Use 50 projects and 2,000 tasks in total as a test workload. Check opening the list and board, changing status, and exporting and restoring data. Record observed delays and any interaction failures. This workload is a test target, not a data limit.
- **Privacy.** Keep project and task content on the device. Core workflows must work without authentication or a remote data service.

## Deferred scope

| Priority | Features |
| --- | --- |
| Optional additions requiring a scope decision | Priorities, due dates, filters, drag and drop, manual theme selection, permanent project deletion |
| Post-MVP candidates | Standalone dashboard, cross-project daily view, milestones, roadmap, development journal, subtasks, custom statuses, offline relaunch, PWA installation |
| Future exploration | GitHub integration, cloud sync, merging backups, time tracking, activity heatmaps, technical debt tracking, decision records, automatic changelogs, reports, advanced analytics, desktop packaging |

## Release acceptance

From an empty browser profile, create a project and several tasks, finish some work, and reopen the app. Verify the saved task statuses, progress, and open count. Archive and restore the project. Export a backup and restore it in a clean profile. Compare the recovered records, relationships, and progress with the original. Verify that a corrupt backup leaves the recovered data intact.

See the [development roadmap](ROADMAP.md) for milestones and verification.
