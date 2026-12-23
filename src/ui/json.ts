import { Hk, VirtualRows, define, h, icon, stop, t, th } from './base';
import { tokenize } from './code';

/** A whole number too long for JavaScript, kept as the digits in the file. */
export class BigNumber { constructor(readonly digits: string) {} toString() { return this.digits; } }
/** A match while searching, or the row people chose. `path` is like `$.items[0].name`. */
export interface JsonPlace { path: string; keys: (string | number)[]; value: any }
type Key = string | number;
interface Row { key: Key; value: any; depth: number; up: Row | null; open: boolean; size: number; only?: Trie }
interface Trie { kids: Map<Key, Trie> }
interface Hit { key: Key; up: Hit | null; line?: number }

const box = (v: any): v is object => typeof v === 'object' && v !== null && !(v instanceof BigNumber);
const sizeOf = (v: any) => (Array.isArray(v) ? v.length : box(v) ? Object.keys(v).length : 0);
const kindOf = (v: any) => (v === null ? 'null' : v instanceof BigNumber ? 'number' : Array.isArray(v) ? 'array' : typeof v);
const MARK = '\u0001hk-big:';
/** Parse JSON or JSON Lines. Whole numbers with 16 digits or more keep every digit (as `BigNumber`) instead of being rounded. */
export function parseJson(text: string): any {
  text = text.replace(/^\ufeff/, '');
  const read = (s: string) => {
    // Only text with a long run of digits outside a string pays for the careful route.
    if (!/[[:,\s]-?\d{16}|^-?\d{16}/.test(s)) return JSON.parse(s);
    let any = false; const m = s.replace(/"[^"\\]*(?:\\.[^"\\]*)*"|(?<![\d.eE+-])-?\d{16,}(?![\d.eE])/g, x => (x[0] === '"' || String(Number(x)) === x ? x : (any = true, `"${MARK.replace('\u0001', '\\u0001')}${x}"`)));
    return any ? JSON.parse(m, (_, v) => (typeof v === 'string' && v.startsWith(MARK) ? new BigNumber(v.slice(MARK.length)) : v)) : JSON.parse(s);
  };
  try { return read(text); } catch {
    // Not one JSON value: JSON Lines has a whole value on every line.
    const lines = text.split('\n'), full = lines.filter(l => l.trim()); let at = 0, first = true;
    if (full.length > 1 && /^\s*([[{"\d-]|true|false|null)/.test(full[1])) { try { read(full[0]); } catch { first = false; } if (first) { const out: any[] = []; for (const l of lines) { if (l.trim()) { try { out.push(read(l)); } catch { break; } } at += l.length + 1; } if (out.length === full.length) return out; if (out.length > 1) throw problemAt(text, at + badAt(text.slice(at, at + lines[text.slice(0, at).split('\n').length - 1].length))); } }
    throw problemAt(text, badAt(text));
  }
}
/** Where JSON text stops being valid. */
function badAt(s: string): number {
  const tok = /[ \t\r\n]*(?:("[^"\\\u0000-\u001f]*(?:\\(?:["\\/bfnrt]|u[\da-fA-F]{4})[^"\\\u0000-\u001f]*)*")|(-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null)|([{}[\],:]))/y, up: string[] = []; let want = 'v', at = 0;
  for (;;) {
    tok.lastIndex = at; const m = tok.exec(s), start = at + /^[ \t\r\n]*/.exec(s.slice(at, at + 1000))![0].length; if (!m) return start; const c = m[3], end = () => { up.pop(); want = up.length ? ',' : 'x'; };
    if (want === 'x') return start;
    if (want === 'v' || want === 'v]') { if (c === '{') { up.push(c); want = 'k}'; } else if (c === '[') { up.push(c); want = 'v]'; } else if (c === ']' && want === 'v]') end(); else if (c) return start; else want = up.length ? ',' : 'x'; }
    else if (want[0] === 'k') { if (m[1]) want = ':'; else if (c === '}' && want === 'k}') end(); else return start; } else if (want === ':') { if (c !== ':') return start; want = 'v'; }
    else if (c === ',') want = up[up.length - 1] === '{' ? 'k' : 'v'; else if (c === (up[up.length - 1] === '{' ? '}' : ']')) end(); else return start;
    at = tok.lastIndex;
  }
}
function problemAt(text: string, at: number) { const before = text.slice(0, at), line = before.split('\n').length, c = text.slice(at, at + 12).split(/\s/)[0]; return new SyntaxError(t('Line {0}, column {1}: ', line, at - before.lastIndexOf('\n')) + (c ? t('unexpected {0}', c) : t('the text ends too early'))); }
/** JSON text for any value, writing a `BigNumber` with all its digits. */
export function stringifyJson(v: any, indent = 2): string { let any = false; const s = JSON.stringify(v, (_, x) => (x instanceof BigNumber ? (any = true, MARK + x.digits) : typeof x === 'bigint' ? (any = true, MARK + x) : x), indent) ?? 'undefined'; return any ? s.replace(/"\\u0001hk-big:(-?\d+)"/g, '$1') : s; }
/** `$.items[0]["unit price"]` for a list of keys. */
export const jsonPath = (keys: Key[]) => '$' + keys.map(k => (typeof k === 'number' ? `[${k}]` : /^[A-Za-z_$][\w$]*$/.test(k) ? `.${k}` : `[${JSON.stringify(k)}]`)).join('');
const SHOWN = 400, ROW = 26;

/** Viewer for JSON of any size: a tree that draws only the rows in view, search over the whole file, paths, copy and optional editing. */
export class HkJson extends Hk {
  static props = { data: ['v'], src: ['s'], view: ['s', 'tree'], expand: ['n', 1], height: ['s', '420px'], search: ['s'], onlymatches: ['b'], sort: ['b'], editable: ['b'], label: ['s', 'JSON'], filename: ['s', 'data.json'], notoolbar: ['b'], nopath: ['b'] } as any;
  static css = `:host{display:block;min-width:0;--k:light-dark(#1f5cc0,#8fb8ff);--s:light-dark(#0b7340,#9fd8a8);--n:light-dark(#a14400,#f8ad7f);--b:light-dark(#8b2fc9,#d2a8ff);--mono:13px/1.5 ui-monospace,"Cascadia Code",Consolas,monospace}
.w{display:flex;flex-direction:column;overflow:hidden;background:var(--hk-surface);border:1px solid var(--hk-line);border-radius:var(--hk-radius)}
.bar{display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:6px;border-bottom:1px solid var(--hk-line)}
.find{display:flex;align-items:center;gap:2px;flex:1 1 220px;min-width:0;height:34px;padding-inline:10px 3px;border:1px solid var(--hk-edge);border-radius:var(--hk-control-radius);color:var(--hk-muted)}.find:focus-within{border-color:var(--hk-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--hk-accent) 22%,transparent)}
.find input{flex:1;min-width:40px;border:0;padding:0 6px;background:none;outline:0;color:var(--hk-text)}.find input::-webkit-search-cancel-button{display:none}::placeholder{color:var(--hk-muted);opacity:1}.n{white-space:nowrap;font-size:.88em;font-variant-numeric:tabular-nums;padding-inline:4px}.n:empty{display:none}
.ic{display:grid;place-items:center;flex:none;width:32px;height:32px;border-radius:var(--hk-control-radius);color:var(--hk-muted)}.find .ic{width:26px;height:26px}.ic:hover:not(:disabled){color:var(--hk-text);background:color-mix(in srgb,var(--hk-text) 8%,transparent)}.ic:disabled{opacity:.4;cursor:default}.ic[aria-pressed=true]{color:var(--hk-accent);background:color-mix(in srgb,var(--hk-accent) 14%,transparent)}
.l{position:relative;flex:none;height:var(--ht);overflow:auto;outline:0;font:var(--mono);scrollbar-width:var(--hk-scroll,thin);direction:ltr;text-align:left}.l:focus-visible{outline:2px solid var(--hk-accent);outline-offset:-2px}
.r{display:flex;align-items:center;gap:6px;white-space:pre;padding-right:12px;cursor:default}.r:hover{background:color-mix(in srgb,var(--hk-text) 4%,transparent)}.r.on{background:color-mix(in srgb,var(--hk-accent) 13%,transparent)}
.tg{display:grid;place-items:center;flex:none;width:18px;height:22px;color:var(--hk-muted)}.tg svg{transition:transform var(--hk-duration)}.o>.tg svg{transform:rotate(90deg)}.b{cursor:pointer}
.k{flex:none;max-width:45%;overflow:hidden;text-overflow:ellipsis;color:var(--k)}.k::after{content:":";color:var(--hk-muted)}.k.i{color:var(--hk-muted)}.v{min-width:0;overflow:hidden;text-overflow:ellipsis}.string{color:var(--s)}.number{color:var(--n)}.boolean,.null{color:var(--b)}.array,.object{color:var(--hk-muted)}
mark{color:#1b1b1b;background:#ffd54a;border-radius:2px}.cur mark{background:#ff9d2e}.r input{flex:1;min-width:60px;height:22px;padding:0 6px;font:var(--mono);background:var(--hk-surface);border:1px solid var(--hk-accent);border-radius:4px;outline:0;color:var(--hk-text)}.r input[aria-invalid=true]{border-color:var(--hk-danger)}
.t .r{gap:0;padding-left:0}.ln{flex:none;width:var(--ln);padding-right:14px;text-align:right;color:var(--hk-muted);user-select:none}.cc{color:var(--hk-text)}.t-a{color:var(--k)}.t-s{color:var(--s)}.t-n{color:var(--n)}.t-k{color:var(--b)}
.msg{display:grid;gap:4px;place-content:center;justify-items:center;height:var(--ht);padding:24px;text-align:center;color:var(--hk-muted)}.msg b{color:var(--hk-text)}.msg p{margin:0;overflow-wrap:anywhere;max-width:60ch}
.ft{display:flex;align-items:center;gap:4px;min-height:38px;padding:3px 6px 3px 12px;border-top:1px solid var(--hk-line)}.p{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:var(--mono);direction:ltr;user-select:all}.tx{padding:4px 10px;border-radius:var(--hk-control-radius);color:var(--hk-accent);font-weight:600;white-space:nowrap}.tx:hover{background:color-mix(in srgb,var(--hk-accent) 10%,transparent)}
.full{max-height:180px;overflow:auto;margin:0;padding:12px;border-top:1px solid var(--hk-line);font:var(--mono);white-space:pre-wrap;overflow-wrap:anywhere;scrollbar-width:var(--hk-scroll,thin)}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}`;
  /** What to show: any JavaScript value, or JSON text (JSON Lines works too). */ declare data: any;
  /** Address of a JSON file to load. */ declare src: string;
  /** `tree`, or `text` for formatted text with line numbers. */ declare view: 'tree' | 'text';
  /** Levels open at the start. */ declare expand: number;
  /** Height of the list, as a CSS size. */ declare height: string;
  /** Text to find in names and values. Write `/…/` for a regular expression. */ declare search: string;
  /** Show only what matches the search. */ declare onlymatches: boolean;
  /** Show names in alphabetical order. */ declare sort: boolean;
  /** Let people change values: double-click, Enter or F2. */ declare editable: boolean;
  declare label: string; /** Name of the downloaded file. */ declare filename: string; /** Hide the toolbar. */ declare notoolbar: boolean; /** Hide the path line. */ declare nopath: boolean;
  private rows: Row[] = []; private at = 0; private vr!: VirtualRows; private value: any; private has = false; private was: Record<string, any> = {}; private run = 0; private job = 0; private abort?: AbortController;
  private hits: Hit[] = []; private count = 0; private cur = -1; private find: RegExp | null = null; private edit: Row | null = null; private text = ''; private starts: number[] = []; private line = 0; private problem: [string, string] | null = null; private busy = ''; private raw = false;

  protected build() {
    const b = (id: string, ic: string, label: string) => `<button class="ic" type="button" id="${id}" title="${th(label)}" aria-label="${th(label)}" data-ic="${ic}"></button>`;
    this.root.innerHTML = `<div class="w"><div class="bar" role="toolbar" aria-label="${th('JSON tools')}"><div class="find"><input id="q" type="search" autocomplete="off" spellcheck="false" placeholder="${th('Search')}" aria-label="${th('Search names and values')}"><span class="n" role="status"></span>${b('prev', 'up', 'Previous match')}${b('next', 'down', 'Next match')}${b('only', 'filter', 'Show only matches')}</div>
${b('open', 'plus', 'Open all')}${b('shut', 'minus', 'Close all')}${b('mode', 'code', 'Show as text')}${b('copy', 'copy', 'Copy everything')}${b('save', 'download', 'Download')}</div><div class="l" tabindex="0"></div><div class="msg" hidden></div><div class="ft"><span class="p"></span><button class="tx" type="button" id="more" hidden></button>${b('cpath', 'link', 'Copy path')}${b('cval', 'copy', 'Copy value')}</div><pre class="full" tabindex="0" hidden></pre></div><span class="sr" role="status" id="say"></span>`;
    for (const e of this.root.querySelectorAll<HTMLElement>('[data-ic]')) e.append(icon(e.dataset.ic!));
    const l = this.$('.l'), q = this.$<HTMLInputElement>('#q'), on = (id: string, f: () => void) => this.$('#' + id).addEventListener('click', f); this.vr = new VirtualRows(l, ROW, i => (this.view === 'text' ? this.textRow(i) : this.treeRow(i)));
    let wait = 0; q.addEventListener('input', e => { stop(e); clearTimeout(wait); wait = window.setTimeout(() => { this.search = q.value; }, 150); });
    q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (q.value !== this.search) { clearTimeout(wait); this.search = q.value; } else this.step(e.shiftKey ? -1 : 1); } else if (e.key === 'Escape' && q.value) { e.stopPropagation(); clearTimeout(wait); q.value = this.search = ''; } });
    on('prev', () => this.step(-1)); on('next', () => this.step(1)); on('only', () => { this.onlymatches = !this.onlymatches; }); on('open', () => this.expandAll()); on('shut', () => this.collapseAll()); on('mode', () => { this.view = this.view === 'text' ? 'tree' : 'text'; });
    on('copy', () => this.clip(this.json)); on('save', () => this.download()); on('cpath', () => { const p = this.selected; if (p) this.clip(p.path); }); on('cval', () => { const p = this.selected; if (p) this.clip(typeof p.value === 'string' ? p.value : stringifyJson(p.value)); });
    on('more', () => { this.raw = !this.raw; this.foot(); });
    l.addEventListener('click', e => { const el = e.target as Element, r = el.closest<HTMLElement>('[data-i]'); if (!r || el.closest('input')) return; const i = +r.dataset.i!; if (this.view === 'text') { this.line = i; this.redraw(); return; } if (el.closest('.tg') || (el.closest('.b') && i === this.at)) { this.at = i; this.toggle(i); } this.choose(i); });
    l.addEventListener('dblclick', e => { if ((e.target as Element).closest('.v') && this.view !== 'text') this.startEdit(this.at); }); l.addEventListener('keydown', e => this.key(e));
  }
  protected unmounted() { this.run++; this.abort?.abort(); this.was.src = undefined; }

  /** The shown data as formatted JSON text. */
  get json(): string { return this.has ? stringifyJson(this.value) : ''; }
  /** The shown data, with any edits people made. */
  get current(): any { return this.value; }
  /** The chosen row: its path, keys and value. */
  get selected(): JsonPlace | null { const r = this.view === 'text' ? null : this.rows[this.at]; return r ? { path: jsonPath(this.keys(r)), keys: this.keys(r), value: r.value } : null; }
  private keys(r: Row) { const k: Key[] = []; for (let x = r; x.up; x = x.up) k.unshift(x.key); return k; }

  /** Show JSON from text, a File or a web address. */
  async load(from: string | Blob): Promise<void> {
    const job = ++this.job; this.abort?.abort(); this.abort = new AbortController(); this.problem = null; this.busy = t('Loading…'); this.refresh(); let text = '';
    try {
      if (typeof from !== 'string') text = await from.text(); else if (/^\s*([[{"\d-]|true|false|null)/.test(from)) text = from; else { const r = await fetch(from, { signal: this.abort.signal }); if (!r.ok) throw new Error(t('The server answered {0}', r.status)); text = await r.text(); }
      if (job !== this.job) return; if (text.length > 2e6) { this.busy = t('Reading {0} MB…', (text.length / 1e6).toFixed(1)); this.refresh(); await new Promise(r => setTimeout(r, 30)); if (job !== this.job) return; }
      this.busy = ''; this.p.data = undefined; this.was.data = undefined; this.show(parseJson(text)); this.emit('ready', { size: text.length });
    } catch (e: any) { if (job !== this.job) return; this.busy = ''; this.fail(text, e); }
  }
  private fail(text: string, e: any) { this.has = false; this.value = undefined; this.rows = []; this.problem = [text ? t('This is not valid JSON') : t('Could not load the data'), String(e?.message ?? e)]; this.paint(); this.emit('fail', { message: this.problem[1] }); }
  private show(v: any) { this.value = v; this.has = true; this.problem = null; this.at = this.line = 0; this.text = ''; this.edit = null; this.raw = false; this.rebuild(); if (this.view === 'text') this.lines(); this.seek(); }

  // ---- tree ----
  private row(key: Key, value: any, up: Row | null, only?: Trie): Row { return { key, value, up, depth: up ? up.depth + 1 : 0, open: false, size: sizeOf(value), only }; }
  /** The rows below `r`, opened `levels` deep. Uses its own stack, so deep nesting cannot overflow. */
  private below(r: Row, levels: number): Row[] {
    const out: Row[] = [], todo: [Row, number][] = [[r, levels]];
    while (todo.length) {
      const [n, l] = todo.pop()!; if (n !== r) out.push(n); if (l <= 0 || !n.size || out.length > 3e6) continue; n.open = true; const kids: [Row, number][] = [], v = n.value, only = n.only?.kids.size ? n.only.kids : null;
      if (only) for (const [k, x] of only) kids.push([this.row(k, v[k], n, x), l - 1]); else if (Array.isArray(v)) for (let i = 0; i < v.length; i++) kids.push([this.row(i, v[i], n), l - 1]); else { const ks = Object.keys(v); if (this.sort) ks.sort((a, b) => a.localeCompare(b, undefined, { numeric: true })); for (const k of ks) kids.push([this.row(k, v[k], n), l - 1]); }
      if (this.sort && only && !Array.isArray(v)) kids.sort((a, b) => String(a[0].key).localeCompare(String(b[0].key), undefined, { numeric: true }));
      for (let i = kids.length - 1; i >= 0; i--) todo.push(kids[i]);
    }
    return out;
  }
  private rebuild(levels = this.expand) { let only: Trie | undefined; if (this.onlymatches && this.find) { only = { kids: new Map() }; for (const m of this.hits) { const ks: Key[] = []; for (let x: Hit | null = m; x?.up; x = x.up) ks.push(x.key); let n = only; for (let i = ks.length - 1; i >= 0; i--) { let k = n.kids.get(ks[i]); if (!k) n.kids.set(ks[i], k = { kids: new Map() }); n = k; } } levels = Infinity; } const top = this.row('', this.value, null, only); this.rows = only && !only.kids.size ? [top] : [top, ...[]].concat(this.below(top, levels)); this.at = Math.min(this.at, this.rows.length - 1); this.paint(); }
  private end(i: number) { const d = this.rows[i].depth; let j = i + 1; while (j < this.rows.length && this.rows[j].depth > d) j++; return j; }
  private toggle(i: number, open = !this.rows[i]?.open) { const r = this.rows[i]; if (!r?.size || r.open === open) return; if (r.open) { this.rows = this.rows.slice(0, i + 1).concat(this.rows.slice(this.end(i))); r.open = false; } else this.rows = this.rows.slice(0, i + 1).concat(this.below(r, 1), this.rows.slice(i + 1)); this.vr.set(this.rows.length); }
  private choose(i: number) { if (!this.rows[i]) return; const moved = i !== this.at || !this.raw; this.at = i; if (moved) this.raw = false; this.vr.set(this.rows.length); this.vr.show(i); this.foot(); this.emit('select', this.selected); }
  /** Open every level. */
  expandAll() { if (this.has) { const keep = this.rows[this.at] && this.keys(this.rows[this.at]); if (this.view === 'text') this.view = 'tree'; this.rebuild(Infinity); if (keep) this.at = this.locate(keep) ?? 0; this.paint(); } }
  /** Close everything below the first level. */
  collapseAll() { if (this.has) { this.at = 0; this.rebuild(1); this.$('.l').scrollTop = 0; } }
  /** Opens the way to a value and chooses it. Give the keys, such as `['items', 0, 'price']`. Returns false when there is no such value. */
  reveal(keys: (string | number)[]): boolean { if (!this.has) return false; if (this.view === 'text') this.view = 'tree'; const i = this.locate(keys); if (i === null) return false; this.choose(i); return true; }
  private locate(keys: Key[]): number | null { let i = 0; for (const k of keys) { const r = this.rows[i]; if (!r || !r.size || !Object.hasOwn(r.value, k)) return null; if (!r.open) this.toggle(i, true); const end = this.end(i), d = r.depth + 1; let j = i + 1; if (Array.isArray(r.value) && !r.only?.kids.size && end - j === r.size) j += +k; else while (j < end && !(this.rows[j].depth === d && String(this.rows[j].key) === String(k))) j++; if (j >= end) return null; i = j; } return i; }

  private mark(s: string): (Node | string)[] { if (!this.find || !s) return [s]; const out: (Node | string)[] = []; let at = 0; this.find.lastIndex = 0; for (let m, n = 0; n < 50 && (m = this.find.exec(s)); n++) { if (!m[0]) { this.find.lastIndex++; continue; } if (m.index > at) out.push(s.slice(at, m.index)); out.push(h('mark', {}, m[0])); at = m.index + m[0].length; } if (at < s.length) out.push(s.slice(at)); return out; }
  private preview(v: any): string { if (Array.isArray(v)) return v.length === 1 ? t('[ 1 item ]') : t('[ {0} items ]', v.length.toLocaleString()); const ks = Object.keys(v); if (!ks.length) return '{ }'; const few = ks.slice(0, 4).map(k => { const x = v[k]; return `${k}: ${Array.isArray(x) ? '[…]' : box(x) ? '{…}' : typeof x === 'string' ? JSON.stringify(x.length > 24 ? x.slice(0, 24) + '…' : x) : String(x)}`; }); return `{ ${few.join(', ')}${ks.length > 4 ? ', …' : ''} }`; }
  private treeRow(i: number): HTMLElement {
    const r = this.rows[i], kind = kindOf(r.value), kids = r.size > 0, here = i === this.at, sib = r.up ? r.up.only?.kids.size || r.up.size : 1, item = typeof r.key === 'number', cur = this.cur >= 0 && here;
    const e = h('div', { class: `r${kids ? ' b' : ''}${r.open ? ' o' : ''}${here ? ' on' : ''}${cur ? ' cur' : ''}`, id: `r${i}`, 'data-i': i, role: 'treeitem', 'aria-level': r.depth + 1, 'aria-setsize': sib, 'aria-selected': String(here), ...(item && !r.up?.only && { 'aria-posinset': (r.key as number) + 1 }), ...(kids && { 'aria-expanded': String(r.open) }), style: `padding-left:${8 + Math.min(r.depth, 40) * 18}px` });
    const tg = h('span', { class: 'tg' }); if (kids) tg.append(icon('right', 14)); e.append(tg); if (r.up) e.append(h('span', { class: `k${item ? ' i' : ''}`, title: String(r.key).length > 30 ? r.key : null }, ...(item ? [String(r.key)] : this.mark(String(r.key).slice(0, SHOWN)))));
    if (this.edit === r) { e.append(this.editor(r)); return e; }
    const s = kind === 'string' ? JSON.stringify(r.value.length > SHOWN ? r.value.slice(0, SHOWN) + '…' : r.value) : box(r.value) ? (r.open ? (kind === 'array' ? this.preview(r.value) : r.size === 1 ? t('{ 1 name }') : t('{ {0} names }', r.size.toLocaleString())) : this.preview(r.value)) : String(r.value);
    e.append(h('span', { class: `v ${kind}` }, ...(box(r.value) ? [s] : this.mark(s)))); return e;
  }
  private key(e: KeyboardEvent) {
    if ((e.target as Element).matches('input')) return; const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'f' && !this.notoolbar) { e.preventDefault(); this.$<HTMLInputElement>('#q').select(); this.$('#q').focus(); return; }
    if (this.view === 'text' || !this.rows.length) return;
    if (mod && e.key.toLowerCase() === 'c' && !getSelection()?.toString()) { e.preventDefault(); this.$('#cval').click(); return; } if (mod || e.altKey) return;
    const r = this.rows[this.at], page = Math.max(1, Math.floor(this.$('.l').clientHeight / ROW) - 1); let to = this.at;
    if (e.key === 'ArrowDown') to++; else if (e.key === 'ArrowUp') to--; else if (e.key === 'PageDown') to += page; else if (e.key === 'PageUp') to -= page; else if (e.key === 'Home') to = 0; else if (e.key === 'End') to = this.rows.length - 1;
    else if (e.key === 'ArrowRight') { if (r.size && !r.open) this.toggle(this.at); else if (r.size) to++; } else if (e.key === 'ArrowLeft') { if (r.open) this.toggle(this.at); else if (r.up) while (this.rows[to] !== r.up) to--; }
    else if (e.key === 'Enter' || e.key === 'F2' || e.key === ' ') { if (r.size) this.toggle(this.at); else if (e.key !== ' ') this.startEdit(this.at); } else return;
    e.preventDefault(); to = Math.max(0, Math.min(this.rows.length - 1, to)); if (to !== this.at) this.choose(to);
  }

  // ---- editing ----
  private startEdit(i: number) { const r = this.rows[i]; if (!this.editable || !r || box(r.value)) return; this.edit = r; this.vr.set(this.rows.length); this.vr.show(i); const n = this.$<HTMLInputElement>('.r input'); n?.focus(); n?.select(); }
  private editor(r: Row): HTMLElement {
    const text = typeof r.value === 'string', i = h('input', { 'aria-label': t('New value'), spellcheck: 'false' }) as HTMLInputElement; i.value = text ? r.value : String(r.value); let over = false;
    const done = (save: boolean, focus: boolean) => { if (over) return; let v: any = i.value; if (save && !text) { try { v = parseJson(i.value); if (box(v)) throw 0; } catch { i.setAttribute('aria-invalid', 'true'); this.tell(t('Not a valid value')); if (focus) return; save = false; } } over = true; this.edit = null; if (save && (box(v) || String(v) !== String(r.value) || typeof v !== typeof r.value)) this.put(r, v); this.vr.set(this.rows.length); if (focus) this.$('.l').focus({ preventScroll: true }); this.foot(); };
    for (const k of ['input', 'change']) i.addEventListener(k, stop); i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); done(true, true); } else if (e.key === 'Escape') { e.preventDefault(); done(false, true); } }); i.addEventListener('blur', () => { if (i.isConnected) done(true, false); }); return i;
  }
  /** Changes a value without touching the object the page gave: every level above it is copied. */
  private put(r: Row, v: any) {
    const previous = r.value; r.value = v; for (let x = r; x.up; x = x.up) { const c: any = Array.isArray(x.up.value) ? x.up.value.slice() : { ...x.up.value }; Object.defineProperty(c, x.key, { value: x.value, enumerable: true, configurable: true, writable: true }); x.up.value = c; }
    this.value = this.rows[0].value; this.text = ''; this.emit('change', { path: jsonPath(this.keys(r)), keys: this.keys(r), value: v, previous, data: this.value });
  }

  // ---- text ----
  private lines() { if (this.text || !this.has) return; this.text = stringifyJson(this.sort ? sorted(this.value) : this.value); const s: number[] = [0]; for (let i = this.text.indexOf('\n'); i >= 0; i = this.text.indexOf('\n', i + 1)) s.push(i + 1); this.starts = s; }
  private lineText(i: number) { return this.text.slice(this.starts[i], i + 1 < this.starts.length ? this.starts[i + 1] - 1 : undefined); }
  private textRow(i: number): HTMLElement { const s = this.lineText(i), short = s.length > 5000 ? s.slice(0, 5000) + '…' : s, e = h('div', { class: `r${i === this.line ? ' on' : ''}${i === this.line && this.cur >= 0 ? ' cur' : ''}`, 'data-i': i }, h('span', { class: 'ln' }, String(i + 1))), c = h('span', { class: 'cc' }); if (this.find) c.append(...this.mark(short)); else for (const [k, x] of tokenize(short, 'json')) c.append(k ? h('span', { class: `t-${k}` }, x) : x); e.append(c); return e; }

  // ---- search ----
  private seek() {
    const id = ++this.run, q = this.search; this.hits = []; this.count = 0; this.cur = -1; const had = !!this.find; this.find = null; if (!q || !this.has) { if (had && this.onlymatches) this.rebuild(); this.tools(); this.redraw(); return; }
    const re = /^\/(.+)\/([a-z]*)$/.exec(q); try { this.find = re ? new RegExp(re[1], [...new Set(('g' + re[2]).replace(/y/g, ''))].join('')) : new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'); } catch { this.tools(t('Not a valid pattern')); return; }
    const find = this.find, test = (s: string) => { find.lastIndex = 0; return find.test(s); }, hit = (x: Hit) => { this.count++; if (this.hits.length < 100_000) this.hits.push(x); }, text = this.view === 'text'; let n = 0;
    const done = () => { if (this.onlymatches && !text) this.rebuild(); if (this.hits.length) this.go(0); this.tools(); this.redraw(); };
    const top: Hit = { key: '', up: null }, stack: { v: any; ks: string[] | null; i: number; at: Hit }[] = box(this.value) ? [{ v: this.value, ks: this.names(this.value), i: 0, at: top }] : []; if (!stack.length && !text && test(String(this.value))) hit(top);
    // Works in short slices, so typing and scrolling stay smooth in very large files.
    const slice = () => {
      if (id !== this.run) return; const until = performance.now() + 12;
      if (text) { for (; n < this.starts.length; n++) { if (test(this.lineText(n))) hit({ key: n, up: null, line: n }); if (!(n & 255) && performance.now() > until) { n++; break; } } if (n < this.starts.length) { this.tools(); setTimeout(slice); return; } done(); return; }
      while (stack.length) { const f = stack[stack.length - 1]; if (f.i >= (f.ks ?? f.v).length) { stack.pop(); continue; } const k = f.ks ? f.ks[f.i] : f.i, v = f.v[k]; f.i++; const deep = box(v), me: Hit = { key: k, up: f.at }; if ((f.ks && test(k as string)) || (!deep && test(typeof v === 'string' ? v : String(v)))) hit(me); if (deep) stack.push({ v, ks: this.names(v), i: 0, at: me }); if (!(++n & 255) && performance.now() > until) { this.tools(); setTimeout(slice); return; } }
      done();
    };
    slice();
  }
  private names(v: any): string[] | null { if (Array.isArray(v)) return null; const k = Object.keys(v); return this.sort ? k.sort((a, b) => a.localeCompare(b, undefined, { numeric: true })) : k; }
  private step(by: number) { if (this.hits.length) { this.go((this.cur + by + this.hits.length) % this.hits.length); this.tools(); } }
  private go(i: number) { this.cur = i; const m = this.hits[i]; if (m.line !== undefined) { this.line = m.line; this.redraw(); this.vr.show(m.line); return; } const ks: Key[] = []; for (let x: Hit | null = m; x?.up; x = x.up) ks.unshift(x.key); const at = this.locate(ks); if (at !== null) { this.at = at; this.raw = false; this.vr.set(this.rows.length); this.vr.show(at); this.foot(); } }

  // ---- drawing ----
  private redraw() { this.vr.set(!this.has || this.busy || this.problem ? 0 : this.view === 'text' ? this.starts.length : this.rows.length); }
  private tell(s: string) { const e = this.$('#say'); e.textContent = ''; e.textContent = s; }
  private async clip(s: string) { try { await navigator.clipboard.writeText(s); this.tell(t('Copied')); this.emit('copied'); } catch { this.tell(t('Could not copy')); } }
  /** Save the shown data as a file. */
  download() { const a = h('a', { href: URL.createObjectURL(new Blob([this.json], { type: 'application/json' })), download: this.filename }) as HTMLAnchorElement; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000); }
  private tools(message = '') { const n = this.count, set = (id: string, off: boolean) => { this.$<HTMLButtonElement>('#' + id).disabled = off; }; this.$('.n').textContent = message || (!this.search ? '' : !n ? t('No matches') : t('{0} of {1}', (this.cur + 1).toLocaleString(), n.toLocaleString())); for (const k of ['prev', 'next']) set(k, !this.hits.length); set('only', this.view === 'text' || !this.search); for (const k of ['open', 'shut']) set(k, !this.has || this.view === 'text'); for (const k of ['copy', 'save']) set(k, !this.has); this.$('#only').setAttribute('aria-pressed', String(this.onlymatches)); }
  private foot() {
    const p = this.view === 'text' ? null : this.selected, long = typeof p?.value === 'string' && (p.value.length > 60 || p.value.includes('\n')); this.$('.ft').hidden = this.nopath || !p; this.$('.p').textContent = p?.path ?? ''; this.$('.p').title = p?.path ?? '';
    const m = this.$('#more'), f = this.$('.full'); m.hidden = !long; m.textContent = this.raw ? t('Hide text') : t('Show full text'); m.setAttribute('aria-expanded', String(this.raw)); f.hidden = !long || !this.raw || this.nopath; f.textContent = f.hidden ? '' : p!.value.slice(0, 200_000); f.setAttribute('aria-label', t('Full text'));
    const l = this.$('.l'); if (p) l.setAttribute('aria-activedescendant', `r${this.at}`); else l.removeAttribute('aria-activedescendant');
  }
  private paint() {
    const l = this.$('.l'), msg = this.$('.msg'), text = this.view === 'text', note = this.busy ? [this.busy, ''] : this.problem ?? (this.has ? null : [t('No data'), '']);
    this.$('.bar').hidden = this.notoolbar; l.hidden = !!note; msg.hidden = !note; if (note) msg.replaceChildren(h('b', {}, note[0]), ...(note[1] ? [h('p', {}, note[1])] : [])); msg.setAttribute('role', this.problem ? 'alert' : 'status');
    l.classList.toggle('t', text); l.setAttribute('role', text ? 'region' : 'tree'); l.setAttribute('aria-label', this.label); if (text) l.style.setProperty('--ln', `${String(this.starts.length).length + 3}ch`);
    this.redraw(); const m = this.$('#mode'), name = text ? t('Show as tree') : t('Show as text'); m.title = name; m.setAttribute('aria-label', name); m.setAttribute('aria-pressed', String(text)); this.tools(); this.foot();
  }
  protected update() {
    const w = this.was, now = { data: this.p.data, src: this.src, view: this.view, expand: this.expand, search: this.search, onlymatches: this.onlymatches, sort: this.sort }, ch = (k: keyof typeof now) => !Object.is(w[k], now[k]); this.was = now;
    this.$('.w').style.setProperty('--ht', this.height || '420px'); const q = this.$<HTMLInputElement>('#q'); if (ch('search') && q.value !== this.search) q.value = this.search;
    if (ch('src') && this.src && w.src !== this.src) { void this.load(this.src); return; }
    if (ch('data') && now.data !== undefined) { this.job++; this.busy = ''; if (typeof now.data === 'string') { if (!now.data.trim()) { this.has = false; this.rows = []; this.problem = null; this.paint(); } else { try { this.show(parseJson(now.data)); } catch (e) { this.fail(now.data, e); } } } else this.show(now.data); return; }
    if (this.has) { if (ch('sort')) this.text = ''; if (this.view === 'text') this.lines(); if (ch('sort') || ch('expand')) this.rebuild(); if (ch('search') || ch('sort') || (ch('view') && this.search)) this.seek(); else if (ch('onlymatches')) { this.rebuild(); if (this.hits.length && !this.hits[0].line) this.go(Math.max(0, this.cur)); } }
    this.paint();
  }
}
const sorted = (v: any): any => (Array.isArray(v) ? v.map(sorted) : box(v) ? Object.fromEntries(Object.keys(v).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map(k => [k, sorted((v as any)[k])])) : v);
define('hk-json', HkJson);
