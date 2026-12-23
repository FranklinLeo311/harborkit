# Changelog

## 0.5.0

- **Document review:** `<hk-doc-review>` (`harborkit/review`) shows a document beside the values read from it. Boxes on the page and fields are linked both ways; values with a low `confidence`, a `status` other than a match, or a missing `required` value ask for a check, and Enter goes from one to the next. Search, filters, groups, "Use the expected value", undo, zoom, turn, marking an area by hand (with a `read` function for your OCR), and a `finish` event that says who settled each value. Shows images; PDF files with your own copy of pdf.js. Takes the output of `toReviewFields()` from the harbormatch package.
- **JSON viewer:** `<hk-json>` (`harborkit/json`) shows JSON of any size as a tree or text: only the rows in view are drawn, search covers the whole file, and it copies paths and values, filters to matches, sorts names and edits values. Reads JSON Lines, keeps every digit of very long whole numbers, and gives the line and column of a mistake. `parseJson`, `stringifyJson` and `jsonPath` are exported.
- **Very long lists:** lists taller than browsers allow (over 8 million pixels, about 230,000 rows of a select) used to lose their last rows. They now scroll to the end.
- React: `DocReview` and `JsonViewer`.

## 0.4.1

- **Fix - drop-down lists looked complete when they were not:** `<hk-select>`, `<hk-autocomplete>` and `<hk-cascader>` lists were 280-300 px tall with 34 px rows, so 8 options showed with an empty strip below and no sign of more. On Windows the scrollbar stays hidden until hover, so the last options seemed missing. Lists are now 7.5 rows tall (half a row always peeks), and every scrolling list and pop-up (menus, time picker columns) shows a soft shadow at the edge while there is more to scroll. Source exports `CUE` (the scroll-shadow background) and `listHeight(row, rows)`.
- **Chart `fill`:** `<hk-chart fill>` takes the height of its box (for example a panel stretched by a taller neighbour) instead of a fixed `height`, redraws when that box is resized, and is never shorter than `--hk-chart-min-height` (160px).

## 0.4.0

- **Grid actions:** `actions` adds a column of row buttons (pinned to the end by default, `actionsColumn` sets place, title, width and how many are buttons) with the rest in a More menu. Each action can be hidden per row, disabled with a reason shown as its tooltip, `tone: 'danger'`, ask first with `confirm`, and a returned promise shows a spinner until it settles (a failure shows its message). Enter or Space on the actions cell opens every action from the keyboard, and right-click lists them too.
- **Bulk actions:** `bulkActions` replace the toolbar while rows are selected ("3 selected", the buttons, Clear selection), with the same confirm and spinner.
- **Title and toolbar buttons:** `title` and `toolbarActions` (Reload, Add row…, `tone: 'primary'`, `iconOnly`).
- **Filter from the header:** `columnFilters` puts a filter button in every header. It opens up to two conditions joined by And or Or, or a searchable checklist of values with counts and Select all; nothing changes until Apply, and Reset clears it. The button shows when a column is filtered.
- **Filter chips:** active filters and the search show as chips under the toolbar (on with `columnFilters`, or `filterChips`): click one to change it, × removes it, Clear all empties everything.
- **Numbered pager:** page buttons with gaps, "1–25 of 480" and rows per page (`pager: 'simple'` keeps "Page 1 of 20").
- **List values:** column `type: 'tags'` shows the first value and a +N button that lists the rest (`wrap` shows them all); the value checklist and filters match any item, and typing or pasting "a, b" makes a list.
- **Columns panel:** drag to reorder (Alt and an arrow key from the keyboard), pin to the start or end, and a shown/total count.
- **New app elements** in `harborkit/app`: `<hk-notifications>` (bell with unread count, Unread / All / Pinned tabs, type chips, read / pin / remove, Mark all read, popover or drawer, `add()` for live updates), `<hk-session-timeout>` (idle warning with a countdown ring, Stay signed in / Log out, synced across tabs with `channel`), `<hk-user-menu>` (avatar menu with name, email, role, status and actions) and `<hk-keytips>` (hold Alt to see key letters on any `data-keytip` element, Alt+key to use it, Alt+/ lists them).
- Grid icons: edit, trash, eye, copy, refresh, check, mail, link, lock, dots; any other name (such as `tabler:send`) is drawn by `<hk-icon>`.

## 0.3.0

- **Charts:** `<hk-chart>` gains 12 types: `scatter`, `bubble`, `heatmap`, `boxplot`, `histogram`, `waterfall`, `combo` (bars and lines, second axis), `sunburst` (click to zoom), `timeseries` (date axis and a range slider), `radar`, `funnel`, and horizontal bars. One `options` object sets axis titles, number formats, grid, legend place, value labels, line width, points, curves, bar radius and gap, reference lines and notes; `formatTooltip` and `formatValue` take functions; CSS variables and `::part` names reach every piece. `table` adds a "Show table" button with the data.
- **Layouts:** `<hk-layout preset="…">` with 12 presets (sidebar, sidebar-right, top, top-sidebar, rail-sidebar, holy-grail, dashboard, split, docs, boxed, full, mobile) and options for side, widths, header height, gaps, density, sticky header and scrolling regions; new `rail`, `aside` and `bottom` slots. The docs have a layout builder that writes the code.
- **Navigation:** new `<hk-navbar>` (top bar with drop-downs, a "More" menu when space runs out, and a side panel on phones) and `<hk-navrail>` (vertical icon rail with labels, badges and fly-outs). `<hk-nav>` has `header` and `footer` slots for a full-height bar.
- **Colour:** `<hk-color>` is a full picker (colour area, hue, opacity, HEX/RGB/HSL, eyedropper, recent colours, swatches, `inline`). Eight new palettes (Ocean, Indigo, Violet, Rose, Amber, Teal, Slate, Contrast) and `themeFromAccent(colour)`, which builds a readable light and dark theme from one brand colour.
- **Forms:** new `<hk-form-actions sticky>` keeps the buttons at the bottom of the screen, dialog or box while a long form scrolls.
- **Select:** `sortable` lets people drag the chosen tags into order (Alt and an arrow key from the keyboard).
- **Stepper:** steps can have `description`, `icon`, `status` and `disabled`; new `vertical`, `clickable`, `linear`, `variant` (`dots`, `bar`), `status` (`error`, `warn`) and `size`.
- **Back to top:** accent-coloured button with a reading-progress ring; `target` (a box that scrolls), `text`, `variant`, `position`, `shape`, `offset`, `progress`.
- **Skeleton:** stronger shimmer, `effect` (`shimmer`, `wave`, `pulse`, `none`), `variant` shapes (`card`, `list`, `table`), and `loading`, which swaps the shapes for the content inside. With reduced motion every effect becomes a gentle pulse instead of stopping.
- **Animations:** `animate(el, name, { force, duration, easing, iterations, delay })` and `reducedMotion()`. The docs' Play buttons now play even when the device asks for less motion (they only play when pressed).
- Docs: Icon page shows how to install and serve `harboricon`; more examples on many pages; a palette switcher in the header.

## 0.2.0

- **Over 25,000 icons.** Besides the built-in icons, any `icon` name can be `prefix:name` from four free packs that load on demand, a few kilobytes at a time: Tabler (`tabler:`, MIT), Lucide (`lucide:`, ISC), Material Design Icons (`mdi:`, Pictogrammers Free License / Apache-2.0) and Phosphor (`ph:`, MIT, six weights). The files are in the separate npm package `harboricon`, fetched from its jsDelivr copy by default; `setIconBase()` serves them from your own site, `registerIconSet()` bundles a whole pack (`import tabler from 'harboricon/icons/tabler.json'`).
- `<hk-icon>`: `color`, `stroke` (line width), `rotate`, `flip`, `spin`, `background` and `shape` (a tile behind the icon).
- `registerIcons()` also takes any SVG markup on any grid (`{ body, width, height }`); new `iconDef()`, `loadIcon()`, `iconSvg()` (standalone SVG for export), `iconSets()`, `iconPackNames()`.
- New elements `<hk-icon-browser>` (search every icon, virtual rows, keyboard) and `<hk-icon-picker>` (form field), in `harborkit/icons`.
- `<hk-nav>`: group headings stand apart from their pages: accent colour on a tinted band, pages indented on a guide line (`groups="tinted"`, the default; `groups="plain"` for the old look; colours in `--hk-nav-group`, `--hk-nav-group-bg`, `--hk-nav-child`, `--hk-nav-guide`).
- New elements in `harborkit/extra`: `<hk-chart>` (line, area, bar, stacked, pie, donut, sparkline; legend, tooltips, keyboard, data table for screen readers), `<hk-sortable>` (drag or keyboard to reorder), `<hk-kanban>` (board with column limits), `<hk-signature>` (signature pad field), `<hk-editor>` (rich text with sanitised HTML) and `<hk-cropper>` (crop, zoom, rotate pictures).
- Docs: the Icons page has a full icon browser, an inspector (colour, size, line width, turn, mirror, tile, copy code, SVG and PNG download) and the **Icon Studio** for drawing your own icons or changing any icon, saved in the browser and usable in every component.

## 0.1.2

- More npm search keywords (the 0.1.1 list was cut short).

## 0.1.1

- Documentation site is live at https://harborkit.vercel.app, with its own page for each component and guide (titles, descriptions, sitemap and share pictures for search engines and links).
- The npm page links to the documentation, the GitHub repository and the issue tracker; more search keywords.
- The docs header shows the version from `package.json`.

## 0.1.0

First version.

- 80 web components with React wrappers, and the data grid as a React component and as `<hk-grid>`.
- New in this version before release: nav, anchor, back-top, watermark, code, calendar, carousel, image, descriptions, list, result, time, transfer, form, popconfirm and tour.
- Documentation site (`npm run site`): live examples, code for four stacks, API tables generated from the source, playground, theming and translation pages.
- `<hk-code>` takes the code's language as `language` (not `lang`, which is HTML's own attribute for human languages).
- `<hk-number>` reads its `value` attribute as a number, so forms give numbers.
- `<hk-card>` puts all `footer` children in one right-aligned row.
- The calendar marks the chosen day on its grid cell, as screen readers expect.
- Customizing: every element takes `theme`, `styles` and `animation`; `customize(tag | '*', { defaults, theme, css, animation, setup })` changes a kind of element live and can be undone with `null`; `define()`, `Hk`, `Field` are exported for extending classes.
- Animations: 11 named animations (`ANIMATIONS`, `animate()`, `play()`); overlays play theirs when they open; `toast()` takes `animation` and `place`.
- More options: number `format` (currency, percent), `currency`, `currencies` picker, `decimals`, `locale`, `prefix`, `suffix`, `nogrouping`, `nocontrols`; input `prefix`, `suffix`, `icon`, `counter`, `transform`; button `shape`; badge `count`, `max`, `solid`, `size`, `color`; tag `tone`, `icon`, `color`; avatar `shape`, `color`, `status`; alert `banner`, `icon`, `noicon`; card `hoverable`; divider `dashed`, `align`; progress `steps`, `striped`, `size`, `format`; spinner `type`; skeleton `avatar`, `still`; stat number formats and `countup`; rating `icon`, `color`; slider `marks`; date `format`.
- `<hk-form columns>` up to 12 means a number of columns (larger numbers are still a minimum width in px).
- `harborkit/native`: `nativeTheme()` for React Native.
- Fixes: `<hk-stack align>` no longer centres the text inside it (HTML's old `align` attribute); `<hk-segmented>` with many options scrolls inside its own width instead of widening the page.
- New elements: autocomplete, cascader, tree-select, mentions, checkbox-group, qrcode (own encoder, no dependency), text (typography with line limit, More/Less, copy), countdown, ribbon, masonry, layout (app frame with folding side menu and slide-in panel), affix, float-button (with speed dial), bottom-nav, command (palette with hotkey, virtual rows) and loading (overlay). All in `harborkit/more`.
- `<hk-nav>`: `collapsible` groups that fold with an animation, `counts`, `persist` (remembered in localStorage), `foldAll()`, and in icons-only mode a group becomes one button whose pages fly out beside it.
- `<hk-dialog>`/`<hk-drawer>` `modeless`: the page stays usable beside it. `<hk-popover trigger="hover|focus" delay>`.
- Motion: tabs have a sliding underline and panels fade in; details open smoothly; checkboxes and radios pop; the switch thumb springs; buttons press and ripple (`noripple` to turn off); field errors slide in. All of it follows `--hk-duration` and reduced motion.
- Docs: Customize panel and live code on every example, Customizing, Animations and Mobile apps pages, measured comparison with MUI and Ant Design on the home page. The Customize panel opens as a drawer on the left beside the example; the sidebar has a filter, fold or open all, an icon rail and counts; pages and content animate in as you scroll.
