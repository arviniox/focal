# focal. MVP release candidate

## Changes

- Track active and archived projects, search by name and manage tasks on a responsive board. Reopen completed tasks from their status menu.
- Export all projects as JSON and preview counts before replacing local data. Backups with invalid project IDs are rejected before they can break project links.
- A task action from an older tab checks that the task still belongs to the same project after a restore.
- Keyboard focus returns to menu controls after closing an editor and follows tasks across columns.

## Verification

Run the [development checks](../README.md#contribute) on the candidate. The browser suite tests the production bundle at `/focal/` on localhost. Tests run in temporary browser profiles with synthetic records.

- Exercise creation, completion, reopening by direct link, archiving, restoration and offline editing after initial load.
- Compare the complete backup before and after restoring active and archived projects in a fresh profile. Cancel a restore, reject corrupt JSON and abort a write during replacement.
- Simulate a failed database read and check that the error is distinct from an empty project list. Abort a project save and retry it with the original input.
- Seed a synthetic earlier IndexedDB database without the task index, load the current schema, change a status and restart the browser. The candidate defines Dexie schema 1.
- Check keyboard focus, touch actions, horizontal overflow and automated WCAG A/AA rules on the project form, overview and board. Mobile profiles use dark mode and include a 320 CSS pixel board check.

All five unit tests and 23 browser cases passed locally. Browser restart and schema upgrade ran on all three desktop engines and were skipped on the two emulated phones. Lint, formatting, strict type checking and production build passed.

## Workload

The test imports 50 active projects with 40 tasks each. It opens one board, marks one task Done and verifies the exported status and total record count. Times include Playwright interaction, waiting for visible results and file handling. Each row is a single local Windows run in milliseconds. Concurrent tests and host load affect timings.

| Profile | Restore and list | Open board | Change status | Export |
| --- | ---: | ---: | ---: | ---: |
| Chrome | 414 | 62 | 161 | 187 |
| Firefox | 513 | 66 | 105 | 146 |
| WebKit | 32,112 | 75 | 303 | 149 |
| Chrome with Pixel 7 emulation | 278 | 35 | 140 | 122 |
| WebKit with iPhone 13 emulation | 32,066 | 78 | 274 | 154 |

All five imports completed and exported the updated status. Large restores were slow on Windows WebKit. A diagnostic run with 100-record batches took about 1.5 seconds per batch and did not improve throughput. The browser test allows up to 60 seconds for the list to appear after confirmation. This is a test timeout, not an application limit.

## Limits

Mobile profiles simulate touch and viewport size on desktop engines. Physical device behavior and assistive technology require separate verification. Offline reload and merging backups are outside this release.
