import { FIELD, FIELD_PROPS, Field, POP, define, float, h, icon, stop, t, th } from './base';

import { day, firstDay, iso, months, shift } from './dates';

/** Date as YYYY-MM-DD, or with `range` as "start/end". Type a date or pick one. */
export class HkDate extends Field {
  static opens = true;
  static props = { ...FIELD_PROPS, min: ['s'], max: ['s'], range: ['b'], locale: ['s'], weekStart: ['n'], presets: ['j'], clearable: ['b'], format: ['s', 'medium'] } as any;
  static css = FIELD + POP + `.pop{padding:14px}.cols{display:flex;gap:16px}.side{display:flex;flex-direction:column;gap:2px;padding-inline-end:14px;border-inline-end:1px solid var(--hk-line)}.side:empty{display:none}.side button{height:32px;padding:0 10px;text-align:start;border-radius:var(--hk-control-radius);white-space:nowrap}.side button:hover{background:color-mix(in srgb,var(--hk-text) 7%,transparent)}
.bar{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}.bar b{font-weight:650}.bar .mini{width:32px;height:32px;margin:0}table{border-collapse:collapse}th{height:30px;font-size:.88em;font-weight:500;color:var(--hk-muted)}td{padding:1px 0}td button{width:38px;height:36px;border-radius:var(--hk-control-radius)}td button:hover{background:color-mix(in srgb,var(--hk-text) 8%,transparent)}td.in{background:color-mix(in srgb,var(--hk-accent) 13%,transparent)}td.in button{border-radius:0}.out{color:var(--hk-muted)}.today{font-weight:700;box-shadow:inset 0 -2px var(--hk-accent)}td button[aria-pressed=true]{color:var(--hk-on-accent);background:var(--hk-accent);border-radius:var(--hk-control-radius)!important}td button:disabled{opacity:.35;cursor:default;background:none}
@media (max-width:480px){.cols{flex-direction:column}.side{flex-flow:row wrap;border:0}td button{width:min(38px,11.5vw)}}`;
  declare min: string; declare max: string; declare range: boolean; declare locale: string; /** 0 is Sunday. Defaults to the locale's own. */ declare weekStart: number | undefined;
  declare presets: { label: string; value: string }[] | undefined; declare clearable: boolean;
  /** How the date reads: numeric (18/12/2026), medium (18 Dec 2026), long (18 December 2026), full (with weekday) or iso (2026-12-18). */ declare format: 'numeric' | 'medium' | 'long' | 'full' | 'iso';
  /** Return true to block a day. */ declare isBlocked?: (iso: string) => boolean;
  private close?: () => void; private cursor = new Date(); private from: string | null = null; private over = '';
  protected build() {
    this.frame(`<div class="box" part="box"><input id="c" autocomplete="off"><button class="mini" id="x" type="button" tabindex="-1" aria-label="${th('Clear')}"></button><button class="mini" id="o" type="button" aria-label="${th('Open calendar')}" aria-haspopup="dialog" aria-expanded="false"></button></div><div class="pop" part="popup" role="dialog" aria-label="${th('Calendar')}"><div class="cols"><div class="side"></div><div id="cal"></div></div></div>`);
    this.$('#x').append(icon('close', 14)); this.$('#o').append(icon('calendar')); const i = this.control();
    i.addEventListener('input', stop); const take = () => { if (i.value !== i.defaultValue) this.commit(this.read(i.value) ?? i.value.trim()); }; i.addEventListener('change', take); i.addEventListener('blur', take); i.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); this.show(); } if (e.key === 'Enter') { const v = this.read(i.value); if (v !== null && v !== this.value) this.commit(v); } });
    this.$('#o').addEventListener('click', () => (this.close ? this.hide() : this.show())); this.$('#x').addEventListener('click', () => this.commit('')); const pop = this.$('.pop');
    pop.addEventListener('keydown', e => this.key(e)); pop.addEventListener('pointerover', e => { const d = (e.target as Element).closest<HTMLElement>('[data-d]')?.dataset.d; if (this.from && d && d !== this.over) { this.over = d; this.shade(); } });
    pop.addEventListener('click', e => { const d = (e.target as Element).closest<HTMLElement>('[data-d]')?.dataset.d; if (d) this.choose(d); });
  }
  protected unmounted() { this.hide(false); }
  protected control() { return this.$<HTMLInputElement>('#c'); }
  private get loc() { return this.locale || undefined; }
  private show1(s: string) { const d = day(s), f = this.format; if (!d || f === 'iso') return s; const o: Intl.DateTimeFormatOptions = f === 'numeric' ? { year: 'numeric', month: '2-digit', day: '2-digit' } : f === 'long' ? { year: 'numeric', month: 'long', day: 'numeric' } : f === 'full' ? { dateStyle: 'full' } : { year: 'numeric', month: 'short', day: 'numeric' }; return new Intl.DateTimeFormat(this.loc, o).format(d); }
  private one(t: string) { t = t.trim(); if (day(t)) return t; if (/^\d{4}-\d/.test(t)) return null; const n = Date.parse(t); return Number.isNaN(n) ? null : iso(new Date(n)); }
  /** Text to value; null when it is not a date. */
  private read(t: string): string | null { if (!t.trim()) return ''; if (t === this.control().defaultValue) return this.value; if (!this.range) return this.one(t); const p = t.split(/\s+(?:to|–)\s+|\//).map(x => this.one(x)); return p.length === 2 && p[0] && p[1] ? p.sort().join('/') : null; }
  private get ends(): string[] { return String(this.value ?? '').split('/').filter(Boolean); }
  private blocked(d: string) { return (!!this.min && d < this.min) || (!!this.max && d > this.max) || !!this.isBlocked?.(d); }
  protected check() { const e = this.ends; if (!e.length) return ''; if (e.some(x => !day(x)) || (this.range && e.length !== 2)) return this.range ? t('Enter a start and an end date') : t('Enter a valid date'); if (e.some(x => this.min && x < this.min)) return t('Choose {0} or later', this.show1(this.min)); if (e.some(x => this.max && x > this.max)) return t('Choose {0} or earlier', this.show1(this.max)); return e.some(x => this.blocked(x)) ? t('That day is not available') : ''; }
  show() { if (this.close || this.disabled) return; this.cursor = day(this.ends[0] ?? '') ?? (this.min && iso(new Date()) < this.min ? day(this.min)! : new Date()); this.from = null; this.draw(); this.close = float(this.$('.box'), this.$('.pop'), { onAway: () => this.hide(false) }); this.$('#o').setAttribute('aria-expanded', 'true'); this.focusDay(); }
  hide(back = true) { if (!this.close) return; this.close(); this.close = undefined; this.from = null; this.$('#o').setAttribute('aria-expanded', 'false'); if (back) this.control().focus(); }
  private focusDay() { this.$<HTMLElement>(`[data-d="${iso(this.cursor)}"]`)?.focus(); }
  private choose(d: string) { if (this.blocked(d)) return; if (!this.range) { this.commit(d); this.hide(); return; } if (!this.from) { this.from = d; this.over = d; this.cursor = day(d)!; this.draw(); this.focusDay(); return; } const v = [this.from, d].sort().join('/'); this.commit(v); this.hide(); }
  private go(d: Date, focus = true) { this.cursor = d; this.draw(); if (focus) this.focusDay(); }
  private key(e: KeyboardEvent) {
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); this.hide(); return; } if (!(e.target as HTMLElement).dataset.d) return; const c = this.cursor, rtl = getComputedStyle(this).direction === 'rtl' ? -1 : 1;
    const to = { ArrowLeft: () => shift(c, -rtl), ArrowRight: () => shift(c, rtl), ArrowUp: () => shift(c, -7), ArrowDown: () => shift(c, 7), PageUp: () => months(c, e.shiftKey ? -12 : -1), PageDown: () => months(c, e.shiftKey ? 12 : 1), Home: () => shift(c, -((c.getDay() - this.first + 7) % 7)), End: () => shift(c, 6 - ((c.getDay() - this.first + 7) % 7)) }[e.key];
    if (to) { e.preventDefault(); this.go(to()); if (this.from) { this.over = iso(this.cursor); this.shade(); } }
  }
  private get first() { return firstDay(this.loc, this.weekStart); }
  private draw() {
    const c = this.cursor, start = new Date(c.getFullYear(), c.getMonth(), 1), begin = shift(start, -((start.getDay() - this.first + 7) % 7)), today = iso(new Date()), long = new Intl.DateTimeFormat(this.loc, { dateStyle: 'full' }), wd = new Intl.DateTimeFormat(this.loc, { weekday: 'short' });
    const nav = (n: number, name: string, ic: string) => { const b = h('button', { class: 'mini', type: 'button', 'aria-label': name, onclick: () => this.go(months(this.cursor, n), false) }); b.append(icon(ic)); return b; };
    const body = h('tbody'); for (let w = 0; w < 6; w++) { const r = h('tr'); for (let k = 0; k < 7; k++) { const d = shift(begin, w * 7 + k), s = iso(d); r.append(h('td', {}, h('button', { type: 'button', 'data-d': s, 'aria-label': long.format(d), tabindex: s === iso(c) ? 0 : -1, disabled: this.blocked(s), class: `${d.getMonth() !== c.getMonth() ? 'out ' : ''}${s === today ? 'today' : ''}`, 'aria-current': s === today ? 'date' : undefined }, String(d.getDate())))); } body.append(r); }
    this.$('#cal').replaceChildren(h('div', { class: 'bar' }, nav(-1, t('Previous month'), 'left'), h('b', { 'aria-live': 'polite' }, new Intl.DateTimeFormat(this.loc, { month: 'long', year: 'numeric' }).format(c)), nav(1, t('Next month'), 'right')), h('table', {}, h('thead', {}, h('tr', {}, ...Array.from({ length: 7 }, (_, k) => h('th', { scope: 'col' }, wd.format(shift(begin, k)))))), body));
    this.$('.side').replaceChildren(...(this.presets ?? []).map(p => h('button', { type: 'button', onclick: () => { this.commit(p.value); this.hide(); } }, p.label))); this.shade();
  }
  private shade() { const [a, b] = this.from ? [this.from, this.over].sort() : this.ends; this.root.querySelectorAll<HTMLElement>('[data-d]').forEach(x => { const d = x.dataset.d!; x.setAttribute('aria-pressed', String(d === a || d === b)); x.parentElement!.classList.toggle('in', !!b && d >= a && d <= b); }); }
  protected update() { const i = this.control(), txt = this.ends.map(x => this.show1(x)).join(` ${t('to')} `); if (i.defaultValue !== txt || this.root.activeElement !== i) i.value = i.defaultValue = txt; i.placeholder = this.placeholder || (this.range ? t('Start to end') : t('YYYY-MM-DD')); this.$('#x').hidden = !(this.clearable && this.value); (this.$('#o') as HTMLButtonElement).disabled = this.disabled; this.sync(); }
}
define('hk-date', HkDate);
