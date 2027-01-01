<div align="center">

<img src="public/focal.svg" width="64" alt="" />

# focal.

**A personal project tracker that keeps your work in your browser.**

[Open focal](https://arviniox.github.io/focal/) · [Quick start](#quick-start) · [Appearance](#appearance-and-navigation) · [Chrome side panel](#chrome-side-panel) · [Backup and restore](#local-data-and-recovery) · [Report an issue](https://github.com/arviniox/focal/issues/new/choose)

[![Release checks](https://github.com/arviniox/focal/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/arviniox/focal/actions/workflows/checks.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-007961)](LICENSE)

</div>

<a href="https://arviniox.github.io/focal/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/board-dark.png">
    <img src="docs/board.png" alt="Field guide launch in Board view with nine tasks, due dates, priorities and a subtask checklist">
  </picture>
</a>

## What's new in [1.4.0](docs/RELEASE.md)

- Open the oldest overdue task or the next task due directly from **Task progress** on the Projects screen.
- Use **Start**, **Finish** and **Reopen** in either List or Board. List also lets you complete a task with its checkbox.
- Find the **N** and **/** shortcuts in the desktop toolbar. On phones, the List and Board controls have larger tap targets.

## Quick start

1. [Open focal](https://arviniox.github.io/focal/) and choose **New project**. Give it a name and an optional description.
2. The project opens automatically. Type a task title and press **Enter** or choose **Add task**.
3. Select **Start** to move a task to **In progress**, then **Finish** to mark it **Done**. **Reopen** returns it to **To do**.
4. Return to **Projects** to see open tasks and progress across your workspace. Search by project name or archive a finished project from its menu. You can restore it later with all its tasks.

The dashboard counts tasks across active projects. If several tasks are overdue, **Overdue** shows the count and the oldest outstanding deadline. **Next due** includes tasks due today. Select either task to edit it.

Each task counts equally. If you finish two of four tasks, the project shows 50% completion. Reopening one drops it to 25%.

### Task details

Select **New task** (or **+** on mobile) to expand the composer. Click a card or choose **Edit task** to open the editor. Pick a priority, set a due date, enter comma-separated labels and add checklist items. Check subtasks directly on the card. Only parent tasks count toward project progress. The editor shows recorded creation, update and completion times. Older tasks have no creation timestamp.

Press **N** for a new task, **/** to search, **Esc** to close a form, **Ctrl+Enter** to save or **Ctrl+Z** to undo a recent board move outside text fields.

Search titles, descriptions, labels and subtasks. Combine filters for priority, label, status and overdue tasks. Sort by priority, due date, last update or title. Remove the sort chip to return to manual ordering. The progress bar always covers the whole project. Drag cards within a board column or choose **Move up** or **Move down** from the card menu. The saved order also applies in List.

To delete a task, open its menu and choose **Delete task**. Hold the red button for three seconds using a pointer, Space or Enter. Release early to cancel. **Undo** restores deleted tasks in reverse order for 15 seconds each while you stay in the project.

### Deleting a project

Choose **Delete project** from the project menu on Projects, Archive or the project header. Check the name and task count, then hold the red button for three seconds. This removes the project and all of its tasks and subtasks from local storage. Use **Undo** or **Ctrl+Z** within 15 seconds on the project list. Reloading or closing the page clears undo history. Use **Archive** to keep a project for later.

### Appearance and navigation

Tap the **moon** to switch to dark mode or the **sun** to switch back to light mode. The button sits above **Local data** in the desktop sidebar and in the top bar on mobile. Focal starts with your device’s color scheme and remembers your choice in this browser after you switch.

On desktop, collapse the sidebar for more space or reopen one of the five most recently visited active projects.

### List and Board

Both views show the same tasks. Focal remembers your last view across projects in this browser.

- **List** — Check a task to finish it or uncheck it to return it to **To do**. Open **…** to send an in-progress task back to **To do** or choose **Resume work** on a finished task.
- **Board** — Drag cards between columns on desktop or use **Move** on any device. On narrow screens, select a status tab to see its tasks. Choose **Undo** within 10 seconds to reverse the last board move.

<details>
<summary>Preview the project dashboard</summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/overview-dark.png">
  <img src="docs/overview.png" alt="Five projects with task progress, the oldest overdue task and the next deadline">
</picture>

</details>

## Chrome side panel

The side panel opens the published Focal site alongside your current tab. The panel and website share projects in the same Chrome profile. Both need an internet connection to start.

[Download the v1.4.0 ZIP](https://github.com/arviniox/focal/releases/download/v1.4.0/focal-extension-1.4.0.zip) · [Release notes](docs/RELEASE.md) · [Privacy policy](https://arviniox.github.io/focal/privacy.html)

### Install in desktop Chrome 123 or later

1. Extract the ZIP to a permanent folder. If you cloned this repository, you can use the [extension](extension/) folder directly without a build.
2. Open `chrome://extensions`, enable **Developer mode** and choose **Load unpacked**. Select the folder containing `manifest.json`.
3. Allow access to `https://arviniox.github.io` so the panel can share the site's storage. Focal requests no tab or browsing history access.
4. Pin Focal and click its toolbar icon to open **Projects**.

If the panel fails to load, check your connection and site access, then choose **Retry**. The panel's **Reload** button returns to **Projects** and discards unsaved form entries.

### Update an existing installation

Extract the new ZIP over the files in the folder you originally loaded, or update your checkout. In `chrome://extensions`, click **Reload** on the Focal card and reopen the panel.

## Local data and recovery

Data lives in IndexedDB for the current browser profile and origin, including the port. Clearing site data, leaving private browsing or browser eviction can remove it. Development, preview and GitHub Pages use separate storage. Once the app loads, edits and backups work offline. Loading the app again requires access to the site.

1. Open **Local data** and select **Export backup**. Store `focal-backup.json` somewhere private. It contains readable text for all projects, including archived ones, and their tasks.
2. Before restoring, export the destination’s current data and close any other tabs editing it.
3. Choose the file under **Restore from a backup**. Check the counts. **Cancel** keeps current data. **Replace data** overwrites the full dataset in one transaction.
4. Check the active list, Archive and task statuses. If validation fails, choose another version 1 backup. For a storage error, check browser permissions and free space, then retry.

## Run locally

Use Node.js 24 and npm. From the repository root run `npm ci`, then `npm run dev`. Open the printed URL at `/focal/`. For a production preview run `npm run build` then `npm run preview`.

## Contribute

Create a branch and include a regression test for behavior changes. Run these checks before opening a pull request. The browser suite uses installed Google Chrome and Playwright's Firefox and WebKit.

```sh
npm run lint
npm run format:check
npm test
npm run build
npx playwright install firefox webkit
npm run test:e2e
```

Use `npm run format` to apply formatting. The build runs strict TypeScript checks and bundles the app. Browser tests serve the built files on 127.0.0.1 port 48174 and use isolated profiles.

For a live side panel smoke test, run `npx playwright install chromium` followed by `npm run test:panel`. The test uses a temporary profile to check the toolbar setting, narrow layouts, offline recovery and updates in both directions between the panel and the published site. It also captures a dark mode screenshot. Set `PANEL_BROWSER=msedge` to use installed Edge instead.

## Architecture

Focal bundles [IBM Plex Sans](public/IBM-Plex-Sans-OFL.txt) with the app and serves it from the same origin.

React keeps dialogs, search and selected columns in memory. Dexie live queries read complete boards. The UI derives counts and progress from task status. Hash routes such as `/focal/#/project/<encoded-id>` let static hosting serve a single entry point.

Dexie schema 2 stores each project and its task list together. On first open, a transaction groups existing tasks by project ID and upgrades schema 1. Each edit reads the latest board in a write transaction. Backup version 1 uses a JSON object with `version`, `projects` and `tasks`. The importer checks fields, uniqueness within each collection and project references before writing. For schema changes, add a new Dexie version and test upgrading existing records independently of the backup format.

## Release

Pushes and pull requests run **Release checks**. To publish, manually run **Release checks** on main with the publish option enabled. The workflow deploys the tested dist directory. Verify a new project’s link in the same profile after deployment.

[Product requirements](docs/PRD.md) · [Roadmap](docs/ROADMAP.md) · [Release notes and verification](docs/RELEASE.md) · [MIT license](LICENSE)
