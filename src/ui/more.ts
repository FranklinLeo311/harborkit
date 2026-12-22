import { CUE, FIELD, FIELD_PROPS, Field, listHeight, Hk, POP, VirtualRows, define, float, h, icon, stop, t, th } from './base';
import { qrMatrix, type QrLevel } from './qr';
import type { TreeItem } from './navigation';
import './navigation';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const LIST = `.list{max-height:${listHeight(34)};overflow:auto;scrollbar-width:var(--hk-scroll,thin);background:${CUE}}.pop{overflow:hidden}.opt{display:flex;align-items:center;gap:10px;padding:0 10px;border-radius:calc(var(--hk-control-radius) - 1px);cursor:pointer;white-space:nowrap}.opt>span{flex:1;overflow:hidden;text-overflow:ellipsis}.opt small{color:var(--hk-muted)}.opt.at{background:color-mix(in srgb,var(--hk-text) 7%,transparent)}.opt[aria-selected=true]{color:var(--hk-accent);font-weight:600}.opt[aria-disabled=true]{opacity:.45;cursor:default}.opt mark{color:inherit;font-weight:700;background:color-mix(in srgb,var(--hk-accent) 16%,transparent);border-radius:3px}.none{padding:12px;color:var(--hk-muted)}.none:empty{display:none}.head{display:flex;align-items:flex-end;padding:0 10px 5px;font-size:.88em;font-weight:600;color:var(--hk-muted)}`;
/** The label with the part that matches `q` marked. */
function marked(label: string, q: string): (string | HTMLElement)[] {
  const i = q ? label.toLowerCase().indexOf(q.toLowerCase()) : -1;
  return i < 0 ? [label] : [label.slice(0, i), h('mark', {}, label.slice(i, i + q.length)), label.slice(i + q.length)];
}

// ---- Autocomplete -------------------------------------------------------------------
export type Suggestion = string | { value: string; label?: string; note?: string; disabled?: boolean };
type Sug = { value: string; label: string; note?: string; disabled?: boolean };
/** Free text with suggestions as you type. The value is the text; choosing a suggestion fills it in. */
export class HkAutocomplete extends Field {
  static opens = true;
  static props = { ...FIELD_PROPS, options: ['j'], remote: ['b'], loading: ['b'], clearable: ['b'], icon: ['s'], minChars: ['n', 0] } as any;
  static css = FIELD + POP + LIST + `.box{padding-inline-end:6px}#ic:empty{display:none}#ic{display:flex;color:var(--hk-muted)}`;
  /** Suggestions: strings, or `{ value, label, note }`. */ declare options: Suggestion[] | undefined;
  /** Filter on the server: listen for `search` and set `options`. */ declare remote: boolean;
  declare loading: boolean; declare clearable: boolean; /** Icon at the start, by name. */ declare icon: string;
  /** Characters to type before suggestions show. */ declare minChars: number;
  private close?: () => void; private hits: Sug[] = []; private at = -1; private rows!: VirtualRows;
  protected build() {
    this.frame(`<div class="box" part="box"><span id="ic"></span><input id="c" role="combobox" autocomplete="off" aria-autocomplete="list" aria-expanded="false" aria-controls="list"><button class="mini" id="x" type="button" tabindex="-1" aria-label="${th('Clear')}"></button></div><div class="pop" part="popup"><div class="list" id="list" role="listbox"></div><div class="none" role="status"></div></div>`);
    this.$('#x').append(icon('close', 14)); const i = this.control(), list = this.$('#list'); this.rows = new VirtualRows(list, 34, n => this.line(n));
    i.addEventListener('input', e => { stop(e); this.commit(i.value, 'input'); this.emit('search', i.value); this.show(); });
    i.addEventListener('change', e => { stop(e); this.commit(i.value, 'change'); });
    i.addEventListener('focus', () => { if (this.minChars === 0 && !this.value) this.show(); });
    i.addEventListener('blur', () => this.hide()); i.addEventListener('keydown', e => this.key(e));
    this.$('#x').addEventListener('click', () => { this.commit(''); i.focus(); });
    list.addEventListener('pointerdown', e => e.preventDefault());
    list.addEventListener('click', e => { const o = (e.target as Element).closest<HTMLElement>('[data-i]'); if (o) this.choose(+o.dataset.i!); });
    list.addEventListener('pointermove', e => { const o = (e.target as Element).closest<HTMLElement>('[data-i]'); if (o && +o.dataset.i! !== this.at) { this.at = +o.dataset.i!; this.mark(); } });
  }
  protected control() { return this.$<HTMLInputElement>('#c'); }
  protected unmounted() { this.hide(); }
  private all(): Sug[] { return (this.options ?? []).map(o => (typeof o === 'string' ? { value: o, label: o } : { ...o, value: String(o.value), label: o.label ?? String(o.value) })); }
  private filter() {
    const q = String(this.value ?? '').trim().toLowerCase();
    this.hits = this.remote || !q ? this.all() : this.all().filter(o => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q));
    if (this.at >= this.hits.length) this.at = -1;
    this.rows.set(this.hits.length); this.$('#list').hidden = !this.hits.length;
    this.$('.none').textContent = this.loading ? t('Loading') : this.hits.length ? '' : t('No matches'); this.mark();
  }
  private line(n: number) { const o = this.hits[n], q = String(this.value ?? '').trim(); return h('div', { class: `opt${n === this.at ? ' at' : ''}`, role: 'option', id: `o${n}`, 'data-i': n, 'aria-selected': String(n === this.at), 'aria-disabled': o.disabled ? 'true' : undefined }, h('span', {}, ...marked(o.label, q)), o.note ? h('small', {}, o.note) : null); }
  private mark() { this.root.querySelectorAll('.opt').forEach(o => { const on = o.id === `o${this.at}`; o.classList.toggle('at', on); o.setAttribute('aria-selected', String(on)); }); const c = this.control(); if (this.at >= 0 && this.close) { this.rows.show(this.at); c.setAttribute('aria-activedescendant', `o${this.at}`); } else c.removeAttribute('aria-activedescendant'); }
  show() {
    if (this.disabled || String(this.value ?? '').length < this.minChars) { this.hide(); return; }
    if (!this.close) { this.close = float(this.$('.box'), this.$('.pop'), { match: true, onAway: () => this.hide() }); this.control().setAttribute('aria-expanded', 'true'); }
    this.at = -1; this.filter();
  }
  hide() { if (!this.close) return; this.close(); this.close = undefined; this.at = -1; const c = this.control(); c.setAttribute('aria-expanded', 'false'); c.removeAttribute('aria-activedescendant'); }
  private choose(n: number) { const o = this.hits[n]; if (!o || o.disabled) return; this.control().value = o.value; this.commit(o.value); this.emit('select', o); this.hide(); }
  private key(e: KeyboardEvent) {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!this.close) { this.show(); return; } const n = this.hits.length; if (!n) return; this.at = e.key === 'ArrowDown' ? (this.at + 1) % n : (this.at <= 0 ? n - 1 : this.at - 1); this.mark(); }
    else if (e.key === 'Enter' && this.close && this.at >= 0) { e.preventDefault(); this.choose(this.at); }
    else if (e.key === 'Escape' && this.close) { e.preventDefault(); e.stopPropagation(); this.hide(); }
  }
  protected update() {
    const i = this.control(), v = String(this.value ?? ''); if (i.value !== v) i.value = v; i.placeholder = this.placeholder;
    this.$('#ic').replaceChildren(...(this.icon ? [icon(this.icon)] : [])); this.$('#x').hidden = !(this.clearable && v && !this.disabled);
    this.$('#list').setAttribute('aria-label', this.label || t('Options')); this.sync(); if (this.close) this.filter();
  }
}

// ---- Cascader -----------------------------------------------------------------------
export interface CascadeOption { value: string; label?: string; children?: CascadeOption[]; disabled?: boolean }
/** Choose along a path of levels, such as country, region, city. The value is the path: `["asia","india","mumbai"]`. */
export class HkCascader extends Field {
  static opens = true;
  static props = { ...FIELD_PROPS, value: ['j', []], options: ['j'], clearable: ['b'], searchable: ['b'], anyLevel: ['b'], separator: ['s', ' / '] } as any;
  static css = FIELD + POP + LIST + `.box{padding-inline-end:6px;cursor:pointer}.box input{cursor:pointer}.box input:not([readonly]){cursor:text}.pop{padding:4px}.cols{display:flex}.col{min-width:170px;max-height:${listHeight(34)};overflow:auto;padding:2px;scrollbar-width:thin;background:${CUE}}.col+.col{border-inline-start:1px solid var(--hk-line)}.opt{height:34px}.opt svg{color:var(--hk-muted);flex:none}.opt.path{background:color-mix(in srgb,var(--hk-accent) 10%,transparent);color:var(--hk-accent);font-weight:600}.opt.path svg{color:inherit}.col{animation:colin calc(var(--hk-duration) * 1.4) cubic-bezier(.2,.8,.2,1)}@keyframes colin{from{opacity:0;transform:translateX(-6px)}}.arrow{transition:transform var(--hk-duration)}.open .arrow{transform:rotate(180deg)}`;
  declare options: CascadeOption[] | undefined; declare clearable: boolean;
  /** Type to search every full path. */ declare searchable: boolean;
  /** Allow choosing a level that has children, not only the last level. */ declare anyLevel: boolean;
  /** Between the levels in the field. */ declare separator: string;
  private close?: () => void; private path: string[] = []; private col = 0; private row = -1; private query = ''; private found: CascadeOption[][] = [];
  protected build() {
    this.frame(`<div class="box" part="box"><input id="c" role="combobox" autocomplete="off" aria-expanded="false" aria-controls="cols" readonly><button class="mini" id="x" type="button" tabindex="-1" aria-label="${th('Clear')}"></button><span class="mini arrow" id="a"></span></div><div class="pop" part="popup"><div class="cols" id="cols"></div><div class="none" role="status"></div></div>`);
    this.$('#x').append(icon('close', 14)); this.$('#a').append(icon('down'));
    const i = this.control(), box = this.$('.box'), cols = this.$('#cols');
    box.addEventListener('pointerdown', e => { if ((e.target as Element).closest('button') || this.disabled) return; if (e.target !== i) e.preventDefault(); i.focus(); if (this.close) this.hide(); else this.show(); });
    this.$('#x').addEventListener('click', () => { this.commit([]); i.focus(); });
    i.addEventListener('input', e => { stop(e); this.query = i.value; this.show(); this.draw(); }); i.addEventListener('change', stop);
    i.addEventListener('keydown', e => this.key(e)); i.addEventListener('blur', () => this.hide());
    cols.addEventListener('pointerdown', e => e.preventDefault());
    cols.addEventListener('click', e => { const o = (e.target as Element).closest<HTMLElement>('[data-c]'); if (o) this.pick(+o.dataset.c!, +o.dataset.r!); });
    cols.addEventListener('pointerover', e => { const o = (e.target as Element).closest<HTMLElement>('[data-c]'); if (!o || this.query || matchMedia('(hover: none)').matches) return; const c = +o.dataset.c!, r = +o.dataset.r!, it = this.column(c)[r]; if (it?.children?.length && !it.disabled && this.path[c] !== it.value) { this.path = [...this.path.slice(0, c), it.value]; this.col = c; this.row = r; this.draw(); } });
  }
  protected control() { return this.$<HTMLInputElement>('#c'); }
  protected unmounted() { this.hide(); }
  private get chosen(): string[] { return Array.isArray(this.value) ? this.value.map(String) : []; }
  private column(c: number): CascadeOption[] { let list = this.options ?? []; for (let i = 0; i < c; i++) { list = list.find(o => o.value === this.path[i])?.children ?? []; } return list; }
  /** Labels along a path of values. */
  labels(path: string[] = this.chosen): string[] { const out: string[] = []; let list = this.options ?? []; for (const v of path) { const o = list.find(x => x.value === v); if (!o) break; out.push(o.label ?? o.value); list = o.children ?? []; } return out; }
  private paths(list = this.options ?? [], up: CascadeOption[] = []): CascadeOption[][] { return list.flatMap(o => (o.disabled ? [] : o.children?.length ? [...(this.anyLevel ? [[...up, o]] : []), ...this.paths(o.children, [...up, o])] : [[...up, o]])); }
  show() { if (this.close || this.disabled) return; this.path = [...this.chosen]; this.col = Math.max(0, this.path.length - 1); this.row = Math.max(0, this.column(this.col).findIndex(o => o.value === this.path[this.col])); this.close = float(this.$('.box'), this.$('.pop'), { onAway: () => this.hide() }); this.$('.box').classList.add('open'); this.control().setAttribute('aria-expanded', 'true'); this.draw(); }
  hide() { if (!this.close) return; this.close(); this.close = undefined; this.query = ''; this.$('.box').classList.remove('open'); const c = this.control(); c.setAttribute('aria-expanded', 'false'); c.removeAttribute('aria-activedescendant'); this.update(); }
  private draw() {
    const cols = this.$('#cols'), none = this.$('.none'), c = this.control();
    if (this.query) {
      const q = this.query.trim().toLowerCase(); this.found = this.paths().filter(p => p.map(o => o.label ?? o.value).join(' ').toLowerCase().includes(q)).slice(0, 200); if (this.row >= this.found.length) this.row = 0;
      const ul = h('div', { class: 'col', role: 'listbox', 'aria-label': this.label || t('Options') }, ...this.found.map((p, r) => h('div', { class: `opt${r === this.row ? ' at' : ''}`, role: 'option', id: `o0-${r}`, 'data-c': 0, 'data-r': r, 'aria-selected': String(r === this.row) }, h('span', {}, ...marked(p.map(o => o.label ?? o.value).join(this.separator), this.query.trim())))));
      cols.replaceChildren(ul); none.textContent = this.found.length ? '' : t('No matches');
    } else {
      const out: HTMLElement[] = []; none.textContent = '';
      for (let k = 0; k <= this.path.length; k++) {
        const list = this.column(k); if (!list.length) break;
        out.push(h('div', { class: 'col', role: 'listbox', 'aria-label': k ? this.labels(this.path.slice(0, k)).pop()! : this.label || t('Options') }, ...list.map((o, r) => { const e = h('div', { class: `opt${this.path[k] === o.value ? ' path' : ''}${k === this.col && r === this.row ? ' at' : ''}`, role: 'option', id: `o${k}-${r}`, 'data-c': k, 'data-r': r, 'aria-selected': String(this.chosen[k] === o.value), 'aria-disabled': o.disabled ? 'true' : undefined }, h('span', {}, o.label ?? o.value)); if (o.children?.length) e.append(icon('right', 14)); return e; })));
        if (this.path[k] === undefined) break;
      }
      cols.replaceChildren(...out);
    }
    const at = this.root.getElementById?.(`o${this.query ? 0 : this.col}-${this.row}`) ?? this.root.querySelector(`#o${this.query ? 0 : this.col}-${this.row}`);
    if (at) { c.setAttribute('aria-activedescendant', at.id); (at as HTMLElement).scrollIntoView({ block: 'nearest' }); } else c.removeAttribute('aria-activedescendant');
  }
  private pick(c: number, r: number) {
    if (this.query) { const p = this.found[r]; if (p) { this.commit(p.map(o => o.value)); this.hide(); } return; }
    const o = this.column(c)[r]; if (!o || o.disabled) return; this.path = [...this.path.slice(0, c), o.value]; this.col = c; this.row = r;
    if (o.children?.length && !this.anyLevel) { this.col = c + 1; this.row = 0; this.draw(); return; }
    if (o.children?.length && this.anyLevel) { this.commit([...this.path]); this.col = c + 1; this.row = 0; this.draw(); return; }
    this.commit([...this.path]); this.hide();
  }
  private key(e: KeyboardEvent) {
    if (e.isComposing) return; const open = !!this.close, rtl = this.matches(':dir(rtl)'), k = rtl && e.key === 'ArrowLeft' ? 'ArrowRight' : rtl && e.key === 'ArrowRight' ? 'ArrowLeft' : e.key;
    if (!open) { if (k === 'ArrowDown' || k === 'Enter' || k === ' ') { e.preventDefault(); this.show(); } return; }
    const list = this.query ? this.found : this.column(this.col), n = list.length;
    if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); if (n) this.row = (this.row + (k === 'ArrowDown' ? 1 : n - 1)) % n; if (!this.query) { const o = list[this.row] as CascadeOption; this.path = [...this.path.slice(0, this.col), o.value]; } this.draw(); }
    else if (k === 'ArrowRight' && !this.query) { const o = this.column(this.col)[this.row]; if (o?.children?.length && !o.disabled) { e.preventDefault(); this.path = [...this.path.slice(0, this.col), o.value]; this.col++; this.row = 0; this.path = [...this.path.slice(0, this.col), this.column(this.col)[0].value]; this.draw(); } }
    else if (k === 'ArrowLeft' && !this.query && this.col > 0) { e.preventDefault(); this.col--; this.path = this.path.slice(0, this.col + 1); this.row = Math.max(0, this.column(this.col).findIndex(o => o.value === this.path[this.col])); this.draw(); }
    else if (k === 'Enter') { e.preventDefault(); this.pick(this.query ? 0 : this.col, this.row); }
    else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); this.hide(); }
  }
  protected update() {
    const i = this.control(), names = this.labels(), text = this.close && this.query ? this.query : names.join(this.separator);
    i.readOnly = !this.searchable; if (!(this.close && this.searchable && document.activeElement === this && this.query)) i.value = text;
    i.placeholder = this.placeholder || t('Choose'); this.$('#x').hidden = !(this.clearable && this.chosen.length && !this.disabled); this.sync();
  }
}

// ---- Tree select --------------------------------------------------------------------
/** A select whose options are a tree. With `multiple`, branches can be checked whole. */
export class HkTreeSelect extends Field {
  static opens = true;
  static props = { ...FIELD_PROPS, value: ['j'], items: ['j'], multiple: ['b'], clearable: ['b'], height: ['n', 280], maxTags: ['n', 3] } as any;
  static css = FIELD + POP + `.box{flex-wrap:wrap;gap:4px;padding-block:3px;padding-inline-end:6px;cursor:pointer}.box input{width:40px;flex:1 1 60px;height:26px;cursor:pointer;text-overflow:ellipsis}.tag{display:inline-flex;align-items:center;max-width:160px;height:24px;padding:0 9px;border-radius:calc(var(--hk-control-radius) - 2px);background:color-mix(in srgb,var(--hk-accent) 14%,transparent)}.tag span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pop{padding:6px;min-width:260px}.arrow{transition:transform var(--hk-duration)}.open .arrow{transform:rotate(180deg)}`;
  /** The tree: `{ id, label, children }`. */ declare items: TreeItem[] | undefined;
  /** Check several, with whole branches at once. The value is then the checked leaf ids. */ declare multiple: boolean;
  declare clearable: boolean; declare height: number; declare maxTags: number;
  private close?: () => void;
  protected build() {
    this.frame(`<div class="box" part="box"><input id="c" role="combobox" readonly aria-haspopup="tree" aria-expanded="false" aria-controls="t"><button class="mini" id="x" type="button" tabindex="-1" aria-label="${th('Clear')}"></button><span class="mini arrow" id="a"></span></div><div class="pop" part="popup"><hk-tree id="t"></hk-tree></div>`);
    this.$('#x').append(icon('close', 14)); this.$('#a').append(icon('down'));
    const i = this.control(), box = this.$('.box'), tree = this.$<any>('#t');
    box.addEventListener('pointerdown', e => { if ((e.target as Element).closest('button') || this.disabled) return; e.preventDefault(); if (this.close) this.hide(); else { this.show(); } });
    this.$('#x').addEventListener('click', () => { this.commit(this.multiple ? [] : ''); i.focus(); });
    i.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (this.close) this.focusTree(); else this.show(); } });
    tree.addEventListener('change', (e: CustomEvent) => { e.stopPropagation(); this.commit(e.detail); if (!this.multiple) { this.hide(); i.focus(); } });
    this.$('.pop').addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Tab') { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); } this.hide(); i.focus(); } });
  }
  protected control() { return this.$<HTMLInputElement>('#c'); }
  protected unmounted() { this.hide(); }
  private get chosen(): string[] { const v = this.value; return Array.isArray(v) ? v.map(String) : v ? [String(v)] : []; }
  private nameOf(id: string, list = this.items ?? []): string | undefined { for (const i of list) { if (i.id === id) return i.label; const c = i.children && this.nameOf(id, i.children); if (c) return c; } }
  show() {
    if (this.close || this.disabled) return; const tree = this.$<any>('#t');
    Object.assign(tree, { items: this.items ?? [], checkable: this.multiple, value: this.multiple ? this.chosen : this.chosen[0], height: this.height, label: this.label || t('Options') });
    this.close = float(this.$('.box'), this.$('.pop'), { match: true, onAway: () => this.hide() }); this.$('.box').classList.add('open'); this.control().setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => this.focusTree());
  }
  private focusTree() { (this.$<any>('#t').shadowRoot?.querySelector('.l') as HTMLElement | null)?.focus(); }
  hide() { if (!this.close) return; this.close(); this.close = undefined; this.$('.box').classList.remove('open'); this.control().setAttribute('aria-expanded', 'false'); }
  protected update() {
    const i = this.control(), c = this.chosen; this.root.querySelectorAll('.tag').forEach(x => x.remove());
    if (this.multiple) { for (const id of c.slice(0, this.maxTags)) i.before(h('span', { class: 'tag' }, h('span', {}, this.nameOf(id) ?? id))); if (c.length > this.maxTags) i.before(h('span', { class: 'tag' }, `+${c.length - this.maxTags}`)); i.value = ''; i.setAttribute('aria-description', c.map(x => this.nameOf(x) ?? x).join(', ')); }
    else { i.value = c[0] ? this.nameOf(c[0]) ?? c[0] : ''; i.removeAttribute('aria-description'); }
    i.placeholder = c.length ? '' : this.placeholder || t('Choose'); this.$('#x').hidden = !(this.clearable && c.length && !this.disabled); this.sync();
  }
}

// ---- Mentions -----------------------------------------------------------------------
/** Text where typing @ suggests people (or # suggests tags) to insert. */
export class HkMentions extends Field {
  static props = { ...FIELD_PROPS, options: ['j'], trigger: ['s', '@'], rows: ['n', 3], remote: ['b'] } as any;
  static css = FIELD + POP + LIST + `.box{position:relative;align-items:stretch;padding:0}.box textarea{padding:9px 11px;resize:vertical;font:inherit;line-height:1.5;min-height:calc(var(--h) * 1.6)}.mirror{position:absolute;visibility:hidden;inset:0;overflow:hidden;white-space:pre-wrap;overflow-wrap:break-word;padding:9px 11px;line-height:1.5;pointer-events:none}.caret{position:absolute;width:1px;height:1.4em}`;
  /** People or tags to suggest: strings, or `{ value, label, note }`. */ declare options: Suggestion[] | undefined;
  /** The character that starts a mention, such as `@` or `#`. */ declare trigger: string;
  declare rows: number; /** Filter on the server: listen for `search` (the text after the trigger) and set `options`. */ declare remote: boolean;
  private close?: () => void; private hits: Sug[] = []; private at = 0; private start = -1;
  protected build() {
    this.frame('<div class="box" part="box"><textarea id="c"></textarea><div class="mirror" aria-hidden="true"></div><span class="caret"></span></div><div class="pop" part="popup"><div class="list" id="list" role="listbox"></div><div class="none" role="status"></div></div>');
    const a = this.control(), list = this.$('#list');
    a.addEventListener('input', e => { stop(e); this.commit(a.value, 'input'); this.scan(); });
    a.addEventListener('change', e => { stop(e); this.commit(a.value, 'change'); });
    a.addEventListener('keydown', e => this.key(e)); a.addEventListener('click', () => this.scan()); a.addEventListener('blur', () => this.hide());
    list.addEventListener('pointerdown', e => e.preventDefault()); list.addEventListener('click', e => { const o = (e.target as Element).closest<HTMLElement>('[data-i]'); if (o) this.insert(+o.dataset.i!); });
  }
  protected control() { return this.$<HTMLTextAreaElement>('#c'); }
  protected unmounted() { this.hide(); }
  /** Every mention in the text, without the trigger. */
  get mentions(): string[] { const tr = this.trigger.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return [...String(this.value ?? '').matchAll(new RegExp(`(?:^|\\s)${tr}([^\\s${tr}]+)`, 'g'))].map(m => m[1]); }
  private scan() {
    const a = this.control(), pos = a.selectionStart ?? 0, before = a.value.slice(0, pos), tr = this.trigger.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), m = new RegExp(`(?:^|\\s)${tr}([^\\s${tr}]*)$`).exec(before);
    if (!m) { this.hide(); return; }
    this.start = pos - m[1].length - this.trigger.length; const q = m[1].toLowerCase(); this.emit('search', m[1]);
    const all = (this.options ?? []).map(o => (typeof o === 'string' ? { value: o, label: o } : { ...o, value: String(o.value), label: o.label ?? String(o.value) }));
    this.hits = (this.remote ? all : all.filter(o => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q))).slice(0, 50); this.at = 0;
    this.$('#list').replaceChildren(...this.hits.map((o, i) => h('div', { class: `opt${i === this.at ? ' at' : ''}`, role: 'option', id: `o${i}`, 'data-i': i, style: 'height:34px', 'aria-selected': String(i === this.at) }, h('span', {}, ...marked(o.label, m[1])), o.note ? h('small', {}, o.note) : null)));
    this.$('.none').textContent = this.hits.length ? '' : t('No matches');
    // Put a marker where the caret is, so the list opens beside the text being typed.
    const mirror = this.$('.mirror'), cs = getComputedStyle(a); mirror.style.font = cs.font; mirror.style.width = `${a.clientWidth}px`;
    const mark = h('span', {}, '​'); mirror.replaceChildren(before.slice(0, this.start), mark);
    const c = this.$('.caret'); c.style.left = `${mark.offsetLeft}px`; c.style.top = `${mark.offsetTop - a.scrollTop}px`;
    if (!this.close) { this.close = float(c, this.$('.pop'), { gap: 2, onAway: () => this.hide() }); a.setAttribute('aria-expanded', 'true'); a.setAttribute('aria-controls', 'list'); }
    this.mark();
  }
  private mark() { this.root.querySelectorAll('.opt').forEach(o => { const on = o.id === `o${this.at}`; o.classList.toggle('at', on); o.setAttribute('aria-selected', String(on)); }); const a = this.control(); if (this.close && this.hits.length) a.setAttribute('aria-activedescendant', `o${this.at}`); else a.removeAttribute('aria-activedescendant'); }
  hide() { if (!this.close) return; this.close(); this.close = undefined; const a = this.control(); a.setAttribute('aria-expanded', 'false'); a.removeAttribute('aria-activedescendant'); }
  private insert(i: number) {
    const o = this.hits[i]; if (!o) return; const a = this.control(), end = a.selectionStart ?? a.value.length, text = `${this.trigger}${o.value} `;
    a.value = a.value.slice(0, this.start) + text + a.value.slice(end); const at = this.start + text.length; a.setSelectionRange(at, at);
    this.commit(a.value); this.emit('mention', o); this.hide();
  }
  private key(e: KeyboardEvent) {
    if (!this.close || e.isComposing) return; const n = this.hits.length;
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && n) { e.preventDefault(); this.at = (this.at + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; this.mark(); }
    else if ((e.key === 'Enter' || e.key === 'Tab') && n) { e.preventDefault(); this.insert(this.at); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.hide(); }
  }
  protected update() { const a = this.control(), v = String(this.value ?? ''); if (a.value !== v) a.value = v; a.rows = this.rows; a.placeholder = this.placeholder; this.$('#list').setAttribute('aria-label', this.label || t('Options')); this.sync(); }
}

// ---- QR code -----------------------------------------------------------------------
/** A QR code for a link or short text, drawn as sharp SVG. */
export class HkQrcode extends Hk {
  static props = { value: ['s'], size: ['n', 160], level: ['s', 'M'], color: ['s'], bg: ['s'], label: ['s'], image: ['s'], bordered: ['b'] } as any;
  static css = `:host{display:inline-block;line-height:0}.q{display:inline-block;padding:8px;border-radius:var(--hk-radius);background:var(--bg,#fff)}:host([bordered]) .q{border:1px solid var(--hk-line)}svg{display:block}.err{display:grid;place-items:center;padding:12px;font-size:.9em;line-height:1.4;text-align:center;color:var(--hk-muted)}`;
  /** The text or address to encode. */ declare value: string; /** Width and height in pixels. */ declare size: number;
  /** Error correction: `L` (7%), `M` (15%), `Q` (25%) or `H` (30%, use with `image`). */ declare level: QrLevel;
  /** Colour of the dark squares; keep it dark on a light `bg` so phones can read it. */ declare color: string; declare bg: string;
  /** Name for screen readers; defaults to the encoded text. */ declare label: string;
  /** A small logo in the middle (an image address). Use level `H`. */ declare image: string; /** A thin border around it. */ declare bordered: boolean;
  /** The SVG markup, to save or print. */
  get svg(): string { return this.$('svg')?.outerHTML ?? ''; }
  protected update() {
    const box = h('div', { class: 'q', part: 'code' });
    try {
      const m = qrMatrix(this.value ?? '', (['L', 'M', 'Q', 'H'].includes(this.level) ? this.level : 'M') as QrLevel), n = m.length, q = 2;
      let d = ''; m.forEach((row, r) => row.forEach((on, c) => { if (on) d += `M${c + q} ${r + q}h1v1h-1z`; }));
      const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
      svg.setAttribute('viewBox', `0 0 ${n + q * 2} ${n + q * 2}`); svg.setAttribute('width', String(this.size)); svg.setAttribute('height', String(this.size)); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', this.label || this.value || 'QR code'); svg.setAttribute('shape-rendering', 'crispEdges');
      const bg = document.createElementNS(ns, 'rect'); bg.setAttribute('width', '100%'); bg.setAttribute('height', '100%'); bg.setAttribute('fill', this.bg || '#fff'); svg.append(bg);
      path.setAttribute('d', d); path.setAttribute('fill', this.color || '#111'); svg.append(path);
      if (this.image && /^(https?:|data:image\/|\.{0,2}\/)/.test(this.image)) { const s = (n + q * 2) * 0.22, x = (n + q * 2 - s) / 2, pad = document.createElementNS(ns, 'rect'); pad.setAttribute('x', String(x - 0.6)); pad.setAttribute('y', String(x - 0.6)); pad.setAttribute('width', String(s + 1.2)); pad.setAttribute('height', String(s + 1.2)); pad.setAttribute('rx', '1'); pad.setAttribute('fill', this.bg || '#fff'); const img = document.createElementNS(ns, 'image'); img.setAttribute('href', this.image); img.setAttribute('x', String(x)); img.setAttribute('y', String(x)); img.setAttribute('width', String(s)); img.setAttribute('height', String(s)); svg.append(pad, img); }
      box.style.setProperty('--bg', this.bg || '#fff'); box.append(svg);
    } catch { box.append(h('div', { class: 'err', role: 'img', style: `width:${this.size}px;height:${this.size}px`, 'aria-label': t('Too long for a QR code') }, t('Too long for a QR code'))); }
    this.root.replaceChildren(box);
  }
}

// ---- Typography --------------------------------------------------------------------
/** Text with a tone, emphasis, a line limit with "More", and a copy button. */
export class HkText extends Hk {
  static props = { rows: ['n', 0], expandable: ['b'], copyable: ['b'], tone: ['s'], strong: ['b'], mark: ['b'], code: ['b'], deleted: ['b'], underline: ['b'], italic: ['b'], expanded: ['b'] } as any;
  static css = `:host{display:inline;color:var(--tone,inherit)}:host([rows]:not([rows="0"])){display:block}:host([tone=muted]){--tone:var(--hk-muted)}:host([tone=good]){--tone:var(--hk-good)}:host([tone=warn]){--tone:var(--hk-warn)}:host([tone=bad]){--tone:var(--hk-danger)}:host([tone=accent]){--tone:var(--hk-accent)}
:host([strong]) .t{font-weight:650}:host([italic]) .t{font-style:italic}:host([underline]) .t{text-decoration:underline}:host([deleted]) .t{text-decoration:line-through}:host([mark]) .t{padding:0 3px;border-radius:3px;background:color-mix(in srgb,var(--hk-warn) 22%,transparent)}:host([code]) .t{padding:1px 5px;font:.9em ui-monospace,Consolas,monospace;border-radius:4px;background:color-mix(in srgb,var(--hk-text) 7%,transparent)}
.clamp{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:var(--rows);overflow:hidden}button{display:inline-flex;align-items:center;gap:4px;margin-inline-start:6px;padding:0 4px;border-radius:4px;font-size:.92em;font-weight:600;color:var(--hk-accent);vertical-align:baseline}button:hover{background:color-mix(in srgb,var(--hk-accent) 10%,transparent)}button svg{display:inline}button[hidden]{display:none}`;
  /** Show at most this many lines, then "…". */ declare rows: number; /** Add a "More" button when the text is cut. */ declare expandable: boolean;
  /** Add a button that copies the text. */ declare copyable: boolean; /** muted, good, warn, bad or accent. */ declare tone: string;
  declare strong: boolean; declare mark: boolean; declare code: boolean; declare deleted: boolean; declare underline: boolean; declare italic: boolean; /** Showing all lines. */ declare expanded: boolean;
  private ro?: ResizeObserver;
  protected build() {
    this.root.innerHTML = `<span class="t" part="text"><slot></slot></span><button type="button" class="more" hidden></button><button type="button" class="cp" hidden></button>`;
    this.$('.more').addEventListener('click', () => { this.expanded = !this.expanded; this.emit('expand', this.expanded); });
    this.$('.cp').addEventListener('click', async () => { const b = this.$('.cp'); try { await navigator.clipboard.writeText(this.textContent?.trim() ?? ''); b.replaceChildren(icon('check', 14)); b.setAttribute('aria-label', t('Copied')); this.emit('copied'); } catch { b.setAttribute('aria-label', t('Could not copy')); } setTimeout(() => { b.replaceChildren(icon('copy', 14)); b.setAttribute('aria-label', t('Copy')); }, 1500); });
  }
  protected mounted() { this.ro ??= new ResizeObserver(() => this.fit()); this.ro.observe(this.$('.t')); }
  protected unmounted() { this.ro?.disconnect(); }
  private fit() { const s = this.$('.t'), cut = s.classList.contains('clamp') && s.scrollHeight > s.clientHeight + 1; this.$('.more').hidden = !(this.expandable && this.rows > 0 && (cut || this.expanded)); }
  protected update() {
    const s = this.$('.t'), clamp = this.rows > 0 && !this.expanded; s.classList.toggle('clamp', clamp); s.style.setProperty('--rows', String(this.rows || 1));
    const m = this.$('.more'); m.textContent = this.expanded ? t('Less') : t('More'); m.setAttribute('aria-expanded', String(this.expanded));
    const c = this.$('.cp'); c.hidden = !this.copyable; if (!c.firstChild) { c.append(icon('copy', 14)); c.setAttribute('aria-label', t('Copy')); }
    requestAnimationFrame(() => this.fit());
  }
}

// ---- Countdown ---------------------------------------------------------------------
/** Time left until a moment, updated every second. Fires `finish` at zero. */
export class HkCountdown extends Hk {
  static props = { to: ['s'], label: ['s'], format: ['s', 'HH:mm:ss'], note: ['s'] } as any;
  static css = `:host{display:block}.l{color:var(--hk-muted);font-size:.93em}.v{margin-top:4px;font-size:1.9em;font-weight:650;line-height:1.2;font-variant-numeric:tabular-nums;letter-spacing:.01em}.n{margin-top:4px;color:var(--hk-muted);font-size:.9em}.n:empty,.l:empty{display:none}:host([done]) .v{color:var(--hk-muted)}`;
  /** The end: a date and time such as `2026-12-31T23:59:00`, or milliseconds since 1970. */ declare to: string;
  declare label: string; /** Tokens: `D` days, `HH` hours, `mm` minutes, `ss` seconds, `SSS` milliseconds. Other text stays. */ declare format: string; declare note: string;
  private timer = 0; private fired = false;
  /** Milliseconds left (0 when finished). */
  get remaining(): number { const raw = this.to?.trim() ?? '', end = /^\d+$/.test(raw) ? Number(raw) : Date.parse(raw); return Number.isFinite(end) ? Math.max(0, end - Date.now()) : 0; }
  protected build() { this.root.innerHTML = '<div class="l" part="label"></div><div class="v" part="value" role="timer"></div><div class="n"></div>'; }
  protected unmounted() { clearTimeout(this.timer); this.timer = 0; }
  private tick() { this.timer = 0; this.update(); }
  /** The time left written with `format`. */
  text(ms = this.remaining): string {
    const f = this.format || 'HH:mm:ss', d = Math.floor(ms / 86400000), hTot = Math.floor(ms / 3600000), hr = f.includes('D') ? hTot % 24 : hTot, mi = Math.floor(ms / 60000) % 60, se = Math.floor(ms / 1000) % 60, pad = (n: number, w = 2) => String(n).padStart(w, '0');
    return f.replace(/D+|HH|mm|ss|SSS/g, k => (k[0] === 'D' ? String(d) : k === 'HH' ? pad(hr) : k === 'mm' ? pad(mi) : k === 'ss' ? pad(se) : pad(ms % 1000, 3)));
  }
  protected update() {
    if (!this.isConnected) return; const left = this.remaining; this.$('.l').textContent = this.label; this.$('.v').textContent = this.text(left); this.$('.n').textContent = this.note;
    this.toggleAttribute('done', left === 0 && !!this.to);
    if (left === 0 && this.to && !this.fired) { this.fired = true; this.emit('finish'); } else if (left > 0) this.fired = false;
    clearTimeout(this.timer); this.timer = left > 0 ? window.setTimeout(() => this.tick(), this.format.includes('S') ? 47 : (left % 1000) + 5) : 0;
  }
}

// ---- Ribbon ------------------------------------------------------------------------
/** A corner ribbon over a card or picture: "New", "Sale", "Best value". */
export class HkRibbon extends Hk {
  static props = { text: ['s'], tone: ['s', 'accent'], color: ['s'], placement: ['s', 'end'] } as any;
  static css = `:host{position:relative;display:block;--c:var(--hk-accent);--on:var(--hk-on-accent)}:host([tone=good]){--c:var(--hk-good);--on:#fff}:host([tone=warn]){--c:var(--hk-warn);--on:#fff}:host([tone=bad]){--c:var(--hk-danger);--on:#fff}:host([tone=info]){--c:var(--hk-info);--on:#fff}
.r{position:absolute;z-index:1;top:12px;inset-inline-end:-6px;padding:3px 12px;font-size:.86em;font-weight:650;line-height:1.5;color:var(--on);background:var(--c);border-radius:4px 4px 0 4px;box-shadow:0 2px 6px -2px color-mix(in srgb,var(--c) 70%,transparent)}:host([placement=start]) .r{inset-inline:-6px auto;border-radius:4px 4px 4px 0}
.r::after{content:"";position:absolute;top:100%;inset-inline-end:0;border:3px solid color-mix(in srgb,var(--c) 70%,#000);border-inline-start-color:color-mix(in srgb,var(--c) 70%,#000);border-inline-end-color:transparent;border-bottom-color:transparent}:host([placement=start]) .r::after{inset-inline:0 auto;border-inline-start-color:transparent;border-inline-end-color:color-mix(in srgb,var(--c) 70%,#000)}.r:empty{display:none}`;
  declare text: string; /** accent, good, warn, bad or info. */ declare tone: string; /** Any CSS colour instead of a tone. */ declare color: string; /** `end` (default) or `start` corner. */ declare placement: 'start' | 'end';
  protected build() { this.root.innerHTML = '<slot></slot><span class="r" part="ribbon"></span>'; }
  protected update() { this.$('.r').textContent = this.text; if (this.color) this.style.setProperty('--c', this.color); else this.style.removeProperty('--c'); }
}

// ---- Masonry -----------------------------------------------------------------------
/** Cards of different heights in tidy columns, each placed in the shortest column. Screen readers read the cards column by column. */
export class HkMasonry extends Hk {
  static props = { columns: ['n', 0], min: ['n', 240], gap: ['n', 16] } as any;
  static css = `:host{display:block}.w{display:flex;align-items:flex-start}.c{flex:1;min-width:0;display:flex;flex-direction:column}`;
  /** A fixed number of columns; leave out to fit as many as `min` allows. */ declare columns: number; /** Narrowest column in pixels. */ declare min: number; declare gap: number;
  private ro?: ResizeObserver; private mo?: MutationObserver; private frame = 0; private n = 0;
  protected build() { this.root.innerHTML = '<div class="w" part="columns"></div>'; }
  protected mounted() {
    this.ro ??= new ResizeObserver(() => this.later()); this.ro.observe(this);
    this.mo ??= new MutationObserver(() => this.later()); this.mo.observe(this, { childList: true });
    this.later();
  }
  protected unmounted() { this.ro?.disconnect(); this.mo?.disconnect(); cancelAnimationFrame(this.frame); }
  private later() { cancelAnimationFrame(this.frame); this.frame = requestAnimationFrame(() => this.lay()); }
  private lay() {
    const w = this.clientWidth, g = this.gap, n = Math.max(1, this.columns || Math.floor((w + g) / (this.min + g)));
    const wrap = this.$('.w'); wrap.style.gap = `${g}px`;
    if (n !== this.n) { this.n = n; wrap.replaceChildren(...Array.from({ length: n }, (_, i) => h('div', { class: 'c', style: `gap:${g}px` }, h('slot', { name: `c${i}` })))); }
    wrap.querySelectorAll<HTMLElement>('.c').forEach(c => { c.style.gap = `${g}px`; });
    const heights = new Array(n).fill(0); const kids = [...this.children] as HTMLElement[];
    for (const k of kids) k.slot = 'c0';
    // Place one by one: each card goes to the column that is shortest so far.
    for (const k of kids) { const i = heights.indexOf(Math.min(...heights)); k.slot = `c${i}`; heights[i] += k.offsetHeight + g; }
    for (const k of kids) this.ro?.observe(k);
  }
  protected update() { this.n = 0; this.later(); }
}

// ---- Layout ------------------------------------------------------------------------
export type LayoutPreset = 'sidebar' | 'sidebar-right' | 'top' | 'top-sidebar' | 'rail-sidebar' | 'holy-grail' | 'dashboard' | 'split' | 'docs' | 'boxed' | 'full' | 'mobile';
interface PresetSpec { no?: string[]; end?: boolean; railFull?: boolean; fold?: boolean; sider?: number; aside?: number; pad?: number; phone?: boolean }
/** What each preset changes; everything else is shared. */
export const LAYOUT_PRESETS: Record<LayoutPreset, PresetSpec> = {
  sidebar: {}, 'sidebar-right': { end: true }, top: { no: ['sider', 'rail'] }, 'top-sidebar': {}, 'rail-sidebar': { railFull: true }, 'holy-grail': { aside: 240 },
  dashboard: { railFull: true }, split: { fold: false, sider: 320 }, docs: { aside: 220 }, boxed: {}, full: { no: ['header', 'rail', 'sider', 'aside', 'footer', 'bottom'], pad: 0 }, mobile: { no: ['rail', 'aside', 'footer'], phone: true },
};
/** An app frame with a header, side menu, content, a second column and a footer. `preset` picks one of twelve common shapes; the side menu folds to icons, and becomes a slide-in panel on narrow screens. */
export class HkLayout extends Hk {
  static props = { collapsed: ['b'], siderWidth: ['n', 240], collapsedWidth: ['n', 64], breakpoint: ['n', 900], notrigger: ['b'], open: ['b'], preset: ['s', 'sidebar'], side: ['s'], hide: ['s'], asideWidth: ['n', 260], railWidth: ['n', 80], maxWidth: ['n', 1200], headerHeight: ['n', 56], gap: ['n', 0], padding: ['n', 24], dense: ['b'], nosticky: ['b'], fill: ['b'] } as any;
  static css = `:host{display:grid;min-height:100%;grid-template-columns:var(--cols,minmax(0,1fr));grid-template-rows:var(--rows,auto);grid-template-areas:var(--areas,"main");transition:grid-template-columns calc(var(--hk-duration) * 2) cubic-bezier(.2,.8,.2,1);--sw:240px;--cw:64px;--g:0px}
header{grid-area:header;position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:12px;min-width:0;min-height:var(--hh,56px);padding:0 16px;background:var(--hk-surface);border-bottom:1px solid var(--hk-line)}:host([nosticky]) header{position:relative}::slotted([slot=header]){flex:1;min-width:0}
.tg{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:var(--hk-control-radius);color:var(--hk-muted)}.tg:hover{color:var(--hk-text);background:color-mix(in srgb,var(--hk-text) 7%,transparent)}.tg svg{transition:transform calc(var(--hk-duration) * 2)}:host([collapsed]:not([narrow])) .tg svg{transform:scaleX(-1)}
aside{grid-area:sider;min-width:0;overflow:auto;padding:12px 8px;border-inline-end:1px solid var(--hk-line);background:var(--hk-surface);scrollbar-width:thin}aside.end{border-inline-end:0;border-inline-start:1px solid var(--hk-line)}
.r{grid-area:rail;min-width:0;min-height:0;display:flex;flex-direction:column;align-items:stretch;background:var(--hk-surface);border-inline-end:1px solid var(--hk-line)}.r ::slotted(*){flex:1;min-height:0}
main{grid-area:main;min-width:0;padding:var(--pad,24px)}.x{grid-area:aside;min-width:0;padding:var(--pad,24px) 16px;border-inline-start:1px solid var(--hk-line)}
footer{grid-area:footer;padding:14px 24px;color:var(--hk-muted);border-top:1px solid var(--hk-line)}.bt{grid-area:bottom;position:sticky;bottom:0;z-index:20}
:host([fill]){overflow:hidden}:host([fill]) :is(main,.x,.r){overflow:auto;scrollbar-width:thin}
:host([dense]) header{gap:8px;padding:0 10px}:host([dense]) aside{padding:8px 6px}:host([dense]) footer{padding:10px 14px}:host([dense]) .x{padding:var(--pad) 12px}
:host([preset=dashboard]) main{background:var(--hk-header)}:host([preset=docs]) main{padding-inline:max(var(--pad),calc((100% - 820px) / 2))}:host([preset=docs]) .x{border:0;font-size:.95em}
:host([preset=boxed]){padding-inline:max(var(--g),calc((100% - var(--mw)) / 2));background:var(--hk-header)}:host([preset=boxed]) :is(header,main,footer,.x){background:var(--hk-surface)}
:host([gapped]){gap:var(--g);padding-block:var(--g);background:var(--hk-header)}:host([gapped]:not([preset=boxed])){padding-inline:var(--g)}:host([gapped]) :is(header,aside,.r,main,.x,footer){border:1px solid var(--hk-line);border-radius:var(--hk-radius);background:var(--hk-surface)}:host([gapped]) header{top:var(--g)}:host([gapped][preset=dashboard]) main{background:none;border:0;padding:0}
:host([narrow]) aside{position:fixed;z-index:30;inset-block:0;inset-inline-start:0;width:min(var(--sw),86vw);border-radius:0;transform:translateX(calc(-100% * var(--d,1)));transition:transform calc(var(--hk-duration) * 2) cubic-bezier(.2,.8,.2,1),visibility 0s calc(var(--hk-duration) * 2);visibility:hidden;box-shadow:var(--hk-sh-2)}:host(:dir(rtl)){--d:-1}
:host([narrow]) aside.end{inset-inline:auto 0;transform:translateX(calc(100% * var(--d,1)))}:host([narrow][open]) aside{transform:none;visibility:visible;transition:transform calc(var(--hk-duration) * 2) cubic-bezier(.2,.8,.2,1)}:host([narrow]) .x{border-inline-start:0;border-top:1px solid var(--hk-line)}
.scrim{display:none}:host([narrow][open]) .scrim{display:block;position:fixed;inset:0;z-index:25;background:#0d1714;opacity:.4;animation:fade calc(var(--hk-duration) * 2)}@keyframes fade{from{opacity:0}}`;
  /** Side menu folded to icons (wide screens). */ declare collapsed: boolean; /** Width of the side menu in pixels. The `split` preset makes it 320 unless you set it. */ declare siderWidth: number; declare collapsedWidth: number;
  /** Below this width in pixels, the side menu becomes a slide-in panel, the second column moves under the content, and a `bottom` bar (if any) shows. */ declare breakpoint: number;
  /** Hide the built-in menu button (the side menu can no longer fold). */ declare notrigger: boolean; /** The slide-in panel is showing (narrow screens). */ declare open: boolean;
  /** The shape: `sidebar` (the default), `sidebar-right`, `top` (top bar only), `top-sidebar`, `rail-sidebar` (a rail and a side menu), `holy-grail` (header, menu, content, second column, footer), `dashboard` (rail, header and a tinted content area), `split` (list and detail), `docs` (menu, a reading column and a table of contents), `boxed` (centred, at most `max-width` wide), `full` (content only) or `mobile` (top bar and bottom bar). */ declare preset: LayoutPreset;
  /** Which side the side menu sits on: `start` or `end`. Defaults to the preset's side. */ declare side: '' | 'start' | 'end';
  /** Regions to leave out even when filled, separated by spaces: `header`, `rail`, `sider`, `aside`, `footer`, `bottom`. */ declare hide: string;
  /** Width of the second column (the `aside` slot), in pixels. */ declare asideWidth: number; /** Width of the `rail` slot, in pixels. */ declare railWidth: number;
  /** Widest the `boxed` preset grows, in pixels. */ declare maxWidth: number; /** Height of the header in pixels (48 when `dense`). */ declare headerHeight: number;
  /** Space between the regions, in pixels. Above 0 each region becomes a rounded card on a tinted background. */ declare gap: number;
  /** Padding inside the content area, in pixels (14 when `dense`, 0 for `full`). */ declare padding: number;
  /** Tighter header, menu and content spacing. */ declare dense: boolean; /** The header scrolls away with the page instead of staying at the top. */ declare nosticky: boolean;
  /** Fill a box of fixed height (such as `height:100vh`): the content, rail and second column scroll on their own instead of the page. */ declare fill: boolean;
  private ro?: ResizeObserver;
  protected build() {
    this.root.innerHTML = `<header part="header"><button class="tg" type="button" aria-controls="s"></button><slot name="header"></slot></header><div class="r" part="rail"><slot name="rail"></slot></div><aside id="s" part="sider"><slot name="sider"></slot></aside><main part="content"><slot></slot></main><div class="x" part="aside"><slot name="aside"></slot></div><div class="scrim"></div><footer part="footer"><slot name="footer"></slot></footer><div class="bt" part="bottom"><slot name="bottom"></slot></div>`;
    this.$('.tg').append(icon('menu')); this.$('.tg').addEventListener('click', () => this.toggle());
    this.$('.scrim').addEventListener('click', () => { this.open = false; });
    this.addEventListener('keydown', e => { if (e.key === 'Escape' && this.open && this.hasAttribute('narrow')) { this.open = false; (this.$('.tg') as HTMLElement).focus(); } });
    for (const s of this.root.querySelectorAll('slot')) s.addEventListener('slotchange', () => this.refresh());
    // Choosing a page in the slide-in menu closes it.
    this.addEventListener('change', e => { if (this.hasAttribute('narrow') && this.open && (e.target as Element).closest?.('[slot=sider]')) this.open = false; });
  }
  /** Fold or unfold the side menu (wide), or slide it in and out (narrow). */
  toggle() { if (this.hasAttribute('narrow')) this.open = !this.open; else { this.collapsed = !this.collapsed; this.emit('collapse', this.collapsed); } }
  protected mounted() { this.ro ??= new ResizeObserver(() => this.refresh()); this.ro.observe(this); }
  protected unmounted() { this.ro?.disconnect(); }
  protected update() {
    const pre = LAYOUT_PRESETS[this.preset] ?? LAYOUT_PRESETS.sidebar, hide = new Set(this.hide.split(/[\s,]+/).filter(Boolean));
    const narrow = !!pre.phone || (this.clientWidth > 0 && this.clientWidth < this.breakpoint); this.toggleAttribute('narrow', narrow);
    const has = (n: string) => !!this.querySelector(`:scope > [slot=${n}]`), want = (n: string) => !pre.no?.includes(n) && !hide.has(n) && has(n);
    const sider = want('sider'), aside = want('aside'), footer = want('footer'), bottom = want('bottom') && (narrow || !!pre.phone), rail = want('rail') && !(narrow && bottom);
    const fold = pre.fold !== false, tg = this.$('.tg'); tg.hidden = this.notrigger || !sider || (!narrow && !fold);
    const header = !pre.no?.includes('header') && !hide.has('header') && (has('header') || !tg.hidden);
    const end = (this.side || (pre.end ? 'end' : 'start')) === 'end', sw = this.p.siderWidth ?? pre.sider ?? 240, folded = this.collapsed && fold && !this.notrigger;
    const dense = this.dense, pad = this.p.padding ?? pre.pad ?? (dense ? 14 : 24), gap = Math.max(0, this.gap || 0);
    for (const [k, v] of Object.entries({ '--sw': `${sw}px`, '--cw': `${this.collapsedWidth}px`, '--hh': `${this.p.headerHeight ?? (dense ? 48 : 56)}px`, '--pad': `${pad}px`, '--g': `${gap}px`, '--mw': `${this.maxWidth}px` })) this.style.setProperty(k, v);
    this.toggleAttribute('gapped', gap > 0);
    // One grid: columns for rail, side menu, content and second column; rows for header, body, footer and bottom bar.
    const cols: [string, string][] = [], inGrid = sider && !narrow, sCol: [string, string] = ['sider', folded ? 'var(--cw)' : 'var(--sw)'];
    if (rail) cols.push(['rail', `${this.railWidth}px`]); if (inGrid && !end) cols.push(sCol); cols.push(['main', 'minmax(0,1fr)']);
    if (aside && !narrow) cols.push(['aside', `${this.p.asideWidth ?? pre.aside ?? 260}px`]); if (inGrid && end) cols.push(sCol);
    const full = rail && !!pre.railFull, areas: string[] = [], rows: string[] = [];
    const row = (f: (c: string) => string, size: string) => { areas.push(`"${cols.map(([c]) => (c === 'rail' && (full || f(c) === c) ? 'rail' : f(c))).join(' ')}"`); rows.push(size); };
    if (header) row(() => 'header', 'auto');
    row(c => c, 'minmax(0,1fr)');
    if (aside && narrow) row(c => (c === 'main' ? 'aside' : c), 'auto');
    if (footer) row(() => 'footer', 'auto');
    if (bottom) { areas.push(`"${cols.map(() => 'bottom').join(' ')}"`); rows.push('auto'); }
    this.style.setProperty('--cols', cols.map(c => c[1]).join(' ')); this.style.setProperty('--rows', rows.join(' ')); this.style.setProperty('--areas', areas.join(' '));
    const sAside = this.$('aside'); sAside.classList.toggle('end', end);
    this.$('header').hidden = !header; this.$('.r').hidden = !rail; sAside.hidden = !sider; this.$('.x').hidden = !aside; this.$('footer').hidden = !footer; this.$('.bt').hidden = !bottom;
    const exp = narrow ? this.open : !this.collapsed; tg.setAttribute('aria-expanded', String(exp)); tg.setAttribute('aria-label', t('Toggle navigation'));
    if (narrow && !this.open) sAside.setAttribute('inert', ''); else sAside.removeAttribute('inert');
    // A hk-nav in the side menu follows the fold.
    for (const nav of this.querySelectorAll<any>(':scope > [slot=sider] hk-nav, :scope > hk-nav[slot=sider]')) nav.collapsed = !narrow && folded;
  }
}

// ---- Affix -------------------------------------------------------------------------
/** Keeps its content in view at the top (or bottom) of the window once you scroll past it, whatever box it sits in. */
export class HkAffix extends Hk {
  static props = { offset: ['n', 0], bottom: ['b'] } as any;
  static css = `:host{display:block;position:relative}.s{position:absolute;inset-inline-start:0;top:0;width:1px;height:1px;pointer-events:none}:host([bottom]) .s{top:auto;bottom:0}.a.fix{position:fixed;z-index:10}.a{transition:box-shadow calc(var(--hk-duration) * 2)}:host([affixed]) .a{box-shadow:var(--hk-sh-1);border-radius:var(--hk-radius)}`;
  /** Distance from the top (or bottom) of the window, in pixels. */ declare offset: number; /** Stick to the bottom instead. */ declare bottom: boolean;
  private io?: IntersectionObserver; private ro?: ResizeObserver; private on = false;
  private place = () => { if (!this.on) return; const r = this.getBoundingClientRect(), a = this.$('.a'); a.style.left = `${r.left}px`; a.style.width = `${r.width}px`; };
  protected build() { this.root.innerHTML = '<i class="s" aria-hidden="true"></i><div class="a" part="content"><slot></slot></div>'; }
  protected mounted() { this.ro ??= new ResizeObserver(this.place); this.ro.observe(this); addEventListener('resize', this.place); this.watch(); }
  protected unmounted() { this.io?.disconnect(); this.ro?.disconnect(); removeEventListener('resize', this.place); this.stick(false); }
  private watch() {
    this.io?.disconnect();
    // A one-pixel marker at the edge of the content's place; once it passes the line, the content is fixed to the window.
    this.io = new IntersectionObserver(([e]) => this.stick(!e.isIntersecting && (this.bottom ? e.boundingClientRect.top > 0 : e.boundingClientRect.top < this.offset + 1)), { rootMargin: this.bottom ? `0px 0px -${this.offset}px 0px` : `-${this.offset}px 0px 0px 0px` });
    this.io.observe(this.$('.s'));
  }
  private stick(on: boolean) {
    if (on === this.on) return; const a = this.$('.a'); this.on = on;
    if (on) { this.style.height = `${a.offsetHeight}px`; a.classList.add('fix'); a.style.top = this.bottom ? '' : `${this.offset}px`; a.style.bottom = this.bottom ? `${this.offset}px` : ''; this.place(); }
    else { this.style.height = ''; a.classList.remove('fix'); a.style.cssText = ''; }
    this.toggleAttribute('affixed', on); if (this.isConnected) this.emit('change', on);
  }
  protected update() { if (this.isConnected) { this.stick(false); this.watch(); } }
}

// ---- Float button ------------------------------------------------------------------
export interface FloatAction { label: string; icon: string; value?: string }
/** A round button that floats over the page. With `items` it opens a small set of actions (a speed dial). */
export class HkFloatButton extends Hk {
  static props = { icon: ['s', 'plus'], label: ['s'], tone: ['s'], place: ['s', 'bottom-end'], offset: ['n', 24], items: ['j'], open: ['b'], badge: ['n'], extended: ['b'], inline: ['b'], href: ['s'] } as any;
  static css = `:host{position:fixed;z-index:50;--c:var(--hk-accent);--on:var(--hk-on-accent);--o:24px}:host([tone=danger]){--c:var(--hk-danger)}:host([tone=neutral]){--c:var(--hk-surface);--on:var(--hk-text)}:host([place$=end]){inset-inline-end:var(--o)}:host([place$=start]){inset-inline-start:var(--o)}:host([place^=bottom]){bottom:var(--o)}:host([place^=top]){top:var(--o)}:host([inline]){position:relative;inset:auto!important;display:inline-block}
.w{display:flex;flex-direction:column-reverse;align-items:center;gap:12px}:host([place^=top]) .w{flex-direction:column}
.f{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-width:56px;height:56px;padding:0 16px;border-radius:28px;font-weight:600;color:var(--on);background:var(--c);box-shadow:0 6px 18px -6px color-mix(in srgb,var(--c) 70%,#000),var(--hk-sh-1);text-decoration:none;cursor:pointer;transition:transform .25s cubic-bezier(.3,1.5,.5,1),box-shadow .25s}.f:hover{transform:translateY(-2px) scale(1.04)}.f:active{transform:scale(.95)}:host(:not([extended])) .f{width:56px;padding:0}.f .lb{display:none}:host([extended]) .f .lb{display:inline}
.f svg{width:22px;height:22px;transition:transform calc(var(--hk-duration) * 2) cubic-bezier(.3,1.4,.5,1)}:host([open]) .f svg.main{transform:rotate(135deg)}.b{position:absolute;top:-4px;inset-inline-end:-4px;min-width:20px;height:20px;padding:0 6px;border-radius:10px;font-size:.75em;line-height:20px;color:#fff;background:var(--hk-danger);border:2px solid var(--hk-surface)}.b:empty{display:none}
.acts{display:flex;flex-direction:column-reverse;align-items:center;gap:10px;margin:0;padding:0;list-style:none}:host([place^=top]) .acts{flex-direction:column}.act{position:relative;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;color:var(--hk-text);background:var(--hk-surface);border:1px solid var(--hk-line);box-shadow:var(--hk-sh-1);opacity:0;transform:translateY(10px) scale(.6);transition:opacity .18s,transform .28s cubic-bezier(.3,1.4,.5,1);transition-delay:calc(var(--i) * 35ms);pointer-events:none}:host([place^=top]) .act{transform:translateY(-10px) scale(.6)}:host([open]) .act{opacity:1;transform:none;pointer-events:auto}.act:hover{color:var(--hk-accent);border-color:var(--hk-accent)}
.tip{position:absolute;inset-inline-end:calc(100% + 10px);padding:4px 10px;border-radius:var(--hk-control-radius);font-size:.88em;font-weight:500;white-space:nowrap;color:var(--hk-surface);background:var(--hk-text);pointer-events:none}:host([place$=start]) .tip{inset-inline:calc(100% + 10px) auto}`;
  declare icon: string; /** Name for screen readers, and the text with `extended`. */ declare label: string; /** danger or neutral. */ declare tone: string;
  /** bottom-end, bottom-start, top-end or top-start. */ declare place: string; /** Distance from the window edges, in pixels. */ declare offset: number;
  /** Actions that open from it: `{ label, icon, value }`. */ declare items: FloatAction[] | undefined; declare open: boolean;
  /** A count shown on it. */ declare badge: number | undefined; /** Show the label beside the icon. */ declare extended: boolean;
  /** Sit in the page flow instead of floating (for previews). */ declare inline: boolean; /** Make it a link. */ declare href: string;
  private away = (e: Event) => { if (!e.composedPath().includes(this)) this.open = false; };
  protected build() {
    this.root.innerHTML = '<div class="w"><span class="f-slot"></span><ul class="acts" role="menu" id="m"></ul></div>';
    this.root.addEventListener('click', e => {
      const a = (e.target as Element).closest<HTMLElement>('.act'); if (a) { const it = this.items?.[+a.dataset.i!]; this.open = false; if (it) this.emit('select', it.value ?? it.label); this.$<HTMLElement>('.f').focus(); return; }
      if ((e.target as Element).closest('.f') && this.items?.length) { this.open = !this.open; if (this.open) requestAnimationFrame(() => this.$<HTMLElement>('.act')?.focus()); }
    });
    this.root.addEventListener('keydown', e => {
      const k = (e as KeyboardEvent).key; if (k === 'Escape' && this.open) { e.preventDefault(); this.open = false; this.$<HTMLElement>('.f').focus(); return; }
      if (!this.open || !['ArrowUp', 'ArrowDown'].includes(k)) return; e.preventDefault(); const all = [...this.root.querySelectorAll<HTMLElement>('.act')], i = all.indexOf(this.root.activeElement as HTMLElement), up = this.place.startsWith('top') ? k === 'ArrowDown' : k === 'ArrowUp';
      all[(i + (up ? 1 : all.length - 1)) % all.length]?.focus();
    });
  }
  protected unmounted() { document.removeEventListener('pointerdown', this.away, true); }
  protected update() {
    this.style.setProperty('--o', `${this.offset}px`); if (!this.hasAttribute('place')) this.setAttribute('place', this.place);
    const link = !!this.href && !this.items?.length, old = this.$('.f'), f = link ? h('a', { class: 'f', part: 'button', href: /^\s*(javascript|data|vbscript):/i.test(this.href) ? '#' : this.href }) : h('button', { class: 'f', part: 'button', type: 'button' });
    const main = icon(this.icon || 'plus'); main.classList.add('main'); f.append(main, h('span', { class: 'lb' }, this.label), h('span', { class: 'b', 'aria-hidden': 'true' }, this.badge ? String(this.badge > 99 ? '99+' : this.badge) : ''));
    f.setAttribute('aria-label', this.badge ? `${this.label} (${this.badge})` : this.label || '');
    if (this.items?.length) { f.setAttribute('aria-haspopup', 'menu'); f.setAttribute('aria-expanded', String(this.open)); f.setAttribute('aria-controls', 'm'); }
    const had = this.root.activeElement === old; (old ?? this.$('.f-slot')).replaceWith(f); if (had) f.focus();
    this.$('.acts').replaceChildren(...(this.items ?? []).map((it, i) => { const b = h('button', { type: 'button', class: 'act', role: 'menuitem', 'data-i': i, style: `--i:${this.open ? i : (this.items!.length - 1 - i)}`, 'aria-label': it.label, tabindex: this.open ? 0 : -1 }, icon(it.icon), h('span', { class: 'tip', 'aria-hidden': 'true' }, it.label)); return h('li', { role: 'none' }, b); }));
    this.$('.acts').hidden = !this.items?.length;
    if (this.open) document.addEventListener('pointerdown', this.away, true); else document.removeEventListener('pointerdown', this.away, true);
  }
}

// ---- Bottom navigation -------------------------------------------------------------
export interface BottomItem { label: string; icon: string; value?: string; badge?: number | string }
/** The tab bar at the bottom of a phone app. */
export class HkBottomNav extends Hk {
  static props = { items: ['j'], value: ['s'], fixed: ['b'], label: ['s', 'Main'], nolabels: ['b'] } as any;
  static css = `:host{display:block}nav{display:flex;padding:6px 6px calc(6px + env(safe-area-inset-bottom));background:var(--hk-surface);border-top:1px solid var(--hk-line)}:host([fixed]){position:fixed;inset-inline:0;bottom:0;z-index:40}
button{position:relative;flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;padding:4px 2px;border-radius:var(--hk-control-radius);font-size:.78em;font-weight:500;color:var(--hk-muted)}button:hover{color:var(--hk-text)}button[aria-current=page]{color:var(--hk-accent);font-weight:650}
.ic{position:relative;display:grid;place-items:center;width:56px;height:30px;border-radius:15px;transition:background-color calc(var(--hk-duration) * 2)}button[aria-current=page] .ic{background:color-mix(in srgb,var(--hk-accent) 14%,transparent);animation:pill calc(var(--hk-duration) * 2.4) cubic-bezier(.3,1.4,.5,1)}@keyframes pill{from{transform:scaleX(.4);opacity:.4}}.ic svg{width:20px;height:20px}
.lb{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}:host([nolabels]) .lb{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.b{position:absolute;top:-2px;inset-inline-start:calc(50% + 6px);min-width:16px;height:16px;padding:0 4px;border-radius:8px;font-size:.78em;font-weight:650;line-height:16px;color:#fff;background:var(--hk-danger)}.b.dot{min-width:8px;width:8px;height:8px;padding:0;top:2px}`;
  /** `{ label, icon, value, badge }`; a badge of `""` or `true` shows a dot. */ declare items: BottomItem[] | undefined; declare value: string;
  /** Stay at the bottom of the window. */ declare fixed: boolean; declare label: string; /** Icons only (labels still read by screen readers). */ declare nolabels: boolean;
  protected build() { this.root.innerHTML = '<nav part="nav"></nav>'; this.root.addEventListener('click', e => { const b = (e.target as Element).closest<HTMLElement>('[data-v]'); if (b && b.dataset.v !== this.value) { this.value = b.dataset.v!; this.emit('change', this.value); } }); }
  protected update() {
    const nav = this.$('nav'); nav.setAttribute('aria-label', this.label);
    nav.replaceChildren(...(this.items ?? []).map(it => { const v = it.value ?? it.label, on = v === this.value, badge = it.badge; const ic = h('span', { class: 'ic' }, icon(it.icon)); if (badge !== undefined && badge !== null && badge !== false as any) ic.append(h('span', { class: `b${badge === '' || badge === (true as any) ? ' dot' : ''}`, 'aria-hidden': 'true' }, badge === '' || badge === (true as any) ? '' : String(badge))); return h('button', { type: 'button', 'data-v': v, 'aria-current': on ? 'page' : undefined, 'aria-label': badge !== undefined && badge !== '' && badge !== (true as any) ? `${it.label} (${badge})` : undefined }, ic, h('span', { class: 'lb' }, it.label)); }));
  }
}

// ---- Command palette ---------------------------------------------------------------
export interface Command { label: string; value?: string; group?: string; icon?: string; keys?: string; note?: string; href?: string; disabled?: boolean }
/** A search box for every action in an app, opened with Ctrl+K (⌘K on a Mac). Only rows in view are drawn. */
export class HkCommand extends Hk {
  static opens = true;
  static props = { open: ['b'], items: ['j'], placeholder: ['s'], hotkey: ['s', 'mod+k'], label: ['s'] } as any;
  static css = POP + LIST + `:host{display:contents}dialog{width:min(620px,calc(100vw - 32px));max-height:min(520px,calc(100dvh - 96px));margin:12vh auto auto;padding:0;overflow:hidden;color:var(--hk-text);background:var(--hk-surface);border:1px solid var(--hk-line);border-radius:calc(var(--hk-radius) + 2px);box-shadow:var(--hk-sh-2)}dialog[open]{display:flex;flex-direction:column;animation:in calc(var(--hk-duration) * 1.6) cubic-bezier(.2,.8,.2,1)}@keyframes in{from{opacity:0;transform:translateY(-8px) scale(.98)}}dialog::backdrop{background:#0d1714;opacity:.45}
.s{display:flex;align-items:center;gap:10px;padding:0 16px;border-bottom:1px solid var(--hk-line)}.s svg{color:var(--hk-muted)}.s input{flex:1;min-width:0;height:54px;border:0;outline:0;font:inherit;font-size:1.08em;color:var(--hk-text);background:none}kbd{padding:1px 6px;font:.78em ui-monospace,Consolas,monospace;color:var(--hk-muted);border:1px solid var(--hk-line);border-bottom-width:2px;border-radius:4px}
.list{flex:1;max-height:none;padding:6px}.opt{height:42px;gap:12px;padding:0 12px}.opt svg{color:var(--hk-muted)}.opt.at svg{color:var(--hk-accent)}.opt .k{flex:none;display:flex;gap:4px}.opt small{flex:none}.head{height:30px}footer{display:flex;gap:16px;padding:8px 16px;font-size:.82em;color:var(--hk-muted);border-top:1px solid var(--hk-line)}`;
  declare open: boolean; /** `{ label, value, group, icon, keys, note, href }`. */ declare items: Command[] | undefined; declare placeholder: string;
  /** Shortcut that opens it anywhere on the page, such as `mod+k` (Ctrl or ⌘) or `shift+p`. Empty for none. */ declare hotkey: string; declare label: string;
  private lines: ({ head: string } | { item: Command })[] = []; private at = 0; private rows!: VirtualRows; private back: HTMLElement | null = null;
  private hot = (e: KeyboardEvent) => { const k = (this.hotkey || '').toLowerCase().split('+'), key = k.pop(); if (!key || e.key.toLowerCase() !== key) return; const mod = k.includes('mod'), ok = (!mod || e.ctrlKey || e.metaKey) && k.includes('shift') === e.shiftKey && k.includes('alt') === e.altKey; if (!ok || (!mod && (e.ctrlKey || e.metaKey))) return; e.preventDefault(); this.open = !this.open; };
  protected build() {
    this.root.innerHTML = `<dialog><div class="s"><span id="si"></span><input role="combobox" aria-expanded="true" aria-controls="list" aria-autocomplete="list" autocomplete="off"><kbd>Esc</kbd></div><div class="list" id="list" role="listbox"></div><div class="none" role="status"></div><footer><span>↑ ↓ ${th('to move')}</span><span>Enter ${th('to choose')}</span></footer></dialog>`;
    this.$('#si').append(icon('search', 18)); const d = this.$<HTMLDialogElement>('dialog'), i = this.$<HTMLInputElement>('input'), list = this.$('#list');
    this.rows = new VirtualRows(list, 42, n => this.line(n));
    d.addEventListener('cancel', e => { e.preventDefault(); this.open = false; }); d.addEventListener('click', e => { if (e.target === d) this.open = false; });
    i.addEventListener('input', e => { stop(e); this.at = 0; this.filter(); }); i.addEventListener('keydown', e => this.key(e));
    list.addEventListener('click', e => { const o = (e.target as Element).closest<HTMLElement>('[data-i]'); if (o) this.choose(+o.dataset.i!); });
    list.addEventListener('pointermove', e => { const o = (e.target as Element).closest<HTMLElement>('[data-i]'); if (o && +o.dataset.i! !== this.at) { this.at = +o.dataset.i!; this.mark(); } });
  }
  protected mounted() { document.addEventListener('keydown', this.hot); }
  protected unmounted() { document.removeEventListener('keydown', this.hot); this.$<HTMLDialogElement>('dialog')?.close(); }
  private score(c: Command, q: string): number { if (!q) return 1; const l = c.label.toLowerCase(), extra = `${c.group ?? ''} ${c.note ?? ''}`.toLowerCase(); if (l.startsWith(q)) return 4; if (l.includes(q)) return 3; if (extra.includes(q)) return 2; let j = 0; for (const ch of l) if (ch === q[j]) j++; return j === q.length ? 1 : 0; }
  private filter() {
    const q = this.$<HTMLInputElement>('input').value.trim().toLowerCase(), hits = (this.items ?? []).map((c, n) => ({ c, s: this.score(c, q), n })).filter(x => x.s > 0);
    if (q) hits.sort((a, b) => b.s - a.s || a.n - b.n);
    this.lines = []; let g: string | undefined;
    for (const { c } of hits) { if (!q && c.group !== g) { g = c.group; if (g) this.lines.push({ head: g }); } this.lines.push({ item: c }); }
    if (!this.usable(this.at)) this.at = this.next(-1, 1);
    this.rows.set(this.lines.length); this.$('.none').textContent = this.lines.length ? '' : t('No matches'); this.mark();
  }
  private usable(i: number) { const l = this.lines[i]; return !!l && 'item' in l && !l.item.disabled; }
  private next(from: number, d: number) { for (let i = from + d; i >= 0 && i < this.lines.length; i += d) if (this.usable(i)) return i; return from; }
  private line(n: number) {
    const l = this.lines[n]; if ('head' in l) return h('div', { class: 'head', role: 'presentation' }, l.head);
    const c = l.item, q = this.$<HTMLInputElement>('input').value.trim(), e = h('div', { class: `opt${n === this.at ? ' at' : ''}`, role: 'option', id: `o${n}`, 'data-i': n, 'aria-selected': String(n === this.at), 'aria-disabled': c.disabled ? 'true' : undefined });
    e.append(icon(c.icon || 'right'), h('span', {}, ...marked(c.label, q))); if (c.note) e.append(h('small', {}, c.note)); if (c.keys) e.append(h('span', { class: 'k' }, ...c.keys.split(/\s+/).map(k => h('kbd', {}, k)))); return e;
  }
  private mark() { this.root.querySelectorAll('.opt').forEach(o => { const on = o.id === `o${this.at}`; o.classList.toggle('at', on); o.setAttribute('aria-selected', String(on)); }); const i = this.$<HTMLInputElement>('input'); if (this.usable(this.at)) { this.rows.show(this.at); i.setAttribute('aria-activedescendant', `o${this.at}`); } else i.removeAttribute('aria-activedescendant'); }
  private choose(n: number) { const l = this.lines[n]; if (!l || !('item' in l) || l.item.disabled) return; const c = l.item; this.open = false; this.emit('select', c.value ?? c.label); if (c.href) location.href = /^\s*(javascript|data|vbscript):/i.test(c.href) ? '#' : c.href; }
  private key(e: KeyboardEvent) {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const d = e.key === 'ArrowDown' ? 1 : -1, n = this.next(this.at, d); this.at = n === this.at ? (d > 0 ? this.next(-1, 1) : this.next(this.lines.length, -1)) : n; this.mark(); }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); this.at = e.key === 'Home' ? this.next(-1, 1) : this.next(this.lines.length, -1); this.mark(); }
    else if (e.key === 'Enter') { e.preventDefault(); this.choose(this.at); }
  }
  protected update() {
    const d = this.$<HTMLDialogElement>('dialog'), i = this.$<HTMLInputElement>('input'); i.placeholder = this.placeholder || t('Type a command or search'); d.setAttribute('aria-label', this.label || t('Command palette')); this.$('#list').setAttribute('aria-label', this.label || t('Command palette'));
    if (this.open && !d.open) { this.back = document.activeElement as HTMLElement | null; i.value = ''; this.at = 0; d.showModal(); this.filter(); i.focus(); this.emit('open'); }
    else if (!this.open && d.open) { d.close(); this.emit('close'); this.back?.focus?.(); }
    else if (this.open) this.filter();
  }
}

// ---- Loading overlay ---------------------------------------------------------------
/** Covers a part of the page with a spinner while it loads. The content underneath cannot be used meanwhile. */
export class HkLoading extends Hk {
  static props = { loading: ['b'], text: ['s'], delay: ['n', 0] } as any;
  static css = `:host{position:relative;display:block}.w{transition:opacity calc(var(--hk-duration) * 2),filter calc(var(--hk-duration) * 2)}:host([showing]) .w{opacity:.45;filter:blur(1px);pointer-events:none;user-select:none}
.o{position:absolute;inset:0;z-index:5;display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:var(--hk-accent);font-weight:600}:host([showing]) .o{display:flex;animation:fade calc(var(--hk-duration) * 2)}@keyframes fade{from{opacity:0}}.ring{width:32px;height:32px;border:3px solid color-mix(in srgb,var(--hk-accent) 22%,transparent);border-top-color:var(--hk-accent);border-radius:50%;animation:spin .8s linear infinite}@keyframes spin{to{rotate:1turn}}.tx:empty{display:none}`;
  declare loading: boolean; /** Shown under the spinner. */ declare text: string; /** Wait this many milliseconds before showing, so quick loads do not flash. */ declare delay: number;
  private timer = 0;
  protected build() { this.root.innerHTML = '<div class="w" part="content"><slot></slot></div><div class="o" part="overlay" role="status"><span class="ring" aria-hidden="true"></span><span class="tx"></span></div>'; }
  protected unmounted() { clearTimeout(this.timer); }
  protected update() {
    this.$('.tx').textContent = this.text; this.$('.o').setAttribute('aria-label', this.text || t('Loading'));
    const w = this.$('.w'); this.setAttribute('aria-busy', String(this.loading));
    if (this.loading) { w.setAttribute('inert', ''); if (!this.hasAttribute('showing')) { clearTimeout(this.timer); if (this.delay > 0 && !reduced()) this.timer = window.setTimeout(() => this.toggleAttribute('showing', this.loading), this.delay); else this.toggleAttribute('showing', true); } }
    else { clearTimeout(this.timer); w.removeAttribute('inert'); this.removeAttribute('showing'); }
  }
}

for (const [tag, c] of Object.entries({ autocomplete: HkAutocomplete, cascader: HkCascader, 'tree-select': HkTreeSelect, mentions: HkMentions, qrcode: HkQrcode, text: HkText, countdown: HkCountdown, ribbon: HkRibbon, masonry: HkMasonry, layout: HkLayout, affix: HkAffix, 'float-button': HkFloatButton, 'bottom-nav': HkBottomNav, command: HkCommand, loading: HkLoading })) define(`hk-${tag}`, c);
