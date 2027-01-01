<h1 align="center">
  <a href="https://arviniox.github.io/focal/"><img src="docs/focal-board-268e91ab.png" width="100%" alt="Focal. Keep projects in focus. A private project tracker that lives in your browser. Website launch board with two of six tasks complete."></a>
</h1>

<div align="center">

**A personal project tracker that saves your work in your browser. No account required.**

[![Open Focal](https://img.shields.io/badge/Open_Focal-006452?style=for-the-badge)](https://arviniox.github.io/focal/)
[![Download Chrome and Edge extension (ZIP)](https://img.shields.io/badge/Chrome_%26_Edge_extension-123F38?style=for-the-badge&logo=googlechrome&logoColor=white)](https://github.com/arviniox/focal/releases/download/v1.5.3/focal-extension-1.5.3.zip)

[User guide](docs/GUIDE.md) · [Install the extension](docs/GUIDE.md#chrome-side-panel) · [Release notes](docs/RELEASE.md) · [Report an issue](https://github.com/arviniox/focal/issues/new/choose)

</div>

## What’s new in [Focal 1.5.3](https://github.com/arviniox/focal/releases/tag/v1.5.3)

- **Chrome and Edge** use the same [extension ZIP](https://github.com/arviniox/focal/releases/download/v1.5.3/focal-extension-1.5.3.zip). Pin Focal to keep your tasks beside the current tab.
- **Startup** shows a focus animation, followed by a skeleton layout only when local data takes longer to load. Both respect reduced motion.
- **Navigation** keeps the Focal logo in place when switching tabs, including in narrow panels.

## Plan your day with Focal

Open **Today** to see deadlines across active projects. Pick up to three tasks for **My Focus**, including work without a due date. Unfinished choices stay in place tomorrow.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/today-dark.png">
  <img src="docs/today.png" width="100%" alt="Today with Fix login redirect expanded in My Focus, two checklist steps finished and one overdue invoice.">
</picture>

- **Start** or **Continue** a task to work through its checklist without leaving Today. Click the title to edit.
- Press **N** to capture a task in any active project. Quick Add leaves your Focus choices alone.
- Choose **Finish** to free a slot. Expand **Completed today** to review or reopen work.

## From a task list to a finished project

- **Plan in List.** Press **N** to add a task with a deadline, priority, labels and a checklist.
- **Work in Board.** Drag a card into **In progress** or tap **Start**. Choose **Finish** to update the project’s progress.
- **Find what’s due.** Open the oldest overdue task or the next deadline directly from **Projects**.

<details>
<summary>Watch the workflow and explore Projects and Board</summary>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/board.png">
  <img src="docs/demo.gif" width="100%" alt="Creating Field guide launch, adding three tasks, dragging a card into In progress, finishing the project and switching to dark mode.">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/overview-dark.png">
  <img src="docs/overview.png" alt="Project dashboard with progress and upcoming deadlines">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/board-dark.png">
  <img src="docs/board.png" alt="Field guide launch with nine tasks across three columns">
</picture>

</details>

## Work in the Chrome side panel or Edge sidebar

Keep **Today** beside your current tab. Start a task on the web and continue its checklist in the panel using the same browser profile. Expand **Overdue** or **Due today** to see deadlines.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/panel-dark.png">
  <img src="docs/panel-light.png" width="320" alt="Focal icon beside the wordmark in a narrow panel, with the Fix login redirect checklist open.">
</picture>

**Already using the panel?** Save any open form, then choose **Reload** in the panel footer to load the latest version. [Install or update the extension](docs/GUIDE.md#chrome-side-panel)

## Where your work lives

Focal stores projects in IndexedDB in this browser profile. You need a connection to load the app. Once it opens, you can edit tasks and export backups offline.

**Before clearing site data or switching browsers**, go to **Local data → Export backup**. Keep the JSON file private. [How to restore a backup](docs/GUIDE.md#local-data-and-recovery)

## Run locally

With Node.js 24 and npm installed, run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite at `/focal/`. The local instance has its own project storage. For three sample projects, run `npm run demo` and open the printed URL. Demo mode uses a separate database.

[Development and testing](docs/DEVELOPMENT.md) · [Roadmap](docs/ROADMAP.md) · [Product requirements](docs/PRD.md)

[![Release checks](https://github.com/arviniox/focal/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/arviniox/focal/actions/workflows/checks.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-006452)](LICENSE)
