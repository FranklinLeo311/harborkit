import { Hk, POP, animate, define, float, h, icon, t } from './base';
import './display';

/** A small 16px outline drawing for shapes the built-in set does not have. */
const glyph = (d: string, size = 16) => { const s = icon('', size); s.innerHTML = `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`; return s; };
const PIN = 'M5.8 2.5h4.4M7 2.5v3.6L4.8 8.6h6.4L9 6.1V2.5M8 8.6v4.9';
const safe = (u: string) => (/^\s*(javascript|data|vbscript):/i.test(u) ? '#' : u);
const SR = '.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}';
const HOVER = 'color-mix(in srgb,var(--hk-text) 7%,transparent)';

/** Milliseconds from an ISO date, or from a number of seconds or milliseconds since 1970. */
const toMs = (v: string | number | undefined) => (v === undefined || v === '' ? NaN : typeof v === 'number' || /^\d+$/.test(String(v)) ? (+v < 1e11 ? +v * 1000 : +v) : Date.parse(String(v)));
/** "Just now", "5m ago", "3h ago", "2d ago", then the date. */
function ago(v: string | number | undefined, now = Date.now()): string {
  const ms = toMs(v); if (!Number.isFinite(ms)) return '';
  const s = Math.round((now - ms) / 1000); if (s < 45) return t('Just now');
  const m = Math.round(s / 60); if (m < 60) return t('{0}m ago', m);
  const hr = Math.round(m / 60); if (hr < 24) return t('{0}h ago', hr);
  const d = Math.round(hr / 24); if (d < 7) return t('{0}d ago', d);
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: new Date(ms).getFullYear() === new Date(now).getFullYear() ? undefined : 'numeric' });
}

// ---- Notification centre ------------------------------------------------------------
/** One notification. */
export interface NotificationItem {
  id: string | number; title: string; text?: string;
  /** When it happened: an ISO date, or seconds or milliseconds since 1970. */ time?: string | number;
  /** A group such as "Billing" or "Comments"; the panel can filter by it. */ type?: string;
  tone?: 'info' | 'good' | 'warn' | 'bad'; read?: boolean; pinned?: boolean;
  /** Makes the title a link. */ href?: string;
}
const TONES: Record<string, string> = { info: 'info', good: 'good', warn: 'warn', bad: 'bad' };
const LONG = 140;
/** A bell button with a count of unread notifications. It opens a panel (or a side drawer) with Unread, All and Pinned tabs, filters by type, and actions per notification. */
export class HkNotifications extends Hk {
  static opens = true;
  static props = { items: ['j'], open: ['b'], mode: ['s', 'popover'], tab: ['s', 'all'], filters: ['b'], label: ['s', 'Notifications'], max: ['n', 99] } as any;
  static css = POP + SR + `:host{display:inline-flex;vertical-align:middle}
.bell{position:relative;display:grid;place-items:center;width:38px;height:38px;border-radius:var(--hk-control-radius);color:var(--hk-text);transition:background-color var(--hk-duration)}.bell:hover,.bell[aria-expanded=true]{background:${HOVER}}.bell svg{width:20px;height:20px}
.count{position:absolute;top:1px;inset-inline-start:calc(50% + 2px);min-width:18px;height:18px;padding:0 5px;border-radius:9px;font-size:.72rem;font-weight:700;line-height:18px;text-align:center;color:var(--hk-surface);background:var(--hk-danger);box-shadow:0 0 0 2px var(--hk-surface)}
.pop{width:min(400px,calc(100vw - 16px));padding:0}.pop:popover-open{display:flex;flex-direction:column}
.dr{position:fixed;inset:0 0 0 auto;width:min(420px,calc(100vw - 40px));max-width:none;height:100dvh;max-height:none;margin:0;padding:0;color:var(--hk-text);background:var(--hk-surface);border:0;border-inline-start:1px solid var(--hk-line);box-shadow:var(--hk-sh-2)}.dr[open]{display:flex;flex-direction:column;animation:slide calc(var(--hk-duration) * 2) cubic-bezier(.2,.8,.2,1)}:host(:dir(rtl)) .dr{inset:0 auto 0 0}@keyframes slide{from{transform:translateX(calc(40px * var(--d,1)));opacity:0}}:host(:dir(rtl)){--d:-1}.dr::backdrop{background:#0d1714;opacity:.4}
.nc{display:flex;flex-direction:column;flex:1;min-height:0}
.hd{display:flex;align-items:center;gap:4px;padding:12px 12px 8px 16px}h2{flex:1;margin:0;font-size:1.05em;font-weight:650;line-height:1.3}
.tl{height:28px;padding:0 8px;border-radius:var(--hk-control-radius);font-size:.86em;font-weight:600;color:var(--hk-accent);white-space:nowrap}.tl.mut{color:var(--hk-muted)}.tl:hover:not(:disabled){background:${HOVER}}.tl:disabled{opacity:.5;cursor:default}
.x{display:grid;place-items:center;width:32px;height:32px;border-radius:var(--hk-control-radius);color:var(--hk-muted)}.x:hover{color:var(--hk-text);background:${HOVER}}.pop .x{display:none}
.tabs{display:flex;gap:2px;padding:0 10px;border-bottom:1px solid var(--hk-line)}.tab{position:relative;display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 8px;font-weight:500;color:var(--hk-muted)}.tab:hover{color:var(--hk-text)}.tab:focus-visible{outline-offset:-2px}
.tab[aria-selected=true]{color:var(--hk-accent);font-weight:600}.tab[aria-selected=true]::after{content:"";position:absolute;inset-inline:6px;bottom:-1px;height:2.5px;border-radius:2px;background:var(--hk-accent)}
.tn{min-width:20px;padding:0 6px;border-radius:9px;font-size:.78em;font-weight:650;line-height:18px;color:var(--hk-text);background:color-mix(in srgb,var(--hk-text) 9%,transparent)}.tn:empty{display:none}
.chips{display:flex;flex-wrap:wrap;gap:6px;padding:10px 16px 2px}.chip{height:26px;padding:0 10px;border:1px solid var(--hk-line);border-radius:13px;font-size:.84em;font-weight:500;color:var(--hk-text);background:var(--hk-surface)}.chip:hover{border-color:var(--hk-edge)}
.chip[aria-pressed=true]{color:var(--hk-accent);font-weight:600;border-color:color-mix(in srgb,var(--hk-accent) 45%,var(--hk-surface));background:color-mix(in srgb,var(--hk-accent) 10%,var(--hk-surface))}
.sc{flex:1 1 auto;min-height:0;overflow:auto;scrollbar-width:var(--hk-scroll,thin)}.pop .sc{max-height:420px}
ul{list-style:none;margin:0;padding:4px 0}.row{position:relative;display:flex;gap:12px;padding:12px 16px 12px 24px;transition:background-color var(--hk-duration)}.row+.row{border-top:1px solid var(--hk-line)}.row:hover,.row:focus-within{background:color-mix(in srgb,var(--hk-text) 3%,transparent)}
.row.un::before{content:"";position:absolute;inset-inline-start:9px;top:24px;width:7px;height:7px;border-radius:50%;background:var(--hk-accent)}
.ic{display:grid;place-items:center;flex:none;width:32px;height:32px;border-radius:50%;color:var(--c);background:color-mix(in srgb,var(--c) 13%,var(--hk-surface))}.info{--c:var(--hk-info)}.good{--c:var(--hk-good)}.warn{--c:var(--hk-warn)}.bad{--c:var(--hk-danger)}
.mn{flex:1;min-width:0}.top{display:flex;align-items:baseline;gap:8px}.ti{flex:1;min-width:0;font-weight:500;line-height:1.35;color:var(--hk-text);text-align:start;text-decoration:none;overflow-wrap:anywhere}.ti:hover{text-decoration:underline}.un .ti{font-weight:650}
time{flex:none;font-size:.8em;color:var(--hk-muted);white-space:nowrap}.tx{margin:3px 0 0;font-size:.92em;color:var(--hk-muted);overflow-wrap:anywhere;white-space:pre-line}.tx.cl{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ft{display:flex;align-items:center;gap:8px;margin-top:4px;font-size:.8em;color:var(--hk-muted)}.ft:empty{display:none}.more{font-weight:600;color:var(--hk-accent)}.more:hover{text-decoration:underline}.pm{display:inline-flex;align-items:center;gap:3px;color:var(--hk-accent);font-weight:600}
.acts{position:absolute;top:8px;inset-inline-end:10px;display:flex;gap:2px;padding:2px;border:1px solid var(--hk-line);border-radius:var(--hk-control-radius);background:var(--hk-surface);box-shadow:var(--hk-sh-1);opacity:0;pointer-events:none;transition:opacity var(--hk-duration)}.row:hover .acts,.row:focus-within .acts{opacity:1;pointer-events:auto}
@media (hover:none){.acts{position:static;align-self:flex-start;opacity:1;pointer-events:auto;box-shadow:none;border:0}}
.ab{display:grid;place-items:center;width:28px;height:28px;border-radius:calc(var(--hk-control-radius) - 2px);color:var(--hk-muted)}.ab:hover{color:var(--hk-text);background:${HOVER}}.ab[aria-pressed=true]{color:var(--hk-accent)}.ab.rm:hover{color:var(--hk-danger)}.ab:focus-visible{outline-offset:-2px}
.empty{display:flex;flex-direction:column;align-items:center;gap:4px;padding:36px 24px 40px;text-align:center;color:var(--hk-muted)}.empty b{margin-top:8px;color:var(--hk-text);font-weight:600}.eb{display:grid;place-items:center;width:48px;height:48px;border-radius:50%;color:var(--hk-accent);background:color-mix(in srgb,var(--hk-accent) 10%,var(--hk-surface))}.eb svg{width:22px;height:22px}
@media (prefers-reduced-motion:reduce){.dr[open]{animation:none}}`;
  /** The notifications: `{ id, title, text, time, type, tone, read, pinned, href }`. `tone` is info, good, warn or bad. */ declare items: NotificationItem[] | undefined;
  /** The panel is showing. */ declare open: boolean;
  /** `popover` (a panel under the bell) or `drawer` (a panel along the side of the window). */ declare mode: 'popover' | 'drawer';
  /** The tab in view: unread, all or pinned. */ declare tab: 'unread' | 'all' | 'pinned';
  /** Show a chip per `type` to filter the list. */ declare filters: boolean;
  /** Name of the bell and the panel heading. */ declare label: string;
  /** Counts above this show as "99+". */ declare max: number;
  private type = ''; private wide = new Set<string>(); private off?: () => void; private shown = false; private clock = 0; private box!: HTMLElement; private next = '';
  protected build() {
    this.root.innerHTML = `<button class="bell" type="button" part="button" aria-haspopup="dialog" aria-expanded="false"></button><div class="sr" role="status" aria-live="polite"></div><div class="pop" id="panel" part="panel" role="dialog" aria-labelledby="hd"></div><dialog class="dr" id="drawer" part="drawer" aria-labelledby="hd"></dialog>`;
    this.$('.bell').append(icon('bell', 20), h('span', { class: 'count', part: 'badge', hidden: true, 'aria-hidden': 'true' }));
    this.$('.bell').addEventListener('click', () => { this.open = !this.open; });
    this.box = h('div', { class: 'nc' },
      h('div', { class: 'hd' }, h('h2', { id: 'hd' }), h('button', { type: 'button', class: 'tl', 'data-a': 'readall' }), h('button', { type: 'button', class: 'tl mut', 'data-a': 'clear' }), h('button', { type: 'button', class: 'x', 'data-a': 'close' }, icon('close'))),
      h('div', { class: 'tabs', role: 'tablist' }), h('div', { class: 'chips', role: 'group' }),
      h('div', { class: 'sc', id: 'view', role: 'tabpanel', tabindex: '-1' }, h('ul', { class: 'list' }), h('div', { class: 'empty' })));
    this.$('.pop').append(this.box);
    const dlg = this.$<HTMLDialogElement>('dialog');
    dlg.addEventListener('close', () => { if (this.open) this.open = false; });
    dlg.addEventListener('click', e => { if (e.target === dlg) this.open = false; });
    this.root.addEventListener('click', e => this.act(e));
    this.root.addEventListener('keydown', e => this.key(e as KeyboardEvent));
    this.$('.pop').addEventListener('focusout', e => { const r = (e as FocusEvent).relatedTarget as Node | null; if (r && !this.$('.pop').contains(r) && r !== this.$('.bell') && !r.contains(this)) this.open = false; });
  }
  private get list() { return this.items ?? []; }
  private get unread() { return this.list.filter(i => !i.read).length; }
  private inView(i: NotificationItem, tab = this.tab) { return (tab === 'unread' ? !i.read : tab === 'pinned' ? !!i.pinned : true) && (!this.type || i.type === this.type); }
  private find(id: string) { return this.list.find(i => String(i.id) === id); }
  /** Store items the person changed and tell the page. */
  private commit(next: NotificationItem[]) { this.items = next; this.emit('change', next); }
  private patch(id: string, p: Partial<NotificationItem>) { this.commit(this.list.map(i => (String(i.id) === id ? { ...i, ...p } : i))); }
  private act(e: Event) {
    const el = (e.target as Element).closest<HTMLElement>('[data-a],[data-tab],[data-type]'); if (!el) return;
    const row = el.closest<HTMLElement>('[data-id]'), id = row?.dataset.id ?? '', a = el.dataset.a;
    if (el.dataset.tab) { this.tab = el.dataset.tab as any; return; }
    if (el.dataset.type !== undefined) { this.type = el.dataset.type; this.refresh(); return; }
    if (a === 'close') { this.open = false; this.$('.bell').focus(); }
    else if (a === 'readall') { this.markAllRead(); this.emit('change', this.list); }
    else if (a === 'clear') { const tab = this.tab; this.commit(this.list.filter(i => !this.inView(i) || (i.pinned && tab !== 'pinned'))); }
    else if (a === 'read') { const i = this.find(id); if (i) this.patch(id, { read: !i.read }); }
    else if (a === 'pin') { const i = this.find(id); if (i) this.patch(id, { pinned: !i.pinned }); }
    else if (a === 'remove') { this.wide.delete(id); this.commit(this.list.filter(i => String(i.id) !== id)); }
    else if (a === 'more') { if (this.wide.has(id)) this.wide.delete(id); else this.wide.add(id); this.refresh(); }
    else if (a === 'open') { const i = this.find(id); if (!i) return; this.emit('itemclick', i); if (!i.read) this.patch(id, { read: true }); }
  }
  private key(e: KeyboardEvent) {
    const el = this.root.activeElement as HTMLElement | null, k = e.key; if (!el) return;
    if (el.getAttribute('role') === 'tab') {
      const tabs = [...this.root.querySelectorAll<HTMLElement>('[role=tab]')], i = tabs.indexOf(el), rtl = getComputedStyle(this).direction === 'rtl';
      const to = k === 'Home' ? 0 : k === 'End' ? tabs.length - 1 : k === (rtl ? 'ArrowLeft' : 'ArrowRight') ? (i + 1) % tabs.length : k === (rtl ? 'ArrowRight' : 'ArrowLeft') ? (i - 1 + tabs.length) % tabs.length : -1;
      if (to >= 0) { e.preventDefault(); this.tab = tabs[to].dataset.tab as any; this.next = `[data-tab="${tabs[to].dataset.tab}"]`; }
      return;
    }
    if (el.classList.contains('ti') && (k === 'ArrowDown' || k === 'ArrowUp')) {
      const all = [...this.root.querySelectorAll<HTMLElement>('.ti')], i = all.indexOf(el), to = all[i + (k === 'ArrowDown' ? 1 : -1)];
      e.preventDefault(); to?.focus();
    }
  }
  /** Add a notification at the top. The count on the bell pulses and screen readers hear the title. */
  add(item: Partial<NotificationItem> & { title: string }) {
    const n: NotificationItem = { ...item, id: item.id ?? `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, time: item.time ?? new Date().toISOString() };
    this.items = [n, ...this.list.filter(i => String(i.id) !== String(n.id))];
    const live = this.$('.sr'); live.textContent = '';
    requestAnimationFrame(() => { live.textContent = t('New notification: {0}', n.title); const c = this.$('.count'); if (!c.hidden) animate(c, 'pulse', { duration: 600 }); });
  }
  /** Mark every notification as read. */
  markAllRead() { if (this.unread) this.items = this.list.map(i => (i.read ? i : { ...i, read: true })); }
  /** Open the panel. */ show() { this.open = true; }
  /** Close the panel. */ hide() { this.open = false; }
  protected unmounted() { this.close(); }
  /** Escape anywhere closes the popover, also when a click left focus outside it (Safari does not focus clicked buttons). */
  private esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && this.open && this.mode !== 'drawer') { e.preventDefault(); e.stopPropagation(); this.open = false; this.$('.bell').focus(); } };
  private close() {
    clearInterval(this.clock); this.off?.(); this.off = undefined; document.removeEventListener('keydown', this.esc, true);
    const d = this.$<HTMLDialogElement>('dialog'); if (d?.open) d.close();
    if (this.shown) { this.shown = false; this.emit('close'); }
  }
  protected update() {
    const n = this.unread, c = this.$('.count'), b = this.$('.bell'), drawer = this.mode === 'drawer';
    c.hidden = !n; c.textContent = n > this.max ? `${this.max}+` : String(n);
    b.setAttribute('aria-label', n ? t('{0}, {1} unread', this.label, n) : this.label); b.setAttribute('aria-expanded', String(this.open)); b.setAttribute('aria-controls', drawer ? 'drawer' : 'panel');
    this.$('h2').textContent = this.label; this.$('.x').setAttribute('aria-label', t('Close'));
    this.draw();
    if (this.open && !this.shown) {
      this.shown = true;
      const dlg = this.$<HTMLDialogElement>('dialog');
      if (drawer) { dlg.append(this.box); dlg.showModal(); } else { this.$('.pop').append(this.box); this.off = float(b, this.$('.pop'), { side: 'bottom', align: 'end', onAway: () => { this.open = false; } }); document.addEventListener('keydown', this.esc, true); }
      this.root.querySelector<HTMLElement>('[role=tab][aria-selected=true]')?.focus();
      this.clock = window.setInterval(() => this.times(), 30_000);
      this.emit('open');
    } else if (!this.open && this.shown) this.close();
  }
  private times() { for (const el of this.root.querySelectorAll<HTMLElement>('time[data-t]')) el.textContent = ago(el.dataset.t); }
  private draw() {
    // Keep focus on the same control of the same row across a redraw.
    const a = this.root.activeElement as HTMLElement | null, keep = a && this.box.contains(a) ? { id: a.closest<HTMLElement>('[data-id]')?.dataset.id, a: a.dataset.a, tab: a.dataset.tab, type: a.dataset.type } : null;
    const all = this.list, tabs: [string, string, number][] = [['unread', t('Unread'), this.unread], ['all', t('All'), 0], ['pinned', t('Pinned'), all.filter(i => i.pinned).length]];
    const tabEl = this.$('.tabs'); tabEl.setAttribute('aria-label', t('Show'));
    tabEl.replaceChildren(...tabs.map(([k, label, count]) => h('button', { type: 'button', role: 'tab', class: 'tab', id: `tab-${k}`, 'data-tab': k, 'aria-selected': String(this.tab === k), 'aria-controls': 'view', tabindex: this.tab === k ? '0' : '-1' }, label, h('span', { class: 'tn' }, count ? String(count) : ''))));
    const types = [...new Set(all.map(i => i.type).filter(Boolean))] as string[];
    if (this.type && !types.includes(this.type)) this.type = '';
    const chips = this.$('.chips'); chips.hidden = !this.filters || types.length < 2; chips.setAttribute('aria-label', t('Filter by type'));
    chips.replaceChildren(...(chips.hidden ? [] : ['', ...types].map(ty => h('button', { type: 'button', class: 'chip', 'data-type': ty, 'aria-pressed': String(this.type === ty) }, ty || t('All types')))));
    const view = all.filter(i => this.inView(i)).sort((x, y) => (this.tab !== 'pinned' && !!y.pinned !== !!x.pinned ? (y.pinned ? 1 : -1) : (toMs(y.time) || 0) - (toMs(x.time) || 0)));
    this.$('#view').setAttribute('aria-labelledby', `tab-${this.tab}`);
    this.$('.list').replaceChildren(...view.map(i => this.row(i)));
    const ra = this.$<HTMLButtonElement>('[data-a=readall]'), cl = this.$<HTMLButtonElement>('[data-a=clear]');
    ra.textContent = t('Mark all read'); ra.disabled = !this.unread; cl.textContent = t('Clear all'); cl.disabled = !view.some(i => !i.pinned || this.tab === 'pinned');
    const empty = this.$('.empty'); empty.hidden = view.length > 0;
    if (!view.length) {
      const [head, text] = this.type ? [t('Nothing here'), t('No notifications of this type.')] : this.tab === 'unread' ? [t('You are all caught up'), t('No unread notifications.')] : this.tab === 'pinned' ? [t('Nothing pinned'), t('Pin a notification to keep it here.')] : [t('No notifications yet'), t('New ones will show up here.')];
      empty.replaceChildren(h('span', { class: 'eb', 'aria-hidden': 'true' }, this.tab === 'pinned' ? glyph(PIN, 22) : icon(this.tab === 'unread' ? 'check' : 'bell', 22)), h('b', {}, head), h('span', {}, text));
    }
    if (this.next) { this.box.querySelector<HTMLElement>(this.next)?.focus(); this.next = ''; }
    else if (keep) {
      const q = keep.tab ? `[data-tab="${keep.tab}"]` : keep.type !== undefined ? `[data-type="${CSS.escape(keep.type)}"]` : keep.id ? `[data-id="${CSS.escape(keep.id)}"] [data-a="${keep.a}"]` : keep.a ? `[data-a="${keep.a}"]` : '';
      const to = (q && this.box.querySelector<HTMLElement>(q)) || (keep.id ? this.box.querySelector<HTMLElement>('.ti') : null);
      if (to && !(to as HTMLButtonElement).disabled) to.focus(); else if (keep.id || keep.a) (this.root.querySelector<HTMLElement>('[role=tab][aria-selected=true]'))?.focus();
    }
  }
  private row(i: NotificationItem): HTMLElement {
    const id = String(i.id), tone = TONES[i.tone ?? ''] ?? 'info', long = (i.text?.length ?? 0) > LONG || (i.text?.split('\n').length ?? 0) > 2, open = this.wide.has(id);
    const title = i.href ? h('a', { class: 'ti', href: safe(i.href), 'data-a': 'open' }, i.title) : h('button', { type: 'button', class: 'ti', 'data-a': 'open' }, i.title);
    const when = ago(i.time), ft = h('div', { class: 'ft' });
    if (long) ft.append(h('button', { type: 'button', class: 'more', 'data-a': 'more', 'aria-expanded': String(open) }, open ? t('Show less') : t('Show more')));
    if (i.pinned) ft.append(h('span', { class: 'pm' }, glyph(PIN, 12), t('Pinned')));
    if (i.type) ft.append(h('span', {}, i.type));
    const acts = h('div', { class: 'acts', role: 'group', 'aria-label': t('Actions for {0}', i.title) },
      h('button', { type: 'button', class: 'ab', 'data-a': 'read', 'aria-label': i.read ? t('Mark as unread') : t('Mark as read'), title: i.read ? t('Mark as unread') : t('Mark as read') }, icon(i.read ? 'mail' : 'check')),
      h('button', { type: 'button', class: 'ab', 'data-a': 'pin', 'aria-pressed': String(!!i.pinned), 'aria-label': t('Pin'), title: i.pinned ? t('Unpin') : t('Pin') }, glyph(PIN)),
      h('button', { type: 'button', class: 'ab rm', 'data-a': 'remove', 'aria-label': t('Remove'), title: t('Remove') }, icon('close')));
    return h('li', { class: `row${i.read ? '' : ' un'}`, 'data-id': id, part: 'item' },
      h('span', { class: `ic ${tone}`, 'aria-hidden': 'true' }, icon(tone)),
      h('div', { class: 'mn' },
        h('div', { class: 'top' }, title, when ? h('time', { datetime: new Date(toMs(i.time)).toISOString(), 'data-t': String(i.time) }, when) : null),
        i.text ? h('p', { class: `tx${long && !open ? ' cl' : ''}` }, i.text) : null, ft,
        i.read ? null : h('span', { class: 'sr' }, t('Unread'))),
      acts);
  }
}

// ---- Session timeout ------------------------------------------------------------------
const ACTIVITY: Record<string, string[]> = { pointer: ['pointerdown', 'pointermove'], key: ['keydown'], scroll: ['wheel', 'scroll', 'touchmove'], visibility: ['visibilitychange'] };
const R = 44, ROUND = 2 * Math.PI * R;
/** Warns people who have been idle, counts down, then tells the page to sign them out. With `channel`, all tabs of the site share one idle timer. */
export class HkSessionTimeout extends Hk {
  static opens = true;
  static props = { timeout: ['n', 900], countdown: ['n', 60], events: ['s', 'pointer key scroll visibility'], disabled: ['b'], channel: ['s'], heading: ['s', 'Still with us?'] } as any;
  static css = `:host{display:contents}
dialog{width:min(400px,calc(100vw - 32px));padding:28px 28px 24px;text-align:center;color:var(--hk-text);background:var(--hk-surface);border:1px solid var(--hk-line);border-radius:calc(var(--hk-radius) + 4px);box-shadow:var(--hk-sh-2)}dialog[open]{animation:in calc(var(--hk-duration) * 1.6) cubic-bezier(.2,.8,.2,1)}@keyframes in{from{opacity:0;transform:translateY(10px) scale(.98)}}dialog::backdrop{background:#0d1714;opacity:.55}
.ring{position:relative;display:grid;place-items:center;width:104px;height:104px;margin:0 auto 14px}.ring svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}circle{fill:none;stroke-width:7}.tr{stroke:var(--hk-line)}.pr{stroke:var(--hk-accent);stroke-linecap:round;transition:stroke-dashoffset 1s linear,stroke var(--hk-duration)}.low .pr{stroke:var(--hk-danger)}
.n{font-size:1.9em;font-weight:700;font-variant-numeric:tabular-nums;line-height:1}.u{display:block;margin-top:2px;font-size:.36em;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--hk-muted)}
h2{margin:0 0 6px;font-size:1.3em;font-weight:650;line-height:1.3}p{margin:0;color:var(--hk-muted)}.left{margin-top:4px;color:var(--hk-text);font-weight:600}.bt{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:22px}
@media (prefers-reduced-motion:reduce){dialog[open]{animation:none}}`;
  /** Seconds without activity before the warning shows. */ declare timeout: number;
  /** Seconds the warning counts down before `expire`. */ declare countdown: number;
  /** What counts as activity, separated by spaces: pointer, key, scroll and visibility (coming back to the tab). */ declare events: string;
  /** Stop watching. `warn()` still works. */ declare disabled: boolean;
  /** A name shared by every tab of the site: activity, Stay signed in and Log out in one tab reach the others. */ declare channel: string;
  /** Heading of the warning. */ declare heading: string;
  private last = Date.now(); private warnedAt = 0; private state: 'idle' | 'warning' | 'expired' = 'idle'; private tickId = 0; private bc?: BroadcastChannel; private bcName = ''; private sent = 0; private back: HTMLElement | null = null; private bound: string[] = []; private closing = false;
  protected build() {
    this.root.innerHTML = `<dialog role="alertdialog" aria-modal="true" aria-labelledby="h" aria-describedby="m l" part="dialog"><div class="ring" part="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="tr" cx="50" cy="50" r="${R}"/><circle class="pr" cx="50" cy="50" r="${R}" stroke-dasharray="${ROUND}"/></svg><span class="n" aria-hidden="true"></span></div><h2 id="h"></h2><p id="m"></p><p class="left" id="l"></p><div class="bt"><hk-button variant="outline" class="out"></hk-button><hk-button class="stay"></hk-button></div></dialog>`;
    const d = this.$<HTMLDialogElement>('dialog');
    d.addEventListener('cancel', e => { e.preventDefault(); this.stay('user'); });
    d.addEventListener('close', () => { if (!this.closing && this.state === 'warning') this.stay('user'); });
    this.$('.stay').addEventListener('click', () => this.stay('user'));
    this.$('.out').addEventListener('click', () => this.logout('user'));
    d.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      const order = [this.$('.out'), this.$('.stay')], i = order.indexOf(this.root.activeElement as HTMLElement);
      e.preventDefault(); order[(i + (e.shiftKey ? order.length - 1 : 1) + order.length) % order.length].focus();
    });
  }
  private activity = (e: Event) => {
    if (this.disabled || this.state !== 'idle') return;
    if (e.type === 'visibilitychange' && document.visibilityState !== 'visible') return;
    const now = Date.now(); if (e.type === 'pointermove' && now - this.last < 1000) return;
    this.last = now;
    if (now - this.sent > 1000) { this.sent = now; this.bc?.postMessage({ t: 'active' }); }
  };
  private listen() {
    const want = this.events.split(/[\s,]+/).flatMap(k => ACTIVITY[k] ?? []);
    if (want.join() === this.bound.join()) return;
    this.unlisten(); this.bound = want;
    for (const ev of want) (ev === 'visibilitychange' ? document : window).addEventListener(ev, this.activity, { capture: true, passive: true });
  }
  private unlisten() { for (const ev of this.bound) (ev === 'visibilitychange' ? document : window).removeEventListener(ev, this.activity, true); this.bound = []; }
  private connect() {
    const name = this.channel && typeof BroadcastChannel !== 'undefined' ? `hk-session:${this.channel}` : '';
    if (name === this.bcName) return;
    this.bc?.close(); this.bc = undefined; this.bcName = name; if (!name) return;
    this.bc = new BroadcastChannel(name);
    this.bc.onmessage = e => {
      const m = e.data?.t;
      if (m === 'active' && this.state !== 'expired') { const was = this.state; this.state = 'idle'; this.last = Date.now(); if (was === 'warning') this.hide(); }
      else if (m === 'stay' && this.state === 'warning') this.stay('tab');
      else if (m === 'logout' && this.state !== 'expired') this.logout('tab');
    };
  }
  protected mounted() { this.last = Date.now(); this.tickId = window.setInterval(() => this.tick(), 1000); }
  protected unmounted() { clearInterval(this.tickId); this.unlisten(); this.bc?.close(); this.bc = undefined; this.bcName = ''; this.$<HTMLDialogElement>('dialog')?.close(); }
  private tick() {
    const now = Date.now();
    if (this.state === 'idle' && !this.disabled && now - this.last >= this.timeout * 1000) this.warn();
    else if (this.state === 'warning') this.paint();
  }
  /** Seconds left on the warning's countdown (0 when it is not showing). */
  get remaining(): number { return this.state === 'warning' ? Math.max(0, Math.ceil(this.countdown - (Date.now() - this.warnedAt) / 1000)) : 0; }
  /** The warning is showing. */
  get warning(): boolean { return this.state === 'warning'; }
  private paint() {
    const left = this.remaining;
    if (left <= 0) { this.state = 'expired'; this.hide(); this.emit('expire'); return; }
    const m = Math.floor(left / 60), s = left % 60, big = left >= 120;
    const n = this.$('.n'); n.replaceChildren(big ? `${m}:${String(s).padStart(2, '0')}` : String(left), h('span', { class: 'u' }, big ? t('min') : left === 1 ? t('second') : t('seconds')));
    this.$('#l').textContent = big ? t('Logging you out in {0} minutes', Math.ceil(left / 60)) : left === 1 ? t('Logging you out in 1 second') : t('Logging you out in {0} seconds', left);
    this.$<SVGCircleElement>('.pr').style.strokeDashoffset = String(ROUND * (1 - left / Math.max(1, this.countdown)));
    this.$('.ring').classList.toggle('low', left <= Math.min(10, this.countdown / 3));
  }
  /** Show the warning now, as if the person had been idle (also when `disabled`, for demos and tests). */
  warn() {
    if (this.state === 'warning' || !this.isConnected) return;
    this.state = 'warning'; this.warnedAt = Date.now(); this.update(); this.paint();
    const d = this.$<HTMLDialogElement>('dialog');
    this.back = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    requestAnimationFrame(() => this.$('.stay').focus()); this.$('.stay').focus();
    this.emit('warn', this.countdown);
  }
  /** Start the idle time again and close the warning. Call it after work the page does for the person, such as a save. */
  reset() { const was = this.state; this.state = 'idle'; this.last = Date.now(); if (was === 'warning') this.hide(); }
  /** Close the warning without an event; the caller has set the state already. */
  private hide() { const d = this.$<HTMLDialogElement>('dialog'); if (d?.open) { this.closing = true; d.close(); this.closing = false; } if (this.back?.isConnected) this.back.focus(); this.back = null; }
  private stay(source: 'user' | 'tab') {
    if (this.state !== 'warning') return;
    this.state = 'idle'; this.last = Date.now(); this.hide();
    if (source === 'user') { this.sent = Date.now(); this.bc?.postMessage({ t: 'stay' }); }
    this.emit('stay', { source });
  }
  private logout(source: 'user' | 'tab') {
    this.state = 'expired'; this.hide();
    if (source === 'user') this.bc?.postMessage({ t: 'logout' });
    this.emit('logout', { source });
  }
  protected update() {
    this.listen(); this.connect();
    this.$('h2').textContent = this.heading;
    const mins = Math.round(this.timeout / 60);
    this.$('#m').textContent = this.timeout >= 60 ? t('You have not done anything for {0} minutes. For your safety we will sign you out soon.', mins) : t('You have not done anything for a while. For your safety we will sign you out soon.');
    this.$('.stay').textContent = t('Stay signed in'); this.$('.out').textContent = t('Log out');
  }
}

// ---- User menu -------------------------------------------------------------------------
/** An entry in the user menu. */
export interface UserMenuItem { label?: string; icon?: string; value?: string; href?: string; danger?: boolean; disabled?: boolean; /** A line between groups (other fields are ignored). */ divider?: boolean }
const HUES = ['--hk-accent', '--hk-info', '--hk-good', '--hk-warn'];
const hue = (s: string) => { let x = 0; for (const c of s) x = (x * 31 + c.codePointAt(0)!) >>> 0; return HUES[x % HUES.length]; };
const initials = (s: string) => s.split(/\s+/).filter(Boolean).map(w => [...w][0]).filter((_, i, a) => !i || i === a.length - 1).join('').toUpperCase();
/** The signed-in person in the top bar: their picture or initials opens a panel with their name, email and role, and a menu such as Profile, Settings and Sign out. */
export class HkUserMenu extends Hk {
  static opens = true;
  static props = { name: ['s'], email: ['s'], userrole: ['s'], company: ['s'], src: ['s'], status: ['s'], items: ['j'], open: ['b'], showname: ['b'], size: ['n', 32] } as any;
  static css = POP + `:host{display:inline-flex;vertical-align:middle}
.tr{display:inline-flex;align-items:center;gap:8px;padding:3px;border-radius:999px;color:var(--hk-text);transition:background-color var(--hk-duration)}.tr:hover,.tr[aria-expanded=true]{background:${HOVER}}:host([showname]) .tr{padding-inline-end:10px}.nm{display:none;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}:host([showname]) .nm{display:block}.ch{display:none;color:var(--hk-muted);transition:transform var(--hk-duration)}:host([showname]) .ch{display:block}.tr[aria-expanded=true] .ch{transform:rotate(180deg)}
.av{position:relative;display:grid;place-items:center;flex:none;border-radius:50%;font-weight:650;color:color-mix(in srgb,var(--c) 70%,var(--hk-text));background:color-mix(in srgb,var(--c) 17%,var(--hk-surface))}.av img{width:100%;height:100%;border-radius:50%;object-fit:cover}
.dot{position:absolute;bottom:0;inset-inline-end:0;width:28%;height:28%;min-width:8px;min-height:8px;border-radius:50%;box-shadow:0 0 0 2px var(--hk-surface);background:var(--hk-edge)}.dot.online{background:var(--hk-good)}.dot.away{background:var(--hk-warn)}.dot.busy{background:var(--hk-danger)}
.pop{width:min(300px,calc(100vw - 16px));padding:6px}
.co{padding:8px 10px 2px;font-size:.76em;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--hk-muted)}.co:empty{display:none}
.me{display:flex;align-items:center;gap:12px;padding:10px 10px 12px}.who{min-width:0}.n2{font-weight:650;line-height:1.3;overflow-wrap:anywhere}.em{font-size:.9em;color:var(--hk-muted);overflow-wrap:anywhere}.em:empty{display:none}
.rl{display:inline-flex;align-items:center;gap:6px;margin-top:6px;padding:1px 8px;border-radius:9px;font-size:.78em;font-weight:600;color:var(--hk-accent);background:color-mix(in srgb,var(--hk-accent) 11%,var(--hk-surface))}.rl:empty{display:none}.st{font-size:.85em;color:var(--hk-muted)}.st:empty{display:none}
.ex{display:block;padding:0 10px 8px}
.ml{list-style:none;margin:6px 0 0;padding:6px 0 0;border-top:1px solid var(--hk-line)}.ml:empty{display:none}.sep{height:1px;margin:6px 4px;background:var(--hk-line)}
.mi{display:flex;align-items:center;gap:10px;width:100%;min-height:36px;padding:0 10px;border-radius:calc(var(--hk-control-radius) - 1px);color:var(--hk-text);text-decoration:none;text-align:start;white-space:nowrap}.mi:hover{background:${HOVER}}.mi:focus-visible{outline-offset:-2px}.mi svg{color:var(--hk-muted)}
.mi.dg{color:var(--hk-danger)}.mi.dg svg{color:inherit}.mi.dg:hover{background:color-mix(in srgb,var(--hk-danger) 9%,transparent)}.mi[aria-disabled=true]{opacity:.45;cursor:not-allowed}`;
  /** Full name; gives the initials and the avatar colour. */ declare name: string;
  /** Email address, under the name. */ declare email: string; /** Their role, such as Admin or Editor, shown as a small tag. (Named so it does not clash with the ARIA `role` attribute.) */ declare userrole: string;
  /** Organisation or workspace, shown at the top of the panel. */ declare company: string;
  /** Picture address; initials show when it is missing or fails. */ declare src: string;
  /** online, away, busy or offline: a dot on the avatar. */ declare status: '' | 'online' | 'away' | 'busy' | 'offline';
  /** Menu entries: `{ label, icon, value, href, danger, disabled }`, or `{ divider: true }`. */ declare items: UserMenuItem[] | undefined;
  /** The panel is showing. */ declare open: boolean;
  /** Show the name beside the avatar in the trigger. */ declare showname: boolean;
  /** Avatar size in the trigger, in pixels. */ declare size: number;
  private off?: () => void; private kb = false;
  protected build() {
    this.root.innerHTML = `<button class="tr" type="button" part="trigger" aria-haspopup="menu" aria-expanded="false" aria-controls="p"><span class="av" id="a1"></span><span class="nm"></span></button><div class="pop" id="p" part="panel"><div class="co" part="company"></div><div class="me" part="header"><span class="av" id="a2"></span><div class="who"><div class="n2"></div><div class="em"></div><span class="st"></span><span class="rl"></span></div></div><div class="ex"><slot></slot></div><ul class="ml" role="menu"></ul></div>`;
    const ch = icon('down', 14); ch.classList.add('ch'); this.$('.tr').append(ch);
    const slot = this.$<HTMLSlotElement>('slot'), ex = this.$('.ex'); ex.hidden = true; slot.addEventListener('slotchange', () => { ex.hidden = !slot.assignedNodes().some(n => n.nodeType === 1 || n.textContent!.trim()); });
    this.$('.tr').addEventListener('click', e => { this.kb = (e as MouseEvent).detail === 0; this.open = !this.open; });
    this.$('.tr').addEventListener('keydown', e => { const k = (e as KeyboardEvent).key; if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); this.kb = true; if (this.open) this.focusItem(k === 'ArrowDown' ? 0 : -1); else { this.open = true; this.atEnd = k === 'ArrowUp'; } } });
    this.$('.pop').addEventListener('click', e => {
      const a = (e.target as Element).closest<HTMLElement>('.mi'); if (!a) return;
      if (a.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
      const it = (this.items ?? []).filter(i => !i.divider)[+a.dataset.i!]; this.open = false; this.$('.tr').focus(); if (it) this.emit('select', it);
    });
    this.$('.pop').addEventListener('keydown', e => {
      const k = (e as KeyboardEvent).key, items = this.menuItems(), i = items.indexOf(this.root.activeElement as HTMLElement);
      if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'Home' || k === 'End') { e.preventDefault(); if (!items.length) return; items[k === 'Home' ? 0 : k === 'End' ? items.length - 1 : k === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length].focus(); }
      else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); this.open = false; this.$('.tr').focus(); }
      else if (k === 'Tab') this.open = false;
      else if (k.length === 1 && /\S/.test(k)) { const from = i + 1, n = items.length, to = [...Array(n).keys()].map(j => items[(from + j) % n]).find(el => el.textContent!.trim().toLowerCase().startsWith(k.toLowerCase())); to?.focus(); }
      else if ((k === ' ' || k === 'Enter') && this.root.activeElement?.localName === 'a' && k === ' ') { e.preventDefault(); (this.root.activeElement as HTMLElement).click(); }
    });
    this.$('.pop').addEventListener('focusout', e => { const r = (e as FocusEvent).relatedTarget as Node | null; if (r && !this.$('.pop').contains(r) && !this.contains(r) && r !== this.$('.tr') && !r.contains(this)) this.open = false; });
  }
  private atEnd = false;
  private esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && this.open) { e.preventDefault(); e.stopPropagation(); this.open = false; this.$('.tr').focus(); } };
  private menuItems() { return [...this.root.querySelectorAll<HTMLElement>('.mi:not([aria-disabled=true])')]; }
  private focusItem(i: number) { const all = this.menuItems(); (i < 0 ? all[all.length - 1] : all[i])?.focus(); }
  private avatar(el: HTMLElement, size: number) {
    el.style.setProperty('--c', `var(${hue(this.name || this.email || '?')})`); Object.assign(el.style, { width: `${size}px`, height: `${size}px`, fontSize: `${Math.round(size * 0.38)}px` });
    const letters = () => el.replaceChildren(initials(this.name || this.email || '?'), ...(this.status ? [h('span', { class: `dot ${this.status}` })] : []));
    if (!this.src) return letters();
    const img = h('img', { alt: '' }) as HTMLImageElement; img.onerror = letters; img.src = this.src; el.replaceChildren(img, ...(this.status ? [h('span', { class: `dot ${this.status}` })] : []));
  }
  /** Close the panel. */
  close() { this.open = false; }
  protected unmounted() { this.off?.(); this.off = undefined; document.removeEventListener('keydown', this.esc, true); }
  protected update() {
    const tr = this.$('.tr'), st = this.status ? t(this.status[0].toUpperCase() + this.status.slice(1)) : '';
    this.avatar(this.$('#a1'), this.size); this.avatar(this.$('#a2'), 48);
    tr.setAttribute('aria-label', t('Account: {0}', [this.name || this.email, st].filter(Boolean).join(', '))); tr.setAttribute('aria-expanded', String(this.open));
    this.$('.nm').textContent = this.name; this.$('.co').textContent = this.company; this.$('.n2').textContent = this.name; this.$('.em').textContent = this.email; this.$('.rl').textContent = this.userrole;
    this.$('.st').textContent = st; this.$('.st').hidden = !st || !!this.userrole;
    const ul = this.$('.ml'); ul.setAttribute('aria-label', t('Account'));
    let n = 0;
    ul.replaceChildren(...(this.items ?? []).map(i => {
      if (i.divider) return h('li', { class: 'sep', role: 'separator' });
      const a = i.href ? h('a', { class: `mi${i.danger ? ' dg' : ''}`, href: safe(i.href), role: 'menuitem', tabindex: '-1', 'data-i': n++ }) : h('button', { type: 'button', class: `mi${i.danger ? ' dg' : ''}`, role: 'menuitem', tabindex: '-1', 'data-i': n++ });
      if (i.disabled) a.setAttribute('aria-disabled', 'true'); if (i.icon) a.append(icon(i.icon)); a.append(h('span', {}, i.label ?? ''));
      return h('li', { role: 'none' }, a);
    }));
    if (this.open && !this.off) {
      this.off = float(tr, this.$('.pop'), { side: 'bottom', align: 'end', onAway: () => { this.open = false; } }); document.addEventListener('keydown', this.esc, true);
      if (this.kb) this.focusItem(this.atEnd ? -1 : 0); this.atEnd = false;
      this.emit('open');
    } else if (!this.open && this.off) { this.off(); this.off = undefined; this.kb = false; document.removeEventListener('keydown', this.esc, true); this.emit('close'); }
  }
}

// ---- Key tips --------------------------------------------------------------------------
/** A registered key tip. */
export interface Keytip { key: string; label: string; element: HTMLElement; modifier: 'alt' | 'ctrl-shift' }
const FIELDS = 'input:not([type=checkbox],[type=radio],[type=button],[type=submit],[type=reset],[type=file],[type=color],[type=range],[type=image]),textarea,select,[contenteditable]:not([contenteditable=false]),hk-input,hk-textarea,hk-number,hk-select,hk-date,hk-time,hk-autocomplete,hk-mentions,hk-cascader,hk-tree-select,hk-pin';
const keyOf = (e: KeyboardEvent) => (e.code.startsWith('Key') ? e.code.slice(3) : e.code.startsWith('Digit') ? e.code.slice(5) : e.key.length === 1 ? e.key.toUpperCase() : '');
const MOD_KEYS = new Set(['Alt', 'Control', 'Shift', 'Meta', 'AltGraph']);
const held = (e: KeyboardEvent, m: string) => (m === 'ctrl-shift' ? e.ctrlKey && e.shiftKey && !e.altKey && !e.metaKey : e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey);
const modText = (m: string) => (m === 'ctrl-shift' ? 'Ctrl+Shift' : 'Alt');
const editing = () => { let a = document.activeElement; while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement; return !!a && (a.matches('input,textarea,select,[contenteditable]:not([contenteditable=false])')); };
let hooked = false;
/** Shows a key letter on buttons and fields while Alt is held; Alt and that letter clicks the button or focuses the field. Mark any element inside with `data-keytip="S"`. Alt+/ lists every shortcut. */
export class HkKeytips extends Hk {
  static props = { modifier: ['s', 'alt'], disabled: ['b'] } as any;
  static css = `:host{display:contents}
.layer{position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;overflow:visible;border:0;background:none;pointer-events:none}.layer:not(:popover-open){display:none}
.tip{position:absolute;display:grid;place-items:center;min-width:20px;height:20px;padding:0 5px;border-radius:5px;font:700 11.5px/1 ui-monospace,Consolas,monospace;color:var(--hk-surface);background:var(--hk-text);box-shadow:0 0 0 1.5px var(--hk-surface),var(--hk-sh-1);animation:tip calc(var(--hk-duration) * 1.2) cubic-bezier(.2,.8,.2,1)}@keyframes tip{from{opacity:0;transform:scale(.7)}}
dialog{width:min(440px,calc(100vw - 32px));max-height:min(560px,calc(100dvh - 48px));padding:0;color:var(--hk-text);background:var(--hk-surface);border:1px solid var(--hk-line);border-radius:calc(var(--hk-radius) + 2px);box-shadow:var(--hk-sh-2)}dialog[open]{display:flex;flex-direction:column}dialog::backdrop{background:#0d1714;opacity:.45}
.hh{display:flex;align-items:center;gap:8px;padding:16px 16px 8px 20px}h2{flex:1;margin:0;font-size:1.15em;font-weight:650}.x{display:grid;place-items:center;width:32px;height:32px;border-radius:var(--hk-control-radius);color:var(--hk-muted)}.x:hover{color:var(--hk-text);background:${HOVER}}
.bd{overflow:auto;padding:0 20px 18px}table{width:100%;border-collapse:collapse}th{padding:8px 0;font-size:.8em;font-weight:650;text-align:start;color:var(--hk-muted);border-bottom:1px solid var(--hk-line)}td{padding:8px 0;border-bottom:1px solid var(--hk-line);vertical-align:middle}td:first-child{width:1%;padding-inline-end:16px;white-space:nowrap}tr:last-child td{border-bottom:0}
kbd{display:inline-block;min-width:22px;padding:1px 6px;font:600 .84em ui-monospace,Consolas,monospace;text-align:center;border:1px solid var(--hk-edge);border-bottom-width:2px;border-radius:5px;background:var(--hk-surface)}.pl{margin:0 3px;color:var(--hk-muted)}.none{padding:12px 0;color:var(--hk-muted)}
@media (prefers-reduced-motion:reduce){.tip{animation:none}}`;
  /** The keys to hold: `alt` (default) or `ctrl-shift`. */ declare modifier: 'alt' | 'ctrl-shift';
  /** Turn the key tips off. */ declare disabled: boolean;
  private static all = new Set<HkKeytips>();
  private warned = new Set<string>(); private showing = false; private raf = 0; private mo?: MutationObserver;
  /** Every key tip on the page that can be used now: key, label, element and modifier. Use it to build a help screen of your own. */
  static list(): Keytip[] { return [...HkKeytips.all].filter(k => !k.disabled).sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1)).flatMap(k => k.tips()); }
  protected build() {
    this.root.innerHTML = `<slot></slot><div class="layer" popover="manual" part="layer" aria-hidden="true"></div><dialog part="dialog" aria-labelledby="hh"><div class="hh"><h2 id="hh"></h2><button class="x" type="button"></button></div><div class="bd"></div></dialog>`;
    this.$('.x').append(icon('close')); this.$('.x').addEventListener('click', () => this.$<HTMLDialogElement>('dialog').close());
    const d = this.$<HTMLDialogElement>('dialog'); d.addEventListener('click', e => { if (e.target === d) d.close(); });
  }
  protected mounted() {
    HkKeytips.all.add(this);
    if (!hooked) {
      hooked = true;
      document.addEventListener('keydown', onKey, true); document.addEventListener('keyup', onKeyUp, true);
      addEventListener('blur', hideAll); document.addEventListener('visibilitychange', hideAll); addEventListener('scroll', moveAll, { capture: true, passive: true }); addEventListener('resize', moveAll);
    }
    this.mo ??= new MutationObserver(() => { cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(() => this.mark()); });
    this.mo.observe(this, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-keytip'] }); this.mark();
  }
  protected unmounted() { HkKeytips.all.delete(this); this.mo?.disconnect(); this.hideTips(); }
  /** Every element with data-keytip inside, including inside open shadow roots. */
  private targets(): HTMLElement[] {
    const out: HTMLElement[] = [], walk = (r: ParentNode) => { for (const el of r.querySelectorAll<HTMLElement>('*')) { if (el.hasAttribute('data-keytip')) out.push(el); if (el.shadowRoot) walk(el.shadowRoot); } };
    walk(this); return out;
  }
  /** Screen readers hear the shortcut too. */
  private mark() { for (const el of this.targets()) { const k = el.dataset.keytip!.trim().toUpperCase(); if (k) el.setAttribute('aria-keyshortcuts', `${modText(this.modifier)}+${k}`); } }
  private static usable(el: HTMLElement) {
    if (!el.isConnected || el.closest('[inert]') || (el as any).disabled || el.getAttribute('aria-disabled') === 'true' || el.closest('[hidden]')) return false;
    const vis = (el as any).checkVisibility ? el.checkVisibility({ visibilityProperty: true } as any) : el.getClientRects().length > 0;
    return vis && el.getClientRects().length > 0;
  }
  private tips(): Keytip[] {
    const found = new Map<string, HTMLElement>();
    for (const el of this.targets()) {
      const k = el.dataset.keytip!.trim().toUpperCase(); if (!k || !HkKeytips.usable(el)) continue;
      if (found.has(k)) { if (!this.warned.has(k)) { this.warned.add(k); console.warn(`HarborKit keytips: more than one element uses the key "${k}"; the first one wins.`, found.get(k), el); } continue; }
      found.set(k, el);
    }
    return [...found].map(([key, element]) => ({ key, element, modifier: this.modifier, label: element.dataset.keytipLabel || element.getAttribute('aria-label') || (element as any).label || element.textContent?.replace(/\s+/g, ' ').trim().slice(0, 60) || element.title || key }));
  }
  /** Show the key letters (normally while the modifier is held). */
  showTips() {
    const layer = this.$('.layer'), tips = this.tips().filter(x => { const r = x.element.getBoundingClientRect(); return r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; });
    layer.replaceChildren(...tips.map(x => { const b = h('span', { class: 'tip', part: 'tip' }, x.key); (b as any).target = x.element; return b; }));
    if (!layer.matches(':popover-open')) layer.showPopover();
    this.showing = true; this.place();
  }
  /** Hide the key letters. */
  hideTips() { const layer = this.$('.layer'); if (!layer) return; if (layer.matches(':popover-open')) layer.hidePopover(); layer.replaceChildren(); this.showing = false; }
  private place() {
    if (!this.showing) return;
    for (const b of this.root.querySelectorAll<HTMLElement>('.tip')) {
      const el = (b as any).target as HTMLElement, box = el.matches(FIELDS) && el.shadowRoot?.querySelector('.box,input,textarea') || el, r = box.getBoundingClientRect(), w = b.offsetWidth;
      b.hidden = !r.width && !r.height;
      b.style.left = `${Math.max(2, Math.min(innerWidth - w - 2, r.left + Math.min(10, r.width / 2) - w / 2 + 2))}px`; b.style.top = `${Math.max(2, Math.min(innerHeight - 22, r.top - 8))}px`;
    }
  }
  /** Open the list of shortcuts (Alt+/ does the same). */
  help() {
    const d = this.$<HTMLDialogElement>('dialog'), body = this.$('.bd'), all = HkKeytips.list();
    this.$('h2').textContent = t('Keyboard shortcuts'); this.$('.x').setAttribute('aria-label', t('Close'));
    const keys = (m: string, k: string) => h('td', {}, ...modText(m).split('+').flatMap(p => [h('kbd', {}, p), h('span', { class: 'pl' }, '+')]), h('kbd', {}, k));
    body.replaceChildren(all.length ? h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, t('Keys')), h('th', {}, t('Action')))), h('tbody', {}, ...all.map(x => h('tr', {}, keys(x.modifier, x.key), h('td', {}, x.label))), h('tr', {}, keys(this.modifier, '/'), h('td', {}, t('Show this list'))))) : h('p', { class: 'none' }, t('No shortcuts on this page.')));
    this.hideTips(); if (!d.open) d.showModal();
  }
  /** Run the tip for a key now: click the button or focus the field. Returns true when one was found. */
  press(key: string): boolean {
    const tip = this.tips().find(x => x.key === key.toUpperCase()); if (!tip) return false;
    const el = tip.element; this.hideTips();
    if (el.matches(FIELDS)) el.focus(); else { el.focus({ preventScroll: true } as any); el.click(); }
    return true;
  }
  /** Used by the shared listener. */
  private get on() { return this.isConnected && !this.disabled; }
  static onKey(e: KeyboardEvent) {
    const live = [...HkKeytips.all].filter(k => k.on);
    if (!live.length || e.isComposing) return;
    if (MOD_KEYS.has(e.key)) { if (!e.repeat) for (const k of live) if (held(e, k.modifier) && k.tips().length) k.showTips(); return; }
    for (const k of live.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))) {
      if (!held(e, k.modifier)) continue;
      if (e.code === 'Slash') { e.preventDefault(); e.stopPropagation(); k.help(); return; }
      const key = keyOf(e); if (!key) continue;
      // While typing, only keys that are registered are taken; everything else is left to the field.
      if (k.tips().some(x => x.key === key)) { e.preventDefault(); e.stopPropagation(); for (const o of live) o.hideTips(); k.press(key); return; }
    }
    if (!editing()) for (const k of live) k.hideTips();
  }
  static onKeyUp(e: KeyboardEvent) {
    const up = (m: string) => (m === 'ctrl-shift' ? e.key === 'Control' || e.key === 'Shift' : e.key === 'Alt') || !held(e, m);
    let shown = false; for (const k of HkKeytips.all) if (k.showing && up(k.modifier)) { shown = true; k.hideTips(); }
    if (shown && e.key === 'Alt') e.preventDefault();
  }
  static hideAll() { for (const k of HkKeytips.all) k.hideTips(); }
  static moveAll() { for (const k of HkKeytips.all) k.place(); }
}
const onKey = (e: KeyboardEvent) => HkKeytips.onKey(e), onKeyUp = (e: KeyboardEvent) => HkKeytips.onKeyUp(e), hideAll = () => HkKeytips.hideAll(), moveAll = () => HkKeytips.moveAll();

for (const [n, c] of Object.entries({ notifications: HkNotifications, 'session-timeout': HkSessionTimeout, 'user-menu': HkUserMenu, keytips: HkKeytips })) define(`hk-${n}`, c);
