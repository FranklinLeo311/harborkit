import * as ui from '../src/ui';
import { THEME_SPEC, iconNames, setLabels, tokenCss } from '../src/ui/base';
import api from 'virtual:api';
import changelog from '../CHANGELOG.md?raw';
import bench from './bench.json';
import { GROUPS, PAGES } from './content';
import type { Toc } from './component';
import { copy, esc, fmt, h, heading, html, markdown, table } from './util';
import { iconInspector, iconStudio } from './icon-studio';
import { paletteCards, stored } from './palette';

import pkg from '../package.json';
const VERSION = pkg.version;
const code = (lang: string, text: string, label?: string) => { const c = h('hk-code', { language: lang, ...(label ? { label } : {}) }) as any; c.code = text.trim(); return c as HTMLElement; };
const para = (s: string) => html(`<p>${fmt(s)}</p>`);
const head = (toc: Toc[], id: string, label: string, level: 2 | 3 = 2) => { toc.push({ id, label, level: level === 2 ? 1 : 2 }); return heading(level, id, label); };
const article = (title: string, lead: string, crumb = 'Docs') => { const a = h('article', { class: 'doc' }); a.append(html(`<header class="ph"><p class="crumb">${esc(crumb)}</p><h1 tabindex="-1">${esc(title)}</h1><p class="lead">${fmt(lead)}</p></header>`)); return a; };
/** Code in several languages behind tabs. */
const tabs = (list: [string, string, string][]) => { const t = h('hk-tabs', { class: 'codes' }); for (const [label, lang, text] of list) t.append(h('hk-tab', { label, name: label.toLowerCase() }, code(lang, text))); return t; };

export const DOCS = [
  { id: 'getting-started', title: 'Getting started', icon: 'play' },
  { id: 'theming', title: 'Theming', icon: 'palette' },
  { id: 'customizing', title: 'Customizing', icon: 'settings' },
  { id: 'animations', title: 'Animations', icon: 'rotate' },
  { id: 'mobile', title: 'Mobile apps', icon: 'layers' },
  { id: 'translations', title: 'Translations', icon: 'globe' },
  { id: 'icons', title: 'Icons', icon: 'star' },
  { id: 'accessibility', title: 'Accessibility', icon: 'eye' },
  { id: 'changelog', title: 'Changelog', icon: 'clock' },
];

export function home(): HTMLElement {
  const count = Object.keys(api.elements).length;
  const a = h('div', { class: 'home' });
  a.append(html(`<section class="hero">
    <p class="pill">Version ${VERSION} · MIT licence · no dependencies</p>
    <h1 tabindex="-1">Free UI components for every framework</h1>
    <p class="lead">${count} components and a full data grid, written as standard web components. Use them in plain HTML, React, Vue, Angular, Svelte, or pages rendered by Python, .NET or Java. Small, fast with large data, and themed from one settings object.</p>
    <div class="cta"><hk-button size="lg" href="#/docs/getting-started" icon-end="right">Get started</hk-button><hk-button size="lg" variant="outline" href="#/components" icon="grid">Browse components</hk-button></div>
  </section>`));
  const install = code('sh', 'npm install harborkit', 'Terminal'); install.classList.add('install'); a.querySelector('.hero')!.append(install);
  a.append(html(`<section class="features">
    ${[['globe', 'One package, every stack', 'Standard custom elements work wherever HTML works. React gets typed wrappers with normal props and events.'],
      ['chart', 'Small', `A typical form screen is ${Math.round(bench.sizes.hkhtml.gzip)} kB gzipped without React. One group such as Data entry is 10 to 16 kB. Load only what you use.`],
      ['layers', 'Fast with big data', 'Lists, trees, selects and the grid draw only rows in view, so 100,000 rows stay smooth.'],
      ['palette', 'Your look', 'Colours for light and dark, fonts, sizes, radius, shadows and motion from one theme. Users can change it with the Appearance editor.'],
      ['eye', 'Accessible', 'Keyboard support, screen reader names and states, focus that stays in dialogs, contrast checks, right-to-left layouts.'],
      ['book', 'Forms that just work', 'Fields join normal forms, show errors after people leave them, and report to the browser’s own validation.']]
      .map(([i, t, d]) => `<div class="feat"><hk-icon name="${i}" size="22"></hk-icon><h2>${t}</h2><p>${d}</p></div>`).join('')}
  </section>`));
  const show = html(`<section class="showcase" aria-label="A few components">
    <hk-card heading="New order">
      <hk-form id="home-form" columns="2">
        <hk-input name="name" label="Customer" required value="Ada Okafor"></hk-input>
        <hk-select name="origin" label="Coffee" options='["Kenya AA","Brazil Cerrado","Peru Cajamarca"]' value="Kenya AA"></hk-select>
        <hk-number name="kilos" label="Kilos" min="1" max="500" value="12" unit="kg"></hk-number>
        <hk-number name="price" label="Price per kilo" format="currency" currency="EUR" currencies='["EUR","USD","GBP","JPY","INR"]' decimals="2" value="18.5"></hk-number>
        <hk-date name="due" label="Deliver by" value="2026-12-22" format="medium"></hk-date>
        <hk-segmented name="grind" label="Grind" options='["Whole bean","Filter","Espresso"]' value="Filter"></hk-segmented>
      </hk-form>
      <hk-button slot="footer" variant="outline" id="home-reset">Reset</hk-button>
      <hk-button slot="footer" id="home-save" icon="check">Place order</hk-button>
    </hk-card>
    <div class="side-cards">
      <hk-card><hk-stat label="Roasted this week" value="1284" suffix=" kg" countup change="8.2" note="from last week"></hk-stat><hk-progress label="Monthly target" value="72"></hk-progress></hk-card>
      <hk-card><hk-timeline items='[{"title":"Shipped","time":"09:10","tone":"good"},{"title":"Packed","text":"6 bags","time":"Yesterday"},{"title":"Order placed","time":"Tuesday","tone":"neutral"}]'></hk-timeline></hk-card>
    </div>
  </section>`);
  a.append(show);
  show.querySelector('#home-save')!.addEventListener('click', () => (show.querySelector('#home-form') as any).submit());
  show.querySelector('#home-reset')!.addEventListener('click', () => (show.querySelector('#home-form') as any).reset());
  show.querySelector('#home-form')!.addEventListener('finish', (e: Event) => ui.toast(`Order for ${(e as CustomEvent).detail.kilos} kg of ${(e as CustomEvent).detail.origin} placed`, { tone: 'good' }));
  a.append(why());
  a.append(html(`<section class="groups"><h2>What is inside</h2><div class="gcards">${GROUPS.map(g => { const list = PAGES.filter(p => p.group === g); return `<a class="gcard" href="#/components?g=${encodeURIComponent(g)}"><b>${g}</b><span>${list.length} ${list.length === 1 ? "page" : "pages"}</span><small>${list.slice(0, 6).map(p => esc(p.title)).join(', ')}${list.length > 6 ? '…' : ''}</small></a>`; }).join('')}</div></section>`));
  return a;
}

/** Measured, not claimed: numbers come from bench/compare/kit/run.mjs (site/bench.json). */
function why(): HTMLElement {
  const b = bench as any, NAMES: Record<string, string> = { hkhtml: 'HarborKit, plain HTML', hk: 'HarborKit + React', mui: `MUI ${b.versions['@mui/material']}`, antd: `Ant Design ${b.versions.antd}` };
  const bars = (title: string, unit: string, data: Record<string, number>, note: string) => {
    const max = Math.max(...Object.values(data));
    return `<figure class="bars"><figcaption><b>${title}</b><span>${note}</span></figcaption>${Object.entries(data).map(([k, v]) => `<div class="bar${k.startsWith('hk') ? ' ours' : ''}"><span class="bl">${NAMES[k]}</span><span class="bt"><i style="width:${Math.max(2, (v / max) * 100).toFixed(1)}%"></i></span><span class="bv">${v.toLocaleString('en', { maximumFractionDigits: v < 100 ? 1 : 0 })} ${unit}</span></div>`).join('')}</figure>`;
  };
  const size = Object.fromEntries(Object.entries(b.sizes).map(([k, v]: [string, any]) => [k, v.gzip]));
  const sec = html(`<section class="why" aria-labelledby="why-h"><h2 id="why-h">Why HarborKit</h2>
    <p class="why-lead">The same screen (an order form and 1,000 order lines, each with five controls) built with each library, measured on ${esc(b.date)} in ${esc(b.browser)}, median of 7 runs. Shorter is better. The code is in <code>bench/compare/kit</code>; run it yourself with <code>node bench/compare/kit/run.mjs</code>.</p>
    <div class="why-charts">
      ${bars('Download', 'kB', size, 'JavaScript and CSS, gzipped, React included where used')}
      ${bars('Time to show', 'ms', b.runtime['mount 1000'], 'From render call to first paint, 1,000 lines')}
      ${bars('Memory', 'MB', b.runtime['heap 1000'], 'JavaScript heap after the screen is shown')}
    </div>
    <p class="why-note">Fair to say: counting what is inside shadow roots, HarborKit makes about ${Math.round(b.runtime['nodes 1000'].hk / b.runtime['nodes 1000'].mui * 10) / 10} times as many DOM elements as MUI for this screen (${b.runtime['nodes 1000'].hk.toLocaleString('en')} against ${b.runtime['nodes 1000'].mui.toLocaleString('en')}), because each field carries its clear and icon buttons ready to show. It is still faster to show and lighter in memory. React ${esc(b.versions.react)} for every React build.</p>
    <div class="why-table"></div>
  </section>`);
  sec.querySelector('.why-table')!.append(table(['', 'HarborKit', 'MUI', 'Ant Design'], [
    ['Works without React', 'Yes: HTML, Vue, Angular, Svelte, server pages', 'No', 'No'],
    ['Change the look', 'One theme object or CSS variables; per element with `theme`', '`createTheme` + `ThemeProvider`', '`ConfigProvider` tokens'],
    ['Change one kind of component everywhere', '`customize(\'hk-button\', {…})`, live', 'Theme `components` overrides', '`ConfigProvider` component tokens'],
    ['Animations you can pick', `${Object.keys(ui.ANIMATIONS).length} named, per element`, 'Transition components', 'Built-in motion, on or off'],
    ['Edit the look in the browser', 'Appearance editor component', '–', '–'],
    ['Licence', 'MIT, everything included', 'MIT core; Pro grid features paid', 'MIT'],
  ].map(r => r.map(fmt)), 'cmp'));
  return sec;
}

export function overview(group = ''): HTMLElement {
  const a = article('Components', `${PAGES.length} pages covering ${Object.keys(api.elements).length} elements. Every page has live examples, code for HTML, React, Vue and Angular, and the full API.`, 'Components');
  const find = h('hk-input', { type: 'search', placeholder: "Filter components", "aria-label": "Filter components", clearable: true, class: 'ofind' });
  const chips = h('hk-segmented', { 'aria-label': 'Group', class: 'ochips', value: group || 'All' }) as any; chips.options = ['All', ...GROUPS];
  const list = h('div', { class: 'olist' }), none = html('<hk-empty heading="No components match" icon="search">Try a shorter word, or look through the groups.</hk-empty>');
  const draw = () => {
    const q = String((find as any).value ?? '').toLowerCase().trim(), g = chips.value === 'All' ? '' : chips.value; list.replaceChildren();
    for (const grp of GROUPS) {
      if (g && g !== grp) continue;
      const hits = PAGES.filter(p => p.group === grp && (!q || (p.title + ' ' + p.tags.join(' ') + ' ' + p.intro).toLowerCase().includes(q))); if (!hits.length) continue;
      list.append(html(`<section class="og"><h2>${grp} <small>${hits.length}</small></h2><div class="ocards">${hits.map(p => `<a class="ocard" href="#/components/${p.id}"><span class="oi"><hk-icon name="${p.icon}" size="20"></hk-icon></span><span><b>${esc(p.title)}</b><small>${fmt(p.intro.split(/(?<=\.)\s/)[0])}</small><code>${p.tags.length ? esc(p.tags.map(t => `<${t}>`).join(' ')) : esc(p.fn!.map(f => f + '()').join(', '))}</code></span></a>`).join('')}</div></section>`));
    }
    if (!list.childElementCount) list.append(none);
  };
  find.addEventListener('input', draw); chips.addEventListener('change', (e: Event) => { if (e.target === chips) { draw(); history.replaceState(null, '', `#/components${chips.value === 'All' ? '' : `?g=${encodeURIComponent(chips.value)}`}`); } });
  a.append(h('div', { class: 'otools' }, find, chips), list); draw();
  return a;
}

function gettingStarted(toc: Toc[]): HTMLElement {
  const a = article('Getting started', 'Install one package. Use the elements in any page, or the React components in a React app. Nothing else is needed: no CSS file to add, no provider to wrap the app in.');
  a.append(head(toc, 'install', 'Install'), tabs([['npm', 'sh', 'npm install harborkit'], ['pnpm', 'sh', 'pnpm add harborkit'], ['yarn', 'sh', 'yarn add harborkit'], ['Script tag', 'html', `<script src="https://unpkg.com/harborkit/dist/harborkit.js"></script>\n<!-- the data grid element, only if you need it -->\n<script src="https://unpkg.com/harborkit/dist/harborkit-grid.js"></script>`]]),
    para('The script-tag build defines every element and puts the functions on `window.HarborKit` (for example `HarborKit.toast(\'Saved\')`). The package addresses work once it is published; until then build it with `npm run build` and serve `dist/harborkit.js` yourself.'));
  a.append(head(toc, 'html', 'Plain HTML'), para('Import the package once; then the elements work like built-in ones. Set simple settings as attributes and lists as JSON, or set properties from code.'),
    code('html', `<hk-select id="origin" label="Origin" options='["Kenya","Brazil","Peru"]'></hk-select>
<hk-button id="save">Save</hk-button>

<script type="module">
  import { toast } from 'harborkit';
  const origin = document.querySelector('#origin');
  origin.addEventListener('change', e => console.log('Chose', e.detail));
  document.querySelector('#save').addEventListener('click', () => toast('Saved ' + origin.value, { tone: 'good' }));
</script>`),
    para('Load only one group to keep pages small: `import \'harborkit/inputs\'`, `harborkit/select`, `harborkit/overlays` and so on. Each group is listed on its component pages.'));
  a.append(head(toc, 'react', 'React'), para('Every element has a React component with typed props. Events call back with the value first and the event second. Use `defaultValue` for fields React does not control, or `value` with `onChange` for ones it does. Works with React 18 and 19, including server rendering.'),
    code('tsx', `import { useState } from 'react';
import { Button, Select, toast } from 'harborkit/react';

export default function Order() {
  const [origin, setOrigin] = useState('Kenya');
  return (
    <>
      <Select label="Origin" options={['Kenya', 'Brazil', 'Peru']} value={origin} onChange={setOrigin} />
      <Button onClick={() => toast('Saved ' + origin, { tone: 'good' })}>Save</Button>
    </>
  );
}`), para('The data grid has its own React component: `import { DataGrid } from \'harborkit/grid/react\'` and `import \'harborkit/styles.css\'`.'));
  a.append(head(toc, 'vue', 'Vue'), para('Tell Vue that tags starting with `hk-` are custom elements, then use them in templates. Bind lists with `:options`, and listen with `@change`; the value is in `$event.detail`.'),
    code('ts', `// vite.config.ts
import vue from '@vitejs/plugin-vue';
export default { plugins: [vue({ template: { compilerOptions: { isCustomElement: tag => tag.startsWith('hk-') } } })] };`, 'vite.config.ts'),
    code('html', `<script setup>
import { ref } from 'vue';
import 'harborkit';
const origin = ref('Kenya');
</script>

<template>
  <hk-select label="Origin" :options="['Kenya', 'Brazil', 'Peru']" :value="origin" @change="origin = $event.detail" />
  <p>Chosen: {{ origin }}</p>
</template>`, 'Order.vue'));
  a.append(head(toc, 'angular', 'Angular'), para('Add `CUSTOM_ELEMENTS_SCHEMA` to the component. Bind properties with `[options]` and events with `(change)`.'),
    code('ts', `import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import 'harborkit';

@Component({
  selector: 'app-order',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: \`
    <hk-select label="Origin" [options]="origins" [value]="origin" (change)="origin = $any($event).detail"></hk-select>
    <p>Chosen: {{ origin }}</p>
  \`,
})
export class OrderComponent {
  origins = ['Kenya', 'Brazil', 'Peru'];
  origin = 'Kenya';
}`, 'order.component.ts'),
    para('Fields also work with Angular forms when you bind `value` and `(change)` as above.'));
  a.append(head(toc, 'svelte', 'Svelte'), code('html', `<script>
  import 'harborkit';
  let origin = 'Kenya';
</script>

<hk-select label="Origin" options={['Kenya', 'Brazil', 'Peru']} value={origin} on:change={e => (origin = e.detail)}></hk-select>
<p>Chosen: {origin}</p>`, 'Order.svelte'));
  a.append(head(toc, 'server', 'Pages from the server'), para('Python, .NET, Java, PHP, Ruby or Go pages only need the script tag. Fields send their values with a normal form post, because they take part in forms like built-in inputs.'),
    tabs([['Python (Flask / Django)', 'html', `<!-- templates/order.html -->
<script src="/static/harborkit.js"></script>
<form method="post" action="/orders">
  <hk-input name="customer" label="Customer" required value="{{ order.customer }}"></hk-input>
  <hk-select name="origin" label="Origin" options='{{ origins | tojson }}' value="{{ order.origin }}"></hk-select>
  <hk-date name="due" label="Deliver by" required></hk-date>
  <hk-button type="submit">Save</hk-button>
</form>`], ['ASP.NET (Razor)', 'html', `@* Views/Orders/Edit.cshtml *@
<script src="~/lib/harborkit/harborkit.js"></script>
<form asp-action="Edit" method="post">
  <hk-input name="Customer" label="Customer" required value="@Model.Customer"></hk-input>
  <hk-select name="Origin" label="Origin" options='@Json.Serialize(Model.Origins)' value="@Model.Origin"></hk-select>
  <hk-button type="submit">Save</hk-button>
</form>`], ['Java (Thymeleaf)', 'html', `<!-- templates/order.html -->
<script th:src="@{/js/harborkit.js}"></script>
<form th:action="@{/orders}" method="post">
  <hk-input name="customer" label="Customer" required th:value="\${order.customer}"></hk-input>
  <hk-select name="origin" label="Origin" th:attr="options=\${originsJson}" th:value="\${order.origin}"></hk-select>
  <hk-button type="submit">Save</hk-button>
</form>`], ['PHP', 'html', `<script src="/js/harborkit.js"></script>
<form method="post" action="/orders.php">
  <hk-input name="customer" label="Customer" required value="<?= htmlspecialchars($order['customer']) ?>"></hk-input>
  <hk-select name="origin" label="Origin" options='<?= htmlspecialchars(json_encode($origins), ENT_QUOTES) ?>'></hk-select>
  <hk-button type="submit">Save</hk-button>
</form>`]]));
  a.append(head(toc, 'typescript', 'TypeScript'), para('Types ship with the package. Element classes are exported (`HkSelect`, `HkDialog`…) and `document.querySelector(\'hk-select\')` is typed as `HkSelect`.'));
  a.append(head(toc, 'browsers', 'Browsers'), para('Current Chrome, Edge, Firefox and Safari (the last two years of releases). Tested with Chromium, Firefox and WebKit on every change.'));
  a.append(head(toc, 'next', 'Next steps'), html(`<ul><li><a href="#/components">Browse the components</a></li><li><a href="#/docs/theming">Change the colours and sizes</a></li><li><a href="#/playground">Try code in the playground</a></li></ul>`));
  return a;
}

function theming(toc: Toc[]): HTMLElement {
  const a = article('Theming', 'One settings object controls colours for light and dark, fonts, sizes, corner radius, shadows, motion and scrollbars. Start from a palette, or from your own brand colour, then fine-tune below. This whole site follows, so you can see the result on every page. Your choice is saved in this browser.');
  a.append(head(toc, 'palettes', 'Palettes'), para('Each palette sets every colour for light and dark mode, so it works with `mode` set to light, dark or auto. Every text colour reads at 4.5:1 or better on its background. Choose one to restyle the site; the colour button at the top of the page does the same from anywhere.'), paletteCards());
  a.append(code('js', `import { setTheme, THEME_PRESETS, themeFromAccent } from 'harborkit';\n\nsetTheme(THEME_PRESETS.Ocean);                 // a ready-made palette\nsetTheme({ ...THEME_PRESETS.Rose, mode: 'dark' }); // with a mode\nsetTheme(themeFromAccent('#7a3cff'));           // light and dark from one brand colour`));
  a.append(head(toc, 'editor', 'Fine-tune'));
  const ed = h('hk-appearance', { id: 'theme-editor' }) as any; ed.value = JSON.parse(localStorage.getItem('hk-site-theme') ?? '{}');
  const preview = html(`<div class="tprev"><hk-card heading="Preview">
      <hk-stack gap="14">
        <hk-alert tone="info">Text, links and buttons follow the theme.</hk-alert>
        <hk-input label="Name" value="Ada Okafor"></hk-input>
        <hk-select label="Origin" options='["Kenya","Brazil"]' value="Kenya"></hk-select>
        <hk-stack row wrap gap="8"><hk-switch label="Notify" checked></hk-switch><hk-badge tone="good" dot>Shipped</hk-badge><hk-badge tone="warn" dot>Late</hk-badge></hk-stack>
        <hk-progress value="64" label="Progress"></hk-progress>
      </hk-stack>
      <hk-button slot="footer" variant="outline">Cancel</hk-button><hk-button slot="footer">Save</hk-button>
    </hk-card></div>`);
  a.append(h('div', { class: 'tgrid' }, ed, preview));
  const out = tabs([['JavaScript', 'js', ''], ['CSS', 'css', ''], ['JSON', 'json', '']]);
  const draw = (t: any) => { const [js, css, json] = [...out.querySelectorAll<any>('hk-code')]; js.code = `import { setTheme } from 'harborkit';\n\nsetTheme(${JSON.stringify(t, null, 2)});`; json.code = JSON.stringify(t, null, 2); css.code = `/* The same look without JavaScript: paste into your stylesheet. */\n${tokenCss()}`; };
  ed.addEventListener('change', (e: Event) => { if (e.target !== ed) return; localStorage.setItem('hk-site-theme', JSON.stringify((e as CustomEvent).detail)); draw((e as CustomEvent).detail); document.dispatchEvent(new CustomEvent('site-theme')); });
  // A palette chosen in the cards or the header updates the editor (main.ts) and the code here.
  const follow = () => { if (!out.isConnected) { document.removeEventListener('site-theme', follow); return; } draw(stored()); };
  document.addEventListener('site-theme', follow);
  a.append(head(toc, 'code', 'Use it in your app'), para('Copy the settings into your app. Store only what changed: anything left out uses the defaults, so later improvements reach you.'), out);
  queueMicrotask(() => draw(ed.value ?? {}));
  a.append(head(toc, 'settings', 'All settings'), table(['Setting', 'Group', 'Kind', 'Default', 'CSS variable'], Object.entries(THEME_SPEC).map(([k, f]: [string, any]) => [`<code>${k}</code>`, esc(f.group ?? ''), esc(f.kind === 'choice' ? (f.options ?? []).join(' | ') : f.kind === 'number' ? `number ${f.min}–${f.max}` : f.kind), `<code>${esc(String(f.value))}</code>`, f.kind === 'color' || f.kind === 'number' ? `<code>--hk-${k.replace(/[A-Z]/g, (c: string) => '-' + c.toLowerCase())}</code>` : '–']), 'api'));
  a.append(head(toc, 'dark', 'Dark mode'), para('`mode` is `auto` (follows the device), `light` or `dark`. Colours under `dark` replace the normal ones in dark mode, so one theme covers both.'), code('js', `setTheme({ mode: 'auto', accent: '#1d6b57', dark: { accent: '#6fd1ad', surface: '#14181c' } });`));
  a.append(head(toc, 'css', 'With CSS only'), para('Every setting is a CSS variable on `:root`, set at the lowest priority, so your own stylesheet always wins. Parts of an element can be styled with `::part()`; the API table of each component lists its parts.'), code('css', `:root {\n  --hk-accent: #7a3cff;\n  --hk-radius: 4px;\n}\nhk-card::part(body) { padding: 28px; }`));
  a.append(head(toc, 'motion', 'Motion'), para('Animations follow the `motion` setting and are turned off for people whose device asks for reduced motion.'));
  return a;
}

// Undo page-wide customize() calls made by a demo when the reader leaves the page.
const undoOnLeave = (tags: string[]) => addEventListener('hashchange', () => tags.forEach(t => ui.customize(t, null)), { once: true });

function customizing(toc: Toc[]): HTMLElement {
  const a = article('Customizing', 'Change any component without forking it: from attributes on one element, for every element of a kind with `customize()`, with CSS from outside, or by extending the class. Every component page also has a **Customize** button on each example that writes the code for you.');
  a.append(head(toc, 'levels', 'Where to change what'), table(['You want to change', 'Use', 'Reaches'], [
    ['One element', '`theme`, `styles`, `animation` attributes, or any property', 'That element only'],
    ['Every element of a kind', '`customize(\'hk-button\', {…})`', 'All of them, now and later'],
    ['Everything', '`setTheme({…})` or `customize(\'*\', {…})`', 'The page or one container'],
    ['A part from your stylesheet', '`hk-card::part(body) { … }`', 'Parts listed on each API table'],
    ['Behaviour', '`setup(el)` in `customize()`, or `class X extends HkButton`', 'New listeners, new methods, new tags'],
  ].map(r => r.map(fmt))));

  a.append(head(toc, 'one', 'One element'), para('Every element has three extra attributes. `theme` takes the same settings as `setTheme()` but only for this element and what is inside it. `styles` is CSS that goes inside the element, so it can reach the inner parts. `animation` plays when the element appears (or, for menus, selects and dialogs, when they open).'));
  const one = html(`<div class="cz-demo"><hk-stack row wrap gap="12" align="center">
      <hk-button>Normal</hk-button>
      <hk-button theme='{"accent":"#7a3cff","controlRadius":18}'>Own theme</hk-button>
      <hk-button variant="outline" styles="[part=button]{letter-spacing:.08em;text-transform:uppercase;border-style:dashed}">Own CSS</hk-button>
      <hk-button variant="soft" animation="bounce" id="cz-bounce">Bounces</hk-button>
      <hk-number label="Price" format="currency" currency="EUR" locale="de-DE" value="1234.5" theme='{"accent":"#b3372b"}'></hk-number>
    </hk-stack></div>`);
  one.querySelector('#cz-bounce')!.addEventListener('click', (e: Event) => (e.currentTarget as any).play());
  a.append(one, code('html', `<hk-button theme='{"accent":"#7a3cff","controlRadius":18}'>Own theme</hk-button>
<hk-button variant="outline" styles="[part=button]{ letter-spacing:.08em; text-transform:uppercase }">Own CSS</hk-button>
<hk-button animation="bounce" onclick="this.play()">Bounces</hk-button>`, 'HTML'),
    code('tsx', `<Button theme={{ accent: '#7a3cff', controlRadius: 18 }}>Own theme</Button>
<Button styles="[part=button]{ text-transform: uppercase }">Own CSS</Button>
<Button animation="bounce">Bounces</Button>`, 'React'));

  a.append(head(toc, 'customize', 'Every element of a kind'), para('`customize()` sets defaults, a theme, CSS and an animation for one tag. Elements already on the page change at once; new ones start that way. Values written on an element still win, so a page can always make an exception. Pass `null` to undo.'));
  const live = html(`<div class="cz-demo"><hk-stack gap="14">
      <hk-stack row wrap gap="8"><hk-tag>Arabica</hk-tag><hk-tag tone="good">Organic</hk-tag><hk-tag>Washed</hk-tag><hk-tag removable>Light roast</hk-tag></hk-stack>
      <hk-stack row wrap gap="8"><hk-button id="cz-apply" icon="settings">Apply customize()</hk-button><hk-button id="cz-undo" variant="outline">Undo</hk-button></hk-stack>
    </hk-stack></div>`);
  const CODE = `import { customize } from 'harborkit';

customize('hk-tag', {
  defaults: { icon: 'check' },                        // properties the page did not set
  theme: { accent: '#2a62b0', radius: 4 },           // colours and sizes for this tag only
  css: ':host { font-weight: 600 }',                 // CSS inside every <hk-tag>
  animation: 'pop',                                  // plays when one appears
  setup(el) { el.title = el.textContent ?? ''; },    // behaviour: runs once per element
});`;
  live.querySelector('#cz-apply')!.addEventListener('click', () => { ui.customize('hk-tag', { defaults: { icon: 'check' }, theme: { accent: '#2a62b0', radius: 4 }, css: ':host { font-weight: 600 }', animation: 'pop', setup(el) { el.title = el.textContent ?? ''; } }); live.querySelectorAll<any>('hk-tag').forEach(t => t.play()); });
  live.querySelector('#cz-undo')!.addEventListener('click', () => ui.customize('hk-tag', null));
  undoOnLeave(['hk-tag']);
  a.append(live, code('js', CODE, 'JavaScript'));
  a.append(table(['Option', 'What it does'], [
    ['`defaults`', 'Starting values for properties the page does not set, such as `{ variant: \'soft\', size: \'sm\' }`.'],
    ['`theme`', 'Theme settings (see Theming) for every element of this kind.'],
    ['`css`', 'CSS added inside every element of this kind. Cleaned like custom CSS: no `@import`, only https and data-image urls.'],
    ['`animation`', 'One of the animation names, played when an element appears or opens.'],
    ['`setup(el)`', 'Runs once for each element, including ones already on the page: add listeners, attributes or tracking.'],
  ].map(r => r.map(fmt))));
  a.append(para('Use `\'*\'` instead of a tag to reach every component, for example `customize(\'*\', { animation: \'fade\' })`. The tag settings win over `\'*\'`, and the element\'s own attributes win over both.'));

  a.append(head(toc, 'scoped', 'One part of the page'), para('`setTheme(theme, element)` themes a container and everything inside it, so a sidebar or a customer\'s widget can have its own look while the rest of the page keeps the global one.'), code('js', `import { setTheme } from 'harborkit';\n\nsetTheme({ accent: '#b3372b', controlHeight: 30, fontSize: 12.5 }, document.querySelector('#admin-panel'));`));

  a.append(head(toc, 'parts', 'CSS from outside'), para('Each component names its inner pieces as parts. Style them from your own stylesheet with `::part()`. Every CSS variable from Theming can also be set on any element or class.'), code('css', `/* Bigger, square cards everywhere */
hk-card { --hk-radius: 2px; }
hk-card::part(body) { padding: 28px; }

/* A brand look for the main buttons only */
hk-button.brand::part(button) { background: linear-gradient(90deg, #1d6b57, #2a62b0); border: 0; }`));

  a.append(head(toc, 'extend', 'New behaviour and new tags'), para('Every component is a normal class. Extend it to add methods or change what it draws, and register the new tag with `define()`. Properties, attributes, theming and `customize()` all keep working.'), code('ts', `import { HkButton, define, toast } from 'harborkit';

class SaveButton extends HkButton {
  static props = { ...HkButton.props, message: ['s', 'Saved'] };   // a new attribute
  declare message: string;
  protected mounted() {
    super.mounted?.();
    this.addEventListener('click', () => toast(this.message, { tone: 'good' }));
  }
}
define('save-button', SaveButton);

// <save-button message="Order saved" icon="check">Save</save-button>`));
  a.append(para('Prefer `setup()` in `customize()` when you only add listeners: it keeps the original tag, so every example and type stays the same.'));
  return a;
}

function animations(toc: Toc[]): HTMLElement {
  const names = Object.keys(ui.ANIMATIONS);
  const a = article('Animations', `${names.length} animations, played with the Web Animations API. Pick one per element with \`animation="…"\`, for a kind of element with \`customize()\`, or play one at any time with \`play()\` or \`animate()\`. They follow the theme's \`duration\` and are skipped when the device asks for reduced motion or the theme sets \`animate: false\`.`);
  a.append(head(toc, 'gallery', 'Try them'));
  if (ui.reducedMotion()) a.append(html(`<hk-alert tone="warn" class="an-note" heading="Your device asks for less motion">Animation effects are turned off in your system settings (on Windows: Settings › Accessibility › Visual effects › Animation effects). HarborKit respects that, so animations that would play by themselves are skipped for you. The Play buttons on this page still play, because you asked for them.</hk-alert>`));
  const bar = html(`<div class="an-bar">
    <hk-segmented id="an-speed" label="Speed" options='[{"value":"0.5","label":"Slow"},{"value":"1","label":"Normal"},{"value":"2","label":"Fast"}]' value="1"></hk-segmented>
    <hk-select id="an-ease" label="Easing" value="smooth" options='[{"value":"smooth","label":"Smooth (default)"},{"value":"ease-out","label":"Ease out"},{"value":"linear","label":"Linear"},{"value":"spring","label":"Spring"}]' style="width:180px"></hk-select>
    <hk-switch id="an-loop">Repeat</hk-switch>
    <hk-button id="an-all" icon="play">Play all</hk-button>
    <hk-button id="an-stop" variant="outline" icon="pause">Stop</hk-button>
  </div>`);
  const EASE: Record<string, string> = { smooth: 'cubic-bezier(.2,.8,.2,1)', 'ease-out': 'ease-out', linear: 'linear', spring: 'cubic-bezier(.34,1.56,.64,1)' };
  const setting = () => {
    const speed = +((bar.querySelector('#an-speed') as any).value || 1), loop = (bar.querySelector('#an-loop') as any).checked;
    return { easing: EASE[(bar.querySelector('#an-ease') as any).value] ?? EASE.smooth, iterations: loop ? Infinity : 1, speed };
  };
  const BASE: Record<string, number> = { bounce: 900, shake: 700, pulse: 700, pop: 600, flip: 650 };
  const grid = h('div', { class: 'anims' });
  const things: [string, HTMLElement][] = [];
  const run = (n: string, el: HTMLElement, delay = 0) => { const o = setting(); ui.animate(el, n, { force: true, easing: o.easing, iterations: o.iterations, duration: (BASE[n] ?? 520) / o.speed, delay }); };
  for (const n of names) {
    const thing = h('div', { class: 'an-thing', 'aria-hidden': 'true' }); thing.innerHTML = '<span></span><span></span><span></span>';
    const stage = h('button', { class: 'an-stage', type: 'button', 'aria-label': `Play ${n}`, onclick: () => run(n, thing) }, thing);
    const card = h('hk-card', { class: 'anim' });
    card.append(stage, h('div', { class: 'anim-in' }, h('b', {}, n), h('code', {}, `animation="${n}"`), h('hk-button', { size: 'sm', variant: 'soft', icon: 'play', onclick: () => run(n, thing) }, 'Play')));
    grid.append(card); things.push([n, thing]);
  }
  bar.querySelector('#an-all')!.addEventListener('click', () => things.forEach(([n, el], i) => run(n, el, i * 90)));
  bar.querySelector('#an-stop')!.addEventListener('click', () => things.forEach(([, el]) => el.getAnimations().forEach(x => x.cancel())));
  a.append(bar, grid, para('Press a stage or its Play button. Speed, easing and repeat above change how the demo plays; in code they are the options of `animate(el, name, { duration, easing, iterations })`. `bounce`, `shake` and `pulse` draw attention to something already on screen, for example `shake` on a field with an error. The others show something appearing.'));
  a.append(code('js', `import { animate, reducedMotion } from 'harborkit';

animate(card, 'pop');                                      // follows the theme and the device setting
animate(card, 'slide-up', { duration: 400, easing: 'ease-out' });
animate(bell, 'shake', { iterations: 3 });
animate(card, 'zoom', { force: true });                    // plays even with reduced motion: only when the person asked
if (reducedMotion()) { /* the device asks for less motion */ }`, 'JavaScript'));
  a.append(head(toc, 'where', 'Where they play'), table(['Element', 'Plays'], [
    ['Most elements', 'When the element is added to the page, and each time `play()` is called.'],
    ['Select, date, time, colour, menu, popover, tooltip, popconfirm', 'Each time the panel opens.'],
    ['Dialog, drawer, tour, image preview', 'Each time it opens.'],
    ['Toast', '`toast(text, { animation: \'slide-start\', place: \'top-end\' })`.'],
  ].map(r => r.map(fmt))));
  const open = html(`<div class="cz-demo"><hk-stack row wrap gap="12" align="end">
    <hk-select label="Menu opens with" animation="flip" options='["Kenya","Brazil","Peru"]' style="width:200px"></hk-select>
    <hk-date label="Calendar opens with" animation="zoom" style="width:200px"></hk-date>
    <hk-button id="an-toast" variant="outline">Toast that slides in</hk-button>
  </hk-stack></div>`);
  open.querySelector('#an-toast')!.addEventListener('click', () => ui.toast('Order saved', { tone: 'good', animation: 'slide-start', place: 'top-end' } as any));
  a.append(open, code('html', `<hk-select animation="flip" …></hk-select>
<hk-date animation="zoom" …></hk-date>
<script type="module">
  import { toast, customize, animate } from 'harborkit';
  toast('Order saved', { animation: 'slide-start', place: 'top-end' });
  customize('hk-dialog', { animation: 'zoom' });      // every dialog
  animate(document.querySelector('#email'), 'shake'); // any element, even your own
</script>`, 'HTML'));
  a.append(head(toc, 'own', 'Your own animation'), para('`ANIMATIONS` is a plain object of keyframes. Add to it and the name works everywhere, including the Customize panel.'), code('js', `import { ANIMATIONS } from 'harborkit';\n\nANIMATIONS.swing = [\n  { transform: 'rotate(0)' },\n  { transform: 'rotate(8deg)', offset: .3 },\n  { transform: 'rotate(-6deg)', offset: .6 },\n  { transform: 'none' },\n];\n\n// <hk-card animation="swing">…</hk-card>`));
  return a;
}

function mobile(toc: Toc[]): HTMLElement {
  const a = article('Mobile apps', 'Android and iOS apps can use HarborKit today through a web view, and native React Native apps can share the same theme. What works, and what does not, is below.');
  a.append(head(toc, 'webview', 'Apps built on a web view (works today)'), para('Capacitor, Ionic, Cordova, Tauri Mobile, .NET MAUI Blazor Hybrid and Flutter or native apps with a WebView run normal web pages, so the components work as they do in a mobile browser: touch, the on-screen keyboard, right-to-left text and dark mode. Every page of this site is tested at a 390 px phone width in Chromium, Firefox and WebKit (Safari\'s engine).'), code('sh', `npm install harborkit @capacitor/core @capacitor/cli
npx cap init "Roastery" com.example.roastery --web-dir dist
npx cap add android && npx cap add ios
npm run build && npx cap sync
npx cap open android   # or: npx cap open ios`, 'Capacitor'));
  a.append(head(toc, 'native', 'React Native'), para('React Native draws native views, not HTML, so web components cannot run inside it directly. Two ways to use HarborKit there:'), table(['Way', 'How', 'Good for'], [
    ['Web view screen', 'Show a page built with HarborKit in `react-native-webview`, and talk to it with `postMessage`.', 'Data-heavy screens such as the grid, reports and forms you already have on the web.'],
    ['Same look, native views', 'Turn your theme into React Native style values with `nativeTheme()` from `harborkit/native`, and use them in your own components.', 'Screens that must feel fully native.'],
  ].map(r => r.map(fmt))));
  a.append(code('tsx', `import { StyleSheet, Pressable, Text } from 'react-native';
import { nativeTheme } from 'harborkit/native';

const t = nativeTheme({ accent: '#1d6b57', controlRadius: 10 }, 'light');
const s = StyleSheet.create({
  button: {
    backgroundColor: t.colors.accent, borderRadius: t.controlRadius,
    height: t.controlHeight, paddingHorizontal: t.space(4), justifyContent: 'center', ...t.shadow,
  },
  label: { color: t.colors.onAccent, fontSize: t.fontSize, fontWeight: '600' },
});

export const Save = () => <Pressable style={s.button}><Text style={s.label}>Save</Text></Pressable>;`, 'React Native'));
  a.append(para('`nativeTheme()` has no dependencies and no DOM code, so it runs in React Native, in Node and on the server. A full set of native React Native components is not part of this version: it needs its own build and testing on Android and iOS devices.'));
  return a;
}

const SPANISH: Record<string, string> = { Choose: 'Elegir', Today: 'Hoy', Clear: 'Borrar', 'Next month': 'Mes siguiente', 'Previous month': 'Mes anterior', 'Next page': 'Página siguiente', 'Previous page': 'Página anterior', 'Page {0}': 'Página {0}', 'No matches': 'Sin resultados', 'This field is required': 'Este campo es obligatorio', 'Enter a valid date': 'Introduce una fecha válida', 'Open calendar': 'Abrir calendario', Search: 'Buscar', Close: 'Cerrar', Cancel: 'Cancelar', Confirm: 'Confirmar', 'Are you sure?': '¿Seguro?', 'Show password': 'Mostrar contraseña', 'Choose a file': 'Elegir un archivo', 'or drop it here': 'o suéltalo aquí', 'Nothing here yet': 'Aún no hay nada', Loading: 'Cargando' };
function translations(toc: Toc[]): HTMLElement {
  const a = article('Translations', 'Every word the components show can be changed with `setLabels`, using the English text as the key. Dates and numbers follow the `locale` you give a field, or the page language.');
  a.append(head(toc, 'how', 'How it works'), code('js', `import { setLabels } from 'harborkit';\n\nsetLabels({\n  'Choose': 'Elegir',\n  'This field is required': 'Este campo es obligatorio',\n  'Page {0}': 'Página {0}', // {0} is filled in\n});`), para('Call it before the elements are drawn, for example when the app starts. Elements drawn later use the new words.'));
  a.append(head(toc, 'try', 'Try it'));
  const lang = h('hk-segmented', { 'aria-label': 'Language', value: 'English' }) as any; lang.options = ['English', 'Español'];
  const box = h('div', { class: 'tr-demo' });
  const draw = () => { box.innerHTML = `<hk-columns min="240"><hk-date label="${lang.value === 'English' ? 'Deliver by' : 'Entrega'}" locale="${lang.value === 'English' ? 'en-GB' : 'es'}" required></hk-date><hk-select label="${lang.value === 'English' ? 'Origin' : 'Origen'}" searchable options='["Kenya","Brasil","Perú"]'></hk-select><hk-upload label="${lang.value === 'English' ? 'Label file' : 'Etiqueta'}"></hk-upload></hk-columns><hk-pagination pages="24" page="3"></hk-pagination>`; };
  lang.addEventListener('change', (e: Event) => { if (e.target !== lang) return; setLabels(lang.value === 'English' ? Object.fromEntries(Object.keys(SPANISH).map(k => [k, k])) : SPANISH); draw(); });
  a.append(lang, box); draw();
  a.append(head(toc, 'all', `All ${api.labels.length} words`), para('`{0}` is replaced by a number or a name. Click a word to copy it as a line for `setLabels`.'));
  const list = h('div', { class: 'labels' }); for (const l of api.labels) list.append(h('button', { type: 'button', class: 'lbl', onclick: () => copy(`'${l.replace(/'/g, "\\'")}': '',`, 'Copied') }, l));
  a.append(list);
  return a;
}

function icons(toc: Toc[]): HTMLElement {
  const builtIn = iconNames().filter(n => !n.startsWith('my-')).length;
  const a = article('Icons', `Over 25,000 icons: ${builtIn} drawn for HarborKit, plus four free icon packs from the \`harboricon\` package that load on demand, a few kilobytes at a time. Give any icon a colour, size, line width, turn or tile, or draw your own in the Icon Studio.`);
  const count = h('span', {}, '25,781');
  a.append(head(toc, 'all', 'Find an icon'), html(`<p>Search all <b class="icount"></b> icons. Pick one to see it large, change its look, and copy or download it. Only the rows in view are drawn, so scrolling stays smooth.</p>`));
  a.querySelector('.icount')!.append(count);
  ui.iconSets().then(s => { count.textContent = (s.reduce((n, x) => n + x.count, 0) + builtIn).toLocaleString('en'); }).catch(() => {});
  const studio = iconStudio(), insp = iconInspector(n => studio.open(n));
  const browser = h('hk-icon-browser', { id: 'icon-browser', height: '440px', value: 'tabler:rocket' }) as any;
  browser.addEventListener('select', (e: CustomEvent) => { insp.show(e.detail); insp.el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
  insp.show('tabler:rocket');
  a.append(browser, insp.el);
  a.append(head(toc, 'studio', 'Icon Studio'), para('Draw an icon of your own, or start from any icon and change it. Save it to use on this site straight away, download it as SVG or PNG, or copy the `registerIcons` code for your app.'), studio.el);
  a.append(head(toc, 'use', 'Use an icon'), tabs([['HTML', 'html', `<!-- Built-in -->\n<hk-icon name="bell"></hk-icon>\n<!-- From a pack: prefix:name, fetched on first use -->\n<hk-icon name="tabler:rocket" size="32" color="#c2410c"></hk-icon>\n<hk-icon name="lucide:loader-circle" spin label="Loading"></hk-icon>\n<hk-icon name="mdi:account" background="#e6f2ee" color="#1d6b57" shape="circle" size="24"></hk-icon>\n<!-- Every icon prop of every component takes pack names too -->\n<hk-button icon="ph:download-simple-bold">Export</hk-button>`], ['React', 'tsx', `import { Button, Icon } from 'harborkit/react';\n\n<Icon name="tabler:rocket" size={32} color="#c2410c" />\n<Icon name="lucide:loader-circle" spin label="Loading" />\n<Button icon="ph:download-simple-bold">Export</Button>`]]),
    para('An icon without a `label` is hidden from screen readers, because it sits next to text that says the same thing.'),
    table(['Property', 'What it does'], [['`name`', 'Built-in name, or `prefix:name` from a pack'], ['`size`', 'Pixels, 16 by default'], ['`color`', 'Any CSS colour; without it the text colour'], ['`stroke`', 'Line width of outline icons, in the icon\'s own grid units'], ['`rotate`', 'Degrees'], ['`flip`', '`h`, `v` or `hv`'], ['`spin`', 'Turns round and round, for loading'], ['`background` and `shape`', 'A tile behind the icon: `rounded`, `circle` or `square`'], ['`label`', 'Words for screen readers']].map(r => r.map(fmt))));
  a.append(head(toc, 'packs', 'Icon packs and licences'), para('The packs are free icon sets made by other people, rebuilt into small files by first letter, so a page fetches only what it shows. Their licences allow use in any project, including commercial ones; keep the licence notices (they ship in the `harboricon` package, folder `licenses`).'));
  const packs = h('div'); a.append(packs);
  ui.iconSets().then(s => packs.replaceChildren(table(['Prefix', 'Set', 'Icons', 'Style', 'Licence'], s.map(x => [`<code>${esc(x.prefix)}:</code>`, `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a> by ${esc(x.author)}`, x.count.toLocaleString('en'), esc(x.about), `<a href="${esc(x.licenseUrl)}" target="_blank" rel="noopener">${esc(x.license)}</a>`])))).catch(() => packs.replaceChildren(para('The icon list could not be loaded.')));
  a.append(head(toc, 'offline', 'Serve the icons yourself'), para('The pack files live in their own npm package, `harboricon`, so `harborkit` stays small. By default they come from its jsDelivr copy and nothing needs installing. To keep every request on your own site, run `npm install harboricon`, copy `node_modules/harboricon/icons` into your public folder and point HarborKit at it, or bundle a whole pack into your app.'),
    code('js', `// npm install harboricon\nimport { setIconBase, registerIconSet } from 'harborkit';\n\n// 1. Files copied from node_modules/harboricon/icons to /icons on your site\nsetIconBase('/icons/');\n\n// 2. Or bundle one pack (about 1-5 MB, no requests at all)\nimport tabler from 'harboricon/icons/tabler.json';\nregisterIconSet('tabler', tabler);`));
  a.append(head(toc, 'own', 'Add your own'), code('js', `import { registerIcons } from 'harborkit';\n\nregisterIcons({\n  // Path data for a 16 by 16 box, drawn with a 1.5 stroke, like the built-in icons\n  bean: 'M8 2c3 0 5 3 5 6s-2 6-5 6-5-3-5-6 2-6 5-6zM8 3c-1 3 1 7 0 10',\n  // Any SVG markup on any grid, for example from the Icon Studio or a design tool\n  'my-logo': { width: 24, height: 24, body: '<circle cx="12" cy="12" r="9" fill="currentColor"/>' },\n});`),
    para('Then use it like any other icon: `<hk-icon name="my-logo">`, `<hk-button icon="bean">`. Use `currentColor` in the markup so the icon follows the colour it is given. For a form field that picks an icon, see the Icon picker component.'));
  return a;
}

function accessibility(toc: Toc[]): HTMLElement {
  const a = article('Accessibility', 'The components are built to meet WCAG 2.2 AA when used as shown in these pages. What we test, and what is still up to you:');
  a.append(head(toc, 'tested', 'What is tested'), html(`<ul>
    <li><b>Keyboard</b>: every control works without a mouse. Each component page lists its keys.</li>
    <li><b>Screen readers</b>: roles, names and states (expanded, selected, pressed, invalid, busy) follow the WAI-ARIA patterns. Errors are linked to their fields and announced.</li>
    <li><b>Focus</b>: always visible; dialogs and drawers keep focus inside and give it back when they close.</li>
    <li><b>Contrast</b>: text and controls in every preset are checked against 4.5:1 on each build, and the Appearance editor warns when a colour is hard to read.</li>
    <li><b>Motion</b>: animations stop for people whose device asks for reduced motion; carousels do not play by themselves for them.</li>
    <li><b>Right to left</b>: layouts mirror for Arabic, Hebrew and Persian. Try the button in the top bar.</li>
    <li><b>Automated checks</b>: every page of this site and the test gallery are checked with axe-core in Chromium, Firefox and WebKit.</li></ul>`));
  a.append(head(toc, 'yours', 'What is up to you'), html(`<ul>
    <li>Give every field a <code>label</code>, and every icon-only button a <code>label</code>.</li>
    <li>Say states in words, not only colour: a badge reads <i>Late</i>, not just red.</li>
    <li>Keep important content out of tooltips and later carousel slides.</li>
    <li>Test with the screen readers your users have. We have not yet run a full study with NVDA, JAWS and VoiceOver users.</li></ul>`));
  return a;
}

function changes(toc: Toc[]): HTMLElement {
  const a = article('Changelog', 'What changed in each version.');
  const f = markdown(changelog.replace(/^# .*\n/, '')); f.querySelectorAll('h2').forEach(x => toc.push({ id: x.id, label: x.childNodes[0].textContent ?? '' })); a.append(f);
  return a;
}

export function docPage(id: string, toc: Toc[]): HTMLElement | null {
  const fn = { 'getting-started': gettingStarted, theming, customizing, animations, mobile, translations, icons, accessibility, changelog: changes }[id];
  return fn ? fn(toc) : null;
}
