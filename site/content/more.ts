import { ex, page } from './kit';

const PLACES = `[{"value":"in","label":"India","children":[{"value":"mh","label":"Maharashtra","children":[{"value":"mum","label":"Mumbai"},{"value":"pune","label":"Pune"}]},{"value":"ka","label":"Karnataka","children":[{"value":"blr","label":"Bengaluru"},{"value":"mys","label":"Mysuru"}]}]},{"value":"ke","label":"Kenya","children":[{"value":"nbo","label":"Nairobi","children":[{"value":"wl","label":"Westlands"},{"value":"kl","label":"Kilimani"}]}]},{"value":"br","label":"Brazil","children":[{"value":"sp","label":"São Paulo","children":[{"value":"spc","label":"São Paulo city"},{"value":"cps","label":"Campinas"}]}]}]`;
const TEAMS = `[{"id":"roast","label":"Roasting","icon":"folder","children":[{"id":"ana","label":"Ana Lima"},{"id":"ben","label":"Ben Okafor"}]},{"id":"ship","label":"Shipping","icon":"folder","children":[{"id":"chen","label":"Chen Wei"},{"id":"dev","label":"Devi Rao"},{"id":"eli","label":"Eli Novak"}]}]`;
const LONG = 'Our Kenya AA lot comes from smallholder farms on the slopes of Mount Kenya, washed at the Gatomboya station and dried on raised beds for twelve days. Expect blackcurrant, grapefruit and a long, sweet finish. It roasts evenly up to medium; past that the fruit fades quickly, so we stop just after first crack.';

export const ENTRY_MORE = [
  page('autocomplete', 'Data entry', 'Autocomplete', ['hk-autocomplete'], 'search', 'Free text with suggestions as you type. Unlike a select, any text is a valid value.', ['Use it for search boxes and for fields where most answers are common but any answer is allowed, such as a city or an email domain.'], [
    ex('Basic', 'Matches are marked in each suggestion. The value is the text in the box.', `<hk-autocomplete label="Origin" placeholder="Start typing a country" clearable icon="globe" options='["Brazil","Burundi","Colombia","Costa Rica","Ethiopia","Guatemala","Honduras","India","Indonesia","Kenya","Mexico","Peru","Rwanda","Uganda","Vietnam"]'></hk-autocomplete>`),
    ex('Notes and a minimum', '`minChars` waits for a few letters; each suggestion can carry a `note`.', `<hk-autocomplete label="Customer" min-chars="2" placeholder="Two letters or more" options='[{"value":"Blue Door Café","note":"Pune"},{"value":"Bean There","note":"Nairobi"},{"value":"Brewed Awakening","note":"Lima"},{"value":"Daily Grind","note":"Bengaluru"}]'></hk-autocomplete>`),
    ex('From a server', 'With `remote`, listen for `search` and set `options` from your API. `loading` shows while you wait.', `<hk-autocomplete id="ac-remote" label="Lot" remote placeholder="Lot number"></hk-autocomplete>`, {
      js: `
        const ac = root.querySelector('#ac-remote'); let timer;
        ac.addEventListener('search', e => { clearTimeout(timer); ac.loading = true; timer = setTimeout(() => { ac.options = Array.from({ length: 6 }, (_, i) => 'Lot ' + (e.detail || '1') + i); ac.loading = false; }, 300); });`,
      react: `
        import { useRef, useState } from 'react';
        import { Autocomplete } from 'harborkit/react';

        export default function Example() {
          const [options, setOptions] = useState<string[]>([]), [loading, setLoading] = useState(false), timer = useRef(0);
          const search = (q: string) => { clearTimeout(timer.current); setLoading(true); timer.current = window.setTimeout(() => { setOptions(Array.from({ length: 6 }, (_, i) => 'Lot ' + (q || '1') + i)); setLoading(false); }, 300); };
          return <Autocomplete label="Lot" remote placeholder="Lot number" options={options} loading={loading} onSearch={search} />;
        }` }),
  ], { keys: [['Down and Up arrows', 'Move through suggestions'], ['Enter', 'Use the suggestion'], ['Escape', 'Close the list']] }),

  page('cascader', 'Data entry', 'Cascader', ['hk-cascader'], 'right', 'Choose along a path of levels, such as country, region and city. The value is the whole path.', ['Use it when the choices form a tree and people know where they are going. For long trees people browse, use Tree select.'], [
    ex('Basic', 'Hover or press Right to open the next level. The value is `["in","mh","mum"]`.', `<hk-cascader label="Deliver to" clearable options='${PLACES}'></hk-cascader>`),
    ex('Search every path', '`searchable` lets people type any part of the path.', `<hk-cascader label="Warehouse city" searchable placeholder="Type a city or country" options='${PLACES}'></hk-cascader>`),
    ex('Any level', '`any-level` allows choosing a country or region, not only a city. `separator` changes how the path is written.', `<hk-cascader label="Region" any-level separator=" › " value='["ke"]' options='${PLACES}'></hk-cascader>`),
  ], { keys: [['Down and Up arrows', 'Move in a column'], ['Right arrow', 'Open the next level'], ['Left arrow', 'Back one level'], ['Enter', 'Choose'], ['Escape', 'Close']] }),

  page('tree-select', 'Data entry', 'Tree select', ['hk-tree-select'], 'folder', 'A select whose options are a tree. With `multiple`, a whole branch can be ticked at once.', ['Use it for categories, teams and folders inside a form.'], [
    ex('Basic', 'The value is the chosen id.', `<hk-tree-select label="Owner" clearable items='${TEAMS}'></hk-tree-select>`),
    ex('Several at once', 'With `multiple`, ticking a team ticks everyone in it. The value is the ticked ids; `max-tags` limits the chips shown.', `<hk-tree-select label="Notify" multiple max-tags="2" value='["ana","chen"]' items='${TEAMS}'></hk-tree-select>`),
  ], { keys: [['Down, Enter or Space', 'Open'], ['Arrows', 'Move in the tree'], ['Enter or Space', 'Choose or tick'], ['Escape', 'Close']] }),

  page('mentions', 'Data entry', 'Mentions', ['hk-mentions'], 'user', 'Text where typing @ suggests people to mention. Any trigger character works, such as # for tags.', ['Use it in comments and notes where people tag colleagues.'], [
    ex('Basic', 'Type @ then a name. `mention` fires with the chosen person; the `mentions` property lists everyone mentioned.', `<hk-mentions label="Comment" placeholder="Type @ to mention someone" options='[{"value":"ana","label":"Ana Lima","note":"Roasting"},{"value":"ben","label":"Ben Okafor","note":"Roasting"},{"value":"chen","label":"Chen Wei","note":"Shipping"},{"value":"devi","label":"Devi Rao","note":"Shipping"}]'></hk-mentions>`),
    ex('Tags with #', '`trigger` sets the character.', `<hk-mentions label="Tasting notes" trigger="#" rows="2" options='["fruity","floral","chocolate","nutty","bright","heavy-body"]'></hk-mentions>`),
  ], { keys: [['Down and Up arrows', 'Move through people'], ['Enter or Tab', 'Insert'], ['Escape', 'Close the list']] }),

  page('checkbox-group', 'Data entry', 'Checkbox group', ['hk-checkbox-group'], 'check', 'A list of checkboxes with one value: the ticked options. Optionally with "Select all" and a limit.', ['Use it for a handful of options where any number can be on. For long lists, use a multiple select.'], [
    ex('Basic', 'The value is a list of ticked values.', `<hk-checkbox-group label="Grind" value='["whole"]' options='[{"value":"whole","label":"Whole bean"},{"value":"filter","label":"Filter"},{"value":"espresso","label":"Espresso"},{"value":"turkish","label":"Turkish","disabled":true}]'></hk-checkbox-group>`),
    ex('Select all, in a row', '`all` adds a "Select all" box that shows a dash when only some are on; `inline` lays them in a row.', `<hk-checkbox-group label="Origins" all inline options='["Kenya","Brazil","Peru","Ethiopia"]'></hk-checkbox-group>`),
    ex('A limit', '`max` stops more being ticked and says why.', `<hk-checkbox-group label="Pick two samples" max="2" options='["Kenya AA","Yirgacheffe","Huila","Cerrado","Sumatra"]'></hk-checkbox-group>`),
  ], { keys: [['Tab', 'Move between boxes'], ['Space', 'Tick or untick']] }),
];

export const DISPLAY_MORE = [
  page('qrcode', 'Data display', 'QR code', ['hk-qrcode'], 'grid', 'A QR code for a link or short text, drawn as sharp SVG. No server and no extra package.', ['Use it to hand a link from a screen to a phone: tickets, payments, Wi-Fi, app downloads.'], [
    ex('Basic', 'Any phone camera can read it.', `<hk-qrcode value="https://example.com/order/1042" bordered></hk-qrcode>`),
    ex('Colours, sizes and levels', '`level` is how much damage it survives: L, M, Q or H. Keep the colour dark on a light background.', `
      <hk-stack row gap="16" wrap align="end">
        <hk-qrcode value="Lot 114 · Kenya AA" size="100" level="L"></hk-qrcode>
        <hk-qrcode value="Lot 114 · Kenya AA" size="130" color="#0f5c4a"></hk-qrcode>
        <hk-qrcode value="Lot 114 · Kenya AA" size="160" level="H" color="#5b3a8c" bg="#f6f1ff" bordered></hk-qrcode>
      </hk-stack>`),
    ex('With a logo', 'Use level `H` so the code still reads with the middle covered.', `<hk-qrcode value="https://example.com/app" level="H" size="170" bordered image="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='4' fill='%230f766e'/%3E%3Cpath d='M4 8.5l2.5 2.5L12 5.5' stroke='white' stroke-width='2' fill='none'/%3E%3C/svg%3E"></hk-qrcode>`),
  ]),

  page('countdown', 'Data display', 'Countdown', ['hk-countdown'], 'clock', 'Time left until a moment, updated every second. Fires `finish` at zero.', ['Use it for sales that end, delivery cut-offs and exam timers.'], [
    ex('Basic', '`to` is a date and time, or milliseconds since 1970. `format` uses D, HH, mm, ss and SSS.', `
      <hk-stack row gap="40" wrap>
        <hk-countdown id="cd-a" label="Same-day roasting closes in" note="Orders after that ship tomorrow"></hk-countdown>
        <hk-countdown id="cd-b" label="Sale ends" format="D days HH:mm:ss"></hk-countdown>
        <hk-countdown id="cd-c" label="Quick timer" format="mm:ss.SSS"></hk-countdown>
      </hk-stack>`, {
      js: `
        root.querySelector('#cd-a').to = String(Date.now() + 2 * 3600e3 + 14 * 60e3);
        root.querySelector('#cd-b').to = String(Date.now() + 3 * 86400e3 + 5 * 3600e3);
        root.querySelector('#cd-c').to = String(Date.now() + 90e3);`,
      react: `
        import { useState } from 'react';
        import { Countdown, Stack } from 'harborkit/react';

        export default function Example() {
          const [now] = useState(Date.now);
          return (
            <Stack gap={40} wrap>
              <Countdown label="Same-day roasting closes in" note="Orders after that ship tomorrow" to={String(now + 2 * 3600e3 + 14 * 60e3)} />
              <Countdown label="Sale ends" format="D days HH:mm:ss" to={String(now + 3 * 86400e3 + 5 * 3600e3)} />
              <Countdown label="Quick timer" format="mm:ss.SSS" to={String(now + 90e3)} onFinish={() => alert('Time is up')} />
            </Stack>
          );
        }` }),
  ]),

  page('ribbon', 'Data display', 'Ribbon', ['hk-ribbon'], 'star', 'A corner ribbon over a card or picture.', ['Use it sparingly, for one card in a set: "Best value", "New", "Sold out".'], [
    ex('Basic', '`tone` is accent, good, warn, bad or info; `color` takes any CSS colour; `placement` is `end` or `start`.', `
      <hk-columns min="200" gap="16">
        <hk-ribbon text="Best value"><hk-card heading="Kenya AA"><hk-text tone="muted">1 kg · ₹2,450</hk-text><br>Bright and fruity.</hk-card></hk-ribbon>
        <hk-ribbon text="New" tone="good"><hk-card heading="Huila"><hk-text tone="muted">1 kg · ₹2,100</hk-text><br>Caramel and red apple.</hk-card></hk-ribbon>
        <hk-ribbon text="Sold out" tone="bad"><hk-card heading="Gesha"><hk-text tone="muted">250 g · ₹3,900</hk-text><br>Jasmine and bergamot.</hk-card></hk-ribbon>
      </hk-columns>`),
  ]),

  page('text', 'General', 'Typography', ['hk-text'], 'edit', 'Text with a tone and emphasis, a line limit with More and Less, and a copy button.', ['Use it for descriptions that may be long, and for values people copy, such as order numbers.'], [
    ex('Styles', 'Tones: muted, good, warn, bad, accent. Emphasis: strong, italic, underline, deleted, mark, code.', `
      <hk-stack gap="6">
        <hk-text>Plain text</hk-text>
        <hk-text tone="muted">Muted text</hk-text>
        <hk-text tone="good">Shipped on time</hk-text>
        <hk-text tone="warn">Low stock</hk-text>
        <hk-text tone="bad">Payment failed</hk-text>
        <hk-text strong>Strong</hk-text>
        <hk-text mark>Marked</hk-text>
        <hk-text code>npm install</hk-text>
        <hk-text deleted>₹2,900</hk-text>
      </hk-stack>`),
    ex('Line limit with More', '`rows` cuts the text with "…"; `expandable` adds More and Less.', `<hk-text rows="2" expandable>${LONG}</hk-text>`),
    ex('Copy', '`copyable` adds a copy button; `copied` fires when it worked.', `<hk-text copyable code>ORD-2026-1042</hk-text>`),
  ]),
];

export const LAYOUT_MORE = [
  page('layout', 'Layout', 'App layout', ['hk-layout'], 'layers', 'An app frame: header, side menu, content, a second column and footer, plus a rail and a bottom bar. The side menu folds to icons, and becomes a slide-in panel on narrow screens. `preset` picks one of twelve shapes: see Layouts.', ['Use it as the outer frame of an app. A `hk-nav` in the side menu folds with it.', 'Start from a `preset` on the Layouts page, where a builder writes the code for you.'], [
    ex('Basic', 'Press the menu button to fold the side menu. Below `breakpoint` (here 640 pixels) it slides in over the page instead.', `
      <div style="height:380px;border:1px solid var(--hk-line);border-radius:10px;overflow:hidden">
        <hk-layout breakpoint="640" style="height:100%">
          <hk-stack slot="header" row justify="space-between" align="center">
            <b>Roastery</b>
            <hk-avatar name="Ana Lima" size="28"></hk-avatar>
          </hk-stack>
          <hk-nav slot="sider" value="orders" items='[{"label":"Dashboard","value":"home","icon":"home"},{"label":"Orders","value":"orders","icon":"cart","badge":4},{"label":"Stock","value":"stock","icon":"layers"},{"label":"Reports","value":"reports","icon":"chart"},{"label":"Settings","value":"settings","icon":"settings"}]'></hk-nav>
          <h3 style="margin:0 0 8px">Orders</h3>
          <hk-text tone="muted">Four orders waiting to be roasted.</hk-text>
          <span slot="footer">© 2026 Roastery</span>
        </hk-layout>
      </div>`, { wide: true }),
    ex('Presets and options', '`preset` picks one of twelve shapes (see the Layouts page for all of them and a builder). Here `holy-grail` adds a second column from `slot="aside"`; `gap` turns the regions into cards, and `side="end"` moves the side menu to the right.', `
      <div style="height:360px;border:1px solid var(--hk-line);border-radius:10px;overflow:hidden">
        <hk-layout preset="holy-grail" side="end" gap="8" breakpoint="640" sider-width="200" aside-width="200" style="height:100%">
          <hk-navbar slot="header" flat value="orders" items='[{"label":"Orders","value":"orders"},{"label":"Stock","value":"stock"},{"label":"Reports","value":"reports"}]'><b slot="brand">Roastery</b></hk-navbar>
          <hk-nav slot="sider" value="open" items='[{"label":"Open","value":"open","icon":"cart","badge":4},{"label":"Shipped","value":"shipped","icon":"check"}]'></hk-nav>
          <h3 style="margin:0 0 8px">Orders</h3>
          <hk-text tone="muted">Four orders waiting to be roasted.</hk-text>
          <div slot="aside"><b>Order 1042</b><p style="margin:6px 0 0;color:var(--hk-muted)">Kenya AA, 2 kg.</p></div>
          <span slot="footer">© 2026 Roastery</span>
        </hk-layout>
      </div>`, { wide: true }),
    ex('Rail and bottom bar', 'Fill `slot="rail"` with a `hk-navrail` for a narrow bar of icons, and `slot="bottom"` with a `hk-bottom-nav`: it shows only on narrow screens (below `breakpoint`), where it replaces the rail. `hide` leaves out regions you filled, such as `hide="footer"`.', `
      <div style="height:340px;border:1px solid var(--hk-line);border-radius:10px;overflow:hidden">
        <hk-layout breakpoint="640" hide="footer" style="height:100%">
          <hk-stack slot="header" row justify="space-between" align="center"><b>Roastery</b><hk-avatar name="Ana Lima" size="28"></hk-avatar></hk-stack>
          <hk-navrail slot="rail" value="orders" items='[{"label":"Home","value":"home","icon":"home"},{"label":"Orders","value":"orders","icon":"cart","badge":4},{"label":"Reports","value":"reports","icon":"chart"}]'></hk-navrail>
          <h3 style="margin:0 0 8px">Orders</h3>
          <hk-text tone="muted">Make the window narrow to swap the rail for the bottom bar.</hk-text>
          <span slot="footer">Hidden by hide="footer"</span>
          <hk-bottom-nav slot="bottom" value="orders" items='[{"label":"Home","icon":"home","value":"home"},{"label":"Orders","icon":"cart","value":"orders","badge":4},{"label":"Reports","icon":"chart","value":"reports"}]'></hk-bottom-nav>
        </hk-layout>
      </div>`, { wide: true }),
  ]),

  page('masonry', 'Layout', 'Masonry', ['hk-masonry'], 'grid', 'Cards of different heights in tidy columns. Each card goes in the shortest column, so the columns end close to level.', ['Use it for galleries, notes and cards whose height depends on their content.'], [
    ex('Basic', '`min` is the narrowest column; set `columns` for a fixed number. Resize the window to see it reflow.', `
      <hk-masonry min="180" gap="12">
        <hk-card heading="Kenya AA">Blackcurrant and grapefruit.</hk-card>
        <hk-card heading="Yirgacheffe">Jasmine, lemon and bergamot, with a tea-like body that stays light even as it cools.</hk-card>
        <hk-card heading="Huila">Caramel.</hk-card>
        <hk-card heading="Cerrado">Chocolate, nuts and a heavy body. Good for espresso and milk drinks; roast to medium-dark.</hk-card>
        <hk-card heading="Sumatra">Earthy and spicy.</hk-card>
        <hk-card heading="Gesha">Floral and delicate. Brew it as filter, a little cooler than usual, to keep the jasmine.</hk-card>
        <hk-card heading="Tarrazú">Bright and clean.</hk-card>
      </hk-masonry>`, { wide: true }),
  ]),
];

export const NAV_MORE = [
  page('command', 'Navigation', 'Command palette', ['hk-command'], 'search', 'A search box for every action in an app, opened from anywhere with a shortcut. Only rows in view are drawn, so thousands of commands stay fast.', ['Use it in apps with many pages and actions, for people who prefer the keyboard. Keep a visible way to open it too.'], [
    ex('Basic', '`hotkey` opens it anywhere (here Ctrl+J, ⌘J on a Mac; the default is `mod+k`). `select` fires with the chosen value.', `
      <hk-button id="cmd-open" icon="search" variant="outline">Open commands <hk-kbd>Ctrl J</hk-kbd></hk-button>
      <hk-command id="cmd" hotkey="mod+j" items='[{"label":"New order","value":"new-order","group":"Actions","icon":"plus","keys":"N"},{"label":"Import stock","value":"import","group":"Actions","icon":"upload"},{"label":"Export orders","value":"export","group":"Actions","icon":"download"},{"label":"Dashboard","value":"home","group":"Go to","icon":"home","keys":"G H"},{"label":"Orders","value":"orders","group":"Go to","icon":"cart","keys":"G O"},{"label":"Reports","value":"reports","group":"Go to","icon":"chart"},{"label":"Dark mode","value":"dark","group":"Settings","icon":"moon","note":"Theme"},{"label":"Sign out","value":"out","group":"Settings","icon":"lock"}]'></hk-command>`, {
      js: `
        const cmd = root.querySelector('#cmd');
        root.querySelector('#cmd-open').addEventListener('click', () => { cmd.open = true; });
        cmd.addEventListener('select', e => ui.toast('Chose ' + e.detail));`,
      react: `
        import { useState } from 'react';
        import { Button, Command, Kbd, toast } from 'harborkit/react';

        const items = [
          { label: 'New order', value: 'new-order', group: 'Actions', icon: 'plus', keys: 'N' },
          { label: 'Import stock', value: 'import', group: 'Actions', icon: 'upload' },
          { label: 'Dashboard', value: 'home', group: 'Go to', icon: 'home', keys: 'G H' },
          { label: 'Orders', value: 'orders', group: 'Go to', icon: 'cart', keys: 'G O' },
          { label: 'Dark mode', value: 'dark', group: 'Settings', icon: 'moon', note: 'Theme' },
        ];

        export default function Example() {
          const [open, setOpen] = useState(false);
          return (
            <>
              <Button icon="search" variant="outline" onClick={() => setOpen(true)}>Open commands <Kbd>Ctrl J</Kbd></Button>
              <Command open={open} hotkey="mod+j" items={items} onClose={() => setOpen(false)} onSelect={v => toast('Chose ' + v)} />
            </>
          );
        }` }),
  ], { keys: [['Ctrl+K or ⌘K (your `hotkey`)', 'Open or close'], ['Down and Up arrows', 'Move'], ['Home and End', 'First and last'], ['Enter', 'Run the command'], ['Escape', 'Close']] }),

  page('bottom-nav', 'Navigation', 'Bottom navigation', ['hk-bottom-nav'], 'home', 'The tab bar at the bottom of a phone app.', ['Use it on phones for three to five top-level pages. On wide screens, use Nav.'], [
    ex('Basic', 'Set `fixed` to keep it at the bottom of the window. A `badge` of `""` shows a dot.', `
      <div style="max-width:380px;border:1px solid var(--hk-line);border-radius:14px;overflow:hidden">
        <div style="height:120px;display:grid;place-items:center;color:var(--hk-muted)">Page content</div>
        <hk-bottom-nav value="orders" items='[{"label":"Home","icon":"home","value":"home"},{"label":"Orders","icon":"cart","value":"orders","badge":3},{"label":"Alerts","icon":"bell","value":"alerts","badge":""},{"label":"Profile","icon":"user","value":"me"}]'></hk-bottom-nav>
      </div>`),
  ], { keys: [['Tab', 'Move between tabs'], ['Enter or Space', 'Open the tab']] }),

  page('affix', 'Navigation', 'Affix', ['hk-affix'], 'top', 'Keeps its content in view at the top (or bottom) of the window once you scroll past it.', ['Use it for a toolbar or a summary that should stay in reach while people scroll a long page.'], [
    ex('Basic', '`offset` leaves room for a fixed header. It gets the `affixed` attribute and fires `change` when it sticks.', `
      <hk-affix offset="72">
        <hk-stack row gap="8" align="center" style="padding:10px 12px;background:var(--hk-surface);border:1px solid var(--hk-line);border-radius:10px">
          <b style="flex:1">3 orders chosen</b>
          <hk-button size="sm" variant="outline">Print labels</hk-button>
          <hk-button size="sm">Ship</hk-button>
        </hk-stack>
      </hk-affix>
      <p style="color:var(--hk-muted)">Scroll the page: the bar above stays in view under the site header.</p>`),
  ]),
];

export const GENERAL_MORE = [
  page('float-button', 'General', 'Float button', ['hk-float-button'], 'plus', 'A round button that floats over the page. With `items` it opens a set of actions.', ['Use one for the main action on a phone screen, such as New. Do not cover content people need.'], [
    ex('Kinds', '`extended` shows the label, `badge` a count, `tone` danger or neutral. In an app leave out `inline` and set `place`.', `
      <hk-stack row gap="20" align="center" wrap>
        <hk-float-button inline label="New order"></hk-float-button>
        <hk-float-button inline extended icon="edit" label="Write"></hk-float-button>
        <hk-float-button inline icon="bell" tone="neutral" label="Alerts" badge="5"></hk-float-button>
        <hk-float-button inline icon="trash" tone="danger" label="Delete"></hk-float-button>
      </hk-stack>`),
    ex('Speed dial', 'Actions open with a short stagger; `select` fires with the chosen value.', `<div style="height:250px;display:flex;align-items:flex-end;justify-content:flex-end"><hk-float-button inline label="Create" items='[{"label":"Order","icon":"cart","value":"order"},{"label":"Customer","icon":"user","value":"customer"},{"label":"Note","icon":"edit","value":"note"}]'></hk-float-button></div>`),
  ], { keys: [['Enter or Space', 'Open the actions'], ['Up and Down arrows', 'Move between actions'], ['Escape', 'Close']] }),
];

export const FEEDBACK_MORE = [
  page('loading', 'Feedback', 'Loading overlay', ['hk-loading'], 'more', 'Covers part of the page with a spinner while it loads. The content underneath cannot be used meanwhile.', ['Use it when a section reloads in place. For a first load, a skeleton shows the shape better.'], [
    ex('Basic', '`delay` waits before showing so quick loads do not flash. The content is marked busy and cannot be focused.', `
      <hk-stack gap="12">
        <hk-switch id="ld-sw" label="Loading" checked></hk-switch>
        <hk-loading id="ld" loading text="Refreshing stock…">
          <hk-descriptions columns="2" items='[{"label":"Lot","value":"114"},{"label":"Origin","value":"Kenya"},{"label":"Kilos","value":"420"},{"label":"Stage","value":"Roasting"}]'></hk-descriptions>
        </hk-loading>
      </hk-stack>`, {
      js: `root.querySelector('#ld-sw').addEventListener('change', e => { root.querySelector('#ld').loading = e.detail; });`,
      react: `
        import { useState } from 'react';
        import { Descriptions, Loading, Stack, Switch } from 'harborkit/react';

        export default function Example() {
          const [loading, setLoading] = useState(true);
          return (
            <Stack gap={12}>
              <Switch label="Loading" checked={loading} onChange={setLoading} />
              <Loading loading={loading} text="Refreshing stock…">
                <Descriptions columns={2} items={[{ label: 'Lot', value: '114' }, { label: 'Origin', value: 'Kenya' }, { label: 'Kilos', value: '420' }, { label: 'Stage', value: 'Roasting' }]} />
              </Loading>
            </Stack>
          );
        }` }),
  ]),
];
