# Focal v1.5.4 — Stable panel navigation and overdue badges

- In narrow panels, Today, Projects and Archive have equal space and visible labels. Quick Add appears beside the other tools without moving the tabs or logo.
- The panel remembers your last tab. If you close a project, the panel reopens on Projects.
- The toolbar badge counts unfinished overdue tasks in active projects, including tasks in My Focus. It updates while the site or panel is open and keeps its last count while both are closed.
- Persian and other right-to-left task titles, project names and descriptions follow their text direction.
- The focus animation stays visible for at least 450 ms during normal startup. Slow reads show a skeleton. Completion feedback respects reduced motion.
- Open **Local data** to check the app version.

## Install or update

[Download the Chrome and Edge ZIP](https://github.com/arviniox/focal/releases/download/v1.5.4/focal-extension-1.5.4.zip). For an update, extract the ZIP over the existing extension folder, choose **Reload** on the Focal card in `chrome://extensions` or `edge://extensions`, then refresh any open Focal tabs. The badge requires the updated extension files. No new browser permissions are required.

For a first install, extract the ZIP to a permanent folder, enable **Developer mode** on the extensions page and choose **Load unpacked**. Select the folder containing `manifest.json` and pin Focal.

[Open Focal](https://arviniox.github.io/focal/) · [Installation guide](https://github.com/arviniox/focal/blob/v1.5.4/docs/GUIDE.md#chrome-side-panel) · [Changes since v1.5.3](https://github.com/arviniox/focal/compare/v1.5.3...v1.5.4)

# Focal v1.5.3 — Focus loading and Chrome & Edge side panels

- Open Focal in the Chrome side panel or Microsoft Edge sidebar with the same extension ZIP. No new permissions are required.
- A focus animation appears at startup. If reading local projects takes longer, a skeleton shows the page layout. Fast reads skip the skeleton. Both stages respect reduced motion.
- The Focal logo stays in place when switching between Today, Projects and Archive, including on narrow screens.
- Pressing N during startup no longer opens the wrong form.

## Install or update

[Download the Chrome and Edge ZIP](https://github.com/arviniox/focal/releases/download/v1.5.3/focal-extension-1.5.3.zip) and extract it to a permanent folder. Open `chrome://extensions` or `edge://extensions`, enable **Developer mode**, choose **Load unpacked** and select the folder containing `manifest.json`. Pin Focal and click its icon.

For an update, extract the ZIP over your existing extension folder, then click **Reload** on the Focal extension card. Projects stay in the current browser profile. Export a backup before switching browsers.

[Open Focal](https://arviniox.github.io/focal/) · [Installation guide](https://github.com/arviniox/focal/blob/v1.5.3/docs/GUIDE.md#chrome-side-panel) · [Changes since v1.5.2](https://github.com/arviniox/focal/compare/v1.5.2...v1.5.3)

# Focal v1.5.2 — Quick Add and My Focus

- Quick Add asks before discarding a changed draft. A brief message confirms which project received the task, even if it has no due date.
- When replacing a focus task, keyboard focus moves to the first choice. If another tab finishes the candidate, adds it to focus or frees a slot, the picker explains what changed and returns to search.
- Hold for two seconds to delete a task or project. Release early to cancel. Undo remains available for 15 seconds.
- Buttons, menus and forms use consistent spacing and theme colors. Disabled buttons have a distinct fill, label color and cursor.

[Open Focal](https://arviniox.github.io/focal/) · [Download the Chrome extension ZIP](https://github.com/arviniox/focal/releases/download/v1.5.2/focal-extension-1.5.2.zip) · [Installation guide](https://github.com/arviniox/focal/blob/v1.5.2/docs/GUIDE.md#chrome-side-panel) · [Changes since v1.5.1](https://github.com/arviniox/focal/compare/v1.5.1...v1.5.2)

# Focal v1.5.1 — Restore the logo in narrow panels

The Focal icon and wordmark now stay visible together in the Chrome side panel and on mobile, including empty workspaces and screens with Quick Add. On very narrow screens, the controls can wrap to keep their touch targets readable.

Save any open form, then refresh the website or choose **Reload** in the panel footer to receive the fix. See the [extension update guide](GUIDE.md#update-an-existing-installation) to update the unpacked files too.

[Open Focal](https://arviniox.github.io/focal/) · [Download the Chrome extension ZIP](https://github.com/arviniox/focal/releases/download/v1.5.1/focal-extension-1.5.1.zip) · [Changes since v1.5.0](https://github.com/arviniox/focal/compare/v1.5.0...v1.5.1)

# Focal v1.5.0 — Focus

[Open Focal](https://arviniox.github.io/focal/) · [User guide](https://github.com/arviniox/focal/blob/v1.5.0/docs/GUIDE.md)

## Plan your day across projects

- **Today** opens when you have active projects. See overdue work, today's deadlines and your most recent task in progress.
- **My Focus** keeps up to three open tasks in order across days. Replacing a selection leaves the original task and deadline intact.
- **Start** and **Continue** expand a task in place. Check off steps, finish the task or open its project. Select the title to edit.
- **Quick Add** works across the app. Press **N**, check the destination project and press **Enter** to save.
- Expand **Completed today** to review work and reopen a task. Counts follow your local day.

## Upgrading

Export a backup from **Local data** before upgrading and close older tabs. The app automatically upgrades local storage to schema 3 while keeping existing boards. Older version 1 JSON backups restore with an empty Focus list. Use 1.5 to restore new selections and continuation times.

[Download the Chrome extension ZIP](https://github.com/arviniox/focal/releases/download/v1.5.0/focal-extension-1.5.0.zip). Extract it over the existing extension folder and choose **Reload** in `chrome://extensions`. For a first installation, enable Developer mode in Chrome 123 or later and choose **Load unpacked** on the folder containing `manifest.json`.

The panel and website share local data in the same Chrome profile. Both need a connection to load. No new extension permissions or account are required.

[Changes since v1.4.0](https://github.com/arviniox/focal/compare/v1.4.0...v1.5.0)
