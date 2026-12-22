import { CUE, FIELD, FIELD_PROPS, Field, POP, VirtualRows, define, float, h, icon, stop, t, th } from './base';

const two = (n: number) => String(n).padStart(2, '0');
/** "9", "9:30", "21:30:15", "9.30pm", "9 am" to seconds after midnight; null when it is not a time. */
export function parseTime(s: string): number | null {
  const m = /^\s*(\d{1,2})(?:[:.](\d{2}))?(?:[:.](\d{2}))?\s*([ap])?\.?m?\.?\s*$/i.exec(s); if (!m) return null;
  let hr = +m[1]; const mi = +(m[2] ?? 0), se = +(m[3] ?? 0), ap = m[4]?.toLowerCase();
  if (ap) { if (hr < 1 || hr > 12) return null; hr = (hr % 12) + (ap === 'p' ? 12 : 0); }
  return hr > 23 || mi > 59 || se > 59 ? null : hr * 3600 + mi * 60 + se;
}
const fmt = (s: number, sec: boolean) => `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}${sec ? `:${two(s % 60)}` : ''}`;

/** Time as HH:MM (or HH:MM:SS with `seconds`). Type it, or pick from columns. */
export class HkTime extends Field {
  static opens = true;
  static props = { ...FIELD_PROPS, seconds: ['b'], hour12: ['b'], step: ['n', 1], min: ['s'], max: ['s'], clearable: ['b'], locale: ['s'] } as any;
  static css = FIELD + POP + `.pop{padding:0}.cols{display:flex}.col{width:62px;height:232px;margin:0;padding:4px;list-style:none;overflow:auto;scrollbar-width:thin;background:${CUE};border-inline-end:1px solid var(--hk-line);outline:0}.col:last-child{border:0}.col li{display:grid;place-items:center;height:32px;margin-bottom:2px;border-radius:calc(var(--hk-control-radius) - 2px);font-variant-numeric:tabular-nums;cursor:pointer}.col li:hover{background:color-mix(in srgb,var(--hk-text) 7%,transparent)}.col li[aria-selected=true]{font-weight:650;color:var(--hk-accent);background:color-mix(in srgb,var(--hk-accent) 13%,transparent)}.col li.at{outline:2px solid var(--hk-accent);outline-offset:-2px}.col li[aria-disabled=true]{opacity:.35;cursor:default}
.foot{display:flex;justify-content:space-between;gap:8px;padding:8px;border-top:1px solid var(--hk-line)}.foot button{height:30px;padding:0 12px;border-radius:var(--hk-control-radius);font-weight:500}#now{color:var(--hk-accent)}#ok{color:var(--hk-on-accent);background:var(--hk-accent)}`;
  declare seconds: boolean; /** Show 1 to 12 with AM and PM. */ declare hour12: boolean; /** Minutes between choices in the list. */ declare step: number; /** HH:MM */ declare min: string; declare max: string; declare clearable: boolean; declare locale: string;
  private close?: () => void; private draft: number | null = null; private col = 0;
  protected build() {
    this.frame(`<div class="box" part="box"><input id="c" autocomplete="off"><button class="mini" id="x" type="button" tabindex="-1" aria-label="${th('Clear')}"></button><button class="mini" id="o" type="button" aria-label="${th('Choose a time')}" aria-haspopup="dialog" aria-expanded="false"></button></div><div class="pop" part="popup" role="dialog" aria-label="${th('Choose a time')}"><div class="cols"></div><div class="foot"><button type="button" id="now"></button><button type="button" id="ok"></button></div></div>`);
    this.$('#x').append(icon('close', 14)); this.$('#o').append(icon('clock')); const i = this.control();
    const take = () => { if (i.value !== i.defaultValue) { const s = parseTime(i.value); this.commit(s === null ? i.value.trim() : fmt(s, this.seconds)); } };
    i.addEventListener('input', stop); i.addEventListener('change', take); i.addEventListener('blur', take); i.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); this.show(); } else if (e.key === 'Enter') take(); });
    this.$('#o').addEventListener('click', () => (this.close ? this.done(false) : this.show())); this.$('#x').addEventListener('click', () => this.commit(''));
    this.$('#now').addEventListener('click', () => { const d = new Date(); this.draft = this.clamp(d.getHours() * 3600 + d.getMinutes() * 60 + (this.seconds ? d.getSeconds() : 0)); this.done(true); });
    this.$('#ok').addEventListener('click', () => this.done(true));
    const cols = this.$('.cols'); cols.addEventListener('click', e => { const li = (e.target as Element).closest<HTMLElement>('li[data-v]'); if (li && li.getAttribute('aria-disabled') !== 'true') { this.col = +li.parentElement!.dataset.c!; this.set(li.parentElement!.dataset.k!, +li.dataset.v!); } });
    this.$('.pop').addEventListener('keydown', e => this.key(e));
  }
  protected unmounted() { this.done(false, false); }
  protected control() { return this.$<HTMLInputElement>('#c'); }
  private get secs() { return parseTime(String(this.value ?? '')); }
  private lim(s: string, d: number) { return parseTime(s) ?? d; }
  private clamp(s: number) { return Math.min(this.lim(this.max, 86399), Math.max(this.lim(this.min, 0), s)); }
  protected check() { const v = String(this.value ?? ''); if (!v) return ''; const s = parseTime(v); if (s === null) return t('Enter a valid time'); if (this.min && s < this.lim(this.min, 0)) return t('Choose {0} or later', this.label12(this.lim(this.min, 0))); if (this.max && s > this.lim(this.max, 86399)) return t('Choose {0} or earlier', this.label12(this.lim(this.max, 86399))); return ''; }
  private label12(s: number) { return new Intl.DateTimeFormat(this.locale || undefined, { hour: 'numeric', minute: '2-digit', second: this.seconds ? '2-digit' : undefined, hour12: this.hour12 }).format(new Date(2000, 0, 1, Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60)); }
  show() { if (this.close || this.disabled) return; this.draft = this.secs; this.col = 0; this.draw(); this.close = float(this.$('.box'), this.$('.pop'), { onAway: () => this.done(true, false) }); this.$('#o').setAttribute('aria-expanded', 'true'); this.scrollAll(); this.focusCol(); }
  /** Close the list; keep the choice when `keep` is true. */
  private done(keep: boolean, back = true) { if (!this.close) return; this.close(); this.close = undefined; this.$('#o').setAttribute('aria-expanded', 'false'); if (keep && this.draft !== null && fmt(this.draft, this.seconds) !== this.value) this.commit(fmt(this.draft, this.seconds)); else this.update(); if (back) this.control().focus(); }
  private parts(s: number) { return { h: Math.floor(s / 3600), m: Math.floor(s / 60) % 60, s: s % 60 }; }
  private set(k: string, v: number) {
    const base = this.draft ?? this.clamp(0), p = this.parts(base); let hr = p.h;
    if (k === 'h') hr = this.hour12 ? (v % 12) + (p.h >= 12 ? 12 : 0) : v; else if (k === 'p') hr = (p.h % 12) + (v ? 12 : 0);
    this.draft = this.clamp(hr * 3600 + (k === 'm' ? v : p.m) * 60 + (k === 's' ? v : p.s)); this.draw(); this.control().value = this.label12(this.draft); this.focusCol();
  }
  private draw() {
    const d = this.draft, p = d === null ? null : this.parts(d), lo = this.lim(this.min, 0), hi = this.lim(this.max, 86399), off = (a: number, b: number) => b < lo || a > hi, hr = p?.h ?? 0;
    const col = (k: string, name: string, list: [number, string, boolean][], on: number | undefined) => h('ul', { class: 'col', role: 'listbox', 'aria-label': name, 'data-k': k, tabindex: -1 }, ...list.map(([v, text, dis]) => h('li', { role: 'option', 'data-v': v, 'aria-selected': String(v === on), 'aria-disabled': dis ? 'true' : undefined }, text)));
    const hours: [number, string, boolean][] = this.hour12 ? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(x => { const h24 = (x % 12) + (hr >= 12 ? 12 : 0); return [x % 12, String(x), off(h24 * 3600, h24 * 3600 + 3599)]; }) : Array.from({ length: 24 }, (_, x) => [x, two(x), off(x * 3600, x * 3600 + 3599)]);
    const mins: [number, string, boolean][] = []; for (let x = 0; x < 60; x += Math.max(1, Math.round(this.step))) mins.push([x, two(x), off(hr * 3600 + x * 60, hr * 3600 + x * 60 + 59)]);
    const out = [col('h', t('Hours'), hours, p ? (this.hour12 ? p.h % 12 : p.h) : undefined), col('m', t('Minutes'), mins, p?.m)];
    if (this.seconds) out.push(col('s', t('Seconds'), Array.from({ length: 60 }, (_, x) => [x, two(x), off(hr * 3600 + (p?.m ?? 0) * 60 + x, hr * 3600 + (p?.m ?? 0) * 60 + x)]), p?.s));
    if (this.hour12) out.push(col('p', t('AM or PM'), [[0, 'AM', off(0, 43199)], [1, 'PM', off(43200, 86399)]], p ? +(p.h >= 12) : undefined));
    out.forEach((c, i) => { c.dataset.c = String(i); }); const keep = [...this.root.querySelectorAll<HTMLElement>('.col')].map(c => c.scrollTop); this.$('.cols').replaceChildren(...out); this.root.querySelectorAll<HTMLElement>('.col').forEach((c, i) => { c.scrollTop = keep[i] ?? 0; });
    this.$('#now').textContent = t('Now'); this.$('#ok').textContent = t('OK');
  }
  private scrollAll() { this.root.querySelectorAll<HTMLElement>('.col').forEach(c => { const s = c.querySelector<HTMLElement>('[aria-selected=true]'); c.scrollTop = s ? s.offsetTop - c.clientHeight / 2 + 16 : 0; }); }
  private focusCol() { const cols = this.root.querySelectorAll<HTMLElement>('.col'), c = cols[Math.min(this.col, cols.length - 1)]; if (!c) return; cols.forEach(x => { x.tabIndex = x === c ? 0 : -1; x.querySelector('.at')?.classList.remove('at'); }); const s = c.querySelector<HTMLElement>('[aria-selected=true]') ?? c.querySelector<HTMLElement>('li:not([aria-disabled=true])'); s?.classList.add('at'); if (s) { s.id = 'at'; c.setAttribute('aria-activedescendant', 'at'); if (s.offsetTop < c.scrollTop || s.offsetTop + 32 > c.scrollTop + c.clientHeight) c.scrollTop = s.offsetTop - c.clientHeight / 2 + 16; } c.focus({ preventScroll: true }); }
  private key(e: KeyboardEvent) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.done(false); return; } if (e.key === 'Enter') { e.preventDefault(); this.done(true); return; }
    const c = (e.target as HTMLElement).closest<HTMLElement>('.col'); if (!c) return; const all = [...this.root.querySelectorAll<HTMLElement>('.col')], f = this.matches(':dir(rtl)') ? -1 : 1;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); this.col = Math.max(0, Math.min(all.length - 1, all.indexOf(c) + (e.key === 'ArrowRight' ? f : -f))); this.focusCol(); return; }
    const items = [...c.querySelectorAll<HTMLElement>('li:not([aria-disabled=true])')], cur = items.findIndex(x => x.classList.contains('at')), to = ({ ArrowDown: cur + 1, ArrowUp: cur - 1, Home: 0, End: items.length - 1 } as Record<string, number>)[e.key];
    if (to !== undefined && items.length) { e.preventDefault(); const li = items[(to + items.length) % items.length]; this.col = all.indexOf(c); this.set(c.dataset.k!, +li.dataset.v!); }
  }
  protected update() { const i = this.control(), s = this.secs, text = s === null ? String(this.value ?? '') : this.label12(s); if (!this.close && (i.defaultValue !== text || this.root.activeElement !== i)) i.value = i.defaultValue = text; i.placeholder = this.placeholder || (this.seconds ? 'HH:MM:SS' : 'HH:MM'); this.$('#x').hidden = !(this.clearable && this.value); (this.$('#o') as HTMLButtonElement).disabled = this.disabled; this.sync(); }
}

type Opt = { value: string; label: string; note?: string; disabled?: boolean };
/** Move items between two lists, such as people in and out of a team. `value` is the list on the right. */
export class HkTransfer extends Field {
  static props = { ...FIELD_PROPS, value: ['j', []], options: ['j'], titles: ['j'], searchable: ['b'], height: ['n', 260] } as any;
  static css = FIELD + `.tr{display:flex;align-items:center;gap:12px}.side{flex:1;min-width:0;display:flex;flex-direction:column;border:1px solid var(--hk-edge);border-radius:var(--hk-radius);background:var(--hk-surface);overflow:hidden}.hd{display:flex;align-items:center;gap:10px;height:42px;padding:0 12px;border-bottom:1px solid var(--hk-line)}.hd b{margin-inline-start:auto;font-weight:600}.hd small{color:var(--hk-muted)}
.q{margin:8px 8px 0;height:32px;padding:0 10px;border:1px solid var(--hk-edge);border-radius:var(--hk-control-radius);background:var(--hk-surface);outline:0;font:inherit;color:inherit}.q:focus{border-color:var(--hk-accent)}.l{position:relative;overflow:auto;margin:6px 0;outline:0;scrollbar-width:thin}.l:focus-visible{box-shadow:inset 0 0 0 2px var(--hk-accent)}
.o{display:flex;align-items:center;gap:10px;padding:0 12px;cursor:pointer;white-space:nowrap}.o:hover{background:color-mix(in srgb,var(--hk-text) 5%,transparent)}.o.at{background:color-mix(in srgb,var(--hk-accent) 9%,transparent)}.o span{flex:1;overflow:hidden;text-overflow:ellipsis}.o small{color:var(--hk-muted)}.o[aria-disabled=true]{opacity:.45;cursor:default}
.k{display:grid;place-items:center;flex:none;width:17px;height:17px;border:1.5px solid var(--hk-edge);border-radius:5px;color:transparent;background:var(--hk-surface)}[aria-selected=true]>.k,.k.on{color:var(--hk-on-accent);background:var(--hk-accent);border-color:var(--hk-accent)}.all{display:grid;place-items:center;padding:0}.none{padding:24px 12px;text-align:center;color:var(--hk-muted)}
.mid{display:flex;flex-direction:column;gap:8px}.mid button{display:grid;place-items:center;width:34px;height:34px;border-radius:var(--hk-control-radius);border:1px solid var(--hk-edge);background:var(--hk-surface)}.mid button:enabled:hover{border-color:var(--hk-accent);color:var(--hk-accent)}.mid button:disabled{opacity:.4;cursor:default}:host(:dir(rtl)) .mid svg{transform:scaleX(-1)}@media (max-width:560px){.tr{flex-direction:column;align-items:stretch}.mid{flex-direction:row;justify-content:center}.mid svg{rotate:90deg}}`;
  declare options: (string | Opt)[] | undefined; /** Headings of the two lists. */ declare titles: [string, string] | undefined; declare searchable: boolean; /** Height of each list in pixels. */ declare height: number;
  private picked = [new Set<string>(), new Set<string>()]; private q = ['', '']; private at = [0, 0]; private rows: VirtualRows[] = []; private lists: Opt[][] = [[], []];
  protected build() {
    const side = (s: number) => `<section class="side" data-s="${s}"><div class="hd"><button class="k all" type="button"></button><small></small><b></b></div><input class="q" type="search" aria-label="${th('Search')}" placeholder="${th('Search')}"><div class="l" role="listbox" tabindex="0" aria-multiselectable="true"${s ? '' : ' id="c"'}></div><div class="none"></div></section>`;
    this.frame(`<div class="tr">${side(0)}<div class="mid"><button type="button" id="to1"></button><button type="button" id="to0"></button></div>${side(1)}</div>`, '');
    this.$('#to1').append(icon('right')); this.$('#to0').append(icon('left')); this.$('#to1').addEventListener('click', () => this.move(0)); this.$('#to0').addEventListener('click', () => this.move(1));
    this.root.querySelectorAll<HTMLElement>('.side').forEach(sec => {
      const s = +sec.dataset.s!, l = sec.querySelector<HTMLElement>('.l')!, q = sec.querySelector<HTMLInputElement>('.q')!;
      this.rows[s] = new VirtualRows(l, 36, i => this.row(s, i));
      q.addEventListener('input', e => { stop(e); this.q[s] = q.value; this.at[s] = 0; this.update(); }); q.addEventListener('change', stop);
      sec.querySelector('.all')!.addEventListener('click', () => { const use = this.lists[s].filter(o => !o.disabled), all = use.length > 0 && use.every(o => this.picked[s].has(o.value)); for (const o of use) if (all) this.picked[s].delete(o.value); else this.picked[s].add(o.value); this.update(); });
      l.addEventListener('click', e => { const r = (e.target as Element).closest<HTMLElement>('[data-i]'); if (r) { this.at[s] = +r.dataset.i!; this.toggle(s, this.at[s]); } });
      l.addEventListener('dblclick', e => { const r = (e.target as Element).closest<HTMLElement>('[data-i]'), o = r && this.lists[s][+r.dataset.i!]; if (o && !o.disabled) { this.picked[s] = new Set([o.value]); this.move(s); } });
      l.addEventListener('keydown', e => { const n = this.lists[s].length; if (!n) return; const to = ({ ArrowDown: this.at[s] + 1, ArrowUp: this.at[s] - 1, Home: 0, End: n - 1, PageDown: this.at[s] + 8, PageUp: this.at[s] - 8 } as Record<string, number>)[e.key];
        if (to !== undefined) { e.preventDefault(); this.at[s] = Math.max(0, Math.min(n - 1, to)); this.update(); this.rows[s].show(this.at[s]); } else if (e.key === ' ') { e.preventDefault(); this.toggle(s, this.at[s]); } else if (e.key === 'Enter') { e.preventDefault(); this.move(s); } else if (e.key === 'a' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); for (const o of this.lists[s]) if (!o.disabled) this.picked[s].add(o.value); this.update(); } });
    });
  }
  protected control() { return this.$<HTMLElement>('#c'); }
  private get opts(): Opt[] { return (this.options ?? []).map(o => (typeof o === 'string' ? { value: o, label: o } : { ...o, value: String(o.value), label: o.label ?? String(o.value) })); }
  private get chosen(): string[] { return Array.isArray(this.value) ? this.value.map(String) : []; }
  private toggle(s: number, i: number) { const o = this.lists[s][i]; if (!o || o.disabled) return; if (this.picked[s].has(o.value)) this.picked[s].delete(o.value); else this.picked[s].add(o.value); this.update(); }
  private move(from: number) { const p = this.picked[from]; if (!p.size) return; const c = this.chosen, next = from === 0 ? [...c, ...this.opts.filter(o => p.has(o.value) && !c.includes(o.value)).map(o => o.value)] : c.filter(v => !p.has(v)); this.picked[from] = new Set(); this.commit(next); }
  private row(s: number, i: number) { const o = this.lists[s][i], on = this.picked[s].has(o.value), k = h('span', { class: 'k' }); if (on) k.append(icon('check', 12)); return h('div', { class: `o${i === this.at[s] ? ' at' : ''}`, role: 'option', id: `o${s}-${i}`, 'data-i': i, 'aria-selected': String(on), 'aria-disabled': o.disabled ? 'true' : undefined }, k, h('span', {}, o.label), o.note ? h('small', {}, o.note) : null); }
  protected update() {
    const all = this.opts, c = new Set(this.chosen), titles = this.titles ?? [t('Available'), t('Chosen')];
    this.lists = [0, 1].map(s => { const q = this.q[s].trim().toLowerCase(); return all.filter(o => c.has(o.value) === (s === 1) && (!q || o.label.toLowerCase().includes(q))); });
    this.root.querySelectorAll<HTMLElement>('.side').forEach(sec => {
      const s = +sec.dataset.s!, list = this.lists[s], l = sec.querySelector<HTMLElement>('.l')!, use = list.filter(o => !o.disabled), n = use.filter(o => this.picked[s].has(o.value)).length, box = sec.querySelector<HTMLElement>('.all')!;
      for (const v of [...this.picked[s]]) if (!list.some(o => o.value === v)) this.picked[s].delete(v);
      this.at[s] = Math.min(this.at[s], Math.max(0, list.length - 1)); l.style.height = `${this.height}px`; l.setAttribute('aria-label', titles[s]); if (list.length) l.setAttribute('aria-activedescendant', `o${s}-${this.at[s]}`); else l.removeAttribute('aria-activedescendant');
      sec.querySelector('b')!.textContent = titles[s]; sec.querySelector('small')!.textContent = n ? t('{0} of ', n) + list.length : t('{0} items', list.length); sec.querySelector<HTMLElement>('.q')!.hidden = !this.searchable;
      box.className = `k all${n && n === use.length ? ' on' : ''}`; box.replaceChildren(n ? icon(n === use.length ? 'check' : 'minus', 12) : ''); box.setAttribute('aria-label', n && n === use.length ? t('Select none') : t('Select all')); box.setAttribute('aria-pressed', String(n > 0 && n === use.length));
      const none = sec.querySelector<HTMLElement>('.none')!; none.hidden = list.length > 0; none.textContent = this.q[s] ? t('No matches') : t('Nothing here yet'); l.hidden = !list.length; this.rows[s].set(list.length);
    });
    const [a, b] = [this.$<HTMLButtonElement>('#to1'), this.$<HTMLButtonElement>('#to0')]; a.disabled = this.disabled || !this.picked[0].size; b.disabled = this.disabled || !this.picked[1].size; a.setAttribute('aria-label', t('Move to {0}', titles[1])); b.setAttribute('aria-label', t('Move to {0}', titles[0])); this.sync();
  }
}
define('hk-time', HkTime); define('hk-transfer', HkTransfer);
