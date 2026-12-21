import { FIELD, FIELD_PROPS, Field, Hk, POP, VirtualRows, define, float, h, icon, iconNames, iconPackNames, iconSets, stop, t, th } from './base';

const BUILT_IN = 'hk';
/** Every name in the chosen sets: built-in names plain, pack names with their prefix. */
async function allNames(sets: string[]): Promise<string[]> {
  const out: string[] = [];
  for (const s of sets) {
    if (s === BUILT_IN) out.push(...iconNames());
    else try { out.push(...(await iconPackNames(s)).map(n => `${s}:${n}`)); } catch { /* pack not served */ }
  }
  return out;
}

/** Search and pick from every icon: the built-in ones and the icon packs (over 25,000). Only the rows in view are drawn. Fires `select` with the icon name. */
export class HkIconBrowser extends Hk {
  static props = { value: ['s'], sets: ['j'], query: ['s'], cell: ['n', 84], height: ['s', '420px'], set: ['s'] } as any;
  static css = `:host{display:block}.bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px}.bar input,.bar select{height:var(--hk-control-height,36px);padding:0 10px;border:1px solid var(--hk-edge);border-radius:var(--hk-control-radius);color:var(--hk-text);background:var(--hk-surface);font:inherit}.bar input{flex:1 1 180px;min-width:0}.bar select{flex:0 1 auto;max-width:100%}
.bar :focus-visible,.c:focus-visible{outline:2px solid var(--hk-accent);outline-offset:1px}.n{color:var(--hk-muted);font-size:.9em;white-space:nowrap}.list{overflow:auto;scrollbar-width:var(--hk-scroll,thin);border:1px solid var(--hk-line);border-radius:var(--hk-radius);background:var(--hk-surface)}
.row{display:grid;gap:4px;padding:2px 6px}.c{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-width:0;padding:6px 2px;border-radius:var(--hk-control-radius);color:var(--hk-text);cursor:pointer;transition:background-color var(--hk-duration)}.c:hover{background:color-mix(in srgb,var(--hk-text) 6%,transparent)}.c[aria-selected=true]{color:var(--hk-accent);background:color-mix(in srgb,var(--hk-accent) 12%,transparent)}
.c span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.72em;color:var(--hk-muted)}.c[aria-selected=true] span{color:inherit}.none{padding:24px;text-align:center;color:var(--hk-muted)}`;
  /** The chosen icon name. */ declare value: string;
  /** Which sets to offer: `hk` (built-in) and pack prefixes such as `tabler`, `lucide`, `mdi`, `ri`. Default: all of them. */ declare sets: string[] | undefined;
  /** Search words; every word must appear in the name. */ declare query: string;
  /** Width of one cell in pixels. */ declare cell: number;
  /** Height of the scrolling grid, any CSS length. */ declare height: string;
  /** Show only this set (the set menu). Empty for all. */ declare set: string;
  private names: string[] = []; private hits: string[] = []; private rows!: VirtualRows; private cols = 1; private at = 0; private loaded = ''; private packs: { prefix: string; name: string; count: number }[] = [];
  protected build() {
    this.root.innerHTML = `<div class="bar"><input type="search" id="q" part="search" autocomplete="off" spellcheck="false"><select id="s" part="sets"></select><span class="n" id="n" role="status"></span></div><div class="list" id="l" role="listbox" tabindex="-1"></div><div class="none" hidden></div>`;
    const q = this.$<HTMLInputElement>('#q'), s = this.$<HTMLSelectElement>('#s'), l = this.$('#l');
    q.placeholder = t('Search icons'); q.setAttribute('aria-label', t('Search icons')); s.setAttribute('aria-label', t('Icon set')); l.setAttribute('aria-label', t('Icons'));
    this.rows = new VirtualRows(l, 76, i => this.line(i));
    q.addEventListener('input', e => { stop(e); this.query = q.value; });
    q.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && this.hits.length) { e.preventDefault(); this.focusAt(0); } else if (e.key === 'Enter' && this.hits.length) { e.preventDefault(); this.pick(this.hits[0]); } });
    s.addEventListener('change', e => { stop(e); this.set = s.value; });
    l.addEventListener('click', e => { const c = (e.target as Element).closest<HTMLElement>('[data-n]'); if (c) this.pick(c.dataset.n!); });
    l.addEventListener('keydown', e => this.key(e));
    new ResizeObserver(() => { const n = Math.max(1, Math.floor((l.clientWidth - 12) / this.cell)); if (n !== this.cols) { this.cols = n; this.rows.set(Math.ceil(this.hits.length / n)); } }).observe(l);
  }
  private line(r: number): HTMLElement {
    const row = h('div', { class: 'row', role: 'presentation', style: `grid-template-columns:repeat(${this.cols},minmax(0,1fr))` });
    for (let k = r * this.cols; k < Math.min(this.hits.length, (r + 1) * this.cols); k++) {
      const n = this.hits[k], c = h('div', { class: 'c', role: 'option', 'data-n': n, 'data-k': String(k), tabindex: k === this.at ? '0' : '-1', title: n, 'aria-selected': String(n === this.value) });
      c.append(icon(n, 24), h('span', {}, n.includes(':') ? n.slice(n.indexOf(':') + 1) : n)); row.append(c);
    }
    return row;
  }
  private focusAt(k: number) { if (!this.hits.length) return; this.at = Math.max(0, Math.min(this.hits.length - 1, k)); this.rows.show(Math.floor(this.at / this.cols)); this.rows.set(this.rows.count); this.$('#l').querySelector<HTMLElement>(`[data-k="${this.at}"]`)?.focus(); }
  private key(e: KeyboardEvent) {
    const m: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: this.cols, ArrowUp: -this.cols, PageDown: this.cols * 4, PageUp: -this.cols * 4 };
    if (e.key in m) { e.preventDefault(); if (e.key === 'ArrowUp' && this.at < this.cols) { this.$<HTMLInputElement>('#q').focus(); return; } this.focusAt(this.at + m[e.key]); }
    else if (e.key === 'Home') { e.preventDefault(); this.focusAt(0); } else if (e.key === 'End') { e.preventDefault(); this.focusAt(this.hits.length - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const n = this.hits[this.at]; if (n) this.pick(n); }
  }
  private pick(n: string) { this.value = n; this.emit('select', n); }
  private filter() {
    const words = (this.query ?? '').toLowerCase().split(/[\s,]+/).filter(Boolean), one = this.set;
    this.hits = this.names.filter(n => (!one || (one === BUILT_IN ? !n.includes(':') : n.startsWith(one + ':'))) && words.every(w => n.includes(w)));
    this.at = Math.min(this.at, Math.max(0, this.hits.length - 1));
    this.rows.set(Math.ceil(this.hits.length / this.cols));
    this.$('#n').textContent = t('{0} icons', this.hits.length.toLocaleString());
    const none = this.$<HTMLElement>('.none'); none.hidden = !!this.hits.length || !this.names.length; none.textContent = t('No icons match');
  }
  protected update() {
    const l = this.$<HTMLElement>('#l'); l.style.height = this.height;
    const q = this.$<HTMLInputElement>('#q'); if (q.value !== (this.query ?? '')) q.value = this.query ?? '';
    const want = this.sets?.length ? this.sets : null, key = JSON.stringify(want);
    if (key !== this.loaded) {
      this.loaded = key; this.$('#n').textContent = t('Loading');
      iconSets().catch(() => []).then(async info => {
        const sets = want ?? [BUILT_IN, ...info.map(i => i.prefix)];
        this.packs = [{ prefix: BUILT_IN, name: t('Built-in'), count: iconNames().length }, ...info].filter(p => sets.includes(p.prefix));
        const s = this.$<HTMLSelectElement>('#s'); s.replaceChildren(h('option', { value: '' }, t('All sets')), ...this.packs.map(p => h('option', { value: p.prefix }, `${p.name} (${p.count.toLocaleString()})`))); s.value = this.set ?? ''; s.hidden = this.packs.length < 2;
        this.names = await allNames(sets); if (this.loaded === key) this.filter();
      });
    } else { const s = this.$<HTMLSelectElement>('#s'); if (s.value !== (this.set ?? '')) s.value = this.set ?? ''; this.filter(); }
  }
}

/** A form field for choosing an icon. The value is the icon name, such as `tabler:rocket`. */
export class HkIconPicker extends Field {
  static opens = true;
  static props = { ...FIELD_PROPS, sets: ['j'], clearable: ['b'] } as any;
  static css = FIELD + POP + `.box{cursor:pointer;gap:10px}.box .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.box .nm:empty::before{content:attr(data-ph);color:var(--hk-muted)}.pop{width:min(560px,calc(100vw - 24px));padding:10px}.arrow{transition:transform var(--hk-duration)}.open .arrow{transform:rotate(180deg)}#c{all:unset;position:absolute;inset:0;border-radius:inherit}#c:focus-visible{outline:2px solid var(--hk-accent);outline-offset:2px}.box{position:relative}`;
  /** Which sets to offer, as for the icon browser. */ declare sets: string[] | undefined;
  /** Show a button that empties the field. */ declare clearable: boolean;
  private close?: () => void;
  protected build() {
    this.frame(`<div class="box" part="box"><button type="button" id="c" role="combobox" aria-haspopup="dialog" aria-expanded="false"></button><span id="i"></span><span class="nm" id="v"></span><button class="mini" id="x" type="button" aria-label="${th('Clear')}"></button><span class="mini arrow"></span></div><div class="pop" part="popup" role="dialog"><hk-icon-browser height="320px"></hk-icon-browser></div>`);
    this.$('#x').append(icon('close', 14)); this.$('.arrow').append(icon('down'));
    const c = this.control(), b = this.$<HkIconBrowser>('hk-icon-browser');
    c.addEventListener('click', () => (this.close ? this.hide() : this.show()));
    c.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); this.show(); } });
    this.$('#x').addEventListener('click', e => { e.stopPropagation(); this.commit(''); c.focus(); });
    b.addEventListener('select', e => { stop(e); this.commit((e as CustomEvent).detail); this.hide(); c.focus(); });
    this.$('.pop').addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') { e.stopPropagation(); this.hide(); c.focus(); } });
  }
  protected control() { return this.$<HTMLButtonElement>('#c'); }
  /** Open the list of icons. */
  show() {
    if (this.disabled || this.close) return; const p = this.$('.pop'), b = this.$<HkIconBrowser>('hk-icon-browser');
    this.close = float(this.$('.box'), p, { onAway: () => this.hide() }); this.$('.wrap').classList.add('open'); this.control().setAttribute('aria-expanded', 'true');
    b.value = this.value; requestAnimationFrame(() => b.shadowRoot?.querySelector<HTMLInputElement>('#q')?.focus());
  }
  /** Close the list. */
  hide() { this.close?.(); this.close = undefined; this.$('.wrap').classList.remove('open'); this.control().setAttribute('aria-expanded', 'false'); }
  protected update() {
    const v = String(this.value ?? ''), b = this.$<HkIconBrowser>('hk-icon-browser');
    this.$('#i').replaceChildren(...(v ? [icon(v, 20)] : [])); const nm = this.$('#v'); nm.textContent = v; nm.dataset.ph = this.placeholder || t('Choose an icon');
    this.control().setAttribute('aria-label', `${this.label || t('Icon')}: ${v || t('none')}`);
    this.$<HTMLElement>('#x').hidden = !(this.clearable && v); if (this.sets) b.sets = this.sets;
    this.sync(); this.control().setAttribute('aria-label', `${this.label || t('Icon')}: ${v || t('none')}`);
  }
}
define('hk-icon-browser', HkIconBrowser); define('hk-icon-picker', HkIconPicker);
