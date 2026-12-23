# HarborKit: free UI component library for React, Vue, Angular and HTML

[![npm](https://img.shields.io/npm/v/harborkit.svg)](https://www.npmjs.com/package/harborkit)
[![licence: MIT](https://img.shields.io/badge/licence-MIT-1d6b57.svg)](LICENSE)
[![docs](https://img.shields.io/badge/docs-harborkit.vercel.app-1d6b57.svg)](https://harborkit.vercel.app)

**[Documentation and live examples](https://harborkit.vercel.app)** · [All components](https://harborkit.vercel.app/components) · [Playground](https://harborkit.vercel.app/playground) · [GitHub](https://github.com/FranklinLeo311/harborkit) · [npm](https://www.npmjs.com/package/harborkit)

Free, MIT-licensed UI components: 97 elements, over 25,000 icons (from the `harboricon` package) and a full data grid. No paid tier and no dependencies to install. Written from scratch, with its own API and design.

They are standard web components, so they work in React, Vue, Angular, Svelte and plain HTML, including pages made by Python, Java, PHP, .NET, Go, Ruby or Rust.

## Start

**Any page, no build step**

```html
<script src="https://unpkg.com/harborkit/dist/harborkit.js"></script>   <!-- or dist/harborkit.js from the package -->

<hk-input name="email" type="email" label="Email" required></hk-input>
<hk-select name="roast" label="Roast"><option>Light</option><option>Dark</option></hk-select>
<hk-button type="submit">Save</hk-button>
```

Fields take part in a normal `<form>`, including `required`, reset and posting to your server.

**React 18 or 19** (`npm install harborkit`)

```tsx
import { Button, Select, toast } from 'harborkit/react';
<Select label="Roast" options={['Light', 'Dark']} value={roast} onChange={setRoast} />
<Button onClick={() => toast('Saved', { tone: 'good' })}>Save</Button>
```

**Vue**: set `compilerOptions.isCustomElement = tag => tag.startsWith('hk-')`, then `import 'harborkit'`.

```html
<hk-select label="Roast" :options="roasts" :value="roast" @change="roast = $event.detail"></hk-select>
```

**Angular**: add `CUSTOM_ELEMENTS_SCHEMA`, then `import 'harborkit'`.

```html
<hk-select label="Roast" [options]="roasts" [value]="roast" (change)="roast = $any($event).detail"></hk-select>
```

Events carry the new value in `event.detail`. Lists such as `options` and `items` can be a property or a JSON attribute.

## Components

| Import | Elements |
|---|---|
| `harborkit/display` | button, button-group, copy, icon, alert, badge, tag, avatar, card, divider, progress, spinner, skeleton, stat, empty, kbd, timeline, stack, columns |
| `harborkit/inputs` | input, textarea, number, pin, upload, color |
| `harborkit/choices` | checkbox, checkbox-group, switch, radio-group, segmented, rating, slider |
| `harborkit/select` | select: dropdown, multi-select, search, create your own, server search |
| `harborkit/date` | date: single day or range, limits, blocked days, presets, any locale |
| `harborkit/overlays` | dialog, drawer (also `modeless`), popover (click, hover or focus), tooltip, menu, plus `toast()` and `confirm()` |
| `harborkit/navigation` | tabs, tab, accordion, details, breadcrumbs, pagination, stepper, tree, split |
| `harborkit/layout` | nav (side menu with folding groups, counts and an icon rail), anchor (table of contents), back-top, watermark |
| `harborkit/code` | code: highlighted code with copy, line numbers and wrapping |
| `harborkit/data` | calendar, carousel, image (preview with zoom), descriptions, list (virtual), result |
| `harborkit/pickers` | time, transfer |
| `harborkit/form` | form: layout, checks, typed values, `finish` / `fail` |
| `harborkit/guide` | popconfirm, tour |
| `harborkit/more` | autocomplete, cascader, tree-select, mentions, qrcode, text (typography), countdown, ribbon, masonry, layout (app frame), affix, float-button, bottom-nav, command (palette), loading (overlay) |
| `harborkit/json` | json: a viewer for JSON of any size with search, paths and editing |
| `harborkit/review` | doc-review: check values read from a document beside its pages |
| `harborkit/appearance` | appearance: a ready settings screen for the theme |
| `harborkit/grid` | grid |

Every tag starts with `hk-`. `import 'harborkit'` loads all of them except the grid. Import one group to load less.

## Size

| What you load | gzip |
|---|---|
| Select, or date, with everything it needs | 17 kB |
| All 97 elements (charts and colour picker included) | 154 kB as a script tag, 177 kB as modules |
| Theme for React Native (`harborkit/native`) | 1.5 kB |
| Data grid for React | 39 kB |
| Data grid for any page | 51 kB |

Long lists draw only the rows in view: a select with 100,000 options or a tree with 50,000 items keeps fewer than 25 rows in the page.

Compared with MUI and Ant Design on the same screen (an order form and 1,000 order lines; Chromium, median of 7 runs, 2026-12-18; run it with `node bench/compare/kit/run.mjs`, results in `site/bench.json`):

| | HarborKit, HTML | HarborKit + React | MUI 9.6 | Ant Design 6.7 |
|---|---|---|---|---|
| JS + CSS, gzip | 26 kB | 115 kB | 134 kB | 260 kB |
| Time to show | 1.03 s | 0.99 s | 2.07 s | 1.68 s |
| JS heap | 7 MB | 27 MB | 147 MB | 136 MB |
| DOM elements, shadow roots counted | 73,116 | 73,116 | 30,060 | 28,142 |

The last row counts against HarborKit: each field keeps its clear and icon buttons ready in its shadow root.

## Make it yours

```js
import { setTheme, setLabels, registerIcons } from 'harborkit';
setTheme({ accent: '#27407a', radius: 6, controlHeight: 40, mode: 'auto' });      // the whole page
setTheme({ accent: '#a8482a' }, document.querySelector('#sidebar'));                // one part of it
setLabels({ 'No matches': 'Aucun résultat', 'Choose': 'Choisir' });                // before the page draws
registerIcons({ leaf: 'M3 13C3 6 8 3 13 3c0 6-3 10-10 10' });                       // 16 by 16 path data
// Over 25,000 more icons by name, fetched on first use: <hk-icon name="tabler:rocket" color="#c2410c">
```

Every element also takes `theme` (its own theme), `styles` (CSS inside it) and `animation`. `customize()` changes one kind of element everywhere, live, and `setup` adds behaviour. Classes can be extended and registered under a new tag with `define()`.

```js
import { customize, animate, HkButton, define } from 'harborkit';
customize('hk-button', { defaults: { variant: 'soft' }, theme: { controlRadius: 18 }, css: ':host{font-weight:600}', animation: 'pop', setup: el => el.addEventListener('click', track) });
customize('*', { animation: 'fade' });                     // every component
animate(document.querySelector('#email'), 'shake');      // any element: fade, slide-*, zoom, pop, flip, bounce, shake, pulse
class SaveButton extends HkButton {}; define('save-button', SaveButton);
```

```html
<hk-number format="currency" currency="EUR" locale="de-DE" currencies='["EUR","USD","GBP"]' decimals="2" value="1234.5"></hk-number>
<hk-button theme='{"accent":"#7a3cff"}' styles="[part=button]{text-transform:uppercase}" animation="bounce">Own look</hk-button>
```

Give only what you change. `THEME_SPEC` lists every setting, and `THEME_PRESETS` has five looks. In plain CSS, set the same values as variables, such as `--hk-accent`. `::part(button)`, `::part(box)` and `::part(popup)` reach inside for anything else. `<hk-appearance>` lets your users choose, and its `change` event gives you the theme to save.

<details><summary>All labels you can translate</summary>

`AM or PM`, `Add “{0}”`, `Are you sure?`, `Available`, `Back`, `Breadcrumb`, `Calendar`, `Cancel`, `Choose`, `Choose a file`, `Choose a time`, `Choose {0} or earlier`, `Choose {0} or later`, `Chosen`, `Clear`, `Close`, `Code`, `Confirm`, `Copied`, `Copy code`, `Could not copy`, `Decrease`, `Dismiss`, `Enter a number`, `Enter a start and an end date`, `Enter a valid address`, `Enter a valid date`, `Enter a valid email address`, `Enter a valid time`, `Enter all {0} digits`, `Enter {0} or less`, `Enter {0} or more`, `Finish`, `Hard to read: {0}`, `Highest`, `Hours`, `Image`, `Increase`, `List`, `Loading`, `Minutes`, `Move to {0}`, `Next`, `Next image`, `Next month`, `Next page`, `Next slide`, `No matches`, `Not added, wrong type or too large: {0}`, `Nothing here yet`, `Notifications`, `Now`, `OK`, `On this page`, `Open calendar`, `Options`, `Page {0}`, `Pages`, `Pick a colour`, `Please fix {0} problems`, `Presets`, `Preview`, `Preview {0}`, `Previous image`, `Previous month`, `Previous page`, `Previous slide`, `Progress`, `Remove {0}`, `Resize panes`, `Search`, `Seconds`, `Select all`, `Select none`, `Show password`, `Slide {0}`, `Start to end`, `That day is not available`, `That file is not a theme`, `This does not match the expected format`, `This field is required`, `Today`, `Use a colour such as #1d6b57`, `YYYY-MM-DD`, `or drop it here`, `to`, `{0} items`, `{0} more`, `{0} of `

</details>

## Documentation site

`npm run site` opens the docs on http://localhost:5193: a page for every component with live examples (each with a **Customize** panel for properties, style and animation; the code tabs follow every change and every value chosen in the demo), code for HTML, React, Vue and Angular, the API read from the source, keyboard tables, search (Ctrl+K), a playground with share links, theming, translations, icons, dark mode and right to left. `npm run build:site` writes a static copy to `site-dist/` that any web server can host.

Checks for the docs: `npm run check:site` (every example against the API), `node scripts/check-snippets.mjs` (with the site running: type-checks all React code, compiles all Vue code, parses all Angular templates) and `tests/e2e/site.spec.ts` (every page in Chromium, Firefox and WebKit, with axe; every page at 390, 768 and 1440 px for sideways scrolling and overlapping controls).

## Mobile apps

In Capacitor, Ionic, Cordova, Tauri Mobile or any app with a web view, the components work as they do in a mobile browser. React Native draws native views, so web components cannot run there; `nativeTheme(theme, scheme)` from `harborkit/native` turns the same theme into React Native style values (colours for the mode, sizes, shadow and elevation). A native React Native component set is not part of this version and has not been tested on Android or iOS devices.

## Browsers

Chrome and Edge 123, Firefox 125, Safari 17.5, or newer. Native desktop and mobile apps that do not show web pages are not covered.

## Data grid

```tsx
import { DataGrid, type Column } from 'harborkit/grid/react';
import 'harborkit/styles.css';

const columns: Column[] = [{ key: 'name', title: 'Name', editable: true }, { key: 'qty', title: 'Quantity', type: 'number' }];
export const App = () => <DataGrid rows={rows} columns={columns} height={600} checkboxes groupBar headerFilters />;
```

Without React, import `harborkit/grid` and set `element.options` to the same props on a `<hk-grid>`. Its events are `rowschange`, `statechange` and `selectionchange`.

Rows need a unique `id`, or pass `getRowId`. Keep `rows`, `columns`, `tree` and `source` stable, because a new reference means new data.

| Area | Included |
|---|---|
| Columns | pin, resize, fit, reorder, hide, flex, header groups, spans, merged rows |
| Rows | virtual scrolling past a million rows, pin, reorder, details, auto height, numbered paging, cards |
| Actions | row action buttons with a More menu, confirm, disabled reasons and busy spinners; bulk actions for selected rows; title and toolbar buttons |
| Find data | multi-column sort, header filter row, a filter button per header (two conditions or a value checklist, applied with Apply), active-filter chips, nested and/or rules, search, find with highlight |
| Structure | grouping, summaries, pivot, tree data, lazy children |
| Editing | cell or row editing, validation, undo/redo, rollback when a save fails |
| Spreadsheet | ranges, copy/paste, drag-fill series, range totals, quick chart |
| Data source | on-demand server rows, endless lists, live updates |
| Output | Excel, CSV, JSON, Markdown, print |
| Display | data bars, colour scales, cell rules, sparklines, change flashes, list (`tags`) cells with +N |
| App fit | themes and an Appearance editor, dark mode, right-to-left, labels, saved views, keyboard use |

Not included yet: formulas, Excel import, standalone charts.

### Common tasks

```tsx
// Server rows
const source = { blockSize: 100, getRows: async ({ start, end, sort, filter, signal }) => ({ rows, total }) };
<DataGrid columns={columns} source={source} />

// Tree data
<DataGrid rows={rows} columns={columns} tree={{ getParentId: r => r.parentId, label: r => r.name }} />

// Save edits. A rejected promise puts the old value back.
<DataGrid rows={rows} columns={columns} onCommit={changes => api.save(changes)} />

// Row actions, bulk actions and toolbar buttons
<DataGrid rows={rows} columns={columns} checkboxes title="Orders"
  toolbarActions={[{ label: 'Add order', icon: 'plus', tone: 'primary', run: () => add() }]}
  actions={[
    { label: 'Edit', icon: 'edit', disabled: r => r.locked && 'Locked orders cannot change', run: r => edit(r) },
    { label: 'Delete', icon: 'trash', tone: 'danger', placement: 'menu', confirm: r => `Delete ${r.order}?`, run: r => api.remove(r.id) },
  ]}
  bulkActions={[{ label: 'Delete', icon: 'trash', tone: 'danger', confirm: l => `Delete ${l.length} orders?`, run: (l, { clearSelection }) => api.removeMany(l).then(clearSelection) }]} />

// A filter button in every header, with chips for the active filters
<DataGrid rows={rows} columns={columns} columnFilters initialState={{ pageSize: 25 }} />

// Start grouped with totals
<DataGrid rows={rows} columns={columns} initialState={{ groupBy: ['team'], summaries: { qty: 'sum' } }} />

// Theme: give only what you change. <ThemeEditor value onChange /> edits the same object.
<DataGrid rows={rows} columns={columns} theme={{ accent: '#27407a', mode: 'auto' }} />
```

`apiRef` gives the `GridStore`: `set`, `exportState`, `importState`, `transact`, `setCells`, `undo`, `selectedRows`, `refresh` and more. `harborkit/grid/core` is the same engine without React.

## Keyboard

Arrows move; Shift extends; Ctrl jumps to the edge. Enter or F2 edits, Space selects a row, Ctrl+F finds, Ctrl+Z / Ctrl+Y undo and redo. Arrow up from the first row reaches the header, where Enter sorts and Alt+Down opens the menu.

## Develop

`npm run dev`, `npm test`, `npm run test:e2e`, `npm run build`, `npm run bench`. `bench/compare` times this grid against MUI X Data Grid Community (MIT) on the same 100,000 rows.

## Maintainers

How the package, the repository and the documentation site are published, step by step: [docs/NPM_PUBLISHING_GUIDE.md](docs/NPM_PUBLISHING_GUIDE.md).
