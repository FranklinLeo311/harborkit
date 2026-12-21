import * as ui from '../src/ui';
import api from 'virtual:api';
import { PAGES, type Example, type Page } from './content';
import { versions } from './convert';
import { LiveSource, customizer } from './customize';
import { copy, deepLink, esc, fmt, h, heading, html, markFull, table } from './util';

export interface Toc { id: string; label: string; level?: number }
const prefs = { code: localStorage.getItem('hk-site-code') ?? 'html', one: localStorage.getItem('hk-site-one') === '1' };
export const playgroundLink = (code: string) => `#/playground?c=${encodeURIComponent(btoa(unescape(encodeURIComponent(code))))}`;

/** Draws an example's markup into `box` and runs its script. Errors show in the box instead of breaking the page.
 *  `before` runs after the markup is drawn and before the script, to pair live elements with the source. */
export function run(box: HTMLElement, x: Pick<Example, 'html' | 'demo' | 'js'>, before?: (box: HTMLElement) => void) {
  box.innerHTML = x.demo ?? x.html; markFull(box); before?.(box);
  if (!x.js) return;
  try { new Function('root', 'ui', x.js)(box, ui); } catch (e) { box.append(html(`<p class="err ex-fail" role="alert">This example failed: ${esc(String(e))}</p>`)); console.error(e); }
}

// ---- the Customize drawer: one for the whole site, filled for the example that opened it ----
let drawer: any = null, owner: HTMLElement | null = null, body: any = null;
const drawerFor = () => (drawer?.open ? owner : null);
function openCustomize(card: HTMLElement, title: string, make: () => HTMLElement, after: () => void) {
  if (!drawer) {
    drawer = h('hk-drawer', { side: 'start', modeless: true, id: 'cz-drawer', class: 'cz-drawer', width: '400px', styles: ':host([modeless]) dialog{top:64px;height:calc(100dvh - 64px);border-radius:0;box-shadow:var(--hk-sh-2)}.body{padding-top:4px}' });
    drawer.addEventListener('close', (e: Event) => { if (e.target === drawer) finish(); });
    document.body.append(drawer);
  }
  if (owner && owner !== card) finish(false);
  body?.cleanup?.(); body = make(); owner = card;
  drawer.heading = `Customize: ${title}`; drawer.replaceChildren(body);
  card.querySelector('.cz-btn')?.setAttribute('pressed', 'true'); card.classList.add('cz-card');
  document.body.classList.add('cz-open'); drawer.open = true; after();
  // Keep the example in view beside the panel.
  requestAnimationFrame(() => card.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
}
function finish(all = true) {
  body?.cleanup?.(); body = null;
  owner?.querySelector('.cz-btn')?.setAttribute('pressed', 'false'); owner?.classList.remove('cz-card'); owner = null;
  if (all) document.body.classList.remove('cz-open');
}
export function closeCustomize() { if (drawer?.open) drawer.open = false; else finish(); }

function exampleCard(p: Page, x: Example): HTMLElement {
  const id = x.id, card = h('section', { class: `ex${x.wide ? ' wide' : ''}`, id, 'aria-labelledby': `${id}-t` });
  const demo = h('div', { class: 'demo' });
  let list = versions(x, api);
  const tabs = h('hk-tabs', { class: 'codes', value: list.some(v => v.id === prefs.code) ? prefs.code : 'html' });
  const codes = new Map<string, any>();
  for (const v of list) { const c = h('hk-code', { language: v.lang, 'aria-label': `${v.label} code` }) as any; c.code = v.code; codes.set(v.id, c); tabs.append(h('hk-tab', { label: v.label, name: v.id }, c)); }
  const note = h('p', { class: 'code-note', hidden: true }, 'The code follows what you change in the demo above.');
  const reset = h('hk-button', { variant: 'link', size: 'sm', icon: 'rotate', onclick: () => resetAll() }, 'Back to the original');
  note.append(' ', reset);
  // The code tabs follow the demo: values people pick and anything changed in Customize.
  const src = x.demo ? null : new LiveSource(x.html, html2 => {
    list = versions({ ...x, html: html2 }, api);
    for (const v of list) { const c = codes.get(v.id); if (c && c.code !== v.code) c.code = v.code; }
    note.hidden = !src!.changed; card.classList.toggle('edited', src!.changed);
    const b = showBtn.querySelector('hk-button'); b?.classList.remove('pulse'); void (b as HTMLElement)?.offsetWidth; b?.classList.add('pulse');
  });
  run(demo, x, box => src?.bind(box));
  tabs.addEventListener('change', (e: Event) => { if (e.target !== tabs) return; prefs.code = (e as CustomEvent).detail; localStorage.setItem('hk-site-code', prefs.code); for (const t of document.querySelectorAll<any>('hk-tabs.codes')) if (t !== tabs && [...t.children].some((c: any) => c.name === prefs.code)) t.value = prefs.code; });
  const code = h('div', { class: 'code', id: `${id}-code`, hidden: true }, note, tabs);
  const current = () => list.find(v => v.id === (tabs as any).value)?.code ?? list[0].code;
  const btn = (label: string, ico: string, run: (b: HTMLElement) => void, more: Record<string, any> = {}) => { const b = h('hk-button', { variant: 'plain', size: 'sm', icon: ico, label, ...more, onclick: () => run(b) }); return h('hk-tooltip', { text: label }, b); };
  const showBtn = btn('Show code', 'code', b => { const open = code.hidden; code.hidden = !open; b.setAttribute('pressed', String(open)); (b.parentElement as any).text = open ? 'Hide code' : 'Show code'; (b as any).label = open ? 'Hide code' : 'Show code'; }, { pressed: 'false', 'aria-controls': `${id}-code`, class: 'show' });
  // Customize: a panel slides in from the left beside the page; the demo stays in view and usable.
  const czBtn = btn('Customize', 'settings', () => { if (drawerFor() === card) closeCustomize(); else openCustomize(card, x.title, () => customizer(src ?? new LiveSource('', () => {}), demo, closeCustomize), () => { if (src && code.hidden) (showBtn.querySelector('hk-button') as HTMLElement).click(); }); }, { pressed: 'false', class: 'cz-btn', 'aria-haspopup': 'dialog' });
  const resetAll = () => {
    const wasOpen = drawerFor() === card; if (wasOpen) closeCustomize(); list = versions(x, api);
    for (const v of list) { const c = codes.get(v.id); if (c) c.code = v.code; }
    if (src) { src.html = x.html; src.tpl.innerHTML = x.html; src.changed = false; }
    note.hidden = true; card.classList.remove('edited'); run(demo, x, box => src?.bind(box));
    if (wasOpen) (czBtn.querySelector('hk-button') as HTMLElement).click();
  };
  const title = h('div', { class: 'ex-t' }, h('a', { id: `${id}-t`, href: `#/components/${p.id}/${id}` }, x.title));
  const text = h('div', { class: 'ex-d' }); text.innerHTML = fmt(x.text);
  const actions = h('div', { class: 'ex-a' },
    czBtn,
    btn('Copy code', 'copy', () => copy(current(), 'Code copied')),
    btn('Open in playground', 'external', () => { location.hash = playgroundLink(list[0].code); }),
    btn('Copy link', 'link', () => { const u = deepLink(id); history.replaceState(null, '', u); copy(u, 'Link copied'); }),
    showBtn);
  card.append(demo, h('div', { class: 'ex-m' }, title, text, actions), code);
  return card;
}

/** Descriptions for properties many elements share, used where the source has no comment. */
const COMMON_DOC: Record<string, string> = {
  label: 'Text above the field (or beside a check). Also its name for screen readers.', hint: 'Help text under the field.', error: 'An error message to show now, such as one from the server.',
  name: 'Name used when the form is sent.', value: 'The current value.', placeholder: 'Shown while the field is empty.', disabled: 'Cannot be used or focused, and is not sent.',
  required: 'Must be filled before the form can be sent.', size: '`sm`, `md` or `lg`.', readonly: 'Can be read and copied, not changed.', tone: 'Colour from the theme: `neutral`, `accent`, `info`, `good`, `warn` or `bad`.',
  theme: 'Theme settings for this element only (same keys as `setTheme()`). JSON in HTML.', animation: 'How it appears or opens: `fade`, `slide-up`, `slide-down`, `slide-start`, `slide-end`, `zoom`, `pop`, `flip`, `bounce`, `shake` or `pulse`.',
  styles: 'CSS added inside this element. Reach inner pieces with `[part=…]`.', heading: 'Title text.', open: 'Shown when true.', icon: 'Name of an icon from the set.', color: 'Any CSS colour.',
  min: 'Lowest allowed value.', max: 'Highest allowed value.', step: 'Amount for each step.', options: 'Choices: strings, or `{ value, label }` objects. JSON in HTML.', clearable: 'Adds a button that empties it.',
  locale: 'Language and region for numbers and dates, such as `de-DE`. Defaults to the page.', items: 'The entries to show. JSON in HTML.', multiple: 'Allows more than one choice.',
};
const kindLabel: Record<string, string> = { s: 'string', n: 'number', b: 'boolean', v: 'value', j: 'object', fn: 'function' };
function apiSection(tag: string, toc: Toc[]): HTMLElement[] {
  const e = api.elements[tag]; if (!e) return [];
  const id = `api-${tag}`; toc.push({ id, label: tag, level: 2 });
  const out: HTMLElement[] = [heading(3, id, `<${tag}>`)];
  const meta = html(`<p class="api-doc">${fmt(e.doc || '')}${e.react ? ` React: <code>&lt;${e.react}&gt;</code> from <code>harborkit/react</code>.` : tag === 'hk-grid' ? ' React: <code>&lt;DataGrid&gt;</code> from <code>harborkit/grid/react</code>.' : ''}${e.field ? ' Works inside a normal <code>&lt;form&gt;</code>: it has a <code>name</code>, a value and validation.' : ''}</p>`);
  out.push(meta);
  const props = e.props.filter(p => p.kind !== 'fn'), fns = e.props.filter(p => p.kind === 'fn');
  if (props.length) out.push(html('<h4>Properties</h4>'), table(['Attribute', 'Property', 'Description', 'Type', 'Default'], props.map(p => [`<code>${p.kind === 'j' ? esc(p.attr) + ' <small>(JSON)</small>' : esc(p.attr)}</code>`, `<code>${esc(p.name)}</code>`, fmt(p.doc || COMMON_DOC[p.name] || '') || (p.kind === 'b' ? 'On when present.' : ''), `<code>${esc(p.type || kindLabel[p.kind])}</code>`, p.def !== undefined ? `<code>${esc(p.def)}</code>` : '–']), 'api'));
  if (fns.length || e.getters.length) out.push(html('<h4>Other properties</h4>'), table(['Property', 'Description', 'Type'], [...fns.map(p => [`<code>${esc(p.name)}</code>`, fmt(p.doc) || 'Set in code only.', `<code>${esc(p.type)}</code>`]), ...e.getters.map(g => [`<code>${esc(g.name)}</code>`, fmt(g.doc) || 'Read in code.', `<code>${esc(g.type || '–')}</code>`])], 'api'));
  if (e.events.length) out.push(html('<h4>Events</h4>'), table(['Event', 'React prop', 'Notes'], e.events.map(v => [`<code>${v.name}</code>`, e.react ? `<code>${v.react}</code>` : '–', v.name === 'change' ? 'The new value is in <code>event.detail</code>.' : v.name === 'input' ? 'While typing or dragging.' : v.name === 'beforeclose' ? 'Call <code>preventDefault()</code> to keep it open.' : ''])));
  if (e.methods.length) out.push(html('<h4>Methods</h4>'), table(['Method', 'Description'], e.methods.map(m => [`<code>${esc(m.sig)}</code>`, fmt(m.doc)])));
  const slots = e.slots.filter(s => s), parts = e.parts;
  if (e.slots.length) out.push(html('<h4>Slots</h4>'), table(['Slot', 'Content'], e.slots.map(s => [s ? `<code>${s}</code>` : '(default)', s === '' ? 'Children without a <code>slot</code> attribute.' : `Children with <code>slot="${s}"</code>.`])));
  if (parts.length) out.push(html('<h4>CSS parts</h4>'), table(['Part', 'Style it with'], parts.map(p => [`<code>${p}</code>`, `<code>${tag}::part(${p}) { … }</code>`])));
  void slots; return out;
}

export function componentPage(p: Page, toc: Toc[]): HTMLElement {
  const art = h('article', { class: 'doc comp' });
  const tags = p.tags.map(t => `<code>&lt;${t}&gt;</code>`).join(' '), first = p.tags[0] ? api.elements[p.tags[0]] : undefined;
  art.append(html(`<header class="ph"><p class="crumb"><a href="#/components">Components</a> <span aria-hidden="true">/</span> ${esc(p.group)}</p><h1 tabindex="-1">${esc(p.title)}</h1><p class="lead">${fmt(p.intro)}</p><p class="tags">${tags}</p></header>`));
  if (first?.react || p.fn || p.id === 'grid') {
    const line = p.fn ? `import { ${p.fn.join(', ')} } from 'harborkit';` : p.id === 'grid' ? `import { DataGrid } from 'harborkit/grid/react';` : `import { ${p.tags.map(t => api.elements[t]?.react).filter(Boolean).join(', ')} } from 'harborkit/react';`;
    const c = h('hk-code', { language: 'js', class: 'imp', label: 'Import' }) as any; c.code = line; art.append(c);
  }
  toc.push({ id: 'when', label: 'When to use' }); art.append(heading(2, 'when', 'When to use'));
  const ul = h('ul', { class: 'when' }); for (const w of p.when) { const li = h('li'); li.innerHTML = fmt(w); ul.append(li); } art.append(ul);
  for (const st of p.setup ?? []) {
    toc.push({ id: st.id, label: st.title }); art.append(heading(2, st.id, st.title), html(`<p>${fmt(st.text)}</p>`));
    const tb = h('hk-tabs', { class: 'codes setup' });
    for (const [label, lang, text] of st.code) { const c = h('hk-code', { language: lang }) as any; c.code = text.trim(); tb.append(h('hk-tab', { label, name: label.toLowerCase().replace(/[^a-z0-9]+/g, '-') }, c)); }
    art.append(tb);
  }
  toc.push({ id: 'examples', label: 'Examples' });
  const exHead = heading(2, 'examples', 'Examples');
  const allCode = h('hk-button', { variant: 'plain', size: 'sm', icon: 'code', pressed: 'false', onclick: () => { const open = allCode.getAttribute('pressed') !== 'true'; allCode.setAttribute('pressed', String(open)); art.querySelectorAll<HTMLElement>('.ex .code').forEach(c => { c.hidden = !open; }); art.querySelectorAll('.ex .show').forEach(b => b.setAttribute('pressed', String(open))); } }, 'All code');
  const one = h('hk-button', { variant: 'plain', size: 'sm', icon: 'menu', pressed: String(prefs.one), onclick: () => { prefs.one = !prefs.one; localStorage.setItem('hk-site-one', prefs.one ? '1' : '0'); one.setAttribute('pressed', String(prefs.one)); layout(); } }, 'One column');
  art.append(h('div', { class: 'exh' }, exHead, h('div', { class: 'exh-a' }, allCode, one)));
  const grid = h('div', { class: 'exs' }), cards = p.examples.map(x => { toc.push({ id: x.id, label: x.title, level: 2 }); return exampleCard(p, x); });
  // Two independent columns, like a masonry wall: cards alternate left and right, wide ones span both.
  // One column (by choice or on narrow screens) keeps the order of the page.
  const narrow = matchMedia('(max-width: 1240px)');
  const layout = () => {
    const single = prefs.one || narrow.matches; let row: HTMLElement[] | null = null, i = 0;
    grid.replaceChildren(); grid.classList.toggle('one', single);
    for (const c of cards) {
      if (single) { grid.append(c); continue; }
      if (c.classList.contains('wide')) { grid.append(c); row = null; continue; }
      if (!row) { row = [h('div', { class: 'col' }), h('div', { class: 'col' })]; grid.append(h('div', { class: 'pair' }, ...row)); i = 0; }
      row[i++ % 2].append(c);
    }
  };
  layout(); narrow.addEventListener('change', () => { if (grid.isConnected) layout(); });
  art.append(grid);
  toc.push({ id: 'api', label: 'API' }); art.append(heading(2, 'api', 'API'));
  if (p.fn) for (const name of p.fn) { const f = api.functions.find(q => q.name === name); if (f) { toc.push({ id: `api-${name}`, label: `${name}()`, level: 2 }); art.append(heading(3, `api-${name}`, `${name}()`), html(`<p class="api-doc">${fmt(f.doc)}</p>`)); const c = h('hk-code', { language: 'ts' }) as any; c.code = f.sig; art.append(c); } }
  for (const t of p.tags) art.append(...apiSection(t, toc));
  if (p.keys?.length) { toc.push({ id: 'keyboard', label: 'Keyboard' }); art.append(heading(2, 'keyboard', 'Keyboard'), table(['Key', 'Action'], p.keys.map(([k, a]) => [k.split(/ (and|or) /).map(s => (s === 'and' || s === 'or' ? ` ${s} ` : `<kbd>${esc(s)}</kbd>`)).join(''), esc(a)]))); }
  const i = PAGES.indexOf(p), prev = PAGES[i - 1], next = PAGES[i + 1];
  art.append(html(`<nav class="pn" aria-label="More components">${prev ? `<a class="prev" href="#/components/${prev.id}"><small>Previous</small>${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a class="next" href="#/components/${next.id}"><small>Next</small>${esc(next.title)}</a>` : ''}</nav>`));
  return art;
}
