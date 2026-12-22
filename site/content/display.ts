import { ex, page } from './kit';

const GRID_ROWS = `const origins = ['Kenya', 'Brazil', 'Peru', 'Ethiopia'], stages = ['Green', 'Roasting', 'Packed', 'Shipped'];
const rows = Array.from({ length: 5000 }, (_, i) => ({ id: i + 1, lot: 'Lot ' + (i + 1), origin: origins[i % 4], stage: stages[(i * 7) % 4], kilos: (i * 37) % 900, due: '2027-01-' + String(1 + (i % 28)).padStart(2, '0') }));`;

const ACTION_ROWS = `const names = ['Ada Okafor', 'Bo Lindqvist', 'Cy Moreau', 'Dara Singh', 'Eli Brandt', 'Fen Zhou'], states = ['Open', 'Roasting', 'Packed', 'Shipped'], beans = ['Kenya', 'Brazil', 'Peru', 'Ethiopia', 'Colombia'];
let next = 1;
const rows = Array.from({ length: 64 }, (_, i) => ({ id: next++, order: 'ORD-' + (1001 + i), customer: names[i % 6], status: states[(i * 5) % 4], total: 40 + ((i * 53) % 460), beans: beans.slice(i % 5, (i % 5) + 1 + (i % 3)), organic: i % 3 === 0 }));`;
const ORDER_COLS = `[
  { key: 'order', title: 'Order', width: 120 },
  { key: 'customer', title: 'Customer', width: 150 },
  { key: 'status', title: 'Status', type: 'select', options: states, tones: { Open: 'info', Roasting: 'warn', Packed: 'neutral', Shipped: 'good' }, width: 140 },
  { key: 'total', title: 'Total', type: 'number', format: v => '$' + v.toFixed(2), width: 120 },
  { key: 'beans', title: 'Beans', type: 'tags', width: 170 },
]`;

export const DISPLAY = [
  page('avatar', 'Data display', 'Avatar', ['hk-avatar'], 'user', 'A person or company shown as a picture, or as initials when there is no picture.', ['Use it next to names in lists, comments and headers.'], [
    ex('Initials and pictures', 'Initials come from `name`; `src` shows a picture and falls back to initials if it fails.', `
      <hk-avatar name="Ada Okafor"></hk-avatar>
      <hk-avatar name="Bo Lindqvist" src="./photos/face2.svg"></hk-avatar>
      <hk-avatar name="Cy Moreau" src="./missing.png"></hk-avatar>
      <hk-avatar name="Dara Singh" size="48" src="./photos/face1.svg"></hk-avatar>
      <hk-avatar name="Harbour Roasters" size="28"></hk-avatar>`),
    ex('Shape, colour and status', '`shape` is `circle`, `rounded` or `square`; `color` sets the background of initials; `status` adds a dot (`online`, `away`, `busy`, `offline`) that screen readers hear.', `
      <hk-avatar name="Ada Okafor" status="online"></hk-avatar>
      <hk-avatar name="Bo Lindqvist" shape="rounded" color="#2a62b0" status="away"></hk-avatar>
      <hk-avatar name="Harbour Roasters" shape="square" color="#8a5200" size="44" status="busy"></hk-avatar>
      <hk-avatar name="Cy Moreau" status="offline" size="44"></hk-avatar>`),
  ]),

  page('badge', 'Data display', 'Badge', ['hk-badge'], 'info', 'A small label for a status or a count.', ['Use badges for states such as Draft or Shipped. Colour alone is not enough: always say the state in words.'], [
    ex('Tones', '`tone` is `neutral`, `accent`, `info`, `good`, `warn` or `bad`; `dot` adds a coloured dot.', `
      <hk-badge>Draft</hk-badge>
      <hk-badge tone="info" dot>Packed</hk-badge>
      <hk-badge tone="good" dot>Shipped</hk-badge>
      <hk-badge tone="warn" dot>Roasting</hk-badge>
      <hk-badge tone="bad" dot>Late</hk-badge>
      <hk-badge tone="accent">New</hk-badge>`),
    ex('Counts', '`count` shows a number; above `max` (99) it shows 99+. `solid` fills it, `size` is `sm`, `md` or `lg`, and `color` takes any colour.', `
      <hk-badge count="3" tone="accent" solid></hk-badge>
      <hk-badge count="42" tone="bad" solid></hk-badge>
      <hk-badge count="250" tone="bad" solid></hk-badge>
      <hk-badge count="1200" max="999" tone="info"></hk-badge>
      <hk-badge size="lg" color="#7a3cff" solid>Beta</hk-badge>
      <hk-badge size="sm" tone="good">ok</hk-badge>`),
  ]),

  page('tag', 'Data display', 'Tag', ['hk-tag'], 'filter', 'A short keyword, optionally removable.', ['Use tags for labels and for chosen filters people can remove.'], [
    ex('Basic and removable', '`removable` adds a close button; `remove` fires before it goes and can be cancelled.', `
      <hk-tag>Organic</hk-tag>
      <hk-tag removable>Washed</hk-tag>
      <hk-tag removable>Natural</hk-tag>
      <hk-tag removable>Under $20</hk-tag>`),
    ex('Tones, icons and colours', '`tone` uses the theme colours, `color` any colour, and `icon` any icon name.', `
      <hk-tag tone="good" icon="check">Organic</hk-tag>
      <hk-tag tone="info" icon="globe">Kenya</hk-tag>
      <hk-tag tone="warn" icon="clock">Ships late</hk-tag>
      <hk-tag tone="bad">Sold out</hk-tag>
      <hk-tag color="#7a3cff" icon="star">Staff pick</hk-tag>`),
  ]),

  page('calendar', 'Data display', 'Calendar', ['hk-calendar'], 'calendar', 'A month view with events on each day.', ['Use it for schedules, bookings and anything people plan by the month. For picking a date in a form, use the date field.'], [
    ex('Events', '`events` is a list of `{ date, title, tone }`. `change` fires with the chosen day and `navigate` with the month.', `
      <hk-calendar id="cal" value="2026-12-18" events='[{"date":"2026-12-02","title":"Roaster service","tone":"warn"},{"date":"2026-12-08","title":"Kenya delivery"},{"date":"2026-12-14","title":"Cupping"},{"date":"2026-12-14","title":"Team lunch","tone":"good"},{"date":"2026-12-18","title":"Market stall","tone":"good"},{"date":"2026-12-18","title":"Invoice run"},{"date":"2026-12-18","title":"Packaging order"},{"date":"2026-12-18","title":"Call Brazil farm","tone":"info"},{"date":"2026-12-24","title":"Closed","tone":"bad"}]'></hk-calendar>`, { wide: true }),
    ex('Compact', '`compact` fits a sidebar; days with events get a dot.', `<hk-calendar compact value="2026-12-18" style="max-width:320px" events='[{"date":"2026-12-08","title":"Delivery"},{"date":"2026-12-14","title":"Cupping"},{"date":"2026-12-24","title":"Closed"}]'></hk-calendar>`),
  ], { keys: [['Arrow keys', 'Move by day and week'], ['Page Up and Page Down', 'Previous and next month'], ['Home and End', 'Start and end of the week'], ['Enter or Space', 'Choose the day']] }),

  page('carousel', 'Data display', 'Carousel', ['hk-carousel'], 'image', 'Slides that swipe on touch screens and move with arrows and dots.', ['Use it for a few pictures or promotions. Important content should not hide on a later slide.'], [
    ex('Basic', 'Every child is one slide. The dots show where you are.', `
      <hk-carousel arrows style="border-radius:12px;overflow:hidden">
        <img src="./photos/1.svg" alt="Green hills" style="aspect-ratio:16/7;object-fit:cover">
        <img src="./photos/2.svg" alt="Harbour" style="aspect-ratio:16/7;object-fit:cover">
        <img src="./photos/3.svg" alt="Desert" style="aspect-ratio:16/7;object-fit:cover">
      </hk-carousel>`, { wide: true }),
    ex('Plays by itself', '`autoplay` in milliseconds and `loop`. It pauses on hover and focus, and stays still for people who ask for less motion.', `
      <hk-carousel autoplay="3000" loop style="border-radius:12px;overflow:hidden">
        <div style="padding:48px 32px;background:#d8efe5;color:#0f3d31"><b style="font-size:1.4em">Free delivery</b><p>On orders over $40 this month.</p></div>
        <div style="padding:48px 32px;background:#dfe6f7;color:#1c2c56"><b style="font-size:1.4em">New: Rwanda Huye</b><p>Red apple, honey, black tea.</p></div>
        <div style="padding:48px 32px;background:#f6e0d6;color:#5c2410"><b style="font-size:1.4em">Workshop on Saturday</b><p>Brewing at home, 10 to 12.</p></div>
      </hk-carousel>`),
  ], { keys: [['Left and Right arrows (when focused)', 'Previous and next slide']] }),

  page('descriptions', 'Data display', 'Descriptions', ['hk-descriptions'], 'menu', 'Read-only details as label and value pairs, in columns that fold to one on narrow screens.', ['Use it for the details of one record, such as an order or a profile.'], [
    ex('Basic', '`items` and `columns`.', `<hk-descriptions heading="Order 1042" columns="3" items='[{"label":"Customer","value":"Ada Okafor"},{"label":"Phone","value":"+44 20 7946 0958"},{"label":"Status","value":"Packed"},{"label":"Placed","value":"17 Dec 2026"},{"label":"Total","value":"$184.20"},{"label":"Address","value":"14 Mill Lane, Bristol BS1 4QA"}]'></hk-descriptions>`, { wide: true }),
    ex('Bordered with wide items', '`bordered` draws a table; `span` lets an item take more columns.', `<hk-descriptions bordered columns="2" items='[{"label":"Lot","value":"Kenya AA 114"},{"label":"Roast","value":"Medium"},{"label":"Weight","value":"72 kg"},{"label":"Organic","value":"Yes"},{"label":"Notes","value":"Blackcurrant, tomato and brown sugar. Best rested for a week.","span":2}]'></hk-descriptions>`, { wide: true }),
  ]),

  page('accordion', 'Data display', 'Accordion', ['hk-accordion', 'hk-details'], 'down', 'Sections that open and close. Each `hk-details` works on its own; `hk-accordion` groups them.', ['Use it for questions and answers, or settings people rarely change.'], [
    ex('One open at a time', '`single` closes the others when one opens.', `
      <hk-accordion single>
        <hk-details summary="When do you roast?" open>Every weekday at 7 in the morning.</hk-details>
        <hk-details summary="Do you ship abroad?">Yes, to 30 countries.</hk-details>
        <hk-details summary="Can I return an opened bag?">Within 14 days if you did not like it.</hk-details>
      </hk-accordion>`),
    ex('Independent', 'Without `single` any number can be open.', `
      <hk-details summary="Delivery">Most orders arrive in two days.</hk-details>
      <hk-details summary="Payment">Cards, bank transfer and invoices for businesses.</hk-details>`),
  ], { keys: [['Enter or Space', 'Open or close a section']] }),

  page('empty', 'Data display', 'Empty', ['hk-empty'], 'folder', 'Fills the space where there is no data yet, and says what to do next.', ['Use it for empty lists and searches with no results.'], [
    ex('With an action', 'The `actions` slot holds the next step.', `
      <hk-empty heading="No orders yet" icon="cart">
        When customers buy something, their orders show up here.
        <hk-button slot="actions" icon="plus">Add an order by hand</hk-button>
      </hk-empty>`),
  ]),

  page('image', 'Data display', 'Image', ['hk-image'], 'image', 'A picture that opens full size, with zoom, rotate and drag. A missing picture shows a fallback.', ['Use it for product photos, documents and anything people need to see up close.'], [
    ex('Preview', 'Click the picture. Scroll to zoom, drag to move, and use the toolbar to rotate.', `<hk-image src="./photos/1.svg" alt="Green hills at sunrise" width="240" height="150"></hk-image>`),
    ex('Gallery', 'Images with the same `group` page through together in the preview.', `
      <hk-stack row wrap gap="8">
        <hk-image group="trip" src="./photos/2.svg" alt="Harbour" width="150" height="100"></hk-image>
        <hk-image group="trip" src="./photos/3.svg" alt="Desert" width="150" height="100"></hk-image>
        <hk-image group="trip" src="./photos/4.svg" alt="Dusk" width="150" height="100"></hk-image>
        <hk-image group="trip" src="./photos/5.svg" alt="Lake" width="150" height="100"></hk-image>
      </hk-stack>`),
    ex('Fallback', 'A broken picture shows `fallback` if given, otherwise its description.', `
      <hk-image src="./missing.jpg" alt="Lot 114 label" width="160" height="110"></hk-image>
      <hk-image src="./missing.jpg" fallback="./photos/5.svg" alt="Lake" width="160" height="110"></hk-image>`),
  ], { keys: [['+ and -', 'Zoom in and out'], ['R', 'Rotate'], ['0', 'Reset'], ['Left and Right arrows', 'Previous and next in the group'], ['Escape', 'Close']] }),

  page('list', 'Data display', 'List', ['hk-list'], 'menu', 'Rows of content. With `height` set only rows in view are drawn, so lists of any length stay fast.', ['Use it for people, messages, files and search results.'], [
    ex('Basic', 'Items with `title`, `text`, `avatar` and `extra`.', `<hk-list bordered heading="Team" items='[{"title":"Ada Okafor","text":"Head roaster","avatar":"Ada Okafor","extra":"On shift"},{"title":"Bo Lindqvist","text":"Green buyer","avatar":"Bo Lindqvist","extra":"Away"},{"title":"Cy Moreau","text":"Packing","avatar":"Cy Moreau","extra":"On shift"}]'></hk-list>`),
    ex('10,000 rows, loading more', 'Scroll to the bottom: `end` fires and more rows are added. Rows are buttons with `selectable`.', `
      <hk-list id="ls" bordered selectable height="300" item-height="60" heading="Messages"></hk-list>`, {
      js: `
        const list = root.querySelector('#ls');
        const more = n => Array.from({ length: 5000 }, (_, i) => ({ title: 'Message ' + (n + i + 1), text: 'About order ' + (1000 + n + i), avatar: ['Ada Okafor', 'Bo Lindqvist', 'Cy Moreau'][(n + i) % 3], extra: (1 + ((n + i) % 59)) + ' min' }));
        list.items = more(0);
        list.addEventListener('end', e => { list.loading = true; setTimeout(() => { list.items = [...list.items, ...more(e.detail)]; list.loading = false; }, 500); });
        list.addEventListener('select', e => ui.toast('Open ' + e.detail.item.title));`,
      react: `
        import { useState } from 'react';
        import { List, toast } from 'harborkit/react';

        const more = (n: number) => Array.from({ length: 5000 }, (_, i) => ({ title: 'Message ' + (n + i + 1), text: 'About order ' + (1000 + n + i), avatar: ['Ada Okafor', 'Bo Lindqvist', 'Cy Moreau'][(n + i) % 3], extra: (1 + ((n + i) % 59)) + ' min' }));

        export default function Example() {
          const [items, setItems] = useState(more(0)), [loading, setLoading] = useState(false);
          const end = (count: number) => { setLoading(true); setTimeout(() => { setItems(list => [...list, ...more(count)]); setLoading(false); }, 500); };
          return <List bordered selectable height={300} itemHeight={60} heading="Messages" items={items} loading={loading} onEnd={end} onSelect={(e: any) => toast('Open ' + e.item.title)} />;
        }` }),
  ]),

  page('stat', 'Data display', 'Statistic', ['hk-stat'], 'chart', 'One important number with its label and change.', ['Use it at the top of dashboards.'], [
    ex('Numbers with change', '`change` is a percentage; drops show in red.', `
      <hk-columns min="180">
        <hk-card><hk-stat label="Roasted this week" value="1,284 kg" change="8.2" note="from last week"></hk-stat></hk-card>
        <hk-card><hk-stat label="Returns" value="14" change="-3" note="from last week"></hk-stat></hk-card>
        <hk-card><hk-stat label="Open orders" value="38"></hk-stat></hk-card>
      </hk-columns>`, { wide: true }),
    ex('Money, percent and compact numbers', 'Give `value` as a plain number and set `format` (`decimal`, `currency`, `percent` or `compact`), `currency`, `decimals` and `locale`. `countup` counts up from zero when it appears; `icon` adds an icon.', `
      <hk-columns min="180">
        <hk-card><hk-stat label="Revenue" value="48210.5" format="currency" currency="USD" icon="cart" countup change="12.4"></hk-stat></hk-card>
        <hk-card><hk-stat label="Umsatz" value="48210.5" format="currency" currency="EUR" locale="de-DE" decimals="0"></hk-stat></hk-card>
        <hk-card><hk-stat label="Conversion" value="3.42" format="percent" decimals="1" change="-0.4"></hk-stat></hk-card>
        <hk-card><hk-stat label="Page views" value="1284000" format="compact" suffix=" views"></hk-stat></hk-card>
      </hk-columns>`, { wide: true }),
  ]),

  page('timeline', 'Data display', 'Timeline', ['hk-timeline'], 'clock', 'Events in order, newest first.', ['Use it for the history of an order, a ticket or a document.'], [
    ex('Order history', 'Each item has `title`, `text`, `time` and an optional `tone`.', `<hk-timeline items='[{"title":"Shipped","time":"18 Dec, 09:10","tone":"good"},{"title":"Packed","text":"6 bags, 72 kg","time":"17 Dec, 16:40"},{"title":"Roasted","time":"17 Dec, 08:00"},{"title":"Order placed","time":"16 Dec, 21:13","tone":"neutral"}]'></hk-timeline>`),
  ]),

  page('tree', 'Data display', 'Tree', ['hk-tree'], 'folder', 'Nested items that open and close, with optional checkboxes and children that load when opened. Only rows in view are drawn.', ['Use it for folders, categories and organisation charts.'], [
    ex('Basic', '`value` is the chosen id.', `<hk-tree label="Folders" items='[{"id":"docs","label":"Documents","icon":"folder","children":[{"id":"inv","label":"Invoices","icon":"folder","children":[{"id":"i1","label":"December.pdf","icon":"file"}]},{"id":"c1","label":"Contract.pdf","icon":"file"}]},{"id":"pics","label":"Pictures","icon":"folder","children":[{"id":"p1","label":"Lot 114.jpg","icon":"image"}]}]'></hk-tree>`),
    ex('Checkboxes over 50,000 items', 'With `checkable` the value is a list of ticked ids; parents show partly ticked.', `<hk-tree id="tree-big" checkable label="Warehouse" height="260"></hk-tree>`, {
      js: `root.querySelector('#tree-big').items = Array.from({ length: 50 }, (_, a) => ({ id: 'a' + a, label: 'Aisle ' + (a + 1), icon: 'folder', children: Array.from({ length: 1000 }, (_, b) => ({ id: 'a' + a + 'b' + b, label: 'Shelf ' + (b + 1) })) }));`,
      react: `
        import { Tree } from 'harborkit/react';

        const aisles = Array.from({ length: 50 }, (_, a) => ({ id: 'a' + a, label: 'Aisle ' + (a + 1), icon: 'folder', children: Array.from({ length: 1000 }, (_, b) => ({ id: 'a' + a + 'b' + b, label: 'Shelf ' + (b + 1) })) }));

        export default function Example() {
          return <Tree checkable label="Warehouse" height={260} items={aisles} />;
        }` }),
    ex('Load when opened', 'Mark an item `lazy` and set `load`, which returns its children.', `<hk-tree id="tree-lazy" label="Regions" items='[{"id":"eu","label":"Europe","lazy":true},{"id":"af","label":"Africa","lazy":true}]'></hk-tree>`, {
      js: `root.querySelector('#tree-lazy').load = item => new Promise(done => setTimeout(() => done(['North', 'South', 'East', 'West'].map(s => ({ id: item.id + s, label: s + ' ' + item.label }))), 600));`,
      react: `
        import { useEffect, useRef } from 'react';
        import { Tree } from 'harborkit/react';
        import type { HkTree } from 'harborkit';

        export default function Example() {
          const ref = useRef<HkTree>(null);
          useEffect(() => {
            ref.current!.load = item => new Promise(done => setTimeout(() => done(['North', 'South', 'East', 'West'].map(s => ({ id: item.id + s, label: s + ' ' + item.label }))), 600));
          }, []);
          return <Tree ref={ref} label="Regions" items={[{ id: 'eu', label: 'Europe', lazy: true }, { id: 'af', label: 'Africa', lazy: true }]} />;
        }` }),
  ], { keys: [['Up and Down arrows', 'Move between items'], ['Right arrow', 'Open, or move to the first child'], ['Left arrow', 'Close, or move to the parent'], ['Enter or Space', 'Choose or tick'], ['A letter', 'Jump to the next item starting with it']] }),

  page('tooltip', 'Data display', 'Tooltip', ['hk-tooltip'], 'info', 'A short hint on hover and keyboard focus.', ['Use it to name icon buttons or explain a value. Never put anything people must read only in a tooltip.'], [
    ex('Sides', '`side` is `top`, `bottom`, `left` or `right`; it flips when there is no room.', `
      <hk-tooltip text="Top"><hk-button variant="outline">Top</hk-button></hk-tooltip>
      <hk-tooltip text="Bottom" side="bottom"><hk-button variant="outline">Bottom</hk-button></hk-tooltip>
      <hk-tooltip text="Left" side="left"><hk-button variant="outline">Left</hk-button></hk-tooltip>
      <hk-tooltip text="Right" side="right"><hk-button variant="outline">Right</hk-button></hk-tooltip>`),
  ], { keys: [['Tab', 'Focus shows the hint'], ['Escape', 'Hide it']] }),

  page('popover', 'Data display', 'Popover', ['hk-popover'], 'bell', 'Any content in a small panel beside a button.', ['Use it for extra details or a short form that belongs to one button.'], [
    ex('Basic', 'Put the button in the `trigger` slot.', `
      <hk-popover>
        <hk-button slot="trigger" variant="outline" icon="bell">Alerts</hk-button>
        <b>2 lots need attention</b>
        <p style="margin:6px 0 0">Kenya AA is below its reorder level.</p>
      </hk-popover>`),
    ex('With a small form', 'Fields inside work as usual.', `
      <hk-popover side="right">
        <hk-button slot="trigger" variant="outline" icon="filter">Filter</hk-button>
        <hk-stack gap="12" style="width:220px">
          <hk-select label="Origin" size="sm" options='["Kenya","Brazil","Peru"]'></hk-select>
          <hk-switch label="In stock only"></hk-switch>
        </hk-stack>
      </hk-popover>`),
    ex('On hover', '`trigger="hover"` opens it when the pointer rests on the button (after `delay` milliseconds) and keeps it open while the pointer is over the panel. Keyboard focus opens it too. `trigger="focus"` opens on focus only.', `
      <hk-popover trigger="hover" side="bottom">
        <hk-button slot="trigger" variant="plain">Ana Lima</hk-button>
        <hk-stack row gap="12" align="center">
          <hk-avatar name="Ana Lima"></hk-avatar>
          <div><b>Ana Lima</b><br><hk-text tone="muted">Head roaster · Pune</hk-text></div>
        </hk-stack>
      </hk-popover>`),
  ], { keys: [['Enter or Space', 'Open'], ['Escape', 'Close and return to the button']] }),

  page('grid', 'Data display', 'Data grid', ['hk-grid'], 'grid', 'A full data grid: sorting, filters, grouping, pivots, tree data, editing, Excel export, range selection and more, fast with a million rows. React apps import `DataGrid` from `harborkit/grid/react`; other pages use the `hk-grid` element.', ['Use it for large tables people sort, filter and edit.', 'For a short read-only list, a list or descriptions are lighter.'], [
    ex('Basic', 'Set `options` with `rows` and `columns`. Click headers to sort; the toolbar has filters, columns, pivot and export.', `<hk-grid id="grid-a"></hk-grid>`, {
      wide: true,
      js: `
        ${GRID_ROWS}
        root.querySelector('#grid-a').options = {
          rows, height: 420, checkboxes: true, headerFilters: true,
          columns: [
            { key: 'lot', title: 'Lot', width: 120 },
            { key: 'origin', title: 'Origin', width: 130 },
            { key: 'stage', title: 'Stage', type: 'select', options: stages, tones: { Roasting: 'warn', Packed: 'info', Shipped: 'good' }, width: 130 },
            { key: 'kilos', title: 'Kilos', type: 'number', dataBar: true, width: 150 },
            { key: 'due', title: 'Due', type: 'date', width: 130 },
          ],
        };`,
      react: `
        import { DataGrid, type Column } from 'harborkit/grid/react';
        import 'harborkit/styles.css';

        ${GRID_ROWS}
        type Lot = (typeof rows)[number];
        const columns: Column<Lot>[] = [
          { key: 'lot', title: 'Lot', width: 120 },
          { key: 'origin', title: 'Origin', width: 130 },
          { key: 'stage', title: 'Stage', type: 'select', options: stages, tones: { Roasting: 'warn', Packed: 'info', Shipped: 'good' }, width: 130 },
          { key: 'kilos', title: 'Kilos', type: 'number', dataBar: true, width: 150 },
          { key: 'due', title: 'Due', type: 'date', width: 130 },
        ];

        export default function Example() {
          return <DataGrid rows={rows} columns={columns} height={420} checkboxes headerFilters />;
        }` }),
    ex('Grouped and editable', 'Start grouped with totals; double-click a weight to change it. `rowschange` fires with the edits.', `<hk-grid id="grid-b"></hk-grid>`, {
      wide: true,
      js: `
        ${GRID_ROWS}
        const grid = root.querySelector('#grid-b');
        grid.options = {
          rows, height: 380, groupBar: true,
          initialState: { groupBy: ['origin'], summaries: { kilos: 'sum' } },
          columns: [
            { key: 'lot', title: 'Lot', width: 140 },
            { key: 'origin', title: 'Origin', width: 130 },
            { key: 'stage', title: 'Stage', width: 130 },
            { key: 'kilos', title: 'Kilos', type: 'number', editable: true, width: 140, validate: v => (v < 0 ? 'Cannot be negative' : null) },
          ],
        };
        grid.addEventListener('rowschange', e => ui.toast('Saved ' + e.detail.changes.length + ' change'));`,
      react: `
        import { DataGrid, type Column } from 'harborkit/grid/react';
        import { toast } from 'harborkit/react';
        import 'harborkit/styles.css';

        ${GRID_ROWS}
        type Lot = (typeof rows)[number];
        const columns: Column<Lot>[] = [
          { key: 'lot', title: 'Lot', width: 140 },
          { key: 'origin', title: 'Origin', width: 130 },
          { key: 'stage', title: 'Stage', width: 130 },
          { key: 'kilos', title: 'Kilos', type: 'number', editable: true, width: 140, validate: v => (v < 0 ? 'Cannot be negative' : null) },
        ];

        export default function Example() {
          return <DataGrid rows={rows} columns={columns} height={380} groupBar initialState={{ groupBy: ['origin'], summaries: { kilos: 'sum' } }} onRowsChange={(_, changes) => toast('Saved ' + changes.length + ' change')} />;
        }` }),
    ex('Toolbar, row and bulk actions', 'A `title` and `toolbarActions` make the header; `actions` adds a button column pinned to the end, with the rest in a More menu. `disabled` can give a reason, `confirm` asks first, and a returned promise shows a spinner. Select rows to swap the toolbar for `bulkActions`. With a page size, the pager numbers the pages.', `<hk-grid id="grid-c"></hk-grid>`, {
      wide: true,
      js: `
        ${ACTION_ROWS}
        const ORDER_COLUMNS = ${ORDER_COLS};
        const grid = root.querySelector('#grid-c'), wait = ms => new Promise(r => setTimeout(r, ms));
        const draw = () => { grid.options = { ...grid.options, rows: [...rows] }; };
        grid.options = {
          rows, height: 470, checkboxes: true, title: 'Roast orders',
          initialState: { pageSize: 10 }, pageSizes: [10, 25, 50],
          toolbarActions: [
            { label: 'Reload', icon: 'refresh', iconOnly: true, run: () => wait(600).then(() => ui.toast('Orders reloaded')) },
            { label: 'Add order', icon: 'plus', tone: 'primary', run: () => { rows.unshift({ id: next++, order: 'ORD-' + (2000 + next), customer: 'New customer', status: 'Open', total: 0, beans: ['Kenya'] }); draw(); } },
          ],
          actions: [
            { label: 'View', icon: 'eye', run: r => ui.toast('Opened ' + r.order) },
            { label: 'Edit', icon: 'edit', disabled: r => r.status === 'Shipped' && 'Shipped orders cannot change', run: r => ui.toast('Editing ' + r.order) },
            { label: 'Duplicate', icon: 'copy', placement: 'menu', run: r => { rows.unshift({ ...r, id: next++, order: r.order + '-copy' }); draw(); } },
            { label: 'Mark shipped', icon: 'check', placement: 'menu', hidden: r => r.status === 'Shipped', run: r => wait(800).then(() => { r.status = 'Shipped'; draw(); }) },
            { label: 'Delete', icon: 'trash', tone: 'danger', placement: 'menu', confirm: r => 'Delete ' + r.order + '? This cannot be undone.', run: r => { rows.splice(rows.indexOf(r), 1); draw(); } },
          ],
          bulkActions: [
            { label: 'Mark shipped', icon: 'check', run: (list, { clearSelection }) => { list.forEach(r => (r.status = 'Shipped')); clearSelection(); draw(); } },
            { label: 'Delete', icon: 'trash', tone: 'danger', confirm: list => 'Delete ' + list.length + ' orders?', run: (list, { clearSelection }) => { for (const r of list) rows.splice(rows.indexOf(r), 1); clearSelection(); draw(); } },
          ],
          columns: ORDER_COLUMNS,
        };`,
      react: `
        import { useState } from 'react';
        import { DataGrid, type Column, type RowAction, type BulkAction } from 'harborkit/grid/react';
        import { toast } from 'harborkit/react';
        import 'harborkit/styles.css';

        ${ACTION_ROWS}
        type Order = (typeof rows)[number];
        const columns: Column<Order>[] = ${ORDER_COLS};

        export default function Example() {
          const [list, setList] = useState(rows);
          const actions: RowAction<Order>[] = [
            { label: 'View', icon: 'eye', run: r => { toast('Opened ' + r.order); } },
            { label: 'Edit', icon: 'edit', disabled: r => r.status === 'Shipped' && 'Shipped orders cannot change', run: r => { toast('Editing ' + r.order); } },
            { label: 'Delete', icon: 'trash', tone: 'danger', placement: 'menu', confirm: r => 'Delete ' + r.order + '?', run: r => setList(l => l.filter(x => x !== r)) },
          ];
          const bulkActions: BulkAction<Order>[] = [
            { label: 'Delete', icon: 'trash', tone: 'danger', confirm: l => 'Delete ' + l.length + ' orders?', run: (l, api) => { setList(all => all.filter(x => !l.includes(x))); api.clearSelection(); } },
          ];
          return <DataGrid rows={list} columns={columns} height={470} checkboxes title="Roast orders" initialState={{ pageSize: 10 }} pageSizes={[10, 25, 50]}
            toolbarActions={[{ label: 'Add order', icon: 'plus', tone: 'primary', run: () => setList(l => [{ id: Date.now(), order: 'ORD-NEW', customer: 'New customer', status: 'Open', total: 0, beans: ['Kenya'], organic: false }, ...l]) }]}
            actions={actions} bulkActions={bulkActions} />;
        }` }),
    ex('Filter from the header', '`columnFilters` puts a filter button in every header. It opens two conditions joined by And or Or, or a checklist of values with counts, and nothing changes until Apply. Active filters show as chips: click one to change it, or remove it with ×. A `tags` column keeps lists on one line with a +N button.', `<hk-grid id="grid-d"></hk-grid>`, {
      wide: true,
      js: `
        ${ACTION_ROWS}
        const ORDER_COLUMNS = ${ORDER_COLS};
        root.querySelector('#grid-d').options = {
          rows, height: 440, columnFilters: true, initialState: { pageSize: 25 },
          columns: [...ORDER_COLUMNS, { key: 'organic', title: 'Organic', type: 'boolean', width: 130 }],
        };`,
      react: `
        import { DataGrid, type Column } from 'harborkit/grid/react';
        import 'harborkit/styles.css';

        ${ACTION_ROWS}
        type Order = (typeof rows)[number];
        const columns: Column<Order>[] = ${ORDER_COLS.replace(/\n\]$/, "\n  { key: 'organic', title: 'Organic', type: 'boolean', width: 130 },\n]")};

        export default function Example() {
          return <DataGrid rows={rows} columns={columns} height={440} columnFilters initialState={{ pageSize: 25 }} />;
        }` }),
  ], { keys: [['Arrow keys', 'Move between cells'], ['Enter or F2', 'Edit a cell'], ['Shift + arrows', 'Select a range'], ['Ctrl + C and Ctrl + V', 'Copy and paste'], ['Ctrl + Z', 'Undo'], ['Space', 'Select the row']] }),
];

export const FEEDBACK = [
  page('alert', 'Feedback', 'Alert', ['hk-alert'], 'info', 'A message that stays on the page until it is dealt with.', ['Use alerts for information people need while they work on the page. For brief confirmations, use a toast.'], [
    ex('Tones', '`tone` is `info`, `good`, `warn` or `bad`. Bad alerts are announced at once by screen readers.', `
      <hk-stack gap="10">
        <hk-alert>Roaster 2 is due for service on 4 January.</hk-alert>
        <hk-alert tone="good">Order 1042 was shipped.</hk-alert>
        <hk-alert tone="warn">Only 3 bags of Kenya AA left.</hk-alert>
        <hk-alert tone="bad">The card was declined.</hk-alert>
      </hk-stack>`),
    ex('Heading, close and actions', '`heading`, `closable` and buttons in the `actions` slot.', `
      <hk-alert tone="bad" heading="Payment failed" closable>
        The card ending 4242 was declined by the bank.
        <hk-button slot="actions" size="sm" variant="outline">Try another card</hk-button>
      </hk-alert>`),
    ex('Banner, icons and animation', '`banner` runs edge to edge with no border, for the top of a page. `icon` changes the icon and `noicon` hides it. `animation` picks how it appears.', `
      <hk-stack gap="10">
        <hk-alert banner tone="warn">Deliveries pause from 24 to 26 December.</hk-alert>
        <hk-alert tone="info" icon="bell" animation="slide-down">Price list updated this morning.</hk-alert>
        <hk-alert tone="good" noicon>Saved without an icon.</hk-alert>
      </hk-stack>`),
  ]),

  page('toast', 'Feedback', 'Toast', [], 'bell', 'A brief message in the corner that goes away by itself. Call `toast()`; it returns a function that removes it early.', ['Use it to confirm something just happened, such as "Saved". Offer an Undo action for actions that can be reversed.'], [
    ex('Tones', 'Messages stay longer when they have an action, and pause while the mouse is over them.', `
      <hk-button id="t1" variant="outline">Info</hk-button>
      <hk-button id="t2" variant="outline">Success</hk-button>
      <hk-button id="t3" variant="outline">Warning</hk-button>
      <hk-button id="t4" variant="outline">Error</hk-button>`, {
      js: `
        root.querySelector('#t1').addEventListener('click', () => ui.toast('Label printer is ready'));
        root.querySelector('#t2').addEventListener('click', () => ui.toast('Order saved', { tone: 'good' }));
        root.querySelector('#t3').addEventListener('click', () => ui.toast('Label printer is offline', { tone: 'warn', heading: 'Check the printer' }));
        root.querySelector('#t4').addEventListener('click', () => ui.toast('The order could not be saved', { tone: 'bad' }));`,
      react: `
        import { Button, toast } from 'harborkit/react';

        export default function Example() {
          return (
            <>
              <Button variant="outline" onClick={() => toast('Label printer is ready')}>Info</Button>
              <Button variant="outline" onClick={() => toast('Order saved', { tone: 'good' })}>Success</Button>
              <Button variant="outline" onClick={() => toast('Label printer is offline', { tone: 'warn', heading: 'Check the printer' })}>Warning</Button>
              <Button variant="outline" onClick={() => toast('The order could not be saved', { tone: 'bad' })}>Error</Button>
            </>
          );
        }` }),
    ex('Undo', 'An `action` adds a button.', `<hk-button id="t5" tone="danger" variant="outline" icon="trash">Delete lot</hk-button>`, {
      js: `root.querySelector('#t5').addEventListener('click', () => ui.toast('Lot 114 deleted', { action: { label: 'Undo', run: () => ui.toast('Lot 114 restored', { tone: 'good' }) } }));`,
      react: `
        import { Button, toast } from 'harborkit/react';

        export default function Example() {
          const remove = () => toast('Lot 114 deleted', { action: { label: 'Undo', run: () => toast('Lot 114 restored', { tone: 'good' }) } });
          return <Button tone="danger" variant="outline" icon="trash" onClick={remove}>Delete lot</Button>;
        }` }),
    ex('Place and animation', '`place` puts toasts in any corner or the middle of the top or bottom; `animation` picks how each one arrives.', `
      <hk-button id="t6" variant="outline">Top end, slide in</hk-button>
      <hk-button id="t7" variant="outline">Top, drop down</hk-button>
      <hk-button id="t8" variant="outline">Bottom start, pop</hk-button>`, {
      js: `
        root.querySelector('#t6').addEventListener('click', () => ui.toast('Synced', { tone: 'good', place: 'top-end', animation: 'slide-start' }));
        root.querySelector('#t7').addEventListener('click', () => ui.toast('New order 1044', { place: 'top', animation: 'slide-down' }));
        root.querySelector('#t8').addEventListener('click', () => ui.toast('Copied', { place: 'bottom-start', animation: 'pop' }));`,
      react: `
        import { Button, toast } from 'harborkit/react';

        export default function Example() {
          return (
            <>
              <Button variant="outline" onClick={() => toast('Synced', { tone: 'good', place: 'top-end', animation: 'slide-start' })}>Top end, slide in</Button>
              <Button variant="outline" onClick={() => toast('New order 1044', { place: 'top', animation: 'slide-down' })}>Top, drop down</Button>
              <Button variant="outline" onClick={() => toast('Copied', { place: 'bottom-start', animation: 'pop' })}>Bottom start, pop</Button>
            </>
          );
        }` }),
  ], { fn: ['toast'] }),

  page('confirm', 'Feedback', 'Confirm', [], 'warn', 'Asks a yes or no question in a dialog and waits for the answer. `confirm()` returns a promise of true or false.', ['Use it before actions that cannot be undone. For a lighter question next to the button, use a popconfirm.'], [
    ex('Basic', '`danger` makes the confirm button red.', `<hk-button id="cf" tone="danger" icon="trash">Delete lot</hk-button>`, {
      js: `
        root.querySelector('#cf').addEventListener('click', async () => {
          const ok = await ui.confirm('Lot 114 and its history will be removed.', { heading: 'Delete this lot?', yes: 'Delete', danger: true });
          ui.toast(ok ? 'Deleted' : 'Kept', { tone: ok ? 'good' : 'info' });
        });`,
      react: `
        import { Button, confirm, toast } from 'harborkit/react';

        export default function Example() {
          const remove = async () => {
            const ok = await confirm('Lot 114 and its history will be removed.', { heading: 'Delete this lot?', yes: 'Delete', danger: true });
            toast(ok ? 'Deleted' : 'Kept', { tone: ok ? 'good' : 'info' });
          };
          return <Button tone="danger" icon="trash" onClick={remove}>Delete lot</Button>;
        }` }),
  ], { fn: ['confirm'] }),

  page('dialog', 'Feedback', 'Dialog', ['hk-dialog'], 'layers', 'A window over the page that keeps focus inside until it closes.', ['Use dialogs for short tasks that must be finished or cancelled before going on.'], [
    ex('Basic', 'Set `open`. Buttons with `data-close` close it; Escape and clicking outside do too.', `
      <hk-button id="dg-open">Rename lot</hk-button>
      <hk-dialog id="dg" heading="Rename lot">
        <hk-input label="Lot name" value="Kenya AA 114"></hk-input>
        <hk-button slot="footer" variant="outline" data-close="cancel">Cancel</hk-button>
        <hk-button slot="footer" data-close="save">Save</hk-button>
      </hk-dialog>`, {
      js: `
        const d = root.querySelector('#dg');
        root.querySelector('#dg-open').addEventListener('click', () => { d.open = true; });
        d.addEventListener('close', () => ui.toast('Closed with: ' + d.result));`,
      react: `
        import { useState } from 'react';
        import { Button, Dialog, Input, toast } from 'harborkit/react';

        export default function Example() {
          const [open, setOpen] = useState(false);
          return (
            <>
              <Button onClick={() => setOpen(true)}>Rename lot</Button>
              <Dialog open={open} heading="Rename lot" onClose={why => { setOpen(false); toast('Closed with: ' + why); }}>
                <Input label="Lot name" defaultValue="Kenya AA 114" />
                <Button slot="footer" variant="outline" data-close="cancel">Cancel</Button>
                <Button slot="footer" data-close="save">Save</Button>
              </Dialog>
            </>
          );
        }` }),
    ex('Stop it closing', '`beforeclose` can be cancelled, for example to warn about unsaved changes. `locked` ignores Escape and outside clicks.', `
      <hk-button id="dg2-open" variant="outline">Edit notes</hk-button>
      <hk-dialog id="dg2" heading="Notes" width="520px">
        <hk-textarea label="Notes" value="Type here, then try to close."></hk-textarea>
        <hk-button slot="footer" data-close="done">Done</hk-button>
      </hk-dialog>`, {
      js: `
        const d = root.querySelector('#dg2');
        root.querySelector('#dg2-open').addEventListener('click', () => { d.open = true; });
        d.addEventListener('beforeclose', async e => {
          if (e.detail === 'done') return;
          e.preventDefault();
          if (await ui.confirm('Your notes will be lost.', { heading: 'Close without saving?', yes: 'Close anyway' })) d.open = false;
        });`,
      react: `
        import { useState } from 'react';
        import { Button, Dialog, Textarea, confirm } from 'harborkit/react';

        export default function Example() {
          const [open, setOpen] = useState(false);
          const ask = async (why: string, e: CustomEvent) => {
            if (why === 'done') return;
            e.preventDefault();
            if (await confirm('Your notes will be lost.', { heading: 'Close without saving?', yes: 'Close anyway' })) setOpen(false);
          };
          return (
            <>
              <Button variant="outline" onClick={() => setOpen(true)}>Edit notes</Button>
              <Dialog open={open} heading="Notes" width="520px" onBeforeClose={ask} onClose={() => setOpen(false)}>
                <Textarea label="Notes" defaultValue="Type here, then try to close." />
                <Button slot="footer" data-close="done">Done</Button>
              </Dialog>
            </>
          );
        }` }),
  ], { keys: [['Tab', 'Move between controls inside; focus does not leave'], ['Escape', 'Close (unless locked)']] }),

  page('drawer', 'Feedback', 'Drawer', ['hk-drawer'], 'layers', 'A panel that slides in from the side or the bottom.', ['Use it for filters, details and forms that relate to the page behind.'], [
    ex('Sides', '`side` is `end` (the default), `start` or `bottom`.', `
      <hk-button id="dr-end" variant="outline">From the end</hk-button>
      <hk-button id="dr-start" variant="outline">From the start</hk-button>
      <hk-button id="dr-bottom" variant="outline">From the bottom</hk-button>
      <hk-drawer id="dr" heading="Filters">
        <hk-stack gap="16">
          <hk-select label="Origin" options='["Kenya","Brazil","Peru"]'></hk-select>
          <hk-slider label="Price" range min="0" max="80" value="[10,60]"></hk-slider>
          <hk-switch label="In stock only"></hk-switch>
        </hk-stack>
        <hk-button slot="footer" variant="outline" data-close>Cancel</hk-button>
        <hk-button slot="footer" data-close>Show results</hk-button>
      </hk-drawer>`, {
      js: `
        const d = root.querySelector('#dr');
        for (const side of ['end', 'start', 'bottom']) root.querySelector('#dr-' + side).addEventListener('click', () => { d.side = side; d.open = true; });`,
      react: `
        import { useState } from 'react';
        import { Button, Drawer, Select, Slider, Stack, Switch } from 'harborkit/react';

        export default function Example() {
          const [side, setSide] = useState<'end' | 'start' | 'bottom' | null>(null);
          return (
            <>
              {(['end', 'start', 'bottom'] as const).map(s => <Button key={s} variant="outline" onClick={() => setSide(s)}>From the {s}</Button>)}
              <Drawer open={!!side} side={side ?? 'end'} heading="Filters" onClose={() => setSide(null)}>
                <Stack gap={16}>
                  <Select label="Origin" options={['Kenya', 'Brazil', 'Peru']} />
                  <Slider label="Price" range min={0} max={80} defaultValue={[10, 60]} />
                  <Switch label="In stock only" />
                </Stack>
                <Button slot="footer" variant="outline" data-close>Cancel</Button>
                <Button slot="footer" data-close>Show results</Button>
              </Drawer>
            </>
          );
        }` }),
  ], { keys: [['Escape', 'Close']] }),

  page('popconfirm', 'Feedback', 'Popconfirm', ['hk-popconfirm'], 'warn', 'Asks "are you sure?" right beside the button that was pressed.', ['Use it for actions that are risky but quick to reverse. For serious ones, use a confirm dialog.'], [
    ex('Basic', 'Put the button inside. `confirm` or `cancel` fires with the answer.', `
      <hk-popconfirm id="pc" heading="Delete this lot?" text="Its history will be removed too." yes="Delete" danger>
        <hk-button tone="danger" variant="outline" icon="trash">Delete</hk-button>
      </hk-popconfirm>`, {
      js: `
        const p = root.querySelector('#pc');
        p.addEventListener('confirm', () => ui.toast('Deleted', { tone: 'good' }));
        p.addEventListener('cancel', () => ui.toast('Kept'));`,
      react: `
        import { Button, Popconfirm, toast } from 'harborkit/react';

        export default function Example() {
          return (
            <Popconfirm heading="Delete this lot?" text="Its history will be removed too." yes="Delete" danger onConfirm={() => toast('Deleted', { tone: 'good' })} onCancel={() => toast('Kept')}>
              <Button tone="danger" variant="outline" icon="trash">Delete</Button>
            </Popconfirm>
          );
        }` }),
  ], { keys: [['Enter or Space', 'Open, then press a button'], ['Escape', 'Cancel']] }),

  page('progress', 'Feedback', 'Progress', ['hk-progress'], 'chart', 'How far along a task is. Leave out `value` when the length is unknown.', ['Use it for uploads, imports and anything over a second or two.'], [
    ex('Bars', '`value` out of `max` (100 by default), with a `label`.', `
      <hk-stack gap="16" style="max-width:420px">
        <hk-progress label="Harvest received" value="64"></hk-progress>
        <hk-progress label="Import failed at" value="38" tone="bad"></hk-progress>
        <hk-progress label="Syncing"></hk-progress>
      </hk-stack>`),
    ex('Circles', '`circle` for small spaces such as cards.', `
      <hk-progress circle value="72" aria-label="Quota used"></hk-progress>
      <hk-progress circle value="100" tone="good" aria-label="Done"></hk-progress>
      <hk-progress circle value="18" tone="warn" aria-label="Storage left"></hk-progress>`),
    ex('Steps, stripes and formats', '`steps` splits the bar into blocks; `striped` adds moving stripes; `size` is `sm`, `md` or `lg`; `format` shows the `percent`, the `value` out of `max`, or `none`.', `
      <hk-stack gap="16" style="max-width:420px">
        <hk-progress label="Checklist" steps="5" value="60"></hk-progress>
        <hk-progress label="Uploading" striped value="45" size="lg"></hk-progress>
        <hk-progress label="Bags packed" value="18" max="24" format="value" tone="good"></hk-progress>
        <hk-progress label="Quiet" size="sm" format="none" value="80"></hk-progress>
      </hk-stack>`),
  ]),

  page('result', 'Feedback', 'Result', ['hk-result'], 'good', 'The outcome of a task on a page of its own: done, failed, not found and so on.', ['Use it after a task such as a payment, and for error pages.'], [
    ex('Success', '`tone`, `heading`, text and `actions`.', `
      <hk-result tone="good" heading="Order placed">
        Order 1043 will arrive on Tuesday. We sent the receipt to ada@example.com.
        <hk-button slot="actions">Track the order</hk-button>
        <hk-button slot="actions" variant="outline">Keep shopping</hk-button>
      </hk-result>`),
    ex('Not found', '`code` shows a big number instead of the icon.', `
      <hk-result code="404" tone="info" heading="This page is not here">
        It may have moved. Check the address, or go back to the start.
        <hk-button slot="actions" href="#/">Home</hk-button>
      </hk-result>`),
    ex('Failed', 'Say what went wrong and what to do.', `
      <hk-result tone="bad" heading="Payment failed">
        The bank declined the card. Nothing was charged.
        <hk-button slot="actions">Try again</hk-button>
      </hk-result>`),
  ]),

  page('skeleton', 'Feedback', 'Skeleton', ['hk-skeleton'], 'menu', 'Grey shapes that stand in for content while it loads. A soft light moves across them so people can see the page is working.', ['Use it when loading takes more than a moment, in the shape of what will appear.', 'Put the real content inside and set `loading` to false when it arrives: one element, no extra state to juggle.', 'When the device asks for less motion, every effect turns into a slow, gentle pulse, so there is still a sign of life.'], [
    ex('Lines and blocks', '`lines` sets how many; `height` makes one block.', `
      <hk-columns min="200">
        <hk-card><hk-skeleton lines="4"></hk-skeleton></hk-card>
        <hk-card><hk-skeleton height="96px"></hk-skeleton></hk-card>
      </hk-columns>`),
    ex('Effects', '`effect` is `shimmer` (the default), `wave`, `pulse` or `none`. `still` is the same as `effect="none"`.', `
      <hk-columns min="200">
        <hk-card><b>shimmer</b><br><br><hk-skeleton lines="3"></hk-skeleton></hk-card>
        <hk-card><b>wave</b><br><br><hk-skeleton effect="wave" lines="3"></hk-skeleton></hk-card>
        <hk-card><b>pulse</b><br><br><hk-skeleton effect="pulse" lines="3"></hk-skeleton></hk-card>
        <hk-card><b>none</b><br><br><hk-skeleton effect="none" lines="3"></hk-skeleton></hk-card>
      </hk-columns>`),
    ex('Shapes', '`variant` draws a whole shape: `card`, `list` or `table`, with `rows` and `columns`. `avatar` puts a round picture before text lines.', `
      <hk-columns min="240">
        <hk-card><hk-skeleton variant="card" lines="2"></hk-skeleton></hk-card>
        <hk-card><hk-skeleton variant="list" rows="4"></hk-skeleton></hk-card>
        <hk-card><hk-skeleton variant="table" rows="4" columns="3"></hk-skeleton></hk-card>
        <hk-card><hk-skeleton avatar lines="3"></hk-skeleton></hk-card>
      </hk-columns>`),
    ex('Loading, then content', 'Put the content inside. While `loading` is true the shapes show; set it to false and the content appears in their place. Press the button to load again.', `
      <hk-stack gap="16">
        <hk-card style="max-width:420px">
          <hk-skeleton id="sk-load" avatar lines="2">
            <hk-stack row gap="14" align="center">
              <hk-avatar name="Ada Okafor"></hk-avatar>
              <div><b>Ada Okafor</b><br><span style="color:var(--hk-muted)">Ordered 3 items · 2 minutes ago</span></div>
            </hk-stack>
          </hk-skeleton>
        </hk-card>
        <hk-button id="sk-again" variant="outline" icon="rotate">Load again</hk-button>
      </hk-stack>`, {
      js: `
        const sk = root.querySelector('#sk-load');
        const load = () => { sk.loading = true; setTimeout(() => { sk.loading = false; }, 1800); };
        root.querySelector('#sk-again').addEventListener('click', load);
        load();`,
      react: `
        import { useEffect, useState } from 'react';
        import { Avatar, Button, Card, Skeleton, Stack } from 'harborkit/react';

        export default function Example() {
          const [loading, setLoading] = useState(true);
          const load = () => { setLoading(true); setTimeout(() => setLoading(false), 1800); };
          useEffect(load, []);
          return (
            <Stack gap={16}>
              <Card style={{ maxWidth: 420 }}>
                <Skeleton avatar lines={2} loading={loading}>
                  <Stack row gap={14} align="center">
                    <Avatar name="Ada Okafor" />
                    <div><b>Ada Okafor</b><br /><span style={{ color: 'var(--hk-muted)' }}>Ordered 3 items · 2 minutes ago</span></div>
                  </Stack>
                </Skeleton>
              </Card>
              <Button variant="outline" icon="rotate" onClick={load}>Load again</Button>
            </Stack>
          );
        }` }),
    ex('Your own colours', 'The shapes use `--sk` and the moving light `--sk-hi`; set them on the element or the page.', `
      <hk-card style="max-width:360px"><hk-skeleton variant="list" rows="2" style="--sk:color-mix(in srgb, var(--hk-accent) 18%, var(--hk-surface));--sk-hi:color-mix(in srgb, var(--hk-accent) 6%, var(--hk-surface))"></hk-skeleton></hk-card>`),
  ]),

  page('spinner', 'Feedback', 'Spinner', ['hk-spinner'], 'more', 'Shows that something is loading.', ['Use it inside buttons and small areas. For whole sections, a skeleton feels faster.'], [
    ex('Sizes', '`size` in pixels and a `label` for screen readers.', `
      <hk-spinner size="16"></hk-spinner>
      <hk-spinner></hk-spinner>
      <hk-spinner size="36" label="Loading orders"></hk-spinner>`),
    ex('Types', '`type` is `ring`, `dots` or `bars`.', `
      <hk-spinner type="ring" size="28"></hk-spinner>
      <hk-spinner type="dots" size="28"></hk-spinner>
      <hk-spinner type="bars" size="28"></hk-spinner>`),
  ]),

  page('watermark', 'Feedback', 'Watermark', ['hk-watermark'], 'lock', 'Repeats faint text over its content, such as Draft, or the viewer’s name on sensitive pages.', ['Use it to mark drafts and confidential screens.'], [
    ex('Basic', '`text`, `rotate`, `gap`, `size` and `strength` (opacity in percent).', `
      <hk-watermark text="DRAFT, not for sharing" strength="12">
        <hk-card heading="Price list 2027">
          <hk-descriptions columns="2" items='[{"label":"Kenya AA","value":"$18.40 / kg"},{"label":"Brazil Cerrado","value":"$11.20 / kg"},{"label":"Peru Cajamarca","value":"$13.90 / kg"},{"label":"Ethiopia Guji","value":"$16.10 / kg"}]'></hk-descriptions>
        </hk-card>
      </hk-watermark>`, { wide: true }),
  ]),
];

export const OTHER = [
  page('appearance', 'Other', 'Appearance', ['hk-appearance'], 'palette', 'A ready-made settings screen for the theme: presets, colours for light and dark, sizes, motion and your own CSS, with a warning when text gets hard to read.', ['Let your users or admins choose the look of your app.', 'Save what `change` gives you and pass it to `setTheme` when the app starts.'], [
    ex('Without applying', '`manual` only reports changes, so this example does not restyle this site. Without it, changes apply to the page at once. The Theming page shows it live.', `
      <hk-columns min="280">
        <hk-appearance id="ap" manual></hk-appearance>
        <hk-code id="ap-out" language="json" code="{}"></hk-code>
      </hk-columns>`, {
      wide: true,
      js: `root.querySelector('#ap').addEventListener('change', e => { root.querySelector('#ap-out').code = JSON.stringify(e.detail, null, 2); });`,
      react: `
        import { useState } from 'react';
        import { Appearance, Code, Columns, type Theme } from 'harborkit/react';

        export default function Example() {
          const [theme, setTheme] = useState<Theme>({});
          return (
            <Columns min={280}>
              <Appearance manual value={theme} onChange={setTheme} />
              <Code language="json" code={JSON.stringify(theme, null, 2)} />
            </Columns>
          );
        }` }),
  ]),
];
