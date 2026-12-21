# Changelog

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
