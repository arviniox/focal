<h1 align="center">
  <a href="https://arviniox.github.io/focal/"><img src="docs/focal-board-268e91ab.png" width="100%" alt="Focal. Keep projects in focus. A private project tracker that lives in your browser. Website launch board with two of six tasks complete."></a>
</h1>

<div align="center">

**A personal project tracker that saves your work in your browser. No account required.**

[![Open Focal](https://img.shields.io/badge/Open_Focal-006452?style=for-the-badge)](https://arviniox.github.io/focal/)
[![Download Chrome extension (ZIP)](https://img.shields.io/badge/Download_Chrome_extension-123F38?style=for-the-badge&logo=googlechrome&logoColor=white)](https://github.com/arviniox/focal/releases/download/v1.4.0/focal-extension-1.4.0.zip)

[User guide](docs/GUIDE.md) · [Install the extension](docs/GUIDE.md#chrome-side-panel) · [Release notes](docs/RELEASE.md) · [Report an issue](https://github.com/arviniox/focal/issues/new/choose)

</div>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/board.png">
  <img src="docs/demo.gif" width="100%" alt="Creating Field guide launch, adding three tasks, dragging a card into In progress, finishing the project and switching to dark mode.">
</picture>

## From a task list to a finished project

- **Plan in List.** Press **N** to add a task with a deadline, priority, labels and a checklist.
- **Work in Board.** Drag a card into **In progress** or tap **Start**. Choose **Finish** to update the project’s progress.
- **Find what’s due.** Open the oldest overdue task or the next deadline directly from **Projects**.
- **Keep tasks beside your work.** The [Chrome side panel](docs/GUIDE.md#chrome-side-panel) shares projects with the web app in the same Chrome profile.

<details>
<summary>View the dashboard and board in your GitHub theme</summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/overview-dark.png">
  <img src="docs/overview.png" alt="Project dashboard with progress and upcoming deadlines">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/board-dark.png">
  <img src="docs/board.png" alt="Field guide launch with nine tasks across three columns">
</picture>

</details>

## Where your work lives

Focal stores projects in IndexedDB in this browser profile. You need a connection to load the app. Once it opens, you can edit tasks and export backups offline.

**Before clearing site data or switching browsers**, go to **Local data → Export backup**. Keep the JSON file private. [How to restore a backup](docs/GUIDE.md#local-data-and-recovery)

## Run locally

With Node.js 24 and npm installed, run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite at `/focal/`. The local instance has its own project storage.

[Development and testing](docs/DEVELOPMENT.md) · [Roadmap](docs/ROADMAP.md) · [Product requirements](docs/PRD.md)

[![Release checks](https://github.com/arviniox/focal/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/arviniox/focal/actions/workflows/checks.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-006452)](LICENSE)
