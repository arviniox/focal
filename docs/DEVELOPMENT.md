# Developing Focal

[Back to Focal](../README.md)

## Run locally

Use Node.js 24 and npm. From the repository root run `npm ci`, then `npm run dev`. Open the printed URL at `/focal/`. For a production preview run `npm run build` then `npm run preview`.

Run `npm run demo` for a separate sample workspace at `http://127.0.0.1:5150/focal/`. Demo mode seeds its own IndexedDB database on creation. Use `?panel=1` to preview collapsed deadline groups at narrow widths.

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

For a live side panel smoke test, run `npx playwright install chromium` followed by `npm run test:panel`. The test uses a temporary profile to check the toolbar setting, narrow layouts, offline recovery and updates in both directions between the panel and the published site. It also captures a dark mode screenshot. Set `PANEL_BROWSER=msedge` or `PANEL_BROWSER=chrome` to use installed Edge or Chrome instead. To check a release ZIP, extract it and set `PANEL_DIR` to the folder containing its manifest.

For a pre-release panel test, build first and set `PANEL_LOCAL=1` when running `npm run test:panel`. Playwright serves the local dist files at the expected site URLs in its temporary profile. The extension manifest stays unchanged.

## Architecture

Focal bundles [IBM Plex Sans](../public/IBM-Plex-Sans-OFL.txt) with the app and serves it from the same origin.

React keeps dialogs, search and selected columns in memory. Dexie live queries read complete boards. The UI derives counts and progress from task status. Hash routes such as `/focal/#/project/<encoded-id>` let static hosting serve a single entry point.

Dexie schema 3 adds a selections store with one ordered array of up to three task IDs under `focus`. Mutations that remove active tasks also clear those references in the same transaction. The JSON format remains version 1 with optional `focus` and task `lastWorkedAt` fields. Missing selections restore as empty. The database upgrade keeps the board records introduced in schema 2.

Dexie schema 2 stores each project and its task list together. On first open, a transaction groups existing tasks by project ID and upgrades schema 1. Each edit reads the latest board in a write transaction. Backup version 1 uses a JSON object with `version`, `projects` and `tasks`. The importer checks fields, uniqueness within each collection and project references before writing. For schema changes, add a new Dexie version and test upgrading existing records independently of the backup format.

## Release

Pushes and pull requests run **Release checks**. To publish, manually run **Release checks** on main with the publish option enabled. The workflow deploys the tested dist directory. Verify a new project’s link in the same profile after deployment.

[Product requirements](PRD.md) · [Roadmap](ROADMAP.md) · [Release notes and verification](RELEASE.md) · [MIT license](../LICENSE)
