# Focal roadmap

**Keep projects in focus.**

Focal helps independent developers, freelancers and students choose their next task. Each release must keep the core workflow local, usable without an account and independent of external services.

- **Current release** [1.5.4](RELEASE.md)
- **Requirements** [1.5 — Focus](PRD.md#15--focus)

Later milestones describe the proposed sequence through 2.0. Explorations require a separate decision before implementation. No release dates are committed.

## 1.4.0 — Shipped baseline

- Projects originally opened first and shows active project progress, the oldest overdue task and the next deadline. Open either featured task for editing.
- List and Board share task status, ordering, priorities, due dates, labels, checklists, filters and search. Desktop dragging, keyboard controls and mobile status tabs are available.
- Projects support archive and restore. Project and task deletion have a short Undo window. Backups restore by replacing the full local dataset.
- The manually installed Chrome or Edge panel shares projects with the published website in the same profile. Both need a connection to load. Editing and local backups work offline once loaded.

See the [user guide](GUIDE.md) for current behavior and the [PRD](PRD.md) for requirements that carry forward.

## 1.5 — Focus

**1.5.4.** The panel remembers the last tab, keeps navigation stable and displays the overdue count on its toolbar icon.

**1.5.3.** Chrome and Edge share one extension package. Startup adapts to local read time, and navigation keeps the logo in place.

**1.5.2.** Quick Add protects drafts and confirms saves. Focus replacement handles changes in another tab. Task and project deletion both require a two-second hold.

**Shipped in 1.5.1.** The Focal icon and name stay together on mobile and in the [Chrome side panel](GUIDE.md#chrome-side-panel). Navigation wraps when space is tight.

**Goal** Open Focal and identify the next action within seconds.

| Required for 1.5.0 | Acceptance IDs in the [PRD](PRD.md#acceptance-criteria-for-150) |
| --- | --- |
| Default to Today on web and in the panel. Gather work across active projects without duplicate rows. Preserve direct project links. | T01–T05 |
| Choose up to three active tasks in My Focus. Carry unfinished choices forward without changing deadlines. | F01–F04 |
| Continue the last task the user worked on and finish work directly from Today. | F05–F07 |
| Capture a task from any main view and save it to one active project. | Q01–Q03 |
| Show completed work for the local day and handle reopening and midnight correctly. | C01–C03 |
| Support keyboard, touch, mobile and narrow Chrome panels in both themes. | U01–U02 |
| Preserve local operation, shared panel state, existing data and backup compatibility. | D01–D03 |
| Review a future task-to-Issue relationship without connecting to GitHub. | D04 |

**Architecture question for 1.5.** Can a task keep its local identity while referencing an Issue and later one or more pull requests? Evaluate a separate link keyed by local task ID, provider, stable repository identity, resource type and remote identity. Treat the number and URL as display information. Repeated linking should be idempotent. Unlinking should preserve both records. Review how to count related work once in 1.9. No schema or API choice is committed here.

**Possible follow-ups** Manual Focus reordering, quick date shortcuts and a preferred start view can wait until the core workflow has been evaluated.

## 1.6 — Offline & Data Reliability

**Goal** Return to work without a connection and recover from accidental loss.

- Make the web app installable as a PWA. Support offline relaunch after the first successful load and define how cached versions update. Verify the panel separately before promising identical offline startup.
- Show when the last backup was exported and offer backup reminders. Explain what the app can confirm about an export.
- Recover deleted projects and tasks after closing the app. Define retention and permanent deletion behavior.
- Add backup merging alongside full replacement. Preview conflicts, preserve manual changes and avoid duplicating records on repeated imports.

**Release check** Relaunch offline, recover a deleted project and its tasks after restart, and merge the same backup twice without duplicates or silent overwrites.

## 1.7 — Personal Workspace

**Goal** Make frequently used projects easier to find and reuse.

- Add project colors, icons, pinning and manual project ordering.
- Support project duplication and starter templates with independent task identities.
- Offer compact and regular density while keeping touch and keyboard controls accessible.

**Release check** Reopen a customized workspace, edit a duplicated project independently and use both densities on narrow screens.

## 1.8 — GitHub Integration

**Goal** See repository context without leaving a project.

- Let users optionally connect a project to a public repository with read-only access.
- Show recent activity, open Issues, pull requests and the latest release.
- Display the last successful sync time. Keep stale data distinguishable from an empty repository or a failed refresh.
- Preserve local tasks and planning when offline, disconnected or facing a service error.

**Exploration** Assess access to individually selected private repositories separately after the public workflow. Automatic task updates belong to 1.9.

**Release check** Connect, refresh, simulate a failed refresh and disconnect without changing remote content or losing local work.

## 1.9 — Smart Progress Tracking

**Goal** Reflect development progress while keeping users in control.

- Link local tasks to Issues and pull requests. Offer configurable rules for automatic status changes.
- Prevent duplicate task creation and unintended replacement of manual edits. Define conflict handling before enabling automation.
- Count linked tasks and Issues once per unit of work. Preserve existing task-based progress for unconnected projects.
- Use commits for activity and daily summaries. A commit alone does not establish task completion.

**Release check** Replay the same update, link one task to both an Issue and a PR, then test a conflicting manual edit. Verify stable counts, no duplicate tasks and no silent overwrite.

## 2.0 — Developer Workspace

**Goal** Bring daily planning and optional GitHub activity together while keeping the next action visible.

- Integrate relevant repository activity into the daily workflow without requiring GitHub.
- Publish the existing extension through the Chrome Web Store.
- Add Persian language support and right-to-left layouts across web, mobile and the side panel.
- Launch a dedicated product landing page.

**Exploration** Evaluate optional encrypted cross-device sync, including recovery and conflict handling. Shipping sync is outside the committed scope.

**Release check** Complete the daily workflow in English and Persian, with and without a connected repository, on the web and in the officially distributed extension.

## Checks for every release

- Review the relevant PRD criteria, update the guide and release notes, and keep the README aligned with shipped behavior.
- Run [development and release checks](DEVELOPMENT.md). Verify upgrades and backup recovery using existing data fixtures.
- Verify keyboard and screen reader behavior, both themes, physical mobile devices and the Chrome side panel. Check touch controls and file downloads.
- At release time, verify the tested build on the deployed origin using test data, including direct links, refresh and restore.
