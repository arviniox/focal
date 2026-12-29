# focal. Development Roadmap

The [product requirements](PRD.md) define the approved MVP. This roadmap is a delivery estimate for one full-time developer. The four phases total **10–15 working days**, including requirements and design. Implementation has not started.

## 1. Confirm requirements and sketch the workflow · 1–2 days

The MVP scope and progress rules are approved. Remaining design work includes sketching the project list and board for desktop and mobile, outlining the archive and recovery flows, and defining the initial data model and backup format.

**Exit check** Walk through an empty project, a partially completed project, a reopened task, a failed save, and a backup replacement. Record the relationships and constraints needed to support each case.

## 2. Build the daily workflow · 3–4 days

- Set up strict TypeScript, React, Vite, Tailwind CSS, and only the shadcn/ui components needed for the workflow.
- Configure Vitest, ESLint, Prettier, and GitHub Actions for tests, linting, formatting checks, type checking, and production builds.
- Create the initial versioned IndexedDB schema with Dexie. Read persistent records from Dexie and keep transient form state in React.
- Build the project list, project editing, task creation and editing, confirmed task deletion, board, and status menu. Derive progress and open counts from task statuses.

**Exit check** Complete P1, P2, P4, T1–T3, and the save and reopen flow in D1. Test empty projects, partial and full completion, reopening tasks, and deleting the last task. Verify that changes survive closing and reopening the browser.

## 3. Protect and recover local data · 3–4 days

- Add project archiving and restoration. Preserve all task relationships.
- Implement versioned JSON export, validation, count preview, explicit confirmation, and transactional replacement.
- Handle storage failures and retries. Verify that supported upgrades preserve records and failed operations preserve the previous data.

**Exit check** Complete P3 and D1–D5. Restore an export containing active and archived projects in a clean profile. Test malformed files, unsupported versions, duplicate IDs, missing project references, cancellation, interrupted replacement, and failed saves. Verify that retrying a failed save creates no duplicates.

## 4. Verify the release candidate · 3–5 days

- Review keyboard, touch, focus, contrast, system themes, and responsive layouts across desktop and mobile browsers.
- Exercise the workload of 50 projects and 2,000 tasks. Disconnect after loading and verify the core workflows, including backup and recovery.
- Run the full release acceptance scenario from the PRD and all automated checks. Verify the production build under the GitHub Pages base path `/focal/`, including direct navigation to a project.
- Prepare installation, development, contribution, and backup instructions, the MIT license, and release notes. Document the implemented architecture, data model, and design decisions.

**Exit check** All required PRD behaviors pass on the release candidate. Record browser coverage, workload observations, and known limitations. Resolve any data loss, failed recovery, or inaccessible core workflow before release.

## Scope decisions

Defer Zustand until shared UI state warrants a separate store. Add dnd-kit only if drag and drop enters the approved scope. Offline relaunch requires a separate plan for caching and updating application files. Revisit the estimate if these or other deferred features enter the MVP.
