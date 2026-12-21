import { ex, page } from './kit';

export const GENERAL = [
  page('button', 'General', 'Button', ['hk-button', 'hk-button-group'], 'plus', 'Starts an action, such as saving a form or opening a dialog. One solid button per area shows the main action; the quieter looks are for the rest.', ['Use a solid button for the one main action, and soft, outline or plain ones for the others.', 'Use `href` when the button only goes to another page, so it behaves like a link.', 'Use `tone="danger"` for actions that delete or cannot be undone.'], [
    ex('Variants', 'Four looks, from strongest to quietest: `solid` (the default), `soft`, `outline` and `plain`.', `
      <hk-button>Save order</hk-button>
      <hk-button variant="soft">Duplicate</hk-button>
      <hk-button variant="outline">Preview</hk-button>
      <hk-button variant="plain">Skip</hk-button>`),
    ex('Tones', '`tone="danger"` for destructive actions and `tone="neutral"` for actions that should not draw the eye. Tones combine with every variant.', `
      <hk-stack gap="12">
        <hk-stack row wrap gap="12"><hk-button tone="danger">Delete</hk-button><hk-button tone="danger" variant="soft">Delete</hk-button><hk-button tone="danger" variant="outline">Delete</hk-button><hk-button tone="danger" variant="plain">Delete</hk-button></hk-stack>
        <hk-stack row wrap gap="12"><hk-button tone="neutral">Archive</hk-button><hk-button tone="neutral" variant="soft">Archive</hk-button><hk-button tone="neutral" variant="outline">Archive</hk-button><hk-button tone="neutral" variant="plain">Archive</hk-button></hk-stack>
      </hk-stack>`),
    ex('Sizes', '`size` is `sm`, `md` (the default) or `lg`. The height of every control follows the theme setting *Control height*.', `
      <hk-button size="sm">Small</hk-button>
      <hk-button>Medium</hk-button>
      <hk-button size="lg">Large</hk-button>`),
    ex('Shapes', '`shape` is `round` (pill), `circle` or `square` (for icon-only buttons).', `
      <hk-button shape="round">Round</hk-button>
      <hk-button shape="round" variant="outline" icon="download">Export</hk-button>
      <hk-button shape="circle" icon="plus" label="Add"></hk-button>
      <hk-button shape="circle" variant="soft" icon="heart" label="Like"></hk-button>
      <hk-button shape="square" variant="outline" icon="settings" label="Settings"></hk-button>`),
    ex('Icons', '`icon` puts an icon before the text and `icon-end` after it. A button with only an icon needs a `label` for screen readers.', `
      <hk-button icon="download">Export</hk-button>
      <hk-button variant="outline" icon-end="right">Next step</hk-button>
      <hk-button variant="outline" icon="edit" label="Edit"></hk-button>
      <hk-button variant="soft" icon="trash" tone="danger" label="Delete"></hk-button>`),
    ex('Loading and disabled', 'A loading button shows a spinner and ignores clicks, so a form cannot be sent twice. Click the first button.', `
      <hk-button id="btn-save" icon="check">Save</hk-button>
      <hk-button disabled>Disabled</hk-button>
      <hk-button variant="outline" loading>Loading</hk-button>`, {
      js: `
        const save = root.querySelector('#btn-save');
        save.addEventListener('click', () => {
          save.loading = true;
          setTimeout(() => { save.loading = false; ui.toast('Saved', { tone: 'good' }); }, 1500);
        });`,
      react: `
        import { useState } from 'react';
        import { Button, toast } from 'harborkit/react';

        export default function Example() {
          const [busy, setBusy] = useState(false);
          const save = () => {
            setBusy(true);
            setTimeout(() => { setBusy(false); toast('Saved', { tone: 'good' }); }, 1500);
          };
          return (
            <>
              <Button icon="check" loading={busy} onClick={save}>Save</Button>
              <Button disabled>Disabled</Button>
              <Button variant="outline" loading>Loading</Button>
            </>
          );
        }` }),
    ex('Links', 'With `href` the button is a real link: it can open in a new tab and shows the address on hover. Unsafe addresses such as `javascript:` are refused.', `
      <hk-button href="#/docs/getting-started" icon-end="right">Get started</hk-button>
      <hk-button href="https://developer.mozilla.org/docs/Web/API/Web_components" target="_blank" variant="outline" icon-end="external">About web components</hk-button>`),
    ex('Button group and toggles', 'Join related buttons with `hk-button-group`. `pressed="true"` or `"false"` makes a toggle button that screen readers announce as pressed.', `
      <hk-button-group id="grp-view">
        <hk-button variant="outline" pressed="true">Day</hk-button>
        <hk-button variant="outline" pressed="false">Week</hk-button>
        <hk-button variant="outline" pressed="false">Month</hk-button>
      </hk-button-group>`, {
      js: `
        const buttons = root.querySelectorAll('#grp-view hk-button');
        for (const b of buttons) b.addEventListener('click', () => {
          for (const x of buttons) x.pressed = String(x === b);
        });`,
      react: `
        import { useState } from 'react';
        import { Button, ButtonGroup } from 'harborkit/react';

        export default function Example() {
          const [view, setView] = useState('Day');
          return (
            <ButtonGroup>
              {['Day', 'Week', 'Month'].map(v => (
                <Button key={v} variant="outline" pressed={String(v === view)} onClick={() => setView(v)}>{v}</Button>
              ))}
            </ButtonGroup>
          );
        }` }),
    ex('Full width', '`block` stretches the button to the width of its container, which suits narrow cards and phones.', `
      <div style="max-width:320px">
        <hk-button block>Continue to payment</hk-button>
      </div>`),
  ], { keys: [['Enter or Space', 'Press the focused button'], ['Tab', 'Move to the next button']] }),

  page('icon', 'General', 'Icon', ['hk-icon'], 'star', 'Over 25,000 icons: line icons drawn for HarborKit, plus the Tabler, Lucide, Material Design and Phosphor packs from the `harboricon` package, fetched on first use. Colour, size, line width, turn, mirror, spin and tiles are properties. Browse them all, and draw your own, on the Icons page.', ['Use icons next to text to help people scan, not in place of text that matters.', 'Give an icon on its own a `label`, or hide it if the text beside it already says the same.'], [
    ex('Basic', 'Set `name`. Icons take the colour of the text around them.', `
      <hk-icon name="home"></hk-icon>
      <hk-icon name="search"></hk-icon>
      <hk-icon name="calendar"></hk-icon>
      <hk-icon name="mail"></hk-icon>
      <hk-icon name="settings"></hk-icon>
      <hk-icon name="user"></hk-icon>`),
    ex('Size and colour', '`size` is in pixels. Colour comes from CSS, so the theme colours work in light and dark mode.', `
      <hk-icon name="heart" size="16" style="color:var(--hk-danger)"></hk-icon>
      <hk-icon name="heart" size="24" style="color:var(--hk-danger)"></hk-icon>
      <hk-icon name="heart" size="32" style="color:var(--hk-danger)"></hk-icon>
      <hk-icon name="good" size="32" style="color:var(--hk-good)"></hk-icon>`),
    ex('Icon packs', 'Write `prefix:name` to use any of the 25,000 pack icons: `tabler:`, `lucide:`, `mdi:` and `ph:`. The part of the pack holding the icon is fetched the first time it is used. Every `icon` property of every component takes these names too.', `
      <hk-icon name="tabler:rocket" size="28"></hk-icon>
      <hk-icon name="lucide:coffee" size="28"></hk-icon>
      <hk-icon name="mdi:account-group" size="28"></hk-icon>
      <hk-icon name="ph:credit-card" size="28"></hk-icon>
      <hk-icon name="tabler:brand-github" size="28"></hk-icon>
      <hk-button icon="ph:download-simple-bold">Export</hk-button>`),
    ex('Colour, line width, turn and tiles', '`color` takes any CSS colour, `stroke` sets the line width of outline icons, `rotate` and `flip` turn and mirror, `spin` is for loading, and `background` with `shape` puts the icon on a tile.', `
      <hk-icon name="tabler:heart" size="32" color="#b42318"></hk-icon>
      <hk-icon name="tabler:heart" size="32" color="#b42318" stroke="1"></hk-icon>
      <hk-icon name="tabler:heart" size="32" color="#b42318" stroke="3"></hk-icon>
      <hk-icon name="tabler:arrow-right" size="32" rotate="45"></hk-icon>
      <hk-icon name="tabler:arrow-right" size="32" flip="h"></hk-icon>
      <hk-icon name="lucide:loader-circle" size="32" spin label="Loading"></hk-icon>
      <hk-icon name="mdi:account" size="24" color="#1d6b57" background="#e6f2ee" shape="circle"></hk-icon>
      <hk-icon name="ph:lightning-fill" size="24" color="#fff" background="#c2410c"></hk-icon>`),
    ex('Your own icons', '`registerIcons` adds or replaces icons with SVG path data for a 16 by 16 box, drawn as a 1.5 pixel line.', `
      <hk-icon name="leaf" size="28" label="Leaf" style="color:var(--hk-accent)"></hk-icon>`, {
      js: `
        ui.registerIcons({ leaf: 'M3 13C3 7 7 3 13 3c0 6-4 10-10 10zM3 13l5-5' });
        root.querySelector('hk-icon').refresh();`,
      react: `
        import { Icon, registerIcons } from 'harborkit/react';

        registerIcons({ leaf: 'M3 13C3 7 7 3 13 3c0 6-4 10-10 10zM3 13l5-5' });

        export default function Example() {
          return <Icon name="leaf" size={28} label="Leaf" style={{ color: 'var(--hk-accent)' }} />;
        }` }),
      ex('Sizes from the theme', 'Without `size` an icon is 16 pixels. Common sizes for lists, buttons, headings and empty states.', `
      <hk-stack row wrap gap="20" align="end">
        <hk-icon name="ph:folder-simple" size="14"></hk-icon>
        <hk-icon name="ph:folder-simple" size="16"></hk-icon>
        <hk-icon name="ph:folder-simple" size="20"></hk-icon>
        <hk-icon name="ph:folder-simple" size="24"></hk-icon>
        <hk-icon name="ph:folder-simple" size="32"></hk-icon>
        <hk-icon name="ph:folder-simple" size="48"></hk-icon>
        <hk-icon name="ph:folder-simple" size="64"></hk-icon>
      </hk-stack>`),
    ex('Phosphor weights', 'Phosphor icons come in six weights: add `-thin`, `-light`, `-bold`, `-fill` or `-duotone` to the name (no suffix is regular).', `
      <hk-stack row wrap gap="20">
        <hk-icon name="ph:house-thin" size="32"></hk-icon>
        <hk-icon name="ph:house-light" size="32"></hk-icon>
        <hk-icon name="ph:house" size="32"></hk-icon>
        <hk-icon name="ph:house-bold" size="32"></hk-icon>
        <hk-icon name="ph:house-fill" size="32"></hk-icon>
        <hk-icon name="ph:house-duotone" size="32"></hk-icon>
      </hk-stack>`),
    ex('Theme colours', 'Use the theme variables so icons change with light and dark mode and with your palette.', `
      <hk-stack row wrap gap="16">
        <hk-icon name="tabler:circle-check" size="28" color="var(--hk-good)" label="Done"></hk-icon>
        <hk-icon name="tabler:alert-triangle" size="28" color="var(--hk-warn)" label="Warning"></hk-icon>
        <hk-icon name="tabler:circle-x" size="28" color="var(--hk-danger)" label="Error"></hk-icon>
        <hk-icon name="tabler:info-circle" size="28" color="var(--hk-info)" label="Information"></hk-icon>
        <hk-icon name="tabler:star" size="28" color="var(--hk-accent)" label="Starred"></hk-icon>
        <hk-icon name="tabler:moon" size="28" color="var(--hk-muted)" label="Dark mode"></hk-icon>
      </hk-stack>`),
    ex('Tiles for menus and cards', '`background` and `shape` (`square`, `round` or `circle`) make tiles, which work well as feature or category markers.', `
      <hk-stack row wrap gap="14">
        <hk-icon name="tabler:chart-bar" size="22" color="#1d4ed8" background="#dbeafe" shape="round"></hk-icon>
        <hk-icon name="tabler:users" size="22" color="#047857" background="#d1fae5" shape="round"></hk-icon>
        <hk-icon name="tabler:shopping-cart" size="22" color="#b45309" background="#fef3c7" shape="round"></hk-icon>
        <hk-icon name="tabler:shield-check" size="22" color="#7e22ce" background="#f3e8ff" shape="round"></hk-icon>
        <hk-icon name="tabler:bell" size="22" color="#fff" background="#0f766e" shape="circle"></hk-icon>
        <hk-icon name="tabler:settings" size="22" color="#fff" background="#334155" shape="square"></hk-icon>
      </hk-stack>`),
    ex('Icons in other components', 'Every `icon` property takes the same names: buttons, tags, inputs, menus, tabs, the nav and more.', `
      <hk-stack gap="14">
        <hk-stack row wrap gap="10">
          <hk-button icon="tabler:cloud-upload">Upload</hk-button>
          <hk-button variant="outline" icon="lucide:share-2">Share</hk-button>
          <hk-button variant="soft" icon-end="ph:arrow-right-bold">Continue</hk-button>
          <hk-tag icon="mdi:check-decagram">Verified</hk-tag>
          <hk-badge>New</hk-badge>
        </hk-stack>
        <hk-input label="Search" icon="tabler:search" placeholder="Orders, people, files" style="max-width:320px"></hk-input>
      </hk-stack>`),
    ex('Pick an icon', 'Let people choose an icon with `hk-icon-picker`; it searches all 25,000 icons.', `
      <hk-icon-picker label="Category icon" value="tabler:tag" style="max-width:260px"></hk-icon-picker>`),
], {
    setup: [{
      id: 'install-icons', title: 'Install the icon packs',
      text: 'The 54 line icons are built into `harborkit`. The 25,000 pack icons (`tabler:`, `lucide:`, `mdi:`, `ph:`) live in a separate package, `harboricon`. You do not have to install it: by default HarborKit fetches each icon from the public npm CDN (jsDelivr) the first time it is used. Install it when your app must work offline, behind a firewall, or without outside requests.',
      code: [
        ['npm', 'bash', `npm install harboricon
# or: pnpm add harboricon   yarn add harboricon`],
        ['Serve the files', 'js', `// 1. Copy node_modules/harboricon/icons to your public folder (for example /icons/)
//    Vite: put it in public/icons, or use vite-plugin-static-copy
// 2. Tell HarborKit where they are, once, before the first icon draws:
import { setIconBase } from 'harborkit';
setIconBase('/icons/');`],
        ['Bundle one pack', 'js', `// Put one whole pack in your bundle (no requests at all)
import { registerIconSet } from 'harborkit';
import tabler from 'harboricon/icons/tabler.json';
registerIconSet(tabler);   // now <hk-icon name="tabler:rocket"> draws at once`],
        ['React', 'tsx', `import { Icon, setIconBase } from 'harborkit/react';

setIconBase('/icons/'); // only if you serve the harboricon files yourself

export default function App() {
  return <Icon name="ph:lightning-fill" size={24} color="var(--hk-accent)" />;
}`],
        ['Script tag', 'html', `<script type="module" src="https://cdn.jsdelivr.net/npm/harborkit/dist/harborkit.js"></script>
<!-- pack icons load from https://cdn.jsdelivr.net/npm/harboricon/icons/ by default -->
<hk-icon name="tabler:rocket" size="24"></hk-icon>`],
      ],
    }],
  }),

  page('copy', 'General', 'Copy', ['hk-copy'], 'copy', 'A button that copies a piece of text and confirms it worked.', ['Use it for things people paste elsewhere: install commands, links, keys and IDs.'], [
    ex('Basic', 'Put the text to copy in `text`. The button shows "Copied" for a moment.', `
      <hk-copy text="npm install harborkit"></hk-copy>`),
    ex('Custom label', 'The `copied` event fires after a successful copy.', `
      <hk-stack row gap="12">
        <code>https://example.com/invite/7Q2K</code>
        <hk-copy text="https://example.com/invite/7Q2K" label="Copy invite link"></hk-copy>
      </hk-stack>`),
  ]),

  page('code', 'General', 'Code', ['hk-code'], 'code', 'A block of code with colours, optional line numbers and a copy button. This site uses it for every example.', ['Use it to show commands, settings or code people copy.', 'Set `language` so the colours match the code.'], [
    ex('Basic', 'Write the code inside the element, or set `code`. Indentation shared by every line is removed.', `
      <hk-code language="ts">
        import { setTheme } from 'harborkit';

        // Only what you change; the rest stays as it is.
        setTheme({ accent: '#27407a', radius: 6 });
      </hk-code>`),
    ex('Languages', '`html`, `vue`, `js`, `ts`, `jsx`, `tsx`, `css`, `json`, `py` and `sh` have their own colours.', `
      <hk-stack gap="12">
        <hk-code language="py" label="app.py">
          @app.get("/orders/{order_id}")
          def order(order_id: int):
              return {"id": order_id, "status": "packed"}  # sent as JSON
        </hk-code>
        <hk-code language="sh">npm install harborkit --save</hk-code>
      </hk-stack>`),
    ex('Line numbers and wrapping', '`numbers` counts lines and `wrap` breaks long lines instead of scrolling.', `
      <hk-code language="css" numbers wrap>
        :root {
          --hk-accent: #a8482a;   /* buttons, links, focus rings */
          --hk-radius: 14px;      /* cards and panels */
          --hk-control-height: 40px;
        }
      </hk-code>`),
  ]),

  page('kbd', 'General', 'Keyboard key', ['hk-kbd'], 'menu', 'Shows a key or a shortcut.', ['Use it in help text and menus to show keyboard shortcuts.'], [
    ex('Shortcuts', 'One element per key.', `
      <p>Press <hk-kbd>Ctrl</hk-kbd> + <hk-kbd>K</hk-kbd> to search, or <hk-kbd>/</hk-kbd> on its own.</p>
      <p>Undo with <hk-kbd>Ctrl</hk-kbd> + <hk-kbd>Z</hk-kbd>.</p>`),
  ]),
];

export const LAYOUT = [
  page('stack', 'Layout', 'Stack', ['hk-stack'], 'menu', 'Puts its children in a column or a row with an even gap between them.', ['Use it instead of margins to space a group of elements.', 'Use `row` and `wrap` for a line of buttons or tags that wraps on small screens.'], [
    ex('Column', 'The default. `gap` is in pixels.', `
      <hk-stack gap="12">
        <hk-input label="Name"></hk-input>
        <hk-input label="Email" type="email"></hk-input>
        <hk-button>Save</hk-button>
      </hk-stack>`),
    ex('Row', '`row` lines children up and centres them; `wrap` lets them flow onto the next line.', `
      <hk-stack row wrap gap="8">
        <hk-tag>Organic</hk-tag><hk-tag>Washed</hk-tag><hk-tag>Natural</hk-tag><hk-tag>Honey</hk-tag><hk-tag>Decaf</hk-tag>
      </hk-stack>`),
    ex('Alignment', '`justify` and `align` take any CSS value, such as `space-between`.', `
      <hk-stack row justify="space-between" style="padding:12px;border:1px dashed var(--hk-edge);border-radius:8px">
        <b>Basket (3)</b>
        <hk-button size="sm">Check out</hk-button>
      </hk-stack>`),
  ]),

  page('columns', 'Layout', 'Columns', ['hk-columns'], 'grid', 'Equal columns that drop to fewer as space runs out, with no media queries.', ['Use it for cards, form fields and dashboards that should fill the width and fold on phones.'], [
    ex('Responsive columns', '`min` is the narrowest a column may be. Resize the window to watch them fold.', `
      <hk-columns min="160" gap="12">
        <hk-card><hk-stat label="Orders" value="128"></hk-stat></hk-card>
        <hk-card><hk-stat label="Revenue" value="$9,410"></hk-stat></hk-card>
        <hk-card><hk-stat label="Returns" value="4"></hk-stat></hk-card>
        <hk-card><hk-stat label="New customers" value="23"></hk-stat></hk-card>
      </hk-columns>`, { wide: true }),
  ]),

  page('split', 'Layout', 'Split', ['hk-split'], 'layers', 'Two panes with a line between them that people can drag or move with the arrow keys.', ['Use it for a list next to its details, or code next to a preview.'], [
    ex('Side by side', 'Put content in the `start` and `end` slots. `position` is the share of the first pane in percent.', `
      <hk-split position="35" style="height:180px;border:1px solid var(--hk-line);border-radius:8px">
        <div slot="start" style="padding:16px">Inbox<br>Sent<br>Archive</div>
        <div slot="end" style="padding:16px">Choose a folder to see its messages.</div>
      </hk-split>`, { wide: true }),
    ex('Stacked', '`vertical` puts one pane above the other.', `
      <hk-split vertical position="60" style="height:240px;border:1px solid var(--hk-line);border-radius:8px">
        <div slot="start" style="padding:16px">Editor</div>
        <div slot="end" style="padding:16px">Console</div>
      </hk-split>`),
  ], { keys: [['Left or Up arrow', 'Move the line back 2%'], ['Right or Down arrow', 'Move the line forward 2%']] }),

  page('divider', 'Layout', 'Divider', ['hk-divider'], 'minus', 'A line between sections, with optional text in the middle.', ['Use it to split a long form or list into parts.'], [
    ex('Plain and with text', '`label` puts text in the middle of the line.', `
      <p>Pay with a card</p>
      <hk-divider label="or"></hk-divider>
      <p>Pay by bank transfer</p>
      <hk-divider></hk-divider>
      <p>Questions? Write to the shop.</p>`),
    ex('Dashed and aligned text', '`dashed` draws a dashed line; `align` puts the text at the `start`, `center` or `end`.', `
      <hk-divider label="Shipping" align="start"></hk-divider>
      <hk-divider label="Payment" dashed></hk-divider>
      <hk-divider label="Review" align="end"></hk-divider>`),
    ex('Vertical', '`vertical` separates items in a row.', `
      <hk-stack row gap="0"><a href="#/">Home</a><hk-divider vertical></hk-divider><a href="#/components">Components</a><hk-divider vertical></hk-divider><a href="#/playground">Playground</a></hk-stack>`),
  ]),

  page('card', 'Layout', 'Card', ['hk-card'], 'layers', 'A box that groups content about one subject.', ['Use cards for items in a grid, summaries on a dashboard, or one group of settings.'], [
    ex('Basic', '`heading` adds a title. Buttons in the `actions` slot sit across from it.', `
      <hk-card heading="Kenya AA, lot 114" style="max-width:360px">
        <hk-button slot="actions" size="sm" variant="plain" icon="more" label="More"></hk-button>
        Washed, grown at 1,700 metres near Nyeri. Blackcurrant and brown sugar.
      </hk-card>`),
    ex('Picture and footer', 'The `media` slot runs to the edges; the `footer` slot has its own line.', `
      <hk-card heading="Harbour roastery" style="max-width:340px">
        <img slot="media" src="./photos/2.svg" alt="Harbour at sunset" style="aspect-ratio:16/9;object-fit:cover">
        Open every day from 7 until 3.
        <hk-stack slot="footer" row justify="space-between"><small>2.1 km away</small><hk-button size="sm" variant="soft">Directions</hk-button></hk-stack>
      </hk-card>`),
    ex('Flat', '`flat` removes the shadow, for cards inside other panels.', `
      <hk-card flat heading="Notifications">Email me when an order ships.</hk-card>`),
    ex('Hoverable', '`hoverable` lifts the card when the mouse is over it, for cards that open something.', `
      <hk-columns min="180">
        <hk-card hoverable heading="Kenya AA">Blackcurrant, brown sugar.</hk-card>
        <hk-card hoverable heading="Brazil Cerrado">Chocolate, hazelnut.</hk-card>
      </hk-columns>`),
  ]),
];

export const NAVIGATION = [
  page('nav', 'Navigation', 'Nav', ['hk-nav'], 'menu', 'A side menu for an app or a documentation site, like the one on the left of this page. With a header and footer it becomes a full-height vertical bar.', ['Use it for the main sections of an app.', 'Use groups to sort a long list, and `filter` to let people search it.', 'For a narrow vertical bar of icons use Nav rail, and for links across the top use Navigation bar: all three take the same `items`.'], [
    ex('Groups and badges', '`items` holds the menu. An item with `group: true` is a heading; `badge` adds a small label. `value` marks the current page.', `
      <hk-nav style="max-width:260px" value="orders" items='[{"label":"Shop","group":true,"children":[{"label":"Dashboard","value":"home","icon":"home"},{"label":"Orders","value":"orders","icon":"cart","badge":"12"},{"label":"Products","value":"products","icon":"layers"}]},{"label":"Admin","group":true,"children":[{"label":"Team","value":"team","icon":"user"},{"label":"Billing","value":"billing","icon":"lock","disabled":true}]}]'></hk-nav>`),
    ex('Parent and child colours', 'Group headings stand apart from the pages under them: by default (`groups="tinted"`) a heading is set in the accent colour on a tinted band, and its items are indented on a guide line in a softer text colour. Change the colours with `--hk-nav-group`, `--hk-nav-group-bg`, `--hk-nav-child` and `--hk-nav-guide`, or use `groups="plain"` for quiet text headings.', `
      <hk-columns min="220" gap="16">
        <hk-nav collapsible counts value="orders" items='[{"label":"Shop","group":true,"icon":"cart","children":[{"label":"Dashboard","value":"home","icon":"home"},{"label":"Orders","value":"orders","icon":"cart"},{"label":"Products","value":"products","icon":"layers"}]},{"label":"Admin","group":true,"icon":"settings","children":[{"label":"Users","value":"users","icon":"user"},{"label":"Billing","value":"billing","icon":"file"}]}]'></hk-nav>
        <hk-nav collapsible counts value="users" style="--hk-nav-group:#8a3b12;--hk-nav-group-bg:#f6e3d6;--hk-nav-child:#55606e;--hk-nav-guide:#e0a87f" items='[{"label":"Shop","group":true,"icon":"cart","children":[{"label":"Dashboard","value":"home","icon":"home"},{"label":"Orders","value":"orders","icon":"cart"}]},{"label":"Admin","group":true,"icon":"settings","children":[{"label":"Users","value":"users","icon":"user"},{"label":"Billing","value":"billing","icon":"file"}]}]'></hk-nav>
        <hk-nav groups="plain" value="orders" items='[{"label":"Shop","group":true,"children":[{"label":"Dashboard","value":"home","icon":"home"},{"label":"Orders","value":"orders","icon":"cart"}]},{"label":"Admin","group":true,"children":[{"label":"Users","value":"users","icon":"user"}]}]'></hk-nav>
      </hk-columns>`),
    ex('Full-height bar', 'Put a logo in `slot="header"` and the signed-in user in `slot="footer"`: the menu fills the height between them and scrolls on its own, with the footer pinned to the bottom. For a narrow bar of icons with names underneath, use Nav rail; for links across the top, Navigation bar.', `
      <div style="height:440px;width:260px;display:flex;padding:10px;border:1px solid var(--hk-line);border-radius:10px;background:var(--hk-surface)">
        <hk-nav style="flex:1;min-width:0" collapsible value="orders" items='[{"label":"Shop","group":true,"children":[{"label":"Dashboard","value":"home","icon":"home"},{"label":"Orders","value":"orders","icon":"cart","badge":4},{"label":"Products","value":"products","icon":"layers"},{"label":"Customers","value":"customers","icon":"user"}]},{"label":"Admin","group":true,"children":[{"label":"Reports","value":"reports","icon":"chart"},{"label":"Billing","value":"billing","icon":"file"},{"label":"Settings","value":"settings","icon":"settings"}]}]'>
          <hk-stack slot="header" row gap="10" align="center"><hk-avatar name="Roastery" shape="rounded" color="#1d6b57" size="32"></hk-avatar><b>Roastery</b></hk-stack>
          <hk-stack slot="footer" row gap="10" align="center">
            <hk-avatar name="Ana Lima" size="32" status="online"></hk-avatar>
            <div style="flex:1;min-width:0;line-height:1.3"><b>Ana Lima</b><br><small style="color:var(--hk-muted)">Head roaster</small></div>
            <hk-button variant="plain" size="sm" icon="settings" label="Account settings"></hk-button>
          </hk-stack>
        </hk-nav>
      </div>`),
    ex('Nested items', 'Items with `children` open and close. The branch holding the current item opens by itself.', `
      <hk-nav style="max-width:260px" value="kenya" items='[{"label":"Stock","icon":"folder","children":[{"label":"Africa","children":[{"label":"Kenya","value":"kenya"},{"label":"Ethiopia","value":"ethiopia"}]},{"label":"Americas","children":[{"label":"Brazil","value":"brazil"}]}]},{"label":"Reports","icon":"chart","value":"reports"}]'></hk-nav>`),
    ex('Collapsed and filtered', 'With `collapsed` only icons show and nested items open in a small panel. `filter` hides items that do not match.', `
      <hk-stack gap="12" style="max-width:260px">
        <hk-stack row gap="8"><hk-switch id="nav-small" label="Icons only"></hk-switch></hk-stack>
        <hk-input id="nav-find" type="search" size="sm" placeholder="Filter the menu" clearable></hk-input>
        <hk-nav id="nav-demo" value="orders" items='[{"label":"Dashboard","value":"home","icon":"home"},{"label":"Orders","value":"orders","icon":"cart","badge":"12"},{"label":"Stock","icon":"folder","children":[{"label":"Kenya","value":"kenya"},{"label":"Brazil","value":"brazil"}]},{"label":"Settings","value":"settings","icon":"settings"}]'></hk-nav>
      </hk-stack>`, {
      js: `
        const nav = root.querySelector('#nav-demo');
        root.querySelector('#nav-small').addEventListener('change', e => { nav.collapsed = e.detail; });
        root.querySelector('#nav-find').addEventListener('input', e => { nav.filter = e.detail; });
        nav.addEventListener('change', e => ui.toast('Go to ' + e.detail));`,
      react: `
        import { useState } from 'react';
        import { Input, Nav, Stack, Switch, toast } from 'harborkit/react';

        const items = [
          { label: 'Dashboard', value: 'home', icon: 'home' },
          { label: 'Orders', value: 'orders', icon: 'cart', badge: '12' },
          { label: 'Stock', icon: 'folder', children: [{ label: 'Kenya', value: 'kenya' }, { label: 'Brazil', value: 'brazil' }] },
          { label: 'Settings', value: 'settings', icon: 'settings' },
        ];

        export default function Example() {
          const [small, setSmall] = useState(false), [find, setFind] = useState(''), [page, setPage] = useState('orders');
          return (
            <Stack gap={12} style={{ maxWidth: 260 }}>
              <Switch label="Icons only" checked={small} onChange={setSmall} />
              <Input type="search" size="sm" placeholder="Filter the menu" clearable onInput={setFind} />
              <Nav items={items} value={page} collapsed={small} filter={find} onChange={v => { setPage(v); toast('Go to ' + v); }} />
            </Stack>
          );
        }` }),
  ]),

  page('anchor', 'Navigation', 'Anchor', ['hk-anchor'], 'menu', 'A table of contents that follows the reader, like the one on the right of this page. The heading in view is marked as you scroll.', ['Use it on long pages with several sections.', 'Set `offset` to the height of any bar fixed at the top of the page.'], [
    ex('This page', 'Each item points at an element id. Clicking scrolls there smoothly and moves keyboard focus.', `
      <hk-anchor offset="80" label="Jump to" items='[{"id":"when","label":"When to use"},{"id":"examples","label":"Examples"},{"id":"api","label":"API"}]'></hk-anchor>`),
  ]),

  page('breadcrumbs', 'Navigation', 'Breadcrumbs', ['hk-breadcrumbs'], 'right', 'Shows where the current page sits and links back up the way.', ['Use it in apps with more than two levels of pages.'], [
    ex('Basic', 'The last item is the current page and is not a link.', `
      <hk-breadcrumbs items='[{"label":"Stock","href":"#/components"},{"label":"Kenya","href":"#/components"},{"label":"Lot 114"}]'></hk-breadcrumbs>`),
  ]),

  page('menu', 'Navigation', 'Menu', ['hk-menu'], 'more', 'A list of actions that opens from a button.', ['Use it to tuck away actions that do not need a button of their own.'], [
    ex('Actions', 'Put the button inside; set `items`. `-` draws a line; `note` shows a shortcut.', `
      <hk-menu id="menu-a" items='[{"label":"Edit","icon":"edit","note":"E"},{"label":"Duplicate","icon":"copy","note":"D"},{"label":"Archive","disabled":true},"-",{"label":"Delete","icon":"trash","danger":true}]'>
        <hk-button variant="outline" icon-end="down">Actions</hk-button>
      </hk-menu>`, {
      js: `root.querySelector('#menu-a').addEventListener('select', e => ui.toast('You chose ' + e.detail));`,
      react: `
        import { Button, Menu, toast } from 'harborkit/react';

        const items = [
          { label: 'Edit', icon: 'edit', note: 'E' },
          { label: 'Duplicate', icon: 'copy', note: 'D' },
          { label: 'Archive', disabled: true },
          '-' as const,
          { label: 'Delete', icon: 'trash', danger: true },
        ];

        export default function Example() {
          return (
            <Menu items={items} onSelect={v => toast('You chose ' + v)}>
              <Button variant="outline" iconEnd="down">Actions</Button>
            </Menu>
          );
        }` }),
    ex('Icon trigger', '`align="end"` lines the menu up with the right edge of the button.', `
      <hk-menu align="end" items='[{"label":"Rename","value":"rename"},{"label":"Move to folder","value":"move"},{"label":"Download","value":"download","icon":"download"}]'>
        <hk-button variant="plain" icon="more" label="More actions"></hk-button>
      </hk-menu>`),
  ], { keys: [['Enter, Space or Down arrow', 'Open the menu'], ['Up and Down arrows', 'Move between items'], ['Home and End', 'First and last item'], ['A letter', 'Jump to the item starting with it'], ['Escape', 'Close and return to the button']] }),

  page('pagination', 'Navigation', 'Pagination', ['hk-pagination'], 'more', 'Moves between pages of results.', ['Use it when results are split into pages. For long lists people scroll, prefer a virtual list.'], [
    ex('Basic', '`pages` is the total and `page` the current one, counting from 1.', `
      <hk-pagination pages="5" page="2"></hk-pagination>`),
    ex('Many pages', 'Far pages fold into an ellipsis.', `
      <hk-stack gap="8">
        <hk-pagination id="pg" pages="48" page="12"></hk-pagination>
        <small id="pg-out">Page 12 of 48</small>
      </hk-stack>`, {
      js: `root.querySelector('#pg').addEventListener('change', e => { root.querySelector('#pg-out').textContent = 'Page ' + e.detail + ' of 48'; });`,
      react: `
        import { useState } from 'react';
        import { Pagination, Stack } from 'harborkit/react';

        export default function Example() {
          const [page, setPage] = useState(12);
          return (
            <Stack gap={8}>
              <Pagination pages={48} page={page} onChange={setPage} />
              <small>Page {page} of 48</small>
            </Stack>
          );
        }` }),
  ]),

  page('stepper', 'Navigation', 'Stepper', ['hk-stepper'], 'check', 'Shows progress through a task with several steps: where people are, what is done and what is left.', ['Use it for checkouts, sign-ups and other tasks done in order.', 'Keep steps few (three to six) and their titles short; put detail in `description`.', 'Use `clickable` when people may go back to an earlier step, and `linear` so they cannot skip ahead.'], [
    ex('Steps', '`current` counts from 0. Steps before it are marked done.', `
      <hk-stack gap="20">
        <hk-stepper id="st" steps='["Basket","Delivery","Payment","Done"]' current="1"></hk-stepper>
        <hk-stack row gap="8"><hk-button id="st-back" variant="outline">Back</hk-button><hk-button id="st-next">Next</hk-button></hk-stack>
      </hk-stack>`, {
      wide: true,
      js: `
        const s = root.querySelector('#st');
        root.querySelector('#st-next').addEventListener('click', () => { s.current = Math.min(4, s.current + 1); });
        root.querySelector('#st-back').addEventListener('click', () => { s.current = Math.max(0, s.current - 1); });`,
      react: `
        import { useState } from 'react';
        import { Button, Stack, Stepper } from 'harborkit/react';

        export default function Example() {
          const [step, setStep] = useState(1);
          return (
            <Stack gap={20}>
              <Stepper steps={['Basket', 'Delivery', 'Payment', 'Done']} current={step} />
              <Stack row gap={8}>
                <Button variant="outline" onClick={() => setStep(Math.max(0, step - 1))}>Back</Button>
                <Button onClick={() => setStep(Math.min(4, step + 1))}>Next</Button>
              </Stack>
            </Stack>
          );
        }` }),
    ex('Descriptions and icons', 'A step can be an object with `title`, `description` and `icon`. Finished steps still show a tick.', `
      <hk-stepper current="2" steps='[{"title":"Account","description":"Email and password","icon":"user"},{"title":"Company","description":"Name and address","icon":"home"},{"title":"Plan","description":"Pick a plan","icon":"star"},{"title":"Payment","description":"Card details","icon":"cart"}]'></hk-stepper>`, { wide: true }),
    ex('Vertical', '`vertical` puts the steps under each other. It suits a side column or a phone, and leaves room for longer descriptions.', `
      <hk-stepper vertical current="1" steps='[{"title":"Order placed","description":"Monday 09:12. We have your order and payment."},{"title":"Packed","description":"Your parcel is being packed at the warehouse in Leeds."},{"title":"On its way","description":"The courier will email a delivery window."},{"title":"Delivered"}]'></hk-stepper>`),
    ex('Wizard with clickable steps', 'With `clickable` people can click a step to go back to it; `linear` stops them jumping ahead to steps they have not reached. `change` fires with the index of the step.', `
      <hk-stack gap="20">
        <hk-stepper id="wz" clickable linear steps='["Your details","Address","Review"]' current="0"></hk-stepper>
        <hk-card id="wz-panel">Step 1: tell us your name and email.</hk-card>
        <hk-stack row gap="8"><hk-button id="wz-back" variant="outline">Back</hk-button><hk-button id="wz-next">Next</hk-button></hk-stack>
      </hk-stack>`, {
      wide: true,
      js: `
        const s = root.querySelector('#wz'), panel = root.querySelector('#wz-panel');
        const text = ['Step 1: tell us your name and email.', 'Step 2: where should we send it?', 'Step 3: check everything, then send.', 'All done. Thank you!'];
        const show = () => { panel.textContent = text[s.current]; };
        s.addEventListener('change', () => requestAnimationFrame(show));
        root.querySelector('#wz-next').addEventListener('click', () => { s.current = Math.min(3, s.current + 1); show(); });
        root.querySelector('#wz-back').addEventListener('click', () => { s.current = Math.max(0, s.current - 1); show(); });`,
      react: `
        import { useState } from 'react';
        import { Button, Card, Stack, Stepper } from 'harborkit/react';

        const text = ['Step 1: tell us your name and email.', 'Step 2: where should we send it?', 'Step 3: check everything, then send.', 'All done. Thank you!'];

        export default function Example() {
          const [step, setStep] = useState(0);
          return (
            <Stack gap={20}>
              <Stepper clickable linear steps={['Your details', 'Address', 'Review']} current={step} onChange={i => setStep(i)} />
              <Card>{text[step]}</Card>
              <Stack row gap={8}>
                <Button variant="outline" onClick={() => setStep(Math.max(0, step - 1))}>Back</Button>
                <Button onClick={() => setStep(Math.min(3, step + 1))}>Next</Button>
              </Stack>
            </Stack>
          );
        }` }),
    ex('A problem on a step', '`status="error"` or `status="warn"` marks the current step. A step object can also carry its own `status`, and `disabled` greys out a step that does not apply.', `
      <hk-stack gap="28">
        <hk-stepper current="1" status="error" steps='[{"title":"Upload"},{"title":"Check","description":"2 rows have no price"},{"title":"Import"}]'></hk-stepper>
        <hk-stepper current="2" steps='[{"title":"Details"},{"title":"Documents","status":"warn","description":"One file is missing"},{"title":"Sign"},{"title":"Insurance","disabled":true,"description":"Not needed"}]'></hk-stepper>
      </hk-stack>`, { wide: true }),
    ex('Dots, bar and small', '`variant="dots"` uses small markers, `variant="bar"` a segmented progress bar, and `size="sm"` makes the numbers smaller.', `
      <hk-stack gap="28">
        <hk-stepper variant="dots" current="2" steps='["Cart","Shipping","Payment","Review","Done"]'></hk-stepper>
        <hk-stepper variant="bar" current="1" steps='[{"title":"Profile","description":"Done"},{"title":"Team","description":"In progress"},{"title":"Billing"}]'></hk-stepper>
        <hk-stepper size="sm" current="3" steps='["One","Two","Three","Four","Five","Six"]'></hk-stepper>
      </hk-stack>`, { wide: true }),
    ex('All done', 'Set `current` to the number of steps when every step is finished.', `
      <hk-stepper current="3" steps='["Basket","Delivery","Payment"]'></hk-stepper>`, { wide: true }),
  ]),

  page('tabs', 'Navigation', 'Tabs', ['hk-tabs', 'hk-tab'], 'folder', 'Switches between views of the same subject without leaving the page.', ['Use tabs for content at the same level. Do not use them for steps that must be done in order.'], [
    ex('Basic', 'Each `hk-tab` is one panel; its `label` names the tab.', `
      <hk-tabs>
        <hk-tab label="Details">Grown at 1,700 metres near Nyeri.</hk-tab>
        <hk-tab label="Cupping">Blackcurrant, tomato, brown sugar.</hk-tab>
        <hk-tab label="History">Bought in October.</hk-tab>
      </hk-tabs>`),
    ex('Icons, disabled and events', 'Give tabs a `name` to use as the value. `change` fires with it.', `
      <hk-stack gap="8">
        <hk-tabs id="tb" value="stock">
          <hk-tab name="stock" label="Stock" icon="layers">120 bags in the warehouse.</hk-tab>
          <hk-tab name="orders" label="Orders" icon="cart">8 open orders.</hk-tab>
          <hk-tab name="prices" label="Prices" disabled></hk-tab>
        </hk-tabs>
        <small id="tb-out">Showing stock</small>
      </hk-stack>`, {
      js: `root.querySelector('#tb').addEventListener('change', e => { root.querySelector('#tb-out').textContent = 'Showing ' + e.detail; });`,
      react: `
        import { useState } from 'react';
        import { Stack, Tab, Tabs } from 'harborkit/react';

        export default function Example() {
          const [tab, setTab] = useState('stock');
          return (
            <Stack gap={8}>
              <Tabs value={tab} onChange={setTab}>
                <Tab name="stock" label="Stock" icon="layers">120 bags in the warehouse.</Tab>
                <Tab name="orders" label="Orders" icon="cart">8 open orders.</Tab>
                <Tab name="prices" label="Prices" disabled />
              </Tabs>
              <small>Showing {tab}</small>
            </Stack>
          );
        }` }),
  ], { keys: [['Left and Right arrows', 'Previous and next tab'], ['Home and End', 'First and last tab'], ['Tab', 'Move into the open panel']] }),

  page('back-top', 'Navigation', 'Back to top', ['hk-back-top'], 'top', 'A button that appears once people have scrolled down, and takes them back to the top. A ring round it fills as they read, so it also shows how far down they are.', ['Use it on long pages and long scrolling panels. This site has one: scroll down and it appears in the bottom corner.', 'Use `target` when a box scrolls instead of the page, such as a side panel or a chat.'], [
    ex('On the page', '`threshold` is how far down, in pixels, the button appears. It is fixed to the corner of the window, so the live one is the button on this site: scroll down.', `
      <hk-back-top threshold="400"></hk-back-top>`, { demo: `<p>Scroll down this page: the green button in the bottom corner, with a ring that fills as you read, is a <code>hk-back-top</code>.</p>` }),
    ex('Inside a scrolling box', 'Give `target` a CSS selector for the box that scrolls, and put the element last inside that box. `text` adds a word next to the arrow. Scroll the box.', `
      <div id="bt-box" style="height:260px;overflow:auto;border:1px solid var(--hk-line);border-radius:var(--hk-radius);padding:16px 20px">
        <h3 style="margin-top:0">Delivery terms</h3>
        <p>Orders placed before 2 pm on a working day leave our warehouse the same day. Orders placed later, or at the weekend, leave on the next working day.</p>
        <p>Standard delivery takes two to four working days. Express delivery arrives the next working day when ordered before 2 pm.</p>
        <p>We send an email with a tracking link as soon as the parcel leaves us. The courier sends a one-hour delivery window on the morning of delivery.</p>
        <p>If nobody is in, the courier leaves a card and tries again the next working day. After two tries the parcel goes to the nearest pick-up point for seven days.</p>
        <p>Large items are delivered to the ground floor unless you book the two-person service, which carries them to the room of your choice.</p>
        <p>Returns are free within 30 days. Print the label from your account, pack the item in its box, and drop it at any pick-up point.</p>
        <p>Refunds reach your card within five working days of the item arriving back with us.</p>
        <hk-back-top target="#bt-box" threshold="120" text="Top" offset="16"></hk-back-top>
      </div>`, { wide: true }),
    ex('Looks', '`variant` is `solid` (default), `soft` or `outline`; `shape="square"` rounds the corners less; `position` is `end`, `start` or `center`; `progress` turns the reading ring off when removed. These boxes have `threshold="0"`, so the buttons show at once.', `
      <hk-columns min="200">
        <div id="bt-a" style="height:160px;overflow:auto;border:1px solid var(--hk-line);border-radius:var(--hk-radius);padding:12px"><p style="height:400px;margin:0">soft, end</p><hk-back-top target="#bt-a" threshold="0" variant="soft" offset="12"></hk-back-top></div>
        <div id="bt-b" style="height:160px;overflow:auto;border:1px solid var(--hk-line);border-radius:var(--hk-radius);padding:12px"><p style="height:400px;margin:0">outline, square, centre</p><hk-back-top target="#bt-b" threshold="0" variant="outline" shape="square" position="center" offset="12"></hk-back-top></div>
        <div id="bt-c" style="height:160px;overflow:auto;border:1px solid var(--hk-line);border-radius:var(--hk-radius);padding:12px"><p style="height:400px;margin:0">solid with text, start</p><hk-back-top target="#bt-c" threshold="0" text="Back to top" position="start" offset="12"></hk-back-top></div>
      </hk-columns>`, { wide: true }),
  ]),

  page('tour', 'Navigation', 'Tour', ['hk-tour'], 'info', 'Walks someone through a page one element at a time, with the rest of the page dimmed.', ['Use a short tour, three to five steps, to introduce a new screen or feature.'], [
    ex('Basic', 'Each step points at an element with a CSS selector. A step without a target sits in the middle.', `
      <hk-stack row wrap gap="12">
        <hk-button id="tour-go" icon="play">Start the tour</hk-button>
        <hk-input id="tour-a" placeholder="Search orders" style="width:200px"></hk-input>
        <hk-button id="tour-b" variant="outline" icon="download">Export</hk-button>
      </hk-stack>
      <hk-tour id="tour" steps='[{"title":"Welcome","text":"Three quick tips about this screen."},{"target":"#tour-a","title":"Search","text":"Find any order by number or customer."},{"target":"#tour-b","title":"Export","text":"Download the orders as a spreadsheet.","side":"top"}]'></hk-tour>`, {
      js: `root.querySelector('#tour-go').addEventListener('click', () => { const t = root.querySelector('#tour'); t.current = 0; t.open = true; });`,
      react: `
        import { useState } from 'react';
        import { Button, Input, Stack, Tour } from 'harborkit/react';

        const steps = [
          { title: 'Welcome', text: 'Three quick tips about this screen.' },
          { target: '#tour-a', title: 'Search', text: 'Find any order by number or customer.' },
          { target: '#tour-b', title: 'Export', text: 'Download the orders as a spreadsheet.', side: 'top' as const },
        ];

        export default function Example() {
          const [open, setOpen] = useState(false), [step, setStep] = useState(0);
          return (
            <>
              <Stack row wrap gap={12}>
                <Button icon="play" onClick={() => { setStep(0); setOpen(true); }}>Start the tour</Button>
                <Input id="tour-a" placeholder="Search orders" style={{ width: 200 }} />
                <Button id="tour-b" variant="outline" icon="download">Export</Button>
              </Stack>
              <Tour steps={steps} open={open} current={step} onChange={setStep} onFinish={() => setOpen(false)} onClose={() => setOpen(false)} />
            </>
          );
        }` }),
  ], { keys: [['Right and Left arrows', 'Next and previous step'], ['Tab', 'Move between the tour buttons'], ['Escape', 'Close the tour']] }),
];
