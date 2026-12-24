import * as harborkit from '../src/ui';
import '../src/ui/grid';
import { setIconBase, setTheme } from '../src/ui/base';
setIconBase('/icons/');
import { loadMyIcons } from './icon-studio';
loadMyIcons();
import { GROUPS, PAGES } from './content';
import { closeCustomize, componentPage, type Toc } from './component';
import { DOCS, docPage, home, overview } from './docs';
import { playground } from './playground';
import { queryPage } from './query';
import { reduced } from './util';
import { paletteSwitcher } from './palette';
import { enter } from './motion';
import { versions } from './convert';
import api from 'virtual:api';

// Try the package from the browser console: harborkit.customize('hk-button', { defaults: { variant: 'soft' } }).
(window as any).harborkit = harborkit;

const $ = <T = any>(q: string) => document.querySelector(q) as T;

// ---- shell -------------------------------------------------------------------
const NAV_LINKS = [['Docs', '#/docs/getting-started', 'docs'], ['Components', '#/components', 'components'], ['Theming', '#/docs/theming', 'theming'], ['Playground', '#/playground', 'playground'], ['HarborQuery', '#/harborquery', 'harborquery']];
// Search engines get static pages at /components/<id> (scripts/seo.mjs); the app itself routes on the hash.
// Opened at such a path, switch to the same page's hash route and drop the static copy.
{
  const p = location.pathname.replace(/\/index\.html$/, '').replace(/\/+$/, '');
  if (!location.hash && /^\/(components|docs|playground|harborquery)(\/|$)/.test(p)) history.replaceState(null, '', '/#' + p + location.search);
  document.getElementById('seo')?.remove();
}
const shell = document.createElement('template');
shell.innerHTML = `<header class="top">
  <hk-button id="site-menu" class="burger" variant="plain" icon="menu" label="Menu"></hk-button>
  <a class="logo" href="#/" aria-label="HarborKit home"><svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><rect width="32" height="32" rx="8" fill="var(--hk-accent)"/><path d="M9 9h6v6H9zM17 9h6v6h-6zM9 17h6v6H9z" fill="var(--hk-on-accent)"/><path d="M17 17h6v6h-6z" fill="var(--hk-on-accent)" opacity=".55"/></svg><span>HarborKit</span></a>
  <div class="search"><hk-select id="site-search" searchable placeholder="Search" aria-label="Search components and guides" size="sm"></hk-select><kbd class="sk" aria-hidden="true">Ctrl K</kbd></div>
  <nav class="links" aria-label="Sections">${NAV_LINKS.map(([t, href, k]) => `<a href="${href}" data-k="${k}">${t}</a>`).join('')}</nav>
  <span class="ver" title="Version">${__HK_VERSION__}</span>
  <hk-tooltip text="Colours" side="bottom"><button id="site-palette" class="palb" type="button" aria-haspopup="dialog" aria-expanded="false" aria-label="Colours"><span aria-hidden="true"></span></button></hk-tooltip>
  <hk-tooltip text="Dark mode" side="bottom"><hk-button id="site-mode" variant="plain" icon="moon" label="Dark mode" pressed="false"></hk-button></hk-tooltip>
  <hk-tooltip text="Right to left" side="bottom"><hk-button id="site-dir" variant="plain" icon="globe" label="Right to left" pressed="false"></hk-button></hk-tooltip>
</header>
<div class="shell">
  <aside class="side" id="site-side">
    <div class="side-head">
      <hk-input id="nav-filter" size="sm" icon="search" placeholder="Filter pages" clearable aria-label="Filter pages"></hk-input>
      <hk-tooltip text="Fold all groups" side="bottom"><hk-button id="nav-fold" variant="plain" size="sm" icon="layers" label="Fold all groups"></hk-button></hk-tooltip>
      <hk-tooltip text="Collapse sidebar" side="bottom"><hk-button id="nav-rail" variant="plain" size="sm" icon="left" label="Collapse sidebar" pressed="false"></hk-button></hk-tooltip>
    </div>
    <hk-nav id="site-nav" label="Pages" collapsible counts persist="hk-site-nav"></hk-nav>
  </aside>
  <main id="site-main" tabindex="-1"></main>
  <aside class="toc"><hk-anchor id="site-toc" offset="84"></hk-anchor></aside>
</div>
<hk-drawer id="site-drawer" side="start" heading="HarborKit" width="300px"><hk-nav id="site-nav-m" label="Pages" collapsible counts persist="hk-site-nav-m"></hk-nav></hk-drawer>
<hk-back-top></hk-back-top>
<footer class="foot"><p>HarborKit · MIT licence · Built from standard web components. Names and data in the examples are made up.</p></footer>`;
document.getElementById('site')!.append(shell.content);
const main = $<HTMLElement>('#site-main'), toc = $('#site-toc'), navs = [$('#site-nav'), $('#site-nav-m')], drawer = $('#site-drawer'), search = $('#site-search');

// ---- theme and direction ------------------------------------------------------
const stored = () => { try { return JSON.parse(localStorage.getItem('hk-site-theme') ?? '{}'); } catch { return {}; } };
const isDark = () => { const m = stored().mode ?? 'auto'; return m === 'dark' || (m === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); };
function applyTheme() {
  setTheme(stored()); const d = isDark(); document.documentElement.dataset.mode = d ? 'dark' : 'light';
  const b = $('#site-mode'); b.setAttribute('pressed', String(d)); b.icon = d ? 'sun' : 'moon';
}
function applyDir() { const rtl = document.dir === 'rtl'; $('#site-dir').setAttribute('pressed', String(rtl)); }
$('#site-mode').addEventListener('click', () => {
  const t = { ...stored(), mode: isDark() ? 'light' : 'dark' }; localStorage.setItem('hk-site-theme', JSON.stringify(t)); applyTheme();
  const ed = $('#theme-editor'); if (ed) ed.value = t;
});
$('#site-dir').addEventListener('click', () => { document.dir = document.dir === 'rtl' ? 'ltr' : 'rtl'; localStorage.setItem('hk-site-dir', document.dir); applyDir(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
// The Theming page and the palette switcher save the theme, then fire this.
document.addEventListener('site-theme', () => { applyTheme(); const ed = $('#theme-editor'); if (ed && JSON.stringify(ed.value) !== JSON.stringify(stored())) ed.value = stored(); });
paletteSwitcher($('#site-palette'));
document.dir = localStorage.getItem('hk-site-dir') === 'rtl' ? 'rtl' : 'ltr';
applyTheme(); applyDir();

// ---- navigation and search ------------------------------------------------------
const GROUP_ICONS: Record<string, string> = { General: 'star', Layout: 'layers', Navigation: 'menu', 'Data entry': 'edit', 'Data display': 'chart', Feedback: 'bell', Other: 'palette' };
const items = [
  { label: 'Docs', group: true, icon: 'book', children: DOCS.map(d => ({ label: d.title, value: `docs/${d.id}`, href: `#/docs/${d.id}`, icon: d.icon })) },
  { label: 'Components', group: true, icon: 'grid', children: [{ label: 'Overview', value: 'components', href: '#/components', icon: 'grid' }, { label: 'Playground', value: 'playground', href: '#/playground', icon: 'code' }] },
  { label: 'Tools', group: true, icon: 'code', children: [{ label: 'Query converter', value: 'harborquery', href: '#/harborquery', icon: 'rotate' }] },
  ...GROUPS.map(g => ({ label: g, group: true, icon: GROUP_ICONS[g] ?? 'folder', children: PAGES.filter(p => p.group === g).map(p => ({ label: p.title, value: `components/${p.id}`, href: `#/components/${p.id}`, icon: p.icon })) })),
];
for (const n of navs) n.items = items;
// Sidebar tools: filter, fold or open every group, and an icons-only rail (remembered).
const side = $<HTMLElement>('#site-side'), rail = $('#nav-rail'), fold = $('#nav-fold');
$('#nav-filter').addEventListener('input', (e: CustomEvent) => { navs[0].filter = e.detail ?? ''; });
$('#nav-filter').addEventListener('change', (e: CustomEvent) => { navs[0].filter = e.detail ?? ''; });
let folded = false;
fold.addEventListener('click', () => { folded = !folded; navs[0].foldAll(!folded); const l = folded ? 'Open all groups' : 'Fold all groups'; fold.label = l; fold.icon = folded ? 'menu' : 'layers'; (fold.parentElement as any).text = l; });
const setRail = (on: boolean) => {
  document.body.classList.toggle('rail', on); navs[0].collapsed = on; rail.setAttribute('pressed', String(on)); rail.icon = on ? 'right' : 'left';
  const l = on ? 'Expand sidebar' : 'Collapse sidebar'; rail.label = l; (rail.parentElement as any).text = l; localStorage.setItem('hk-site-rail', on ? '1' : '0');
};
rail.addEventListener('click', () => setRail(!document.body.classList.contains('rail')));
setRail(localStorage.getItem('hk-site-rail') === '1'); void side;
navs[1].addEventListener('change', () => { drawer.open = false; });
$('#site-menu').addEventListener('click', () => { drawer.open = true; });
search.options = [
  ...DOCS.map(d => ({ value: `#/docs/${d.id}`, label: d.title, group: 'Guides' })),
  { value: '#/components', label: 'All components', group: 'Guides' }, { value: '#/playground', label: 'Playground', group: 'Guides' }, { value: '#/harborquery', label: 'HarborQuery: SQL and MongoDB query converter', group: 'Tools' },
  ...PAGES.map(p => ({ value: `#/components/${p.id}`, label: p.title, group: p.group, note: p.tags[0] ? `<${p.tags[0]}>` : p.fn?.map(f => `${f}()`).join(', ') })),
  ...PAGES.flatMap(p => p.examples.map(x => ({ value: `#/components/${p.id}/${x.id}`, label: `${p.title}: ${x.title}`, group: 'Examples' }))),
];
search.addEventListener('change', (e: Event) => { if (e.target !== search || !search.value) return; const to = search.value; search.value = ''; location.hash = to; (document.activeElement as HTMLElement | null)?.blur(); });
addEventListener('keydown', e => {
  const typing = (e.composedPath()[0] as HTMLElement)?.matches?.('input,textarea,[contenteditable]');
  if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); search.focus(); search.show?.(); }
});

// ---- router -------------------------------------------------------------------
let lastPath = '';
function route() {
  closeCustomize();
  const raw = location.hash.slice(1) || '/';
  if (!raw.startsWith('/')) { document.getElementById(raw)?.scrollIntoView(); return; }
  const [path, query = ''] = raw.split('?'), parts = path.split('/').filter(Boolean), list: Toc[] = [];
  const pageKey = parts.slice(0, 2).join('/'), section = parts[2];
  if (pageKey === lastPath && path !== '/' && !query) { if (section) jump(section); return; }
  lastPath = pageKey;
  let page: HTMLElement | null = null, title = 'HarborKit', kind = 'doc', key = pageKey;
  if (!parts.length) { page = home(); kind = 'home'; key = ''; }
  else if (parts[0] === 'components' && !parts[1]) { page = overview(new URLSearchParams(query).get('g') ?? ''); title = 'Components'; kind = 'wide'; }
  else if (parts[0] === 'components') { const p = PAGES.find(q => q.id === parts[1]); if (p) { page = componentPage(p, list); title = p.title; } }
  else if (parts[0] === 'docs') { page = docPage(parts[1] ?? 'getting-started', list); title = DOCS.find(d => d.id === parts[1])?.title ?? ''; }
  else if (parts[0] === 'playground') { page = playground(query); title = 'Playground'; kind = 'play'; key = 'playground'; lastPath = ''; }
  else if (parts[0] === 'harborquery') { page = queryPage(query); title = 'HarborQuery: SQL and MongoDB query converter'; kind = 'wide'; key = 'harborquery'; if (query) lastPath = ''; }
  if (!page) { page = document.createElement('div'); page.innerHTML = `<hk-result code="404" tone="info" heading="This page is not here">It may have moved. Search above, or start from the home page.<hk-button slot="actions" href="#/">Home</hk-button><hk-button slot="actions" variant="outline" href="#/components">All components</hk-button></hk-result>`; title = 'Not found'; kind = 'wide'; list.length = 0; }
  document.body.dataset.kind = kind;
  main.replaceChildren(page); enter(page);
  document.title = title === 'HarborKit' ? 'HarborKit: free UI component library for React, Vue, Angular and HTML' : `${title} · HarborKit`;
  toc.items = list; toc.label = list.length ? 'On this page' : '';
  for (const n of navs) n.value = key;
  document.querySelectorAll('.links a').forEach(a => { const k = (a as HTMLElement).dataset.k; const on = k === 'harborquery' ? key === k : k === 'playground' ? kind === 'play' : k === 'theming' ? key === 'docs/theming' : k === 'docs' ? parts[0] === 'docs' && key !== 'docs/theming' : parts[0] === 'components'; if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (section) requestAnimationFrame(() => jump(section));
  else { scrollTo({ top: 0 }); main.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }); }
}
function jump(id: string) {
  const el = document.getElementById(id); if (!el) return;
  scrollTo({ top: el.getBoundingClientRect().top + scrollY - 76, behavior: reduced() ? 'auto' : 'smooth' });
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
}
// Used by scripts/check-snippets.mjs to read every generated code version.
Object.assign(window, { __docs: { pages: PAGES, code: (p: number, x: number) => versions(PAGES[p].examples[x], api) } });
addEventListener('hashchange', route);
route();
