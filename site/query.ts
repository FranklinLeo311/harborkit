/** The HarborQuery page: converts queries in the browser with the npm package harborquery, which is loaded when the page opens. */
import { tokenize, type Token } from '../src/ui/code';
import { DATABASES, QUERY_VERSION, SAMPLES, SHOP, type Db, type Sample } from './content/queries';
import { copy, esc, h, html } from './util';

interface Note { level: 'warning' | 'info'; message: string }
interface Result { code: string; notes: Note[]; from: Db; to: Db }
interface Package {
  convert(q: string, o: object): Result; convertAll(q: string, o: object): Record<Db, Result | (Error & { line?: number })>; detect(q: string): Db;
  suggestIndexes(q: string, o: object): { code: string; reason: string }[];
}
type Target = Db | 'all';
interface State { code: string; from: Db | 'auto'; to: Target; schema: string; ignoreCase: boolean; nullOrder: boolean; exact: boolean; sample: string }

const name = (d: string) => DATABASES.find(x => x.value === d)?.label ?? d;
const SQL = 'select|from|where|join|inner|left|right|full|outer|cross|apply|lateral|on|using|group|by|having|order|asc|desc|limit|offset|fetch|next|first|last|rows|row|only|top|with|ties|recursive|as|and|or|not|in|is|null|nulls|like|ilike|between|exists|case|when|then|else|end|union|all|intersect|except|distinct|over|partition|qualify|insert|into|values|update|set|delete|merge|matched|conflict|do|duplicate|key|create|table|index|view|unique|primary|references|foreign|default|identity|generated|always|int|integer|bigint|smallint|varchar|nvarchar|text|decimal|numeric|date|datetime|datetime2|timestamp|boolean|bit|float|true|false|returning|output|interval|cast';
const SQL_RE = new RegExp(String.raw`(?<c>--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(?<s>N?'(?:''|[^'])*'?)|(?<a>"[^"\n]*"|\x60[^\x60\n]*\x60|\[[A-Za-z_][^\]\n]*\]|[@$:][A-Za-z_]\w*)|(?<k>\b(?:${SQL})\b(?!\())|(?<n>\b\d+(?:\.\d+)?\b)|(?<f>\b[A-Za-z_]\w*(?=\())`, 'gi');
function sql(src: string): Token[] {
  const out: Token[] = []; let at = 0;
  for (const m of src.matchAll(SQL_RE)) { if (m.index > at) out.push(['', src.slice(at, m.index)]); out.push([Object.entries(m.groups!).find(([, v]) => v !== undefined)![0], m[0]]); at = m.index + m[0].length; }
  if (at < src.length) out.push(['', src.slice(at)]); return out;
}
const paint = (src: string, mongo: boolean) => (mongo ? tokenize(src, 'js') : sql(src)).map(([c, t]) => (c ? `<span class="t-${c}">${esc(t)}</span>` : esc(t))).join('');
/** Notes name the options of the package; here they name what is on the page. */
const plain = (s: string) => s.replace(/\bSet ignoreCase\b/g, 'Turn on “Ignore upper and lower case” in Options').replace(/\bPass a schema\b/g, 'Add the table in “Your tables”').replace(/\bpass a schema\b/g, 'add the table in “Your tables”');
const looksMongo = (s: string) => /^\s*(?:\/\/[^\n]*\n\s*)*(?:db\s*\.|[[{])/.test(s);

let loading: Promise<Package> | undefined;
const load = () => loading ??= new Promise<Package>((ok, no) => {
  const s = h('script', { src: `/harborquery/harborquery-${QUERY_VERSION}.js` }) as HTMLScriptElement;
  s.onload = () => ok((window as any).HarborQuery); s.onerror = () => { loading = undefined; s.remove(); no(new Error('The converter could not be loaded. Check your connection and try again.')); };
  document.head.append(s);
});

const encode = (o: object) => encodeURIComponent(btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))));
const decode = (s: string): Partial<State> => { try { const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)))); return o && typeof o.code === 'string' ? o : {}; } catch { return {}; } };
const fresh = (s: Sample): State => ({ code: s.code, from: s.from, to: s.to, schema: SHOP, ignoreCase: false, nullOrder: true, exact: true, sample: s.id });
/** Kept while the visitor looks at other pages. Not stored: a query can be private. */
let state = fresh(SAMPLES[0]);

/** Text area with colours behind it. */
function editor(label: string, value: string, changed: (v: string) => void) {
  const area = h('textarea', { spellcheck: 'false', 'aria-label': label, autocapitalize: 'off', autocomplete: 'off', wrap: 'off' }) as HTMLTextAreaElement, hl = h('pre', { class: 'hl', 'aria-hidden': 'true' });
  const draw = () => { hl.innerHTML = paint(area.value, looksMongo(area.value)) + '\n'; }, follow = () => { hl.scrollTop = area.scrollTop; hl.scrollLeft = area.scrollLeft; };
  area.value = value; draw();
  area.addEventListener('input', () => { draw(); follow(); changed(area.value); }); area.addEventListener('scroll', follow);
  return { el: h('div', { class: 'ed' }, hl, area), area, set: (v: string) => { area.value = v; draw(); area.scrollTop = area.scrollLeft = 0; follow(); } };
}

export function queryPage(query: string): HTMLElement {
  const shared = new URLSearchParams(query).get('q'); if (shared) state = { ...fresh(SAMPLES[0]), schema: '', sample: '', from: 'auto', ...decode(shared) };
  let pkg: Package | undefined, last: Result | undefined, timer = 0;
  const page = h('article', { class: 'qp' });
  page.append(html(`<header class="ph"><p class="crumb">HarborQuery</p><h1 tabindex="-1">Query converter</h1><p class="lead">Convert queries between SQL Server, MySQL, PostgreSQL, Snowflake and MongoDB, in every direction. It runs in your browser: your query is not sent anywhere and not executed.</p></header>`));

  // ---- controls
  const select = (label: string, options: object[], value: string, extra: object = {}) => { const s = h('hk-select', { label, ...extra }) as any; s.options = options; s.value = value; return s; };
  const sample = select('Sample', SAMPLES.map(s => ({ value: s.id, label: s.title, group: s.group })), state.sample, { id: 'q-sample', placeholder: 'Choose a sample' });
  const from = select('From', [{ value: 'auto', label: 'Detect' }, ...DATABASES], state.from, { id: 'q-from' }), to = select('To', [...DATABASES, { value: 'all', label: 'All databases' }], state.to, { id: 'q-to' });
  const swap = h('hk-button', { id: 'q-swap', variant: 'outline', icon: 'rotate', label: 'Swap: convert the result back', onclick: () => turn() });
  page.append(h('div', { class: 'qbar' }, sample, h('span', { class: 'qgap' }), from, swap, to));

  // ---- query and result
  const input = editor('Query to convert', state.code, v => { state.code = v; state.sample = ''; sample.value = ''; later(); });
  input.area.id = 'q-in';
  const seen = h('span', { class: 'qseen', id: 'q-seen' });
  const btn = (icon: string, label: string, run: () => void, id?: string) => h('hk-button', { variant: 'plain', size: 'sm', icon, onclick: run, ...(id ? { id } : {}) }, label);
  const left = h('section', { class: 'qpane', 'aria-label': 'Your query' }, h('div', { class: 'qhead' }, h('h2', {}, 'Your query'), seen, btn('trash', 'Clear', () => clear())), input.el);
  const title = h('h2', {}, 'Result'), out = h('div', { class: 'qout', id: 'q-out' });
  const right = h('section', { class: 'qpane', 'aria-label': 'Result' }, h('div', { class: 'qhead' }, title, btn('copy', 'Copy', () => { const t = resultText(); if (t) copy(t, 'Result copied'); }, 'q-copy'), btn('link', 'Share', share, 'q-share')), out);
  const status = h('p', { class: 'sr-only', role: 'status' }), notes = h('div', { class: 'qnotes', id: 'q-notes' });
  page.append(h('div', { class: 'qgrid' }, left, right), status, notes);

  // ---- tables, options, indexes, code
  const schema = editor('Table definitions', state.schema, v => { state.schema = v; later(); }); schema.area.id = 'q-schema';
  const toggle = (key: 'ignoreCase' | 'nullOrder' | 'exact', label: string, text: string) => {
    const s = h('hk-switch', { id: `q-${key}` }, label) as any; s.checked = state[key]; s.addEventListener('change', () => { state[key] = s.checked; run(); });
    return { key, s, el: h('div', { class: 'qopt' }, s, h('p', { class: 'hint' }, text)) };
  };
  const toggles = [toggle('ignoreCase', 'Ignore upper and lower case', 'SQL Server and MySQL usually ignore case in text. Turn this on to keep that on the other databases.'), toggle('nullOrder', 'Keep empty values in the same place', 'Databases sort NULL first or last. This adds what is needed to get the same order.'), toggle('exact', 'Match SQL exactly in MongoDB', 'Same answer for missing values and empty input. Turn it off for shorter pipelines.')];
  const indexes = h('div', { id: 'q-indexes' }), usage = h('div', { class: 'quse' });
  const tabs = h('hk-tabs', { class: 'qtabs' },
    h('hk-tab', { label: 'Your tables', name: 'tables' }, h('p', { class: 'hint' }, 'Optional. Paste your CREATE TABLE statements: some results depend on column types, so this gives a more exact conversion and fewer warnings.'), h('div', { class: 'qschema' }, schema.el)),
    h('hk-tab', { label: 'Options', name: 'options' }, ...toggles.map(t => t.el)),
    h('hk-tab', { label: 'Index ideas', name: 'indexes' }, h('p', { class: 'hint' }, 'Indexes that could help this query. They are based on the query only, so measure before you add one.'), indexes),
    h('hk-tab', { label: 'Use it in your code', name: 'code' }, usage));
  page.append(tabs);

  // ---- samples
  page.append(h('h2', { id: 'samples', class: 'qh' }, 'Samples'), h('p', { class: 'hint' }, 'Choose one to load it above, with the made-up shop tables it uses.'));
  page.append(h('div', { class: 'qcards' }, ...SAMPLES.map(s => { const b = h('button', { class: 'qcard', type: 'button', 'data-id': s.id, onclick: () => { pick(s); page.querySelector('.qbar')!.scrollIntoView({ block: 'center' }); input.area.focus({ preventScroll: true }); } }); b.append(h('span', { class: 'qtag' }, `${name(s.from)} → ${name(s.to)}`), h('b', {}, s.title), h('span', {}, s.text)); return b; })));
  page.append(html(`<section class="qabout"><h2>Good to know</h2><ul>
    <li>If a query has no equal on the other database, you get an error that says why. If the result could differ, you get a warning.</li>
    <li>Stored procedures, triggers and variables are not converted.</li>
    <li>Snowflake was tested on an emulator, not on a real account. Check those results before you rely on them.</li></ul>
    <p>HarborQuery ${QUERY_VERSION} is a free npm package under the MIT licence, with no dependencies. <a href="https://www.npmjs.com/package/harborquery" target="_blank" rel="noopener">harborquery on npm</a></p></section>`));

  // ---- behaviour
  const options = () => ({ ...(state.from === 'auto' ? {} : { from: state.from }), ...(state.schema.trim() ? { schema: state.schema } : {}), ignoreCase: state.ignoreCase, nullOrder: state.nullOrder, mongo: { exact: state.exact } });
  const block = (code: string, db: Db) => { const p = h('pre', { tabindex: 0, 'aria-label': `${name(db)} result` }); p.innerHTML = paint(code, db === 'mongodb'); return p; };
  const alert = (tone: string, heading: string, text: string) => h('hk-alert', { tone, heading }, plain(text));
  let text = ''; function resultText() { return text; }
  function turn() { if (!last || state.to === 'all') return; state = { ...state, code: last.code, from: last.to, to: last.from, sample: '' }; fill(); }
  function clear() { state = { ...state, code: '', sample: '' }; fill(); input.area.focus(); }
  function later() { clearTimeout(timer); timer = window.setTimeout(run, 250); }
  function pick(s: Sample) { state = { ...fresh(s), ignoreCase: state.ignoreCase, nullOrder: state.nullOrder, exact: state.exact }; fill(); }
  function fill() { input.set(state.code); schema.set(state.schema); sample.value = state.sample; from.value = state.from; to.value = state.to; for (const t of toggles) t.s.checked = state[t.key]; run(); }
  function share() { const { sample: _, ...o } = state; const u = `${location.href.split('#')[0]}#/harborquery?q=${encode(o)}`; history.replaceState(null, '', u); copy(u, 'Link copied. It contains your query and tables'); }
  function run() {
    clearTimeout(timer); if (!pkg) return;
    const code = state.code, target = state.to; last = undefined; text = ''; out.replaceChildren(); notes.replaceChildren(); indexes.replaceChildren(); usage.replaceChildren(use());
    title.textContent = target === 'all' ? 'Results' : name(target); (swap as any).disabled = true; seen.textContent = ''; seen.hidden = true;
    if (!code.trim()) { out.append(h('p', { class: 'qempty' }, 'Type or paste a query, or choose a sample.')); status.textContent = ''; return; }
    if (state.from === 'auto') { try { seen.textContent = `Looks like ${name(pkg.detect(code))}`; seen.hidden = false; } catch { /* the error is shown below */ } }
    try {
      if (target === 'all') {
        const all = Object.entries(pkg.convertAll(code, options())) as [Db, Result | Error][], src = all.find(([, r]) => !(r instanceof Error))?.[1] as Result | undefined, list = all.filter(([d]) => d !== (src?.from ?? state.from));
        if (!src) throw all[0][1];
        for (const [db, r] of list) {
          out.append(h('h3', {}, name(db))); if (r instanceof Error) { out.append(alert('bad', 'Not converted', r.message)); continue; }
          out.append(block(r.code, db)); text += `-- ${name(db)}\n${r.code}\n\n`; for (const n of r.notes) if (n.level === 'warning') out.append(alert('warn', 'Check this', n.message));
        }
        text = text.trim(); status.textContent = `Converted to ${list.filter(([, r]) => !(r instanceof Error)).length} databases`;
      } else {
        last = pkg.convert(code, { ...options(), to: target }); text = last.code; out.append(block(last.code, target)); (swap as any).disabled = false;
        const warn = last.notes.filter(n => n.level === 'warning'), info = last.notes.filter(n => n.level === 'info');
        notes.append(...warn.map(n => alert('warn', 'The result could differ', n.message)), ...info.map(n => alert('info', 'Good to know', n.message)));
        status.textContent = `Converted to ${name(target)}${warn.length ? `, ${warn.length} to check` : ''}`;
      }
    } catch (e: any) {
      const m = plain(String(e?.message ?? e)), box = alert('bad', e?.code === 'syntax' ? 'The query cannot be read' : 'Not converted', m);
      if (e?.line) box.append(' ', h('button', { class: 'qgo', type: 'button', onclick: () => go(e.line, e.column ?? 1) }, `Go to line ${e.line}`));
      out.replaceChildren(box); status.textContent = m;
    }
    try {
      const ideas = pkg.suggestIndexes(code, { ...options(), ...(target === 'all' ? {} : { to: target }) });
      indexes.append(...(ideas.length ? ideas.map(i => h('div', { class: 'qidea' }, block(i.code, target === 'mongodb' ? 'mongodb' : 'mssql'), h('p', { class: 'hint' }, i.reason))) : [h('p', {}, 'No index ideas for this query.')]));
    } catch { indexes.append(h('p', {}, 'No index ideas: the query could not be read.')); }
  }
  function go(line: number, column: number) { const a = input.area, at = a.value.split('\n').slice(0, line - 1).reduce((n, l) => n + l.length + 1, 0) + column - 1; a.focus(); a.setSelectionRange(at, Math.min(at + 1, a.value.length)); a.scrollTop = Math.max(0, (line - 4) * 20.8); }
  function use() {
    const t = state.to === 'all' ? 'postgres' : state.to, f = state.from === 'auto' ? '' : `from: '${state.from}', `, box = h('div', {});
    const add = (label: string, language: string, code: string) => { const c = h('hk-code', { language, label }) as any; c.code = code; box.append(c); };
    add('Install', 'sh', 'npm install harborquery'); add('Convert', 'js', `import { convert } from 'harborquery';\n\nconst result = convert(query, { ${f}to: '${t}' });\nconsole.log(result.code);\nfor (const note of result.notes) console.log(note.level, note.message);`);
    add('Command line', 'sh', `npx harborquery ${state.from === 'auto' ? '' : `--from ${state.from} `}${state.to === 'all' ? '--all' : `--to ${t}`} query.sql`); return box;
  }
  sample.addEventListener('change', () => { const s = SAMPLES.find(x => x.id === sample.value); if (s && s.id !== state.sample) pick(s); });
  from.addEventListener('change', () => { if (from.value && from.value !== state.from) { state.from = from.value; run(); } });
  to.addEventListener('change', () => { if (to.value && to.value !== state.to) { state.to = to.value; run(); } });
  const start = () => { out.replaceChildren(h('p', { class: 'qempty' }, 'Loading the converter…')); load().then(p => { pkg = p; run(); }, e => out.replaceChildren(alert('bad', 'Not loaded', e.message), h('hk-button', { variant: 'outline', icon: 'rotate', onclick: start }, 'Try again'))); };
  start();
  return page;
}
