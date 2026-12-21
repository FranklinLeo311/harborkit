import { ex, page } from './kit';

// Shared menus for the layout, navigation bar and rail pages.
const TOP = `[{"label":"Home","value":"home"},{"label":"Coffee","children":[{"label":"Single origin","value":"coffee","icon":"cart"},{"label":"Blends","value":"blends","icon":"layers"},{"label":"Gift cards","value":"gifts","icon":"heart"}]},{"label":"Wholesale","value":"wholesale"},{"label":"Learn","children":[{"label":"Guides","children":[{"label":"Brewing","value":"brewing"},{"label":"Roasting","value":"roasting"}]},{"label":"Blog","value":"blog","icon":"book"}]},{"label":"About","value":"about"}]`;
const SIDE = `[{"label":"Shop","group":true,"children":[{"label":"Dashboard","value":"home","icon":"home"},{"label":"Orders","value":"orders","icon":"cart","badge":4},{"label":"Stock","value":"stock","icon":"layers"}]},{"label":"Admin","group":true,"children":[{"label":"Reports","value":"reports","icon":"chart"},{"label":"Settings","value":"settings","icon":"settings"}]}]`;
const RAIL = `[{"label":"Home","value":"home","icon":"home"},{"label":"Orders","value":"orders","icon":"cart","badge":4},{"label":"Stock","value":"stock","icon":"layers"},{"label":"Reports","icon":"chart","children":[{"label":"Sales","value":"sales"},{"label":"Stock levels","value":"levels"},{"label":"Archive","children":[{"label":"2025","value":"y2025"},{"label":"2024","value":"y2024"}]}]},{"label":"Inbox","value":"inbox","icon":"mail","badge":""}]`;
const RAIL_END = `[{"label":"Settings","value":"settings","icon":"settings"}]`;
const SUB = `[{"label":"Orders","group":true,"children":[{"label":"Open","value":"orders","badge":4},{"label":"Roasting","value":"roasting"},{"label":"Shipped","value":"shipped"},{"label":"Returns","value":"returns"}]}]`;
const MAIL = `[{"label":"Ana Lima: Kenya AA restock","value":"m1","icon":"mail","badge":"new"},{"label":"Ben Okafor: Invoice 1042","value":"m2","icon":"mail"},{"label":"Chen Wei: Grinder service","value":"m3","icon":"mail"},{"label":"Devi Rao: Cupping on Friday","value":"m4","icon":"mail"}]`;
const TABS = `[{"label":"Home","icon":"home","value":"home"},{"label":"Orders","icon":"cart","value":"orders","badge":3},{"label":"Alerts","icon":"bell","value":"alerts","badge":""},{"label":"Profile","icon":"user","value":"me"}]`;

const HEAD = `<hk-stack slot="header" row justify="space-between" align="center"><b>Roastery</b><hk-avatar name="Ana Lima" size="28"></hk-avatar></hk-stack>`;
const BAR = (value = 'coffee', extra = '') => `<hk-navbar slot="header" flat${extra} value="${value}" items='${TOP}'><b slot="brand">Roastery</b><hk-avatar slot="actions" name="Ana Lima" size="28"></hk-avatar></hk-navbar>`;
const MENU = (value = 'orders') => `<hk-nav slot="sider" value="${value}" items='${SIDE}'></hk-nav>`;
const BODY = `<h3 style="margin:0 0 8px">Orders</h3>\n<hk-text tone="muted">Four orders waiting to be roasted.</hk-text>`;
const FOOT = `<span slot="footer">© 2026 Roastery</span>`;
const ASIDE = `<div slot="aside"><b>Order 1042</b><p style="margin:6px 0 0;color:var(--hk-muted)">Kenya AA, 2 kg. Ships Friday.</p></div>`;
/** A framed preview of one layout. */
const frame = (attrs: string, parts: string[], height = 340, box = '') => `<div style="height:${height}px;border:1px solid var(--hk-line);border-radius:10px;overflow:hidden${box}">\n  <hk-layout ${attrs} style="height:100%">\n${parts.flatMap(p => p.split('\n')).map(p => '    ' + p).join('\n')}\n  </hk-layout>\n</div>`;

// ---- the layout builder ----------------------------------------------------------------
const PRESET_OPTIONS = JSON.stringify([
  ['sidebar', 'Sidebar (left)'], ['sidebar-right', 'Sidebar (right)'], ['top', 'Top bar only'], ['top-sidebar', 'Top bar and sidebar'], ['rail-sidebar', 'Rail and sidebar'], ['holy-grail', 'Holy grail'],
  ['dashboard', 'Dashboard'], ['split', 'Master and detail'], ['docs', 'Documentation'], ['boxed', 'Centred box'], ['full', 'Full screen (no chrome)'], ['mobile', 'Phone (top and bottom bars)'],
].map(([value, label]) => ({ value, label })));
const BUILDER = `
  <div class="lb">
    <div class="lb-ctl">
      <hk-select id="lb-preset" label="Preset" value="sidebar" options='${PRESET_OPTIONS}'></hk-select>
      <hk-segmented id="lb-device" label="Preview" value="desktop" options='[{"value":"desktop","label":"Desktop","icon":"grid"},{"value":"tablet","label":"Tablet"},{"value":"phone","label":"Phone"}]'></hk-segmented>
      <hk-segmented id="lb-side" label="Side menu on" value="start" options='[{"value":"start","label":"Start"},{"value":"end","label":"End"}]'></hk-segmented>
      <div class="lb-sw">
        <hk-switch id="lb-sticky" label="Sticky header" checked></hk-switch>
        <hk-switch id="lb-footer" label="Footer" checked></hk-switch>
        <hk-switch id="lb-aside" label="Second column"></hk-switch>
        <hk-switch id="lb-fold" label="Collapsible menu" checked></hk-switch>
        <hk-switch id="lb-dense" label="Dense"></hk-switch>
        <hk-switch id="lb-fill" label="Regions scroll" checked></hk-switch>
      </div>
      <hk-slider id="lb-sider" label="Side menu width" min="180" max="360" step="10" value="240" unit="px"></hk-slider>
      <hk-slider id="lb-hh" label="Header height" min="40" max="80" step="2" value="56" unit="px"></hk-slider>
      <hk-slider id="lb-gap" label="Gap between regions" min="0" max="24" step="2" value="0" unit="px"></hk-slider>
      <hk-slider id="lb-pad" label="Content padding" min="0" max="48" step="2" value="24" unit="px"></hk-slider>
      <hk-slider id="lb-max" label="Box width (Centred box)" min="720" max="1600" step="40" value="1200" unit="px" disabled></hk-slider>
    </div>
    <div class="lb-out">
      <div class="lb-stage" id="lb-stage"><div class="lb-frame" id="lb-frame"></div></div>
      <hk-tabs class="lb-code" value="html">
        <hk-tab label="HTML" name="html"><hk-code id="lb-html" language="html"></hk-code></hk-tab>
        <hk-tab label="React" name="react"><hk-code id="lb-react" language="tsx"></hk-code></hk-tab>
      </hk-tabs>
    </div>
  </div>`;
const BUILDER_JS = `
  const NAV = ${TOP}, SIDE = ${SIDE}, RAIL = ${RAIL}, RAIL_END = ${RAIL_END}, SUB = ${SUB}, MAIL = ${MAIL}, TABS = ${TABS};
  const TOC = [{ id: 'lb-start', label: 'Getting started' }, { id: 'lb-install', label: 'Install' }, { id: 'lb-use', label: 'Use it' }];
  const st = { preset: 'sidebar', device: 'desktop', side: 'start', sticky: true, footer: true, aside: false, fold: true, dense: false, fill: true, sider: 240, hh: 56, gap: 0, pad: 24, max: 1200 };
  const SIZE = { desktop: [1120, 700], tablet: [768, 760], phone: [390, 720] };
  const el = (tag, attrs, ...kids) => ({ tag, attrs: attrs || {}, kids });
  const names = new Map([[NAV, 'topItems'], [SIDE, 'menuItems'], [RAIL, 'railItems'], [RAIL_END, 'railBottom'], [SUB, 'subItems'], [MAIL, 'messages'], [TABS, 'tabs'], [TOC, 'contents']]);
  const sliderW = () => (st.preset === 'split' ? 320 : 240), padW = () => (st.preset === 'full' ? 0 : st.dense ? 14 : 24), hhW = () => (st.dense ? 48 : 56);

  function tree() {
    const p = st.preset, a = {};
    if (p !== 'sidebar') a.preset = p;
    if ((st.side === 'end') !== (p === 'sidebar-right')) a.side = st.side;
    if (st.sider !== sliderW()) a['sider-width'] = st.sider;
    if (st.hh !== hhW()) a['header-height'] = st.hh;
    if (st.pad !== padW()) a.padding = st.pad;
    if (st.gap) a.gap = st.gap;
    if (p === 'boxed' && st.max !== 1200) a['max-width'] = st.max;
    if (!st.sticky) a.nosticky = true;
    if (!st.fold) a.notrigger = true;
    if (st.dense) a.dense = true;
    if (st.fill) { a.fill = true; a.style = 'height:100vh'; }
    const kids = [], bar = ['top', 'top-sidebar', 'holy-grail', 'docs', 'boxed'].includes(p);
    if (p !== 'full') kids.push(bar
      ? el('hk-navbar', { slot: 'header', flat: true, value: 'coffee', items: NAV }, el('b', { slot: 'brand' }, 'Roastery'), el('hk-avatar', { slot: 'actions', name: 'Ana Lima', size: 28 }))
      : el('hk-stack', { slot: 'header', row: true, justify: 'space-between', align: 'center' }, el('b', {}, p === 'split' ? 'Inbox' : 'Roastery'), el('hk-avatar', { name: 'Ana Lima', size: 28 })));
    if (p === 'rail-sidebar' || p === 'dashboard') kids.push(el('hk-navrail', { slot: 'rail', value: 'orders', items: RAIL, bottom: RAIL_END }));
    if (p === 'split') kids.push(el('hk-nav', { slot: 'sider', label: 'Messages', groups: 'plain', value: 'm2', items: MAIL }));
    else if (p === 'rail-sidebar') kids.push(el('hk-nav', { slot: 'sider', value: 'orders', items: SUB }));
    else if (!['top', 'full', 'dashboard'].includes(p)) kids.push(el('hk-nav', { slot: 'sider', value: 'orders', items: SIDE }));
    if (p === 'dashboard') kids.push(el('hk-columns', { min: 180, gap: 12 }, ...[['Orders', '128', 'this week'], ['Revenue', '$9,420', 'up 12%'], ['Stock', '42 kg', 'Kenya AA low'], ['Customers', '311', '18 new']].map(([h, v, n]) => el('hk-card', { heading: h }, el('b', { style: 'font-size:1.6em' }, v), el('div', { style: 'color:var(--hk-muted)' }, n)))));
    else if (p === 'split') kids.push(el('h3', { style: 'margin:0 0 8px' }, 'Invoice 1042'), el('hk-text', { tone: 'muted' }, 'From Ben Okafor. Two bags of Kenya AA and one of Huila, due on Friday.'));
    else if (p === 'docs') kids.push(el('h2', { id: 'lb-start', style: 'margin-top:0' }, 'Getting started'), el('p', {}, 'Read the guide in the middle; the contents follow you on the right.'), el('h3', { id: 'lb-install' }, 'Install'), el('hk-code', { language: 'sh', code: 'npm install harborkit' }), el('h3', { id: 'lb-use' }, 'Use it'), el('p', {}, 'Add the elements to any page.'));
    else if (p === 'full') kids.push(el('div', { style: 'display:grid;place-items:center;height:100%;color:var(--hk-muted);background:var(--hk-header)' }, 'Editor canvas: no header, menu or footer'));
    else kids.push(el('h3', { style: 'margin:0 0 8px' }, 'Orders'), el('hk-text', { tone: 'muted' }, 'Four orders waiting to be roasted.'), el('hk-columns', { min: 160, gap: 12, style: 'margin-top:16px' }, el('hk-card', { heading: 'Kenya AA' }, '2 kg, ships Friday'), el('hk-card', { heading: 'Huila' }, '1 kg, roasting'), el('hk-card', { heading: 'Cerrado' }, '5 kg, packed')));
    if (st.aside && !['mobile', 'full'].includes(p)) kids.push(p === 'docs' ? el('hk-anchor', { slot: 'aside', offset: 0, items: TOC }) : el('div', { slot: 'aside' }, el('b', {}, 'Order 1042'), el('p', { style: 'margin:6px 0 0;color:var(--hk-muted)' }, 'Kenya AA, 2 kg. Ships Friday.')));
    if (st.footer && !['mobile', 'full'].includes(p)) kids.push(el('span', { slot: 'footer' }, '© 2026 Roastery'));
    if (p === 'mobile') kids.push(el('hk-bottom-nav', { slot: 'bottom', value: 'orders', items: TABS }));
    return el('hk-layout', a, ...kids);
  }

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function html(n, d) {
    const pad = '  '.repeat(d);
    if (typeof n === 'string') return pad + esc(n);
    const at = Object.entries(n.attrs).map(([k, v]) => v === true ? ' ' + k : typeof v === 'object' ? ' ' + k + "='" + JSON.stringify(v).replace(/'/g, '&#39;') + "'" : ' ' + k + '="' + String(v).replace(/"/g, '&quot;') + '"').join('');
    if (!n.kids.length) return pad + '<' + n.tag + at + '></' + n.tag + '>';
    if (n.kids.length === 1 && typeof n.kids[0] === 'string') return pad + '<' + n.tag + at + '>' + esc(n.kids[0]) + '</' + n.tag + '>';
    return pad + '<' + n.tag + at + '>\\n' + n.kids.map(k => html(k, d + 1)).join('\\n') + '\\n' + pad + '</' + n.tag + '>';
  }
  const COMP = { 'hk-layout': 'Layout', 'hk-navbar': 'Navbar', 'hk-nav': 'Nav', 'hk-navrail': 'NavRail', 'hk-stack': 'Stack', 'hk-avatar': 'Avatar', 'hk-card': 'Card', 'hk-columns': 'Columns', 'hk-text': 'Text', 'hk-anchor': 'Anchor', 'hk-bottom-nav': 'BottomNav', 'hk-code': 'Code' };
  const camel = s => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  const styleObj = s => '{{ ' + s.split(';').filter(Boolean).map(x => { const i = x.indexOf(':'); return camel(x.slice(0, i)) + ": '" + x.slice(i + 1) + "'"; }).join(', ') + ' }}';
  function jsx(n, d, used, lists) {
    const pad = '  '.repeat(d);
    if (typeof n === 'string') return pad + n.replace(/[{}<>]/g, c => "{'" + c + "'}");
    const tag = COMP[n.tag] || n.tag; if (COMP[n.tag]) used.add(tag);
    const at = Object.entries(n.attrs).map(([k, v]) => {
      if (k === 'style') return ' style=' + styleObj(v);
      const name = k === 'value' && COMP[n.tag] ? 'defaultValue' : COMP[n.tag] ? camel(k) : k;
      if (v === true) return ' ' + name;
      if (typeof v === 'number') return ' ' + name + '={' + v + '}';
      if (typeof v === 'object') { lists.add(v); return ' ' + name + '={' + names.get(v) + '}'; }
      return ' ' + name + '="' + v + '"';
    }).join('');
    if (!n.kids.length) return pad + '<' + tag + at + ' />';
    if (n.kids.length === 1 && typeof n.kids[0] === 'string') return pad + '<' + tag + at + '>' + jsx(n.kids[0], 0, used, lists) + '</' + tag + '>';
    return pad + '<' + tag + at + '>\\n' + n.kids.map(k => jsx(k, d + 1, used, lists)).join('\\n') + '\\n' + pad + '</' + tag + '>';
  }
  const frame = root.querySelector('#lb-frame'), stage = root.querySelector('#lb-stage');
  const htmlCode = root.querySelector('#lb-html'), reactCode = root.querySelector('#lb-react'), maxSlider = root.querySelector('#lb-max');
  function fit() {
    const [w, h] = SIZE[st.device], s = Math.min(1, stage.clientWidth / w);
    frame.style.width = w + 'px'; frame.style.height = h + 'px'; frame.style.transform = 'scale(' + s + ')';
    frame.style.marginInlineStart = Math.max(0, (stage.clientWidth - w * s) / 2) + 'px'; stage.style.height = Math.round(h * s) + 'px';
  }
  function draw() {
    const t = tree(), used = new Set(), lists = new Set(), body = jsx(t, 2, used, lists);
    frame.innerHTML = html(t, 0).replace('height:100vh', 'height:100%');
    if (!st.fill) frame.firstElementChild.style.minHeight = '100%';
    htmlCode.code = html(t, 0) + '\\n\\n<script type="module">\\n  import \\'harborkit\\';\\n</' + 'script>';
    reactCode.code = "import { " + [...used].sort().join(', ') + " } from 'harborkit/react';\\n\\n" + [...lists].map(l => 'const ' + names.get(l) + ' = ' + JSON.stringify(l) + ';').join('\\n') + (lists.size ? '\\n\\n' : '') + 'export default function App() {\\n  return (\\n' + body + '\\n  );\\n}';
    maxSlider.disabled = st.preset !== 'boxed'; fit();
  }
  const on = (id, k, ev) => root.querySelector(id).addEventListener(ev || 'change', e => { st[k] = e.detail; draw(); });
  root.querySelector('#lb-preset').addEventListener('change', e => {
    st.preset = e.detail; st.side = e.detail === 'sidebar-right' ? 'end' : 'start'; st.aside = ['holy-grail', 'docs'].includes(e.detail); st.sider = sliderW(); st.pad = padW();
    st.device = e.detail === 'mobile' ? 'phone' : st.device === 'phone' ? 'desktop' : st.device;
    root.querySelector('#lb-side').value = st.side; root.querySelector('#lb-aside').checked = st.aside; root.querySelector('#lb-sider').value = st.sider; root.querySelector('#lb-pad').value = st.pad; root.querySelector('#lb-device').value = st.device;
    draw();
  });
  on('#lb-device', 'device'); on('#lb-side', 'side'); on('#lb-sticky', 'sticky'); on('#lb-footer', 'footer'); on('#lb-aside', 'aside'); on('#lb-fold', 'fold'); on('#lb-fill', 'fill');
  root.querySelector('#lb-dense').addEventListener('change', e => { st.dense = e.detail; st.hh = hhW(); st.pad = padW(); root.querySelector('#lb-hh').value = st.hh; root.querySelector('#lb-pad').value = st.pad; draw(); });
  for (const [id, k] of [['#lb-sider', 'sider'], ['#lb-hh', 'hh'], ['#lb-gap', 'gap'], ['#lb-pad', 'pad'], ['#lb-max', 'max']]) on(id, k, 'input');
  new ResizeObserver(fit).observe(stage);
  draw();`;
const BUILDER_REACT = `
  import { useState } from 'react';
  import type { LayoutPreset } from 'harborkit';
  import { Avatar, Code, Layout, Nav, NavRail, Navbar, Segmented, Select, Slider, Stack, Switch, Text } from 'harborkit/react';

  const presets: LayoutPreset[] = ['sidebar', 'sidebar-right', 'top', 'top-sidebar', 'rail-sidebar', 'holy-grail', 'dashboard', 'split', 'docs', 'boxed', 'full', 'mobile'];
  const topItems = [{ label: 'Home', value: 'home' }, { label: 'Coffee', children: [{ label: 'Single origin', value: 'coffee' }, { label: 'Blends', value: 'blends' }] }, { label: 'About', value: 'about' }];
  const menuItems = [{ label: 'Dashboard', value: 'home', icon: 'home' }, { label: 'Orders', value: 'orders', icon: 'cart', badge: 4 }, { label: 'Stock', value: 'stock', icon: 'layers' }];
  const railItems = [{ label: 'Home', value: 'home', icon: 'home' }, { label: 'Orders', value: 'orders', icon: 'cart' }, { label: 'Reports', value: 'reports', icon: 'chart' }];

  export default function LayoutBuilder() {
    const [preset, setPreset] = useState<LayoutPreset>('sidebar');
    const [footer, setFooter] = useState(true), [aside, setAside] = useState(false), [dense, setDense] = useState(false);
    const [siderWidth, setSiderWidth] = useState(240), [gap, setGap] = useState(0);
    const bar = ['top', 'top-sidebar', 'holy-grail', 'docs', 'boxed'].includes(preset), rail = preset === 'rail-sidebar' || preset === 'dashboard';
    const code = \`<hk-layout preset="\${preset}" sider-width="\${siderWidth}" gap="\${gap}"\${dense ? ' dense' : ''}>…</hk-layout>\`;
    return (
      <Stack gap={16}>
        <Stack row wrap gap={16} align="end">
          <Select label="Preset" value={preset} options={presets} onChange={v => setPreset(v)} />
          <Segmented label="Footer" value={footer ? 'on' : 'off'} options={['on', 'off']} onChange={v => setFooter(v === 'on')} />
          <Switch label="Second column" checked={aside} onChange={setAside} />
          <Switch label="Dense" checked={dense} onChange={setDense} />
          <Slider label="Side menu width" min={180} max={360} step={10} value={siderWidth} onInput={v => setSiderWidth(v)} />
          <Slider label="Gap" min={0} max={24} step={2} value={gap} onInput={v => setGap(v)} />
        </Stack>
        <div style={{ height: 420, border: '1px solid var(--hk-line)', borderRadius: 10, overflow: 'hidden' }}>
          <Layout preset={preset} siderWidth={siderWidth} gap={gap} dense={dense} fill breakpoint={600} style={{ height: '100%' }}>
            {bar
              ? <Navbar slot="header" flat items={topItems} defaultValue="coffee"><b slot="brand">Roastery</b><Avatar slot="actions" name="Ana Lima" size={28} /></Navbar>
              : <Stack slot="header" row justify="space-between" align="center"><b>Roastery</b><Avatar name="Ana Lima" size={28} /></Stack>}
            {rail && <NavRail slot="rail" items={railItems} defaultValue="orders" />}
            <Nav slot="sider" items={menuItems} defaultValue="orders" />
            <h3 style={{ margin: '0 0 8px' }}>Orders</h3>
            <Text tone="muted">Four orders waiting to be roasted.</Text>
            {aside && <div slot="aside"><b>Order 1042</b></div>}
            {footer && <span slot="footer">© 2026 Roastery</span>}
          </Layout>
        </div>
        <Code language="html" code={code} />
      </Stack>
    );
  }`;

export const LAYOUT_PAGES = [
  page('layouts', 'Layout', 'Layouts', ['hk-layout'], 'layers', 'Twelve ready-made app layouts from one element. Pick a `preset`, then tune it: which side the menu sits on, sticky header, footer, a second column, widths, header height, gaps, padding and density. Build one below and copy the code.', ['Use `preset` for the overall shape and the other attributes for the details; any region you leave empty simply does not show.', 'Put `hk-navbar` in the header, `hk-nav` in the side menu and `hk-navrail` in the rail; they all take the same `items`.', 'Give the layout a fixed height (such as `height:100vh`) and `fill` when each region should scroll on its own, like a desktop app.'], [
    ex('Layout builder', 'Choose a preset and options on the left; the preview shows the real elements (try the menus) and the HTML and React code under it follow every change. Phone preview shows how each preset folds on a small screen.', BUILDER, { js: BUILDER_JS, react: BUILDER_REACT, demo: BUILDER, wide: true }),
    ex('Sidebar', '`preset="sidebar"` (the default): header across the top, side menu on the left, content and footer. The menu button folds the menu to icons.', frame('breakpoint="600"', [HEAD, MENU(), BODY, FOOT]), { wide: true }),
    ex('Sidebar on the right', '`preset="sidebar-right"` puts the side menu at the end. Any preset takes `side="end"` too.', frame('preset="sidebar-right" breakpoint="600"', [HEAD, MENU(), BODY, FOOT]), { wide: true }),
    ex('Top bar only', '`preset="top"`: a `hk-navbar` in the header and no side menu. On a phone the bar folds its links into a menu button.', frame('preset="top" breakpoint="600"', [BAR(), BODY, FOOT]), { wide: true }),
    ex('Top bar and sidebar', '`preset="top-sidebar"`: site-wide links across the top and the pages of the current section on the side.', frame('preset="top-sidebar" breakpoint="600"', [BAR(), MENU(), BODY, FOOT]), { wide: true }),
    ex('Rail and sidebar', '`preset="rail-sidebar"`: a full-height `hk-navrail` for the main sections and a side menu for the pages inside the chosen one, as in a mail or chat app.', frame('preset="rail-sidebar" breakpoint="600"', [HEAD, `<hk-navrail slot="rail" value="orders" items='${RAIL}' bottom='${RAIL_END}'></hk-navrail>`, `<hk-nav slot="sider" value="orders" items='${SUB}'></hk-nav>`, BODY]), { wide: true }),
    ex('Holy grail', '`preset="holy-grail"`: header, side menu, content, a second column (`slot="aside"`) and footer. On narrow screens the second column moves under the content.', frame('preset="holy-grail" breakpoint="600" sider-width="200" aside-width="200"', [HEAD, MENU(), BODY, ASIDE, FOOT]), { wide: true }),
    ex('Dashboard', '`preset="dashboard"`: a rail down the whole left edge, the header beside it, and a tinted content area for cards.', frame('preset="dashboard" breakpoint="600" padding="16"', [HEAD, `<hk-navrail slot="rail" value="home" items='${RAIL}' bottom='${RAIL_END}'></hk-navrail>`, `<hk-columns min="150" gap="12">\n  <hk-card heading="Orders"><b style="font-size:1.6em">128</b></hk-card>\n  <hk-card heading="Revenue"><b style="font-size:1.6em">$9,420</b></hk-card>\n  <hk-card heading="Stock"><b style="font-size:1.6em">42 kg</b></hk-card>\n</hk-columns>`]), { wide: true }),
    ex('Master and detail', '`preset="split"`: a list on the side (320 pixels unless you set `sider-width`) and the chosen item beside it. The list does not fold on wide screens.', frame('preset="split" breakpoint="600" sider-width="280"', [HEAD.replace('Roastery', 'Inbox'), `<hk-nav slot="sider" label="Messages" groups="plain" value="m2" items='${MAIL}'></hk-nav>`, `<h3 style="margin:0 0 8px">Invoice 1042</h3>\n<hk-text tone="muted">From Ben Okafor. Two bags of Kenya AA and one of Huila, due on Friday.</hk-text>`]), { wide: true }),
    ex('Documentation', '`preset="docs"`: a menu on the left, a reading column in the middle (at most 820 pixels wide) and a table of contents in `slot="aside"`.', frame('preset="docs" breakpoint="600" sider-width="200" aside-width="180" fill', [BAR('blog'), MENU('home'), `<h2 id="lay-start" style="margin-top:0">Getting started</h2>\n<p>Read the guide in the middle; the contents follow on the right.</p>\n<h3 id="lay-install">Install</h3>\n<p>npm install harborkit</p>`, `<hk-anchor slot="aside" offset="0" items='[{"id":"lay-start","label":"Getting started"},{"id":"lay-install","label":"Install"}]'></hk-anchor>`]), { wide: true }),
    ex('Centred box', '`preset="boxed"`: the whole app sits in a column at most `max-width` pixels wide (here 640), centred on a tinted page.', frame('preset="boxed" breakpoint="500" max-width="640" sider-width="180"', [BAR('coffee', ' breakpoint="400"'), MENU(), BODY, FOOT]), { wide: true }),
    ex('Full screen', '`preset="full"`: no header, menus or footer and no padding, for editors, maps and games that use the whole window.', frame('preset="full"', [`<div style="display:grid;place-items:center;height:100%;color:var(--hk-muted);background:var(--hk-header)">Editor canvas: no header, menu or footer</div>`], 260), { wide: true }),
    ex('Phone', '`preset="mobile"`: a top bar with the menu button and a bottom tab bar (`slot="bottom"`). The side menu always slides in. In other presets the bottom bar shows only below `breakpoint`.', frame('preset="mobile"', [HEAD, MENU(), BODY, `<hk-bottom-nav slot="bottom" value="orders" items='${TABS}'></hk-bottom-nav>`], 520, ';max-width:380px')),
    ex('Cards, gap and density', '`gap` puts space between the regions and turns each one into a rounded card on a tinted page. `dense` tightens the spacing; `header-height` and `padding` set the rest exactly; `nosticky` lets the header scroll away.', frame('preset="holy-grail" breakpoint="600" gap="10" dense header-height="52" sider-width="200" aside-width="200"', [HEAD, MENU(), BODY, ASIDE, FOOT]), { wide: true }),
  ]),

  page('navbar', 'Navigation', 'Navigation bar', ['hk-navbar'], 'menu', 'A horizontal bar across the top of an app or site: brand, links with drop-down menus, and actions at the end. Links that do not fit move into a More menu, and on narrow screens they fold into a menu button that opens a side panel.', ['Use it for the main sections of a site or an app with few sections. For many sections, or deep trees, use Nav on the side.', 'It takes the same `items` as Nav, so the same menu can be a top bar on wide screens and a side menu elsewhere.'], [
    ex('Basic', 'Items with `children` open a drop-down; children with their own `children` become headed groups inside it. `value` marks the current page and its parent. Put a logo in `slot="brand"` and buttons in `slot="actions"`.', `
      <hk-navbar value="coffee" items='${TOP}'>
        <b slot="brand">Roastery</b>
        <hk-button slot="actions" variant="plain" icon="search" label="Search"></hk-button>
        <hk-avatar slot="actions" name="Ana Lima" size="30"></hk-avatar>
      </hk-navbar>`, { wide: true }),
    ex('More menu', 'When the bar is too narrow for every link, the last ones move into a More menu. Drag the window narrower to see it work. `breakpoint` is lowered here so the bar does not fold into a menu button first.', `
      <div style="max-width:560px">
        <hk-navbar breakpoint="300" value="blog" items='[{"label":"Home","value":"home"},{"label":"Coffee","value":"coffee"},{"label":"Tea","value":"tea"},{"label":"Equipment","value":"gear"},{"label":"Wholesale","value":"wholesale"},{"label":"Blog","value":"blog"},{"label":"About","value":"about"},{"label":"Contact","value":"contact"}]'>
          <b slot="brand">Roastery</b>
        </hk-navbar>
      </div>`),
    ex('On a phone', 'Below `breakpoint` (720 pixels by default) the links fold into a menu button; it opens a side panel with the same items as a `hk-nav`.', `
      <div style="max-width:360px;width:100%">
        <hk-navbar value="coffee" items='${TOP}'>
          <b slot="brand">Roastery</b>
          <hk-avatar slot="actions" name="Ana Lima" size="30"></hk-avatar>
        </hk-navbar>
      </div>`),
    ex('Where the links sit', '`align` puts the links at the `start` (default), `center` or `end` of the bar. `flat` drops the bar\'s own background and border, for use inside a layout header.', `
      <hk-stack gap="12" style="width:100%">
        <hk-navbar align="center" value="about" items='[{"label":"Home","value":"home"},{"label":"Menu","value":"menu"},{"label":"About","value":"about"}]'><b slot="brand">Café</b></hk-navbar>
        <hk-navbar align="end" value="home" items='[{"label":"Home","value":"home"},{"label":"Menu","value":"menu"},{"label":"About","value":"about"}]'><b slot="brand">Café</b></hk-navbar>
      </hk-stack>`, { wide: true }),
    ex('Following the choice', '`change` fires with the chosen value, from the bar, a drop-down or the phone panel.', `
      <hk-navbar id="nb-demo" value="home" items='[{"label":"Home","value":"home","icon":"home"},{"label":"Orders","value":"orders","icon":"cart","badge":3},{"label":"Reports","icon":"chart","children":[{"label":"Sales","value":"sales"},{"label":"Stock","value":"stock"}]}]'>
        <b slot="brand">Roastery</b>
      </hk-navbar>`, {
      wide: true,
      js: `
        const bar = root.querySelector('#nb-demo');
        bar.addEventListener('change', e => ui.toast('Go to ' + e.detail));`,
      react: `
        import { useState } from 'react';
        import { Navbar, toast } from 'harborkit/react';

        const items = [
          { label: 'Home', value: 'home', icon: 'home' },
          { label: 'Orders', value: 'orders', icon: 'cart', badge: 3 },
          { label: 'Reports', icon: 'chart', children: [{ label: 'Sales', value: 'sales' }, { label: 'Stock', value: 'stock' }] },
        ];

        export default function Example() {
          const [page, setPage] = useState('home');
          return (
            <Navbar items={items} value={page} onChange={v => { setPage(v); toast('Go to ' + v); }}>
              <b slot="brand">Roastery</b>
            </Navbar>
          );
        }` }),
  ], { keys: [['Left and Right arrows', 'Move between links'], ['Home and End', 'First and last link'], ['Enter, Space or Down arrow', 'Open a drop-down'], ['Up and Down arrows', 'Move in a drop-down'], ['Escape', 'Close the drop-down']] }),

  page('navrail', 'Navigation', 'Nav rail', ['hk-navrail'], 'grid', 'A narrow vertical bar with an icon over each name, like the side rail of a desktop or tablet app. The current page is marked with a pill; items with children open a panel beside the rail.', ['Use it for three to seven top-level sections of an app, with a side menu or the content beside it.', 'Pin Settings or Help to the bottom with `bottom`. It takes the same `items` as Nav.'], [
    ex('Basic', '`badge` adds a count (or a dot with `""`), an item with `children` opens a panel beside the rail, `bottom` pins items to the foot of the rail, and the `header` and `footer` slots hold a logo and the signed-in user.', `
      <div style="height:540px;display:flex;border:1px solid var(--hk-line);border-radius:10px;overflow:hidden">
        <hk-navrail value="orders" items='${RAIL}' bottom='${RAIL_END}' style="border-inline-end:1px solid var(--hk-line)">
          <hk-avatar slot="header" name="Roastery" shape="rounded" color="#1d6b57" size="36"></hk-avatar>
          <hk-avatar slot="footer" name="Ana Lima" size="32" status="online"></hk-avatar>
        </hk-navrail>
        <div style="flex:1;padding:24px;color:var(--hk-muted)">Page content</div>
      </div>`),
    ex('Icons only', '`nolabels` hides the names (they show as tooltips and are still read by screen readers). Set the width with `--hk-rail-width`.', `
      <div style="height:320px;display:flex;border:1px solid var(--hk-line);border-radius:10px;overflow:hidden">
        <hk-navrail nolabels value="home" items='[{"label":"Home","value":"home","icon":"home"},{"label":"Orders","value":"orders","icon":"cart","badge":4},{"label":"Stock","value":"stock","icon":"layers"},{"label":"Inbox","value":"inbox","icon":"mail","badge":""}]' style="--hk-rail-width:64px;border-inline-end:1px solid var(--hk-line)"></hk-navrail>
        <div style="flex:1;padding:24px;color:var(--hk-muted)">Page content</div>
      </div>`),
    ex('Following the choice', '`change` fires with the chosen value.', `
      <div style="height:300px;display:flex;border:1px solid var(--hk-line);border-radius:10px;overflow:hidden">
        <hk-navrail id="rail-demo" value="home" items='[{"label":"Home","value":"home","icon":"home"},{"label":"Orders","value":"orders","icon":"cart"},{"label":"Reports","icon":"chart","children":[{"label":"Sales","value":"sales"},{"label":"Stock","value":"stock"}]}]' style="border-inline-end:1px solid var(--hk-line)"></hk-navrail>
        <div style="flex:1;padding:24px;color:var(--hk-muted)">Page content</div>
      </div>`, {
      js: `
        const rail = root.querySelector('#rail-demo');
        rail.addEventListener('change', e => ui.toast('Go to ' + e.detail));`,
      react: `
        import { useState } from 'react';
        import { NavRail, toast } from 'harborkit/react';

        const items = [
          { label: 'Home', value: 'home', icon: 'home' },
          { label: 'Orders', value: 'orders', icon: 'cart' },
          { label: 'Reports', icon: 'chart', children: [{ label: 'Sales', value: 'sales' }, { label: 'Stock', value: 'stock' }] },
        ];

        export default function Example() {
          const [page, setPage] = useState('home');
          return (
            <div style={{ height: 300, display: 'flex', border: '1px solid var(--hk-line)', borderRadius: 10, overflow: 'hidden' }}>
              <NavRail items={items} value={page} onChange={v => { setPage(v); toast('Go to ' + v); }} style={{ borderInlineEnd: '1px solid var(--hk-line)' }} />
              <div style={{ flex: 1, padding: 24, color: 'var(--hk-muted)' }}>Page content</div>
            </div>
          );
        }` }),
  ], { keys: [['Up and Down arrows', 'Move between items'], ['Home and End', 'First and last item'], ['Enter or Space', 'Open the page, or the panel of an item with children'], ['Right arrow', 'Open the panel'], ['Escape or Left arrow', 'Close the panel']] }),
];
