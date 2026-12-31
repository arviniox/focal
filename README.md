<div align="center">

<img src="public/focal.svg" width="64" alt="" />

# focal.

**A personal project tracker that keeps your work in your browser.**

[Open focal](https://arviniox.github.io/focal/) · [Quick start](#quick-start) · [Backup and restore](#local-data-and-recovery) · [Report an issue](https://github.com/arviniox/focal/issues/new/choose)

[![Release checks](https://github.com/arviniox/focal/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/arviniox/focal/actions/workflows/checks.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-007961)](LICENSE)

</div>

[![A focal board showing a website project at 50% completion, with three open tasks across three columns](docs/board.png)](https://arviniox.github.io/focal/)

## Quick start

1. [Open focal](https://arviniox.github.io/focal/) and choose **New project**. Give it a name and an optional description.
2. The new project opens automatically. Type a task title and press **Enter** or choose **Add task**. Check a task in **List** to finish it, or uncheck it to return it to **To do**. Use **Start**, **Finish**, or **Reopen** in either view. The **…** menu in **List** lets you return work to **To do** or resume a finished task. In **Board**, drag cards between columns on desktop or use **Move** on any device. Select **Undo** within 10 seconds to reverse the last board move.
3. Return to **Projects** to see open tasks and completion across your workspace. Search by project name or archive finished work from its menu.

Every task counts equally toward progress. Reopening a task updates the percentage immediately. You decide when to archive the project and can restore it later with all its tasks.

<details>
<summary>Preview the project dashboard</summary>

![The Projects view with three sample projects, open task counts and a progress chart](docs/overview.png)

</details>

## Chrome side panel

[Download the extension ZIP](https://github.com/arviniox/focal/releases/download/v1.2.0/focal-extension-1.2.0.zip) · [Privacy policy](https://arviniox.github.io/focal/privacy.html)

Extract the ZIP to a permanent folder or use the extension directory in this repository.

In desktop Chrome 123 or later, visit `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select the [extension](extension/) folder. No build is needed. Pin Focal and click its toolbar icon to open the projects list. **Reload** returns to projects and discards unsaved form entries.

If loading fails, reconnect and choose **Retry**. The panel loads the published Focal site and needs internet access to start. It uses the same local projects as [Focal](https://arviniox.github.io/focal/) in that browser profile. Allow access to `https://arviniox.github.io` so Chrome can share the site's storage with the embedded app. The extension requests no tab or browsing history access. Local development data stays separate.

Run `npm run test:panel` after `npx playwright install chromium` for a live smoke test with a fresh temporary profile. It checks the toolbar setting, opens the panel document at narrow widths, and verifies changes in both directions. Set `PANEL_BROWSER=msedge` to use installed Edge instead.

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

## Architecture

React keeps dialogs, search and selected columns in memory. Dexie live queries read complete boards. The UI derives counts and progress from task status. Hash routes such as `/focal/#/project/<encoded-id>` let static hosting serve a single entry point.

Dexie schema 2 stores each project and its task list together. On first open, a transaction groups existing tasks by project ID and upgrades schema 1. Each edit reads the latest board in a write transaction. Backup version 1 uses a JSON object with `version`, `projects` and `tasks`. The importer checks fields, uniqueness within each collection and project references before writing. For schema changes, add a new Dexie version and test upgrading existing records independently of the backup format.

## Release

Pushes and pull requests run **Release checks**. To publish, manually run **Release checks** on main with the publish option enabled. The workflow deploys the tested dist directory. Verify a new project’s link in the same profile after deployment.

[Product requirements](docs/PRD.md) · [Roadmap](docs/ROADMAP.md) · [Release notes and verification](docs/RELEASE.md) · [MIT license](LICENSE)
