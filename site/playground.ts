import * as ui from '../src/ui';
import { tokenize } from '../src/ui/code';
import api from 'virtual:api';
import { PAGES } from './content';
import { toHtml } from './convert';
import { playgroundLink } from './component';
import { copy, esc, h, html, markFull } from './util';

const START = `<hk-card heading="Try anything here">
  <hk-stack gap="12">
    <hk-input id="who" label="Your name" value="Ada"></hk-input>
    <hk-button id="hi" icon="check">Say hello</hk-button>
  </hk-stack>
</hk-card>

<script type="module">
  import { toast } from 'harborkit';
  document.querySelector('#hi').addEventListener('click', () => {
    toast('Hello, ' + document.querySelector('#who').value, { tone: 'good' });
  });
</script>`;

const decode = (s: string) => { try { return decodeURIComponent(escape(atob(decodeURIComponent(s)))); } catch { return null; } };

/** Runs playground code in the preview: markup first, then the module script with the package's functions in scope. */
function preview(box: HTMLElement, source: string, status: HTMLElement) {
  const scripts: string[] = [];
  const markup = source.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gi, (_, js) => { scripts.push(js); return ''; });
  box.innerHTML = markup; markFull(box);
  status.textContent = ''; status.hidden = true;
  for (const js of scripts) {
    const body = js.replace(/^\s*import\s+(?:\{[^}]*\}\s+from\s+)?['"]harborkit[^'"]*['"];?\s*$/gm, '').replace(/\bdocument\.(querySelector(?:All)?|getElementById)\(/g, 'root.$1(');
    try { new Function('root', 'ui', ...Object.keys(ui).filter(k => /^[a-z]/.test(k)), body)(box, ui, ...Object.keys(ui).filter(k => /^[a-z]/.test(k)).map(k => (ui as any)[k])); }
    catch (e) { status.textContent = String(e); status.hidden = false; }
  }
}

export function playground(query: string): HTMLElement {
  const params = new URLSearchParams(query), shared = params.get('c'), start = (shared && decode(shared)) ?? localStorage.getItem('hk-site-play') ?? START;
  const wrap = h('div', { class: 'play' });
  const pick = h('hk-select', { 'aria-label': 'Load an example', placeholder: 'Load an example…', searchable: true, class: 'pick' }) as any;
  pick.options = PAGES.flatMap(p => p.examples.map(x => ({ value: `${p.id}/${x.id}`, label: x.title, group: p.title })));
  const bar = h('div', { class: 'pbar' }, h('h1', { tabindex: -1 }, 'Playground'), pick);
  const area = h('textarea', { class: 'src', spellcheck: 'false', 'aria-label': 'Code', autocapitalize: 'off', autocomplete: 'off', wrap: 'off' }) as HTMLTextAreaElement;
  const hl = h('pre', { class: 'hl', 'aria-hidden': 'true' }), editor = h('div', { class: 'ed' }, hl, area);
  const box = h('div', { class: 'out', 'aria-label': 'Preview', role: 'region' }), status = h('p', { class: 'err', role: 'alert', hidden: true });
  const paint = () => { hl.innerHTML = tokenize(area.value + '\n', 'html').map(([c, t]) => (c ? `<span class="t-${c}">${esc(t)}</span>` : esc(t))).join(''); };
  let timer = 0;
  const changed = () => { paint(); clearTimeout(timer); timer = window.setTimeout(() => { preview(box, area.value, status); localStorage.setItem('hk-site-play', area.value); }, 350); };
  area.addEventListener('input', changed);
  area.addEventListener('scroll', () => { hl.scrollTop = area.scrollTop; hl.scrollLeft = area.scrollLeft; });
  area.addEventListener('keydown', e => {
    if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); const s = area.selectionStart; area.setRangeText('  ', s, area.selectionEnd, 'end'); changed(); }
    if (e.key === 'Escape') area.blur();
  });
  const set = (code: string) => { area.value = code; paint(); preview(box, code, status); localStorage.setItem('hk-site-play', code); };
  pick.addEventListener('change', (e: Event) => { if (e.target !== pick || !pick.value) return; const [pid, xid] = String(pick.value).split('/'); const x = PAGES.find(p => p.id === pid)?.examples.find(q => q.id === xid); if (x) set(toHtml(x)); });
  const tools = h('div', { class: 'ptools' },
    h('hk-button', { variant: 'outline', size: 'sm', icon: 'play', onclick: () => preview(box, area.value, status) }, 'Run'),
    h('hk-button', { variant: 'outline', size: 'sm', icon: 'link', onclick: () => { const u = location.href.split('#')[0] + playgroundLink(area.value); history.replaceState(null, '', u); copy(u, 'Share link copied'); } }, 'Share'),
    h('hk-button', { variant: 'outline', size: 'sm', icon: 'copy', onclick: () => copy(area.value, 'Code copied') }, 'Copy'),
    h('hk-button', { variant: 'plain', size: 'sm', icon: 'rotate', onclick: () => set(START) }, 'Reset'));
  bar.append(tools);
  const split = h('hk-split', { class: 'psplit', 'aria-label': 'Code and preview' }, h('div', { class: 'pane', slot: 'start' }, editor), h('div', { class: 'pane pv', slot: 'end' }, box, status));
  wrap.append(bar, split, html(`<p class="hint">Edit the code on the left; the preview updates as you type. Scripts can use every function of the package (${api.functions.map(f => `<code>${f.name}</code>`).join(', ')}) and <code>document.querySelector</code> looks inside the preview. Share puts the code in the address, so nothing is uploaded.</p>`));
  queueMicrotask(() => set(start));
  return wrap;
}
