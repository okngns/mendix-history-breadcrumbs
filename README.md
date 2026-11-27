# History Breadcrumbs

A breadcrumb trail and back button for Mendix web apps that **follow the browser history**.
Browser back/forward, Mendix "Close page" and the widget's own back button always agree.
Place the widget **once in a layout**; every page that uses the layout gets it. No entities, no microflows, no setup per page.

## Typical usage scenario
- Apps where users drill down through several pages (overview → detail → sub-detail) and need to see where they came from
  and jump back more than one step.
- Apps with task inboxes or wizards where microflows close and reopen pages: the trail stays correct, and the same page
  opened twice in a row is shown once.
- Teams that don't want to maintain a breadcrumb per page or keep navigation state in the domain model.

## Features
- The trail is the browser history: every page opened in the content area adds a crumb; back/forward trims or extends it.
- Crumb text = the page title; the repeating app name ("App - Page") is removed automatically.
- Back button (`history.back()`) and clickable crumbs (`history.go(-n)`), optional icon-only back button with tooltip.
- A click in the navigation menu starts a new trail (configurable).
- Popups never enter the trail. The same page twice in a row is one crumb.
- Survives a refresh (F5): the trail is kept per browser tab in `sessionStorage`.
- Long trails collapse into "…"; accessible `<nav>` with `aria-label` and `aria-current`.
- Neutral styling based on Atlas `--brand-primary`, fully adjustable with CSS variables.
- React client ready.

## Limitations
- Needs page titles; a page without a title shows "…".
- Deep links and new browser tabs start a fresh trail (the earlier pages are unknown).
- One trail per browser tab; several widget instances on one page show the same trail.

## Installation
1. Download the widget from the Marketplace (or put `HistoryBreadcrumbs.mpk` in your app's `widgets` folder and press **F4**).
2. Open your page layout (e.g. `Atlas_Default`) and drag **History breadcrumbs** into the page header, above or next to the page title.
3. Optional: set the properties below.

## Configuration
| Property | Default | Meaning |
|---|---|---|
| Show back button | Yes | Back button that behaves like the browser back button |
| Icon only | Yes | Back button shows only "←"; the label becomes the tooltip and accessible name |
| Back label | "Back" (nl_NL "Terug") | Translatable caption / tooltip of the back button |
| New trail on menu click | Yes | Navigation menu clicks start a new trail |
| Show current page | No | Also show the current page as the last crumb (leave off when the page title is shown next to it) |
| Hide on first page | Yes | Hide the widget while the trail has one page |
| Remove from title | (auto) | Text to strip from page titles, e.g. the app name; empty = detected automatically |
| Maximum crumbs | 6 | Older crumbs collapse into "…" |
| Accessible name | "Breadcrumb" (nl_NL "Kruimelpad") | `aria-label` of the `<nav>` element |

## Styling
Override the CSS variables in your theme:
```scss
.widget-history-breadcrumbs {
    --hb-link-color: #0595db;      // links and back button
    --hb-current-color: #0a1325;   // current page
    --hb-separator-color: #999999;
    --hb-back-radius: 4px;         // back button corners
    --hb-back-hover-color: #ffffff;
    --hb-separator: "/";           // default "›"
}
// on a dark page header
.my-dark-header .widget-history-breadcrumbs { --hb-link-color: #c7e4f5; --hb-current-color: #fff; }
```
Classes: `widget-history-breadcrumbs`, `__back`, `__back--icon`, `__list`, `__item`, `__link`, `__current`.

## Compatibility
- Mendix Studio Pro 11.12.5 and newer (tested). React client and Dojo client.
- Modern browsers (Chrome, Edge, Firefox, Safari).

## Development
```bash
npm install
npm run lint
npm run release      # -> dist/<version>/innax.HistoryBreadcrumbs.mpk
```

## Issues and contributions
Report issues and ideas in the GitHub issues of this repository. Pull requests are welcome.

## License
Apache License 2.0 — see [LICENSE](LICENSE). © 2026 INNAX.
