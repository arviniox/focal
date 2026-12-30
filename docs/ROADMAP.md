# focal. Development roadmap

The [MVP requirements](PRD.md) define the release criteria. See [release verification](RELEASE.md) for measured results and limitations.

## Implemented

- Project list, name search, progress totals, archive and restore.
- Three-column task board with status menus, editing, confirmed deletion and mobile tabs.
- Local persistence, versioned JSON backups, validation, count preview and transactional replacement.
- Automated data and browser tests, lint, formatting, strict TypeScript and production build checks.
- Development and recovery instructions, MIT license and a manual Pages deployment option.

## Checks for each release

- Run Release checks on GitHub and review the results.
- Check keyboard and screen reader behavior manually. Verify touch controls and file downloads on physical Android and iOS devices.
- Publish the tested build and verify the project link, refresh and restore flow on the deployed origin using test data.

## Later decisions

Offline relaunch requires application caching and an update strategy. Drag and drop, cloud sync and backup merging remain outside the MVP.
