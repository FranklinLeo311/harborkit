import { Hk, VirtualRows, animate, define, h, icon, t } from './base';
import { day, firstDay, iso, months, shift } from './dates';
import type { Tone } from './display';

const TONE = `.good{--t:var(--hk-good)}.warn{--t:var(--hk-warn)}.bad,.danger{--t:var(--hk-danger)}.info{--t:var(--hk-info)}.neutral{--t:var(--hk-muted)}`;
export interface CalendarEvent { date: string; title: string; tone?: Tone }
/** Month view with events on each day. Choose a day with the mouse or the arrow keys. */
export class HkCalendar extends Hk {
  static props = { value: ['s'], month: ['s'], events: ['j'], locale: ['s'], weekStart: ['n'], compact: ['b'], min: ['s'], max: ['s'] } as any;
  static css = TONE + `:host{display:block}.bar{display:flex;align-items:center;gap:8px;margin-bottom:12px}.bar b{flex:1;font-size:1.15em;font-weight:650}.bar button{display:grid;place-items:center;min-width:34px;height:34px;padding:0 10px;border:1px solid var(--hk-edge);border-radius:var(--hk-control-radius);font-weight:500;background:var(--hk-surface)}.bar button:hover{border-color:var(--hk-accent);color:var(--hk-accent)}:host(:dir(rtl)) .bar svg{transform:scaleX(-1)}
table{width:100%;border-collapse:collapse;table-layout:fixed}th{padding:4px 8px;font-size:.9em;font-weight:500;color:var(--hk-muted);text-align:end}td{padding:2px}
.d{display:flex;flex-direction:column;align-items:stretch;gap:3px;width:100%;height:100px;padding:6px 8px;text-align:start;border-top:2px solid var(--hk-line);overflow:hidden;transition:background-color var(--hk-duration)}.d:hover{background:color-mix(in srgb,var(--hk-text) 5%,transparent)}.num{align-self:flex-end;font-variant-numeric:tabular-nums}.out .num{color:var(--hk-muted)}.now{border-top-color:var(--hk-accent)}.now .num{color:var(--hk-accent);font-weight:700}
[aria-selected=true]>.d{background:color-mix(in srgb,var(--hk-accent) 10%,transparent);border-top-color:var(--hk-accent)}.d:disabled{opacity:.35;cursor:default}.ev{display:flex;align-items:center;gap:6px;font-size:.86em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ev::before{content:"";flex:none;width:6px;height:6px;border-radius:50%;background:var(--t,var(--hk-accent))}.more{font-size:.86em;color:var(--hk-muted)}
:host([compact]) .d{position:relative;height:38px;padding:0;align-items:center;justify-content:center;border:0;border-radius:var(--hk-control-radius)}:host([compact]) .num{align-self:center}:host([compact]) .ev,:host([compact]) .more{display:none}:host([compact]) .dot{position:absolute;bottom:4px;width:5px;height:5px;border-radius:50%;background:var(--hk-accent)}:host(:not([compact])) .dot{display:none}:host([compact]) .now{box-shadow:inset 0 0 0 1px var(--hk-accent)}
@media (max-width:640px){.d{height:64px;padding:4px}.ev{font-size:0;gap:0}.ev::before{width:7px;height:7px}}`;
  declare value: string; /** Month to show first, as YYYY-MM. */ declare month: string; declare events: CalendarEvent[] | undefined; declare locale: string; /** 0 is Sunday. */ declare weekStart: number | undefined; /** Small, with dots for events. */ declare compact: boolean; declare min: string; declare max: string;
  private cursor?: Date;
  protected build() {
    this.root.innerHTML = '<div class="bar"><b aria-live="polite"></b><button type="button" id="p"></button><button type="button" id="t"></button><button type="button" id="n"></button></div><table role="grid"><thead><tr></tr></thead><tbody></tbody></table>';
    this.$('#p').append(icon('left')); this.$('#n').append(icon('right'));
    this.$('#p').addEventListener('click', () => this.go(months(this.at, -1), false)); this.$('#n').addEventListener('click', () => this.go(months(this.at, 1), false)); this.$('#t').addEventListener('click', () => this.go(new Date()));
    this.$('tbody').addEventListener('click', e => { const d = (e.target as Element).closest<HTMLButtonElement>('[data-d]'); if (!d || d.disabled) return; this.cursor = day(d.dataset.d!)!; this.value = d.dataset.d!; this.emit('change', this.value); });
    this.$('tbody').addEventListener('keydown', e => { const c = this.at, f = this.first, r = this.matches(':dir(rtl)') ? -1 : 1, to = ({ ArrowLeft: () => shift(c, -r), ArrowRight: () => shift(c, r), ArrowUp: () => shift(c, -7), ArrowDown: () => shift(c, 7), PageUp: () => months(c, -1), PageDown: () => months(c, 1), Home: () => shift(c, -((c.getDay() - f + 7) % 7)), End: () => shift(c, 6 - ((c.getDay() - f + 7) % 7)) } as Record<string, () => Date>)[e.key]; if (to) { e.preventDefault(); this.go(to()); } });
  }
  private get first() { return firstDay(this.locale || undefined, this.weekStart); }
  private get at() { return (this.cursor ??= day(this.value) ?? (/^\d{4}-\d{2}$/.test(this.month) ? day(`${this.month}-01`) : null) ?? new Date()); }
  /** Show the month containing a date (YYYY-MM-DD or YYYY-MM). */
  goto(when: string) { const d = day(when.length === 7 ? `${when}-01` : when); if (d) this.go(d, false); }
  private go(d: Date, focus = true) { const before = iso(this.at).slice(0, 7); this.cursor = d; this.update(); if (iso(d).slice(0, 7) !== before) this.emit('navigate', iso(d).slice(0, 7)); if (focus) this.$<HTMLElement>(`[data-d="${iso(d)}"]`)?.focus(); }
  protected update() {
    const c = this.at, lang = this.locale || undefined, start = new Date(c.getFullYear(), c.getMonth(), 1), begin = shift(start, -((start.getDay() - this.first + 7) % 7)), today = iso(new Date()), long = new Intl.DateTimeFormat(lang, { dateStyle: 'full' }), wd = new Intl.DateTimeFormat(lang, { weekday: this.compact ? 'narrow' : 'short' });
    const by = new Map<string, CalendarEvent[]>(); for (const e of this.events ?? []) by.set(e.date, [...(by.get(e.date) ?? []), e]);
    this.$('b').textContent = new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(c); this.$('#t').textContent = t('Today'); this.$('#p').setAttribute('aria-label', t('Previous month')); this.$('#n').setAttribute('aria-label', t('Next month'));
    this.$('thead tr').replaceChildren(...Array.from({ length: 7 }, (_, k) => h('th', { scope: 'col', abbr: new Intl.DateTimeFormat(lang, { weekday: 'long' }).format(shift(begin, k)) }, wd.format(shift(begin, k)))));
    const rows: HTMLElement[] = [];
    for (let w = 0; w < 6; w++) { const tr = h('tr'); for (let k = 0; k < 7; k++) { const d = shift(begin, w * 7 + k), s = iso(d), ev = by.get(s) ?? [], off = (!!this.min && s < this.min) || (!!this.max && s > this.max);
      const b = h('button', { type: 'button', class: `d${d.getMonth() !== c.getMonth() ? ' out' : ''}${s === today ? ' now' : ''}`, 'data-d': s, tabindex: s === iso(c) ? 0 : -1, disabled: off, 'aria-current': s === today ? 'date' : undefined, 'aria-label': long.format(d) + (ev.length ? `, ${ev.map(e => e.title).join(', ')}` : '') }, h('span', { class: 'num', 'aria-hidden': 'true' }, String(d.getDate())));
      for (const e of ev.slice(0, 3)) b.append(h('span', { class: `ev ${e.tone ?? ''}`, 'aria-hidden': 'true' }, e.title)); if (ev.length > 3) b.append(h('span', { class: 'more', 'aria-hidden': 'true' }, t('{0} more', ev.length - 3))); if (ev.length) b.append(h('span', { class: 'dot', 'aria-hidden': 'true' }));
      tr.append(h('td', { role: 'gridcell', 'aria-selected': String(s === this.value) }, b)); } rows.push(tr); }
    const focus = this.root.activeElement?.hasAttribute('data-d'); this.$('tbody').replaceChildren(...rows); if (focus) this.$<HTMLElement>(`[data-d="${iso(c)}"]`)?.focus();
  }
}

/** Slides that swipe, scroll with arrows and dots, and can play by themselves. Every child is one slide. */
export class HkCarousel extends Hk {
  static props = { index: ['n', 0], autoplay: ['n', 0], arrows: ['b'], nodots: ['b'], loop: ['b'], label: ['s', 'Slides'] } as any;
  static css = `:host{display:block;position:relative}.track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth;scrollbar-width:none;border-radius:inherit;overscroll-behavior-x:contain}.track::-webkit-scrollbar{display:none}::slotted(*){flex:0 0 100%;min-width:0;scroll-snap-align:start;scroll-snap-stop:always}
.dots{position:absolute;inset-inline:0;bottom:12px;display:flex;justify-content:center;gap:6px}.dots button{width:22px;height:5px;border-radius:3px;background:color-mix(in srgb,#fff 55%,transparent);box-shadow:0 0 0 1px #0002;transition:width var(--hk-duration),background-color var(--hk-duration)}.dots [aria-current]{width:34px;background:#fff}
.arr{position:absolute;top:50%;translate:0 -50%;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;color:var(--hk-text);background:color-mix(in srgb,var(--hk-surface) 88%,transparent);box-shadow:var(--hk-sh-1)}.arr:disabled{opacity:0;pointer-events:none}#prev{inset-inline-start:12px}#next{inset-inline-end:12px}:host(:not([arrows])) .arr{display:none}:host(:dir(rtl)) .arr svg{transform:scaleX(-1)}@media (prefers-reduced-motion:reduce){.track{scroll-behavior:auto}}`;
  declare index: number; /** Milliseconds per slide; 0 stops it. Pauses on hover and focus, and for people who ask for less motion. */ declare autoplay: number; declare arrows: boolean; declare nodots: boolean; declare loop: boolean; declare label: string;
  private timer = 0; private paused = false; private moving = 0;
  protected build() {
    this.root.innerHTML = '<div class="track" part="track" aria-live="polite"><slot></slot></div><button class="arr" id="prev" type="button"></button><button class="arr" id="next" type="button"></button><div class="dots" part="dots"></div>';
    this.$('#prev').append(icon('left', 18)); this.$('#next').append(icon('right', 18)); this.$('#prev').addEventListener('click', () => this.step(-1)); this.$('#next').addEventListener('click', () => this.step(1));
    const tr = this.$('.track'); tr.addEventListener('scroll', () => { clearTimeout(this.moving); this.moving = window.setTimeout(() => { const i = Math.round(Math.abs(tr.scrollLeft) / (tr.clientWidth || 1)); if (i !== this.index) { this.p.index = i; this.emit('change', i); } this.marks(); }, 90); }, { passive: true });
    this.$('slot').addEventListener('slotchange', () => this.refresh()); this.$('.dots').addEventListener('click', e => { const b = (e.target as Element).closest<HTMLElement>('[data-i]'); if (b) this.show(+b.dataset.i!); });
    for (const [ev, v] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]] as const) this.addEventListener(ev, () => { this.paused = v; });
    this.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && (e.target as Element) === this) { e.preventDefault(); this.step(this.matches(':dir(rtl)') ? -d : d); } });
  }
  private get slides() { return this.$<HTMLSlotElement>('slot').assignedElements() as HTMLElement[]; }
  /** Go to a slide by number, counting from 0. */
  show(i: number) { const n = this.slides.length; if (!n) return; i = this.loop ? (i + n) % n : Math.max(0, Math.min(n - 1, i)); const tr = this.$('.track'); tr.scrollTo({ left: i * tr.clientWidth * (this.matches(':dir(rtl)') ? -1 : 1) }); if (i !== this.index) { this.p.index = i; this.emit('change', i); } this.marks(); }
  step(d: number) { this.show(this.index + d); }
  private marks() { const n = this.slides.length; this.slides.forEach((s, i) => { s.setAttribute('role', 'group'); s.setAttribute('aria-roledescription', 'slide'); s.setAttribute('aria-label', `${i + 1} / ${n}`); s.inert = i !== this.index; }); this.root.querySelectorAll('.dots button').forEach((b, i) => { if (i === this.index) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); (this.$('#prev') as HTMLButtonElement).disabled = !this.loop && this.index <= 0; (this.$('#next') as HTMLButtonElement).disabled = !this.loop && this.index >= n - 1; }
  protected unmounted() { clearInterval(this.timer); }
  protected update() {
    clearInterval(this.timer); if (this.isConnected && this.autoplay > 0) { let left = this.autoplay; this.timer = window.setInterval(() => { if (this.paused || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return; left -= 250; if (left <= 0) { left = this.autoplay; this.show(this.index + 1 >= this.slides.length ? 0 : this.index + 1); } }, 250); }
    this.setAttribute('role', 'region'); this.setAttribute('aria-roledescription', 'carousel'); this.setAttribute('aria-label', this.label); if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
    const n = this.slides.length, dots = this.$('.dots'); dots.hidden = this.nodots || n < 2; if (dots.childElementCount !== n) dots.replaceChildren(...Array.from({ length: n }, (_, i) => h('button', { type: 'button', 'data-i': i, 'aria-label': t('Slide {0}', i + 1) })));
    this.$('#prev').setAttribute('aria-label', t('Previous slide')); this.$('#next').setAttribute('aria-label', t('Next slide')); const tr = this.$('.track'), want = this.index * tr.clientWidth; if (Math.abs(Math.abs(tr.scrollLeft) - want) > 2) tr.scrollTo({ left: want * (this.matches(':dir(rtl)') ? -1 : 1), behavior: 'instant' as ScrollBehavior }); this.marks();
  }
}

/** Picture that opens full size, with zoom, rotate and drag. Images with the same `group` page through together. */
export class HkImage extends Hk {
  static opens = true;
  static props = { src: ['s'], alt: ['s'], width: ['s'], height: ['s'], fit: ['s', 'cover'], fallback: ['s'], group: ['s'], nopreview: ['b'] } as any;
  static css = `:host{display:inline-block;vertical-align:middle;border-radius:var(--hk-control-radius);overflow:hidden}.th{position:relative;display:block;width:100%;height:100%;border-radius:inherit}img{display:block;width:100%;height:100%}.ov{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:6px;color:#fff;font-weight:500;background:#0008;opacity:0;transition:opacity var(--hk-duration)}.th:hover .ov,.th:focus-visible .ov{opacity:1}.ph{display:grid;place-items:center;gap:6px;width:100%;height:100%;min-height:80px;padding:12px;color:var(--hk-muted);background:color-mix(in srgb,var(--hk-text) 6%,var(--hk-surface));text-align:center;font-size:.9em}
dialog{width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:none;overflow:hidden;color:#fff}dialog::backdrop{background:#000d}.stage{position:absolute;inset:0;display:grid;place-items:center;touch-action:none;cursor:grab}.stage img{width:auto;height:auto;max-width:92vw;max-height:84dvh;transition:transform var(--hk-duration);user-select:none;-webkit-user-drag:none}.drag img{transition:none}
.tools{position:absolute;bottom:22px;left:50%;translate:-50%;display:flex;gap:4px;padding:6px;border-radius:24px;background:#1c1c1ccc}.tools button,.x,.go{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;color:#fff}.tools button:hover,.x:hover,.go:hover{background:#fff3}.x{position:absolute;top:18px;inset-inline-end:18px;background:#1c1c1ccc}.go{position:absolute;top:50%;translate:0 -50%;background:#1c1c1ccc}#pv{inset-inline-start:18px}#nx{inset-inline-end:18px}.cnt{position:absolute;top:26px;left:50%;translate:-50%;font-variant-numeric:tabular-nums}:host(:dir(rtl)) .go svg{transform:scaleX(-1)}button:focus-visible{outline-color:#fff}`;
  declare src: string; declare alt: string; /** Pixels or any CSS length. */ declare width: string; declare height: string; declare fit: 'cover' | 'contain' | 'fill'; /** Shown when the picture fails to load. */ declare fallback: string; declare group: string; declare nopreview: boolean;
  private z = { s: 1, r: 0, x: 0, y: 0 }; private shownSrc = ''; private broken = false;
  protected build() {
    this.root.innerHTML = '<span id="th"></span><dialog aria-label="Image preview"><div class="stage"><img alt=""></div><span class="cnt" aria-live="polite"></span><button class="go" id="pv" type="button"></button><button class="go" id="nx" type="button"></button><button class="x" type="button"></button><div class="tools" role="toolbar"></div></dialog>';
    const d = this.$<HTMLDialogElement>('dialog'), stage = this.$('.stage'), tools: [string, string, () => void][] = [['zoom-out', 'Zoom out', () => this.zoom(1 / 1.25)], ['zoom-in', 'Zoom in', () => this.zoom(1.25)], ['rotate', 'Rotate left', () => this.turn(-90)], ['rotate-right', 'Rotate right', () => this.turn(90)], ['minus', 'Reset', () => this.reset()]];
    this.$('.tools').append(...tools.map(([ic, name, run]) => { const b = h('button', { type: 'button', 'aria-label': t(name), title: t(name), onclick: run }); b.append(icon(ic, 18)); return b; }));
    this.$('.x').append(icon('close', 18)); this.$('.x').setAttribute('aria-label', t('Close')); this.$('.x').addEventListener('click', () => d.close());
    this.$('#pv').append(icon('left', 20)); this.$('#nx').append(icon('right', 20)); this.$('#pv').setAttribute('aria-label', t('Previous image')); this.$('#nx').setAttribute('aria-label', t('Next image')); this.$('#pv').addEventListener('click', () => this.page(-1)); this.$('#nx').addEventListener('click', () => this.page(1));
    d.addEventListener('keydown', e => { const k = e.key, f = this.matches(':dir(rtl)') ? -1 : 1; if (k === '+' || k === '=') this.zoom(1.25); else if (k === '-') this.zoom(0.8); else if (k === 'r') this.turn(90); else if (k === '0') this.reset(); else if (k === 'ArrowRight') this.page(f); else if (k === 'ArrowLeft') this.page(-f); else return; e.preventDefault(); });
    stage.addEventListener('wheel', e => { e.preventDefault(); this.zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
    stage.addEventListener('pointerdown', e => { if (e.target === stage) { d.close(); return; } stage.setPointerCapture(e.pointerId); stage.classList.add('drag'); const x0 = e.clientX - this.z.x, y0 = e.clientY - this.z.y, move = (m: PointerEvent) => { this.z.x = m.clientX - x0; this.z.y = m.clientY - y0; this.paint(); }; stage.addEventListener('pointermove', move); stage.addEventListener('lostpointercapture', () => { stage.removeEventListener('pointermove', move); stage.classList.remove('drag'); }, { once: true }); });
  }
  private get set(): HkImage[] { return this.group ? [...document.querySelectorAll<HkImage>(`hk-image[group="${CSS.escape(this.group)}"]`)].filter(i => !i.nopreview) : [this]; }
  /** Open the full-size view. */
  preview(from: HkImage = this) { this.shownSrc = from.src; this.reset(); const d = this.$<HTMLDialogElement>('dialog'); if (!d.open) d.showModal(); if (this.motion) animate(this.$('.stage') ?? d, this.motion); this.$('.x').focus(); this.emit('preview', from.src); }
  private page(d: number) { const s = this.set, i = s.findIndex(x => x.src === this.shownSrc); if (s.length > 1) { this.shownSrc = s[(i + d + s.length) % s.length].src; this.reset(); } }
  private zoom(f: number) { this.z.s = Math.min(8, Math.max(0.2, this.z.s * f)); this.paint(); }
  private turn(d: number) { this.z.r += d; this.paint(); }
  private reset() { this.z = { s: 1, r: 0, x: 0, y: 0 }; this.paint(); }
  private paint() { const img = this.$<HTMLImageElement>('.stage img'), s = this.set, i = s.findIndex(x => x.src === this.shownSrc); if (img.getAttribute('src') !== this.shownSrc) { img.src = this.shownSrc; img.alt = s[i]?.alt ?? this.alt; } img.style.transform = `translate(${this.z.x}px,${this.z.y}px) scale(${this.z.s}) rotate(${this.z.r}deg)`; this.$('.cnt').textContent = s.length > 1 ? `${i + 1} / ${s.length}` : ''; this.$('#pv').hidden = this.$('#nx').hidden = s.length < 2; }
  protected update() {
    const len = (v: string) => (/^\d+(\.\d+)?$/.test(v) ? `${v}px` : v); this.style.width = this.width ? len(this.width) : ''; this.style.height = this.height ? len(this.height) : '';
    const img = h('img', { alt: this.alt, loading: 'lazy', decoding: 'async', style: `object-fit:${['cover', 'contain', 'fill'].includes(this.fit) ? this.fit : 'cover'}` }) as HTMLImageElement, wrap = this.$('#th');
    const fail = () => { if (this.fallback && img.src !== new URL(this.fallback, location.href).href) { img.src = this.fallback; return; } this.broken = true; const ph = h('div', { class: 'ph', role: 'img', 'aria-label': this.alt || t('Image') }, this.alt); ph.prepend(icon('image', 22)); wrap.replaceChildren(ph); };
    img.addEventListener('error', fail); this.broken = false; img.src = this.src;
    if (this.nopreview) { wrap.replaceChildren(img); return; }
    const ov = h('span', { class: 'ov', 'aria-hidden': 'true' }, t('Preview')); ov.prepend(icon('eye')); const b = h('button', { type: 'button', class: 'th', 'aria-label': t('Preview {0}', this.alt || t('Image')), onclick: () => { if (!this.broken) this.preview(); } }, img, ov); wrap.replaceChildren(b);
  }
}

export interface DescriptionItem { label: string; value: string | number; span?: number }
/** Read-only details as label and value pairs, in columns that fold to one on narrow screens. */
export class HkDescriptions extends Hk {
  static props = { items: ['j'], columns: ['n', 3], bordered: ['b'], heading: ['s'] } as any;
  static css = `:host{display:block;container-type:inline-size}.h{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}.h b{font-size:1.1em;font-weight:650}.h:has(b:empty){display:none}dl{display:grid;margin:0;gap:12px 24px}dt{color:var(--hk-muted)}dd{margin:0;overflow-wrap:anywhere}.it{display:flex;gap:8px;min-width:0}.it dt::after{content:":"}
:host([bordered]) dl{gap:0;border:1px solid var(--hk-line);border-radius:var(--hk-radius);overflow:hidden}:host([bordered]) dt,:host([bordered]) dd{padding:12px 16px;border-bottom:1px solid var(--hk-line);border-inline-end:1px solid var(--hk-line)}:host([bordered]) dt{background:color-mix(in srgb,var(--hk-text) 3.5%,var(--hk-surface));font-weight:500;color:var(--hk-text)}:host([bordered]) dt::after{content:none}:host([bordered]) .it{display:contents}
@container (max-width:560px){dl{grid-template-columns:1fr!important}:host([bordered]) dl{grid-template-columns:minmax(100px,auto) 1fr!important}.it,dd{grid-column:auto!important}}`;
  declare items: DescriptionItem[] | undefined; declare columns: number; declare bordered: boolean; declare heading: string;
  protected build() { this.root.innerHTML = '<div class="h"><b></b><slot name="actions"></slot></div><dl></dl>'; }
  protected update() {
    const n = Math.max(1, this.columns), dl = this.$('dl'); this.$('b').textContent = this.heading;
    dl.style.gridTemplateColumns = this.bordered ? `repeat(${n}, minmax(min-content, max-content) 1fr)` : `repeat(${n}, minmax(0, 1fr))`;
    dl.replaceChildren(...(this.items ?? []).map(i => { const s = Math.min(n, Math.max(1, i.span ?? 1)), dd = h('dd', {}, String(i.value ?? '')); if (this.bordered && s > 1) dd.style.gridColumn = `span ${s * 2 - 1}`; const it = h('div', { class: 'it' }, h('dt', {}, i.label), dd); if (!this.bordered && s > 1) it.style.gridColumn = `span ${s}`; return it; }));
  }
}

export interface ListItem { title: string; text?: string; avatar?: string; extra?: string; href?: string }
/** Rows of content. With `height` set, only rows in view are drawn, so long lists stay fast; `end` fires near the bottom for loading more. */
export class HkList extends Hk {
  static props = { items: ['j'], height: ['n'], itemHeight: ['n', 64], bordered: ['b'], heading: ['s'], loading: ['b'], empty: ['s'], selectable: ['b'] } as any;
  static css = `:host{display:block}.h{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 0 10px;font-weight:650;font-size:1.05em}.h:has(b:empty){display:none}:host([bordered]) .box{border:1px solid var(--hk-line);border-radius:var(--hk-radius)}:host([bordered]) .h{padding:14px 16px 0}.box{overflow:auto;scrollbar-width:var(--hk-scroll,thin)}
.it{display:flex;align-items:center;gap:14px;width:100%;padding:10px 4px;text-align:start;color:inherit;text-decoration:none;border-bottom:1px solid var(--hk-line);box-sizing:border-box}:host([bordered]) .it{padding-inline:16px}.it:last-child{border-bottom:0}button.it:hover,a.it:hover{background:color-mix(in srgb,var(--hk-text) 4%,transparent)}.av{display:grid;place-items:center;flex:none;width:38px;height:38px;border-radius:50%;font-weight:650;font-size:.9em;background:color-mix(in srgb,var(--hk-accent) 15%,var(--hk-surface))}.m{flex:1;min-width:0}.m b{display:block;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.m span{display:block;color:var(--hk-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ex{flex:none;color:var(--hk-muted)}.msg{padding:28px;text-align:center;color:var(--hk-muted)}`;
  declare items: any[] | undefined; /** Pixels. Turns on drawing only the rows in view. */ declare height: number | undefined; declare itemHeight: number; declare bordered: boolean; declare heading: string; declare loading: boolean; declare empty: string; /** Rows become buttons that fire `select`. */ declare selectable: boolean;
  /** Draw a row yourself. Return an element or text. */ declare renderItem?: (item: any, index: number) => Node | string;
  private rows?: VirtualRows; private ended = -1;
  protected build() { this.root.innerHTML = '<div class="h"><b></b><slot name="actions"></slot></div><div class="box" part="box"></div><div class="msg" role="status"></div>'; const box = this.$('.box'); box.addEventListener('click', e => { const r = (e.target as Element).closest<HTMLElement>('[data-i]'); if (r && this.selectable) this.emit('select', { item: this.items![+r.dataset.i!], index: +r.dataset.i! }); }); box.addEventListener('scroll', () => { const n = this.items?.length ?? 0; if (this.height && n !== this.ended && box.scrollTop + box.clientHeight >= box.scrollHeight - this.itemHeight * 2) { this.ended = n; this.emit('end', n); } }, { passive: true }); }
  private row(i: number) { const it = this.items![i]; let body: Node | string; if (this.renderItem) body = this.renderItem(it, i); else { const x = typeof it === 'string' ? { title: it } : (it as ListItem), f = document.createDocumentFragment(); if (x.avatar) f.append(h('span', { class: 'av', 'aria-hidden': 'true' }, x.avatar.split(/\s+/).map(w => [...w][0]).slice(0, 2).join('').toUpperCase())); f.append(h('span', { class: 'm' }, h('b', {}, x.title), x.text ? h('span', {}, x.text) : null)); if (x.extra) f.append(h('span', { class: 'ex' }, x.extra)); body = f; }
    const href = !this.selectable && typeof it === 'object' && it?.href && !/^\s*(javascript|data|vbscript):/i.test(it.href) ? it.href : '';
    const r = h(this.selectable ? 'button' : href ? 'a' : 'div', { class: 'it', role: this.selectable || href ? undefined : 'listitem', type: this.selectable ? 'button' : undefined, href: href || undefined, 'data-i': i }); r.append(body); return h('div', { role: this.selectable || href ? 'listitem' : 'none', style: 'display:contents' }, r); }
  protected update() {
    const n = this.items?.length ?? 0, box = this.$('.box'); this.$('b').textContent = this.heading; box.setAttribute('role', 'list'); box.setAttribute('aria-label', this.heading || t('List'));
    const msg = this.$('.msg'); msg.textContent = this.loading ? t('Loading') : n ? '' : this.empty || t('Nothing here yet'); msg.hidden = !this.loading && !!n;
    if (this.height) { box.style.height = `${this.height}px`; if (!this.rows) { box.replaceChildren(); this.rows = new VirtualRows(box, this.itemHeight, i => { const r = this.row(i), it = r.firstElementChild as HTMLElement; it.style.height = '100%'; return h('div', { role: 'none' }, r); }); } this.rows.rowH = this.itemHeight; this.rows.set(n); if (n < this.ended) this.ended = -1; }
    else { this.rows = undefined; box.style.height = ''; box.replaceChildren(...Array.from({ length: n }, (_, i) => this.row(i))); }
  }
}

/** Full-page outcome: success, error, not found and so on, with room for actions. */
export class HkResult extends Hk {
  static props = { tone: ['s', 'info'], heading: ['s'], code: ['s'] } as any;
  static css = `:host{display:flex;flex-direction:column;align-items:center;gap:10px;padding:40px 24px;text-align:center;--t:var(--hk-info)}.i{display:grid;place-items:center;width:76px;height:76px;margin-bottom:6px;border-radius:50%;color:var(--t);background:color-mix(in srgb,var(--t) 13%,var(--hk-surface))}.code{font-size:4.2em;font-weight:750;line-height:1;letter-spacing:-.03em;color:var(--t)}b{font-size:1.45em;font-weight:650}.s{max-width:520px;color:var(--hk-muted)}::slotted([slot=actions]){margin-top:10px}.a{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}`;
  declare tone: Tone; declare heading: string; /** A big number such as 404 in place of the icon. */ declare code: string;
  protected build() { this.root.innerHTML = '<div class="i" aria-hidden="true"></div><div class="code" aria-hidden="true"></div><b role="heading" aria-level="2"></b><div class="s"><slot></slot></div><div class="a"><slot name="actions"></slot></div><slot name="extra"></slot>'; }
  protected update() { const tn = this.tone, i = this.$('.i'), c = this.$('.code'); this.style.setProperty('--t', `var(--hk-${({ good: 'good', warn: 'warn', bad: 'danger', danger: 'danger', neutral: 'muted' } as Record<string, string>)[tn] ?? 'info'})`); i.hidden = !!this.code; i.replaceChildren(icon(({ good: 'good', warn: 'warn', bad: 'bad', danger: 'bad' } as Record<string, string>)[tn] ?? 'info', 38)); c.hidden = !this.code; c.textContent = this.code; this.$('b').textContent = this.heading; }
}
for (const [n, c] of Object.entries({ calendar: HkCalendar, carousel: HkCarousel, image: HkImage, descriptions: HkDescriptions, list: HkList, result: HkResult })) define(`hk-${n}`, c);
