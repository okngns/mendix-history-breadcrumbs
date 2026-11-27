# Changelog

## [1.1.0] - 2026-11-26
### Changed
- First Marketplace release, built with the official Mendix pluggable-widgets-tools (replaces the hand-built package).
- The widget re-renders through React's `useSyncExternalStore`, so it never renders an outdated trail.
- Default styling and documentation are neutral (no company colours).

## [1.0.4] - 2026-11-16
### Fixed
- The same page twice in a row in the history (a microflow that closes a page and reopens the task inbox, or a refresh that reopens the current page) shows as one crumb instead of "Task inbox › Task inbox".
- The back button goes to the previous crumb, skipping those repeated entries.

## [1.0.3] - 2026-11-11
### Added
- Property "Icon only" (default on): the back button is a compact arrow; the back label becomes its tooltip and accessible name.
- Separator is a CSS variable `--hb-separator` (default "›").

## [1.0.2] - 2026-11-11
### Added
- Property "Show current page" (default off): when the widget sits next to the page title, the current page is not repeated in the trail.
### Fixed
- App-name detection also works with non-breaking spaces and en/em dashes in page titles.

## [1.0.1] - 2026-11-11
### Fixed
- The repeating app name in page titles ("App - Page" in the React client) is removed from the crumbs automatically; new optional property "Remove from title".
- Back button arrow and label stay on one line inside page headers.
### Added
- CSS variable `--hb-back-hover-color` (text colour of the back button on hover), e.g. for dark headers.

## [1.0.0] - 2026-11-10
### Added
- History-based breadcrumb trail and back button, synced with browser back/forward.
- Properties: show back button, back label, new trail on menu click, hide on first page, maximum crumbs, accessible name.
- Neutral styling with CSS variables; React and Dojo client support.
