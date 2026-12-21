import { ex, page } from './kit';

const WEEKS = `{"labels":["Wk 1","Wk 2","Wk 3","Wk 4","Wk 5","Wk 6","Wk 7","Wk 8"],"series":[{"name":"Kenya","values":[320,340,310,380,420,410,450,480]},{"name":"Brazil","values":[510,490,530,520,560,600,580,620]},{"name":"Peru","values":[180,210,240,220,260,250,300,320]}]}`;
const QUARTERS = `{"labels":["Q1","Q2","Q3","Q4"],"series":[{"name":"Cafés","values":[42,48,51,60]},{"name":"Online","values":[28,35,33,41]},{"name":"Wholesale","values":[18,16,22,25]}]}`;
const BOARD = `[{"id":"todo","title":"To roast","cards":[{"id":"l118","title":"Lot 118 · Kenya AA","text":"60 kg, light roast for filter","tag":"Filter","tone":"info"},{"id":"l121","title":"Lot 121 · Huila","tag":"Espresso","tone":"warn"},{"id":"l122","title":"Lot 122 · Cerrado","text":"House blend base"}]},{"id":"roasting","title":"Roasting","limit":2,"cards":[{"id":"l114","title":"Lot 114 · Yirgacheffe","text":"Batch 2 of 3","tag":"Filter","tone":"info"}]},{"id":"resting","title":"Resting","cards":[{"id":"l110","title":"Lot 110 · Sumatra","text":"Ready Thursday","tag":"Espresso","tone":"warn"}]},{"id":"packed","title":"Packed","cards":[]}]`;
const ITEM = 'padding:10px 14px;border:1px solid var(--hk-line);border-radius:8px;background:var(--hk-surface)';

export const EXTRA_PAGES = [
  page('chart', 'Data display', 'Chart', ['hk-chart'], 'chart', 'Line, area, bar, pie, donut and sparkline charts drawn as SVG, with no other package. Colours follow the theme, dark mode included.', ['Use it for a few series of numbers people compare at a glance: trends over time, shares of a whole, totals by group.', 'Every chart carries a hidden table of its numbers for screen readers, and each point can be reached with the keyboard.'], [
    ex('Line', 'Hover or tab onto a point for the values. Click a legend entry to hide that series. `smooth` draws curves that never overshoot.', `<hk-chart type="line" smooth label="Kilos roasted per week" unit=" kg" data='${WEEKS}'></hk-chart>`),
    ex('Bars', 'Series sit side by side, or on top of each other with `stacked`.', `
      <hk-columns min="300" gap="24">
        <hk-chart type="bar" label="Sales by channel (thousands)" data='${QUARTERS}'></hk-chart>
        <hk-chart type="bar" stacked label="Stacked" legend="none" data='${QUARTERS}'></hk-chart>
      </hk-columns>`),
    ex('Area', 'Stacked areas show how parts add up over time.', `<hk-chart type="area" stacked smooth height="260" label="Kilos by origin" unit=" kg" data='${WEEKS}'></hk-chart>`),
    ex('Pie and donut', 'One series; each label is a slice. The donut shows the total in the middle.', `
      <hk-columns min="260" gap="24">
        <hk-chart type="pie" label="Orders by size" data='{"labels":["250 g","500 g","1 kg","5 kg"],"series":[{"name":"Orders","values":[540,320,160,40]}]}'></hk-chart>
        <hk-chart type="donut" label="Stock by origin" unit=" kg" colors='["#1d6b57","#c7883a","#7a4fb5","#2a62b0"]' data='{"labels":["Kenya","Brazil","Peru","Ethiopia"],"series":[{"name":"Stock","values":[420,610,280,190]}]}'></hk-chart>
      </hk-columns>`),
    ex('Sparkline', 'A small line without axes, to sit in text or a table cell. `data` can be a plain list of numbers.', `
      <hk-stack gap="10">
        <hk-stack row gap="12"><span style="width:120px">Kenya AA</span><hk-chart type="sparkline" label="Kenya AA orders" data='[12,14,11,18,21,19,24,27]'></hk-chart><b>27</b></hk-stack>
        <hk-stack row gap="12"><span style="width:120px">Huila</span><hk-chart type="sparkline" label="Huila orders" data='[22,20,21,17,15,16,12,11]' colors='["#b3372b"]'></hk-chart><b>11</b></hk-stack>
      </hk-stack>`),
  ], { keys: [['Tab', 'Move to the chart'], ['Left and Right arrows', 'Previous or next point'], ['Up and Down arrows', 'The same point in another series'], ['Home and End', 'First or last point'], ['Escape', 'Hide the tooltip']] }),

  page('sortable', 'Data display', 'Sortable list', ['hk-sortable'], 'menu', 'A list whose items people put in order by dragging them, with a mouse, a pen or a finger, or with the keyboard. Any elements can be the items.', ['Use it for priorities, playlists, steps and favourites: short lists where the order is the point. To move cards between groups, use Kanban.'], [
    ex('Basic', 'Drag an item, or focus it and press Space, then the arrows, then Space again. `change` fires with the new order.', `
      <hk-sortable label="Roast queue">
        <div data-id="kenya" style="${ITEM}">Kenya AA · 60 kg</div>
        <div data-id="huila" style="${ITEM}">Huila · 45 kg</div>
        <div data-id="cerrado" style="${ITEM}">Cerrado · 120 kg</div>
        <div data-id="sumatra" style="${ITEM}">Sumatra · 30 kg</div>
      </hk-sortable>`),
    ex('With a handle', '`handle` is a selector for the part that drags, so the rest of the item stays usable (text can be selected, buttons clicked).', `
      <hk-sortable handle=".grip" gap="6" label="Steps">
        <div style="${ITEM};display:flex;gap:10px;align-items:center"><span class="grip" style="color:var(--hk-muted)">⋮⋮</span>Weigh the green beans</div>
        <div style="${ITEM};display:flex;gap:10px;align-items:center"><span class="grip" style="color:var(--hk-muted)">⋮⋮</span>Preheat the drum to 200 °C</div>
        <div style="${ITEM};display:flex;gap:10px;align-items:center"><span class="grip" style="color:var(--hk-muted)">⋮⋮</span>Charge and log first crack</div>
        <div style="${ITEM};display:flex;gap:10px;align-items:center"><span class="grip" style="color:var(--hk-muted)">⋮⋮</span>Cool and bag</div>
      </hk-sortable>`),
    ex('In a row', '`direction="horizontal"` lays items in a row that wraps.', `
      <hk-sortable direction="horizontal" label="Tasting notes">
        <hk-tag>Blackcurrant</hk-tag><hk-tag>Grapefruit</hk-tag><hk-tag>Honey</hk-tag><hk-tag>Cocoa</hk-tag><hk-tag>Jasmine</hk-tag>
      </hk-sortable>`),
    ex('Read the order', 'The `order` property and the `change` event give each item\'s `data-id` (or `id`, or text).', `
      <hk-stack gap="10">
        <hk-sortable id="so-read" label="Favourite origins">
          <div data-id="ethiopia" style="${ITEM}">Ethiopia</div>
          <div data-id="kenya" style="${ITEM}">Kenya</div>
          <div data-id="colombia" style="${ITEM}">Colombia</div>
        </hk-sortable>
        <span id="so-out" style="color:var(--hk-muted)">Order: ethiopia, kenya, colombia</span>
      </hk-stack>`, {
      js: `root.querySelector('#so-read').addEventListener('change', e => { root.querySelector('#so-out').textContent = 'Order: ' + e.detail.order.join(', '); });`,
      react: `
        import { useState } from 'react';
        import { Sortable, Stack } from 'harborkit/react';

        const item = { padding: '10px 14px', border: '1px solid var(--hk-line)', borderRadius: 8, background: 'var(--hk-surface)' };
        export default function Example() {
          const [order, setOrder] = useState(['ethiopia', 'kenya', 'colombia']);
          // Render the items once; the element moves them. Read the new order from the event.
          return (
            <Stack gap={10}>
              <Sortable label="Favourite origins" onChange={c => setOrder(c.order)}>
                <div data-id="ethiopia" style={item}>Ethiopia</div>
                <div data-id="kenya" style={item}>Kenya</div>
                <div data-id="colombia" style={item}>Colombia</div>
              </Sortable>
              <span style={{ color: 'var(--hk-muted)' }}>Order: {order.join(', ')}</span>
            </Stack>
          );
        }` }),
  ], { keys: [['Space', 'Pick up the focused item, or drop it'], ['Arrows', 'Move the picked-up item'], ['Home and End', 'Move it to the start or end'], ['Escape', 'Put it back where it was']] }),

  page('kanban', 'Data display', 'Kanban board', ['hk-kanban'], 'grid', 'Columns of cards that people move between stages by dragging or with the keyboard. A column can have a limit, shown as count/limit.', ['Use it for work that moves through stages: orders, tickets, batches. For one list in order, use a sortable list.'], [
    ex('Basic', '"Roasting" takes at most two cards; the header turns red when a drag would go over. Cards move with the mouse, a finger, or Space and the arrows.', `<hk-kanban label="Roastery" columns='${BOARD}'></hk-kanban>`, { wide: true }),
    ex('Save the moves', '`move` fires before a move with the card, columns and positions; call `preventDefault()` to refuse it. `change` fires after with every column.', `
      <hk-stack gap="10">
        <hk-kanban id="kb-save" column-width="220" columns='[{"id":"new","title":"New","cards":[{"id":"o1","title":"Order 1042"},{"id":"o2","title":"Order 1043"}]},{"id":"done","title":"Shipped","cards":[{"id":"o0","title":"Order 1041"}]}]'></hk-kanban>
        <span id="kb-out" style="color:var(--hk-muted)">Move a card</span>
      </hk-stack>`, {
      js: `root.querySelector('#kb-save').addEventListener('move', e => { const m = e.detail; root.querySelector('#kb-out').textContent = m.card.title + ': ' + m.from + ' → ' + m.to + ', position ' + (m.index + 1); });`,
      react: `
        import { useState } from 'react';
        import { Kanban, Stack } from 'harborkit/react';
        import type { KanbanColumn } from 'harborkit';

        export default function Example() {
          const [columns, setColumns] = useState<KanbanColumn[]>([{ id: 'new', title: 'New', cards: [{ id: 'o1', title: 'Order 1042' }, { id: 'o2', title: 'Order 1043' }] }, { id: 'done', title: 'Shipped', cards: [{ id: 'o0', title: 'Order 1041' }] }]);
          const [note, setNote] = useState('Move a card');
          return (
            <Stack gap={10}>
              <Kanban columnWidth={220} columns={columns} onChange={setColumns} onMove={m => setNote(m.card.title + ': ' + m.from + ' → ' + m.to + ', position ' + (m.index + 1))} />
              <span style={{ color: 'var(--hk-muted)' }}>{note}</span>
            </Stack>
          );
        }` }),
  ], { keys: [['Tab', 'Move to a card'], ['Arrows', 'Move focus between cards'], ['Space', 'Pick up the card, or drop it'], ['Up and Down arrows', 'Move the picked-up card in its column'], ['Left and Right arrows', 'Move it to the next column'], ['Escape', 'Put it back'], ['Enter', 'Open (fires `open`)']] }),

  page('signature', 'Data entry', 'Signature pad', ['hk-signature'], 'edit', 'A pad to sign with a finger, a pen or the mouse. Strokes are smoothed and follow pen pressure. The value is a PNG; `toSVG()` gives the strokes as SVG.', ['Use it for delivery receipts, consent and sign-offs. It works inside a form like any field, `required` included.'], [
    ex('Basic', 'Undo takes off the last stroke. The value is a `data:image/png` URL, empty until someone signs.', `<hk-signature label="Signature" hint="Sign with your finger, a pen or the mouse." required></hk-signature>`),
    ex('Ink, width and background', '`color` and `pen-width` change the ink; `background` fills behind it in the PNG (transparent by default).', `<hk-signature label="Received by" color="#2a62b0" pen-width="3.5" background="white" height="220" placeholder="Courier: sign here"></hk-signature>`),
    ex('Save it', 'Read `value` for the PNG, or call `toSVG()`.', `
      <hk-stack gap="10">
        <hk-signature id="sg-save" label="Sign to approve the roast plan"></hk-signature>
        <hk-stack row gap="8"><hk-button id="sg-png" variant="soft">Show the PNG</hk-button><hk-button id="sg-svg" variant="plain">Copy as SVG</hk-button></hk-stack>
        <img id="sg-img" alt="Signature preview" hidden style="max-width:240px;border:1px solid var(--hk-line);border-radius:8px">
      </hk-stack>`, {
      js: `
        const pad = root.querySelector('#sg-save'), img = root.querySelector('#sg-img');
        root.querySelector('#sg-png').addEventListener('click', () => { img.src = pad.value; img.hidden = !pad.value; });
        root.querySelector('#sg-svg').addEventListener('click', () => navigator.clipboard.writeText(pad.toSVG()));`,
      react: `
        import { useRef, useState } from 'react';
        import { Button, Signature, Stack } from 'harborkit/react';
        import type { HkSignature } from 'harborkit';

        export default function Example() {
          const pad = useRef<HkSignature>(null), [png, setPng] = useState('');
          return (
            <Stack gap={10}>
              <Signature ref={pad} label="Sign to approve the roast plan" />
              <Stack row gap={8}>
                <Button variant="soft" onClick={() => setPng(pad.current!.value)}>Show the PNG</Button>
                <Button variant="plain" onClick={() => navigator.clipboard.writeText(pad.current!.toSVG())}>Copy as SVG</Button>
              </Stack>
              {png && <img src={png} alt="Signature preview" style={{ maxWidth: 240, border: '1px solid var(--hk-line)', borderRadius: 8 }} />}
            </Stack>
          );
        }` }),
  ], { keys: [['Ctrl+Z (⌘Z)', 'Undo the last stroke, with the pad focused']] }),

  page('editor', 'Data entry', 'Rich text editor', ['hk-editor'], 'file', 'A small editor for formatted text: bold, italic, headings, lists, quotes, code and links. The value is clean HTML.', ['Use it for descriptions, notes and messages that need a little formatting. Everything that comes in, typed, pasted or set, is cleaned: scripts, styles, event handlers, images and unsafe links are removed.'], [
    ex('Basic', 'Select text and use the toolbar, or Ctrl+B, Ctrl+I, Ctrl+U and Ctrl+K for a link.', `<hk-editor label="Lot description" placeholder="Describe the lot" value="<h2>Kenya AA, lot 118</h2><p>Grown on the slopes of <strong>Mount Kenya</strong> and washed at Gatomboya.</p><ul><li>Blackcurrant</li><li>Grapefruit</li></ul>"></hk-editor>`),
    ex('Fewer buttons', '`toolbar` lists the buttons by name; `|` adds a divider. `rows` sets the height.', `<hk-editor label="Note to the courier" toolbar="bold italic | ul | link" rows="3" placeholder="Gate code, opening hours…"></hk-editor>`),
    ex('Safe by default', 'This value has an image with `onerror` and a `javascript:` link. Both are removed; the value below is what you would save.', `
      <hk-stack gap="10">
        <hk-editor id="ed-safe" label="Pasted content" rows="3" value="<p>Hello <a href=&quot;javascript:alert(1)&quot;>click me</a><img src=&quot;x&quot; onerror=&quot;alert(1)&quot;> and <a href=&quot;https://example.com&quot;>a safe link</a>.</p>"></hk-editor>
        <code id="ed-out" style="white-space:pre-wrap;font-size:.86em;color:var(--hk-muted)"></code>
      </hk-stack>`, {
      js: `
        const ed = root.querySelector('#ed-safe'), out = root.querySelector('#ed-out');
        const show = () => { out.textContent = ed.value; };
        ed.addEventListener('input', show); requestAnimationFrame(show);`,
      react: `
        import { useState } from 'react';
        import { Editor, Stack } from 'harborkit/react';
        import { sanitizeHtml } from 'harborkit';

        const pasted = '<p>Hello <a href="javascript:alert(1)">click me</a><img src="x" onerror="alert(1)"> and <a href="https://example.com">a safe link</a>.</p>';
        export default function Example() {
          const [html, setHtml] = useState(() => sanitizeHtml(pasted));
          return (
            <Stack gap={10}>
              <Editor label="Pasted content" rows={3} defaultValue={pasted} onInput={setHtml} />
              <code style={{ whiteSpace: 'pre-wrap', fontSize: '.86em', color: 'var(--hk-muted)' }}>{html}</code>
            </Stack>
          );
        }` }),
  ], { keys: [['Ctrl+B, Ctrl+I, Ctrl+U', 'Bold, italic, underline'], ['Ctrl+K', 'Add or change a link'], ['Ctrl+Z, Ctrl+Y', 'Undo, redo'], ['Left and Right arrows', 'Move between toolbar buttons']] }),

  page('cropper', 'Data entry', 'Image cropper', ['hk-cropper'], 'image', 'Choose part of a picture: move and resize the box, zoom and turn the picture, then take the result as a canvas or a data URL.', ['Use it for profile pictures, product photos and banners that must have a set shape. It runs in the browser; nothing is uploaded.'], [
    ex('Square', '`aspect="1"` keeps the box square. Drag the box to move it, a corner to resize it, the picture to pan when zoomed. `crop()` returns a canvas.', `
      <hk-stack gap="12">
        <hk-cropper id="cr-sq" src="./photos/crop.svg" aspect="1" alt="Hills at sunrise"></hk-cropper>
        <hk-stack row gap="12" align="center"><hk-button id="cr-go">Crop to 160 × 160</hk-button><img id="cr-out" alt="Cropped result" width="80" height="80" hidden style="border-radius:50%"></hk-stack>
      </hk-stack>`, {
      js: `
        const cr = root.querySelector('#cr-sq'), out = root.querySelector('#cr-out');
        root.querySelector('#cr-go').addEventListener('click', () => { out.src = cr.toDataURL('image/png', undefined, { width: 160 }); out.hidden = false; });`,
      react: `
        import { useRef, useState } from 'react';
        import { Button, Cropper, Stack } from 'harborkit/react';
        import type { HkCropper } from 'harborkit';

        export default function Example() {
          const cr = useRef<HkCropper>(null), [out, setOut] = useState('');
          return (
            <Stack gap={12}>
              <Cropper ref={cr} src="./photos/crop.svg" aspect="1" alt="Hills at sunrise" />
              <Stack row gap={12} align="center">
                <Button onClick={() => setOut(cr.current!.toDataURL('image/png', undefined, { width: 160 }))}>Crop to 160 × 160</Button>
                {out && <img src={out} alt="Cropped result" width={80} height={80} style={{ borderRadius: '50%' }} />}
              </Stack>
            </Stack>
          );
        }` }),
    ex('Free shape and wide', '`aspect="free"` lets the box take any shape; `16/9` or `4:3` fix one. `change` fires with the box in picture pixels.', `
      <hk-columns min="300" gap="24">
        <hk-cropper src="./photos/crop.svg" aspect="free" height="240" alt="Hills at sunrise"></hk-cropper>
        <hk-cropper src="./photos/crop.svg" aspect="16/9" height="240" rotation="90" alt="Hills at sunrise, turned"></hk-cropper>
      </hk-columns>`),
  ], { keys: [['Arrows', 'Move the box (Shift: 10 pixels)'], ['Arrows on a corner', 'Resize from that corner'], ['+ and -', 'Zoom in and out'], ['Ctrl + mouse wheel', 'Zoom']] }),
];
