# Focal user guide

[Back to Focal](../README.md) · [Tasks](#task-details) · [Chrome and Edge](#chrome-side-panel) · [Backups](#local-data-and-recovery)

## Plan your day in 1.5

With active projects, open **Today** to see work across them. Select **Choose tasks** to search by title or project, including work without a deadline. Use **Add to focus** on a row or from a task menu in List or Board. When all three slots are occupied, choose which selection to replace or cancel. Keyboard focus moves to the first choice. If another window finishes the task you wanted to add, the picker returns to search. The × on a Focus row removes only the selection.

Unfinished choices stay in order tomorrow. Each task appears once, with its actual deadline. **Start** marks a task In progress and expands it in Today. **Continue** reopens the same working view. Check off items directly, choose **Finish** or open the project. **Collapse** keeps the task in progress. Only one task expands at a time. Select its title to edit, or use the menu to change Focus membership. You can also select the circle to finish. Expand **Completed today** to review or reopen finished tasks. The count covers parent tasks in active projects and follows your local calendar day.

Press **N** outside text fields or choose **New task**. Check the destination project before pressing **Enter**. In a project, the existing composer defaults to that project. New tasks start in To do and leave your Focus choices untouched. Quick Add confirms the destination after saving. If you close a changed form, choose whether to discard the draft.

In the side panel, expand **Overdue** or **Due today** to see deadlines. Choose **Projects** to see the dashboard.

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

To delete a task, open its menu and choose **Delete task**. Hold the red button for two seconds using a pointer, Space or Enter. Release early to cancel. **Undo** restores deleted tasks in reverse order for 15 seconds each while you stay in the project.

### Deleting a project

Choose **Delete project** from the project menu on Projects, Archive or the project header. Check the name and task count, then hold the red button for two seconds. This removes the project and all of its tasks and subtasks from local storage. Use **Undo** or **Ctrl+Z** within 15 seconds on the project list. Reloading or closing the page clears undo history. Use **Archive** to keep a project for later.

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
  <source media="(prefers-color-scheme: dark)" srcset="overview-dark.png">
  <img src="overview.png" alt="Five projects with task progress, the oldest overdue task and the next deadline">
</picture>

</details>

<a id="chrome-side-panel"></a>

## Chrome side panel and Edge sidebar

The side panel opens the published Focal site alongside your current tab. The panel and website share projects in the same browser profile. Chrome and Edge keep separate data. Use [export and restore](#local-data-and-recovery) to transfer projects. Both need an internet connection to start.

[Download the v1.5.4 ZIP](https://github.com/arviniox/focal/releases/download/v1.5.4/focal-extension-1.5.4.zip) · [Release notes](RELEASE.md) · [Privacy policy](https://arviniox.github.io/focal/privacy.html)

### Install on desktop Chrome 123+ or Microsoft Edge 123+

1. Extract the ZIP to a permanent folder. If you cloned this repository, you can use the [extension](../extension/) folder directly without a build.
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge, enable **Developer mode** and choose **Load unpacked**. Select the folder containing `manifest.json`.
3. Allow access to `https://arviniox.github.io` so the panel can share the site's storage. Focal requests no tab or browsing history access.
4. Pin Focal and click its toolbar icon. The panel remembers Today, Projects or Archive. Closing it inside a project returns you to Projects next time.

The badge counts overdue open tasks in active projects, including My Focus. It clears at zero and displays **99+** above 99. It shows the last known count while both the site and panel are closed.

If the panel fails to load, check your connection and site access, then choose **Retry**. The panel's **Reload** button reopens the last tab and discards unsaved form entries.

### Update an existing installation

To load the latest published changes, save any open form and choose **Reload** in the panel footer. The panel loads the updated website. Open **Local data** to check the web app version. The badge also requires the latest extension files.

To update the installed extension files as well, follow these steps.

Extract the new ZIP over the files in the folder you originally loaded, or update your checkout. In `chrome://extensions` or `edge://extensions`, click **Reload** on the Focal card and reopen the panel.

## Local data and recovery

Before upgrading from 1.4, export a backup and close older tabs. Focal upgrades existing boards automatically. Backups from 1.5 include your ordered Focus selections. Restoring an older backup starts with an empty Focus list.

Data lives in IndexedDB for the current browser profile and origin, including the port. Clearing site data, leaving private browsing or browser eviction can remove it. Development, preview and GitHub Pages use separate storage. Once the app loads, edits and backups work offline. Loading the app again requires access to the site.

1. Open **Local data** and select **Export backup**. Store `focal-backup.json` somewhere private. It contains readable text for all projects, including archived ones, and their tasks.
2. Before restoring, export the destination’s current data and close any other tabs editing it.
3. Choose the file under **Restore from a backup**. Check the counts. **Cancel** keeps current data. **Replace data** overwrites the full dataset in one transaction.
4. Check the active list, Archive and task statuses. If validation fails, choose another version 1 backup. For a storage error, check browser permissions and free space, then retry.
