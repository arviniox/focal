# Focal product decisions and contributor guide

Use this file when planning features or reviewing changes. It records the owner's product decisions. The [user guide](docs/GUIDE.md) and [release notes](docs/RELEASE.md) describe shipped behavior. The [PRD](docs/PRD.md) contains acceptance criteria. Apply the priorities below when revisiting older proposals in the [roadmap](docs/ROADMAP.md).

## Product direction

Focal helps one person open the browser, choose the next task across projects and get back to work within seconds.

- **Personal use is permanent.** Each workspace belongs to one person. Team workspaces, member invitations, roles and delegation are out of scope.
- **Design for independent developers and product makers first.** Keep everyday task management accessible to students, freelancers and people who never use GitHub. Use plain language and make developer features opt-in.
- **Keep the core free and open source permanently.** Projects, tasks, boards, daily focus, local backups and recovery must work without an account or subscription. Optional hosted services such as managed sync and automatic cloud backups may earn revenue.

## Extension first

Prioritize the Chrome and Edge side panel. Evaluate the daily workflow at narrow widths while the user works in another tab. Make it easy to capture a task, choose the next action, resume a checklist and finish work directly in the panel.

Today the panel embeds the hosted web app and shares its data in the same browser profile. Opening it requires connectivity. Once loaded, local edits and backup exports work offline. Treat reliable offline panel startup as a separate engineering goal. Test it after closing and reopening the browser with the network disabled, using an existing workspace.

Defer the installable PWA to the longer term. This supersedes its proposed position in roadmap 1.6. Evaluate native mobile apps after gaining experience with the PWA. Data recovery and reliability work can proceed independently.

## Focus and suggestions

- **Capacity.** The current limit is three. The agreed design keeps three as the default and lets each user choose one to five in settings. Apply the same limit to Today, task menus, the picker and the panel. Preserve existing selections during upgrades. Agree on how to handle lowering the limit below the current selection count before implementing it.
- **Continuity.** Carry unfinished choices across midnight. Completing a task frees a place. Quick Add captures work independently of Focus.
- **Suggestions.** Rank candidates locally using overdue dates, deadlines today, priority and work already in progress. Show the reason for each suggestion. Add or replace a selection only after the user confirms. Suggestions must work offline without sending task content to a server.

## Data ownership and future sync

Keep local storage as the default. Support three long-term choices for the same person's devices.

1. Local use with manual backup and restore.
2. Optional sync through storage the user controls, such as Google Drive.
3. Optional sync through a Focal-hosted service, which may be paid.

Introduce sync in stages. Provider order and release dates are open. Preserve local edits through outages and disconnection. Before shipping sync, define conflict resolution, deletion recovery and retries. Verify that repeated imports or sync attempts preserve manual edits and avoid duplicates.

For local reliability, prioritize recovery of deleted tasks and projects after restart, backup reminders and a conflict preview when merging backups. Explain what the browser can verify about an export. The current restore flow replaces the full dataset.

## Optional GitHub integration

Start with read-only repository context. Show Issues, pull requests, recent activity and the last successful refresh. Distinguish stale data from an empty result or a failed request.

Then add controlled two-way actions. Let users turn an Issue into a task, link a task to a pull request and create an Issue from Focal. A merged pull request can prompt the user to finish a task. Require user confirmation for writes to GitHub and suggested task status changes.

Keep the local task ID stable. Repeated linking or importing must avoid duplicates. Unlinking preserves both records. Count linked work once in project progress. Keep planning available when GitHub is disconnected.

## Working in this repository

- Follow [development and release checks](docs/DEVELOPMENT.md). Use Node.js 24, `npm ci` and `npm run dev` at `/focal/`. Use `npm run demo` for isolated sample data.
- Keep edits transactional in Dexie. Read the latest board before writing and clean up Focus references in the same transaction. Test upgrades with existing IndexedDB records and older JSON backups. Database and backup versions evolve independently.
- Include regression tests for behavior changes. Run `npm run lint`, `npm run format:check`, `npm test`, `npm run build` and `npm run test:e2e`. For panel changes, run `npm run test:panel` with `PANEL_LOCAL=1` after building. Check updates in both directions between the web app and panel.
- Verify keyboard navigation, screen reader feedback, touch, both themes and reduced motion. Keep narrow layouts usable and plan for Persian and right-to-left text.
- Keep public documentation aligned with released features. Treat future decisions here as product direction until implementation and verification.

## Open product question

The owner's biggest day-to-day frustration is still open. Ask one question at a time and share a recommendation with its reasoning. Record the owner's answer before assigning a priority to a proposed improvement.
