# focal. v1.0.0

[Open focal](https://arviniox.github.io/focal/) · [Report an issue](https://github.com/arviniox/focal/issues/new/choose)

This first stable release keeps your projects in the current browser profile. Existing work upgrades automatically. Version 1 JSON backups still work.

## Changes

- Track active and archived projects, search by name and manage tasks on a responsive board. Reopen completed tasks from their status menu.
- Export all projects as JSON and preview counts before replacing local data. Backups with invalid project IDs are rejected before they can break project links.
- A task action from an older tab checks that the task still belongs to the same project after a restore.
- Keyboard focus returns to menu controls after closing an editor and follows tasks across columns.

## Verification

Run the [development checks](https://github.com/arviniox/focal/blob/v1.0.0/README.md#contribute) on this version. The browser suite tests the production bundle at `/focal/` on localhost. Tests run in temporary browser profiles with synthetic records.

- Exercise creation, completion, reopening by direct link, archiving, restoration and offline editing after initial load.
- Compare the complete backup before and after restoring active and archived projects in a fresh profile. Cancel a restore, reject corrupt JSON and abort a write during replacement.
- Simulate a failed database read and check that the error is distinct from an empty project list. Abort a project save and retry it with the original input.
- Seed the original Dexie schema 1, upgrade to schema 2, change a status and restart the browser.
- Check keyboard focus, touch actions, horizontal overflow and automated WCAG A/AA rules on the project form, overview and board. Mobile profiles use dark mode and include a 320 CSS pixel board check.

All five unit tests and 23 browser cases passed locally. Browser restart and schema upgrade ran on all three desktop engines and were skipped on the two emulated phones. Lint, formatting, strict type checking and production build passed.

## Workload

The test imports 50 active projects with 40 tasks each. It opens one board, marks one task Done and verifies the exported status and total record count. Times include Playwright interaction, waiting for visible results and file handling. Each row is a single local Windows run in milliseconds. Concurrent tests and host load affect timings.

| Profile | Restore and list | Open board | Change status | Export |
| --- | ---: | ---: | ---: | ---: |
| Chrome | 226 | 72 | 87 | 101 |
| Firefox | 396 | 93 | 92 | 142 |
| WebKit | 1,739 | 79 | 170 | 117 |
| Chrome with Pixel 7 emulation | 186 | 74 | 116 | 126 |
| WebKit with iPhone 13 emulation | 1,668 | 94 | 187 | 118 |

All five imports completed and exported the updated status. Storing tasks with their project reduced the number of records written from 2,050 to 50. Windows WebKit took 1.74 seconds to restore this workload, down from 32.11 seconds in the previous local run.

## Limits

Mobile profiles simulate touch and viewport size on desktop engines. Physical device behavior and assistive technology require separate verification. Offline reload and merging backups are outside this release.
