import { Hk, POP, animate, define, float, h, icon, isServer, t, th, type Side } from './base';
import './display';

const SHEET = `:host{display:contents}:host([modeless]) dialog{position:fixed;inset:0;z-index:900}dialog{padding:0;color:var(--hk-text);background:var(--hk-surface);border:1px solid var(--hk-line);box-shadow:var(--hk-sh-2)}dialog::backdrop{background:#0d1714;opacity:.5}dialog[open]{display:flex;flex-direction:column;animation:in var(--hk-duration) ease-out}dialog[open]::backdrop{animation:fade var(--hk-duration)}@keyframes fade{from{opacity:0}}
header{display:flex;align-items:center;gap:12px;padding:20px 24px 4px}h2{flex:1;margin:0;font-size:1.3em;font-weight:650;line-height:1.3}.x{display:grid;place-items:center;width:34px;height:34px;margin:-4px -8px -4px 0;border-radius:var(--hk-control-radius);color:var(--hk-muted)}.x:hover{color:var(--hk-text);background:color-mix(in srgb,var(--hk-text) 8%,transparent)}.body{flex:1;overflow:auto;padding:12px 24px 24px}footer{display:flex;justify-content:flex-end;gap:8px;padding:14px 24px;border-top:1px solid var(--hk-line)}footer:not(.has){display:none}`;
/** Modal window. Slots: default and `footer`. Any element inside with `data-close` closes it. */
export class HkDialog extends Hk {
  static opens = true;
  static props = { open: ['b'], heading: ['s'], locked: ['b'], width: ['s'], modeless: ['b'] } as any;
  static css = SHEET + `dialog{width:min(480px,calc(100vw - 32px));max-height:calc(100dvh - 48px);border-radius:calc(var(--hk-radius) + 2px)}@keyframes in{from{opacity:0;transform:translateY(12px) scale(.98)}}`;
  declare open: boolean; declare heading: string; /** Ignore Escape and clicks outside. */ declare locked: boolean; declare width: string;
  /** Keep the page usable while it is open: no backdrop, no focus trap, clicks outside do not close it. Escape still does. */ declare modeless: boolean;
  result = '';
  protected build() {
    this.root.innerHTML = `<dialog aria-labelledby="t"><header><h2 id="t"></h2><button class="x" type="button" aria-label="${th('Close')}"></button></header><div class="body" part="body"><slot></slot></div><footer part="footer"><slot name="footer"></slot></footer></dialog>`;
    const d = this.$<HTMLDialogElement>('dialog'); this.$('.x').append(icon('close')); this.$('.x').addEventListener('click', () => this.shut('close')); const f = this.$<HTMLSlotElement>('slot[name=footer]'); f.addEventListener('slotchange', () => this.$('footer').classList.toggle('has', f.assignedElements().length > 0));
    d.addEventListener('cancel', e => { e.preventDefault(); if (!this.locked) this.shut('escape'); }); d.addEventListener('keydown', e => { if (e.key === 'Escape' && this.modeless && !this.locked) { e.preventDefault(); e.stopPropagation(); this.shut('escape'); } }); let down = false; d.addEventListener('pointerdown', e => { down = e.target === d && this.outside(e); }); d.addEventListener('click', e => { if (down && e.target === d && this.outside(e) && !this.locked) this.shut('outside'); });
    this.addEventListener('click', e => { const c = (e.target as Element).closest?.('[data-close]'); if (c && this.contains(c)) this.shut(c.getAttribute('data-close') || 'close'); });
  }
  private outside(e: MouseEvent) { const r = this.$('dialog').getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; }
  private shut(why: string) { this.result = why; if (this.emit('beforeclose', why, true)) this.open = false; }
  protected unmounted() { this.$<HTMLDialogElement>('dialog')?.close(); }
  protected update() { const d = this.$<HTMLDialogElement>('dialog'); this.$('h2').textContent = this.heading; this.$('.x').hidden = this.locked; if (this.width) d.style.width = `min(${this.width}, calc(100vw - 32px))`; if (this.open && !d.open) { if (this.modeless) d.show(); else d.showModal(); if (this.motion && this.motion !== 'none') { d.style.animation = 'none'; animate(d, this.motion); } this.emit('open'); } else if (!this.open && d.open) { d.close(); this.emit('close', this.result); } }
}
export class HkDrawer extends HkDialog {
  static opens = true;
  static props = { ...HkDialog.props, side: ['s', 'end'] } as any;
  static css = SHEET + `dialog{width:min(420px,calc(100vw - 40px));height:100dvh;max-height:none;margin:0 0 0 auto;border-width:0 0 0 1px;border-radius:var(--hk-radius) 0 0 var(--hk-radius)}:host([side=start]) dialog{margin:0 auto 0 0;border-radius:0 var(--hk-radius) var(--hk-radius) 0}:host([side=bottom]) dialog{width:100%!important;max-width:none;height:auto;max-height:80dvh;margin:auto 0 0;border-radius:var(--hk-radius) var(--hk-radius) 0 0}@keyframes in{from{opacity:0;transform:translate(var(--x,32px),var(--y,0))}}:host([side=start]){--x:-32px}:host([side=bottom]){--x:0;--y:32px}`;
  declare side: 'start' | 'end' | 'bottom';
}
/** Ask a yes/no question. Resolves to true when confirmed. */
export function confirm(message: string, o: { heading?: string; yes?: string; no?: string; danger?: boolean } = {}): Promise<boolean> {
  return new Promise(done => {
    const d = h('hk-dialog', { heading: o.heading ?? t('Are you sure?'), width: '420px' }, message, h('hk-button', { slot: 'footer', variant: 'outline', 'data-close': 'no' }, o.no ?? t('Cancel')), h('hk-button', { slot: 'footer', tone: o.danger ? 'danger' : undefined, 'data-close': 'yes' }, o.yes ?? t('Confirm'))) as HkDialog;
    d.addEventListener('close', e => { if (e.target !== d) return; done(d.result === 'yes'); d.remove(); }); document.body.append(d); d.open = true;
  });
}

/** Any content beside a trigger. Put the trigger in the `trigger` slot. */
export class HkPopover extends Hk {
  static opens = true;
  static props = { open: ['b'], side: ['s', 'bottom'], align: ['s', 'start'], trigger: ['s', 'click'], delay: ['n', 200] } as any;
  static css = POP + `.pop{padding:16px;max-width:340px}`;
  declare open: boolean; declare side: Side; declare align: 'start' | 'center' | 'end'; private close?: () => void;
  /** What opens it: `click`, `hover` (a hover card, also opens on keyboard focus) or `focus`. */ declare trigger: 'click' | 'hover' | 'focus';
  /** With `hover`: milliseconds before it opens and closes. */ declare delay: number;
  private wait = 0;
  protected build() {
    this.root.innerHTML = '<slot name="trigger"></slot><div class="pop" part="popup" role="dialog"><slot></slot></div>';
    this.$('slot').addEventListener('click', () => { if (this.trigger === 'click' || !this.trigger) this.open = !this.open; });
    // Hover card: stays open while the pointer is over the trigger or the card itself.
    const later = (v: boolean) => { clearTimeout(this.wait); this.wait = window.setTimeout(() => { this.open = v; }, v ? this.delay : this.delay + 100); };
    for (const el of [this.$('slot'), this.$('.pop')]) { el.addEventListener('pointerenter', e => { if (this.trigger === 'hover' && (e as PointerEvent).pointerType !== 'touch') later(true); }); el.addEventListener('pointerleave', e => { if (this.trigger === 'hover' && (e as PointerEvent).pointerType !== 'touch') later(false); }); }
    this.addEventListener('focusin', () => { if (this.trigger === 'hover' || this.trigger === 'focus') { clearTimeout(this.wait); this.open = true; } });
    this.addEventListener('focusout', () => { if ((this.trigger === 'hover' || this.trigger === 'focus') && !this.matches(':focus-within')) later(false); });
  }
  private esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); this.open = false; this.handle?.focus(); } };
  private get handle() { return this.querySelector<HTMLElement>('[slot=trigger]'); }
  protected unmounted() { document.removeEventListener('keydown', this.esc); this.close?.(); this.close = undefined; }
  protected update() { this.handle?.setAttribute('aria-expanded', String(this.open)); this.handle?.setAttribute('aria-haspopup', 'dialog'); if (this.open && !this.close) { this.close = float(this, this.$('.pop'), { side: this.side, align: this.align, onAway: () => { this.open = false; } }); document.addEventListener('keydown', this.esc); this.emit('open'); } else if (!this.open && this.close) { this.unmounted(); this.emit('close'); } }
}
/** Short hint on hover and keyboard focus. */
export class HkTooltip extends Hk {
  static opens = true;
  static props = { text: ['s'], side: ['s', 'top'], delay: ['n', 300] } as any;
  static css = POP + `.pop{max-width:260px;padding:6px 11px;font-size:.93em;font-weight:500;color:var(--hk-surface);background:var(--hk-text);border:0;border-radius:var(--hk-control-radius);pointer-events:none}`;
  declare text: string; declare side: Side; declare delay: number; private close?: () => void; private timer = 0;
  protected build() { this.root.innerHTML = '<slot></slot><div class="pop" role="tooltip"></div>'; const on = (ms: number) => { clearTimeout(this.timer); this.timer = window.setTimeout(() => { if (this.text && !this.close) this.close = float(this, this.$('.pop'), { side: this.side, align: 'center' }); }, ms); }, off = () => this.unmounted(); this.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') on(this.delay); }); this.addEventListener('pointerleave', off); this.addEventListener('focusin', e => { if ((e.target as Element).matches(':focus-visible')) on(0); }); this.addEventListener('focusout', off); this.addEventListener('keydown', e => { if (e.key === 'Escape') off(); }); this.addEventListener('pointerdown', off); }
  protected unmounted() { clearTimeout(this.timer); this.close?.(); this.close = undefined; }
  protected update() { this.$('.pop').textContent = this.text; this.firstElementChild?.setAttribute('aria-description', this.text); }
}
export type MenuItem = { label: string; value?: string; icon?: string; note?: string; danger?: boolean; disabled?: boolean } | '-';
/** Button menu. Put the trigger in the default slot; listen for `select`. */
export class HkMenu extends Hk {
  static opens = true;
  static props = { items: ['j'], open: ['b'], align: ['s', 'start'] } as any;
  static css = POP + `.pop{min-width:190px}button{display:flex;align-items:center;gap:10px;width:100%;min-height:36px;padding:0 12px 0 10px;border-radius:calc(var(--hk-control-radius) - 1px);text-align:start}button span{flex:1}button svg,button small{color:var(--hk-muted)}button:focus{outline:0;background:color-mix(in srgb,var(--hk-text) 8%,transparent)}button:disabled{opacity:.45;cursor:default}.danger,.danger svg{color:var(--hk-danger)}hr{margin:6px 8px;border:0;border-top:1px solid var(--hk-line)}`;
  declare items: MenuItem[] | undefined; declare open: boolean; declare align: 'start' | 'end'; private close?: () => void;
  protected build() { this.root.innerHTML = '<slot></slot><div class="pop" role="menu" part="popup"></div>'; const p = this.$('.pop'); this.$('slot').addEventListener('click', () => { this.open = !this.open; }); this.$('slot').addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'ArrowDown') { e.preventDefault(); this.open = true; } });
    p.addEventListener('keydown', e => { const all = [...p.querySelectorAll<HTMLElement>('button:not(:disabled)')], i = all.indexOf(this.root.activeElement as HTMLElement), to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key]; if (to !== undefined) { e.preventDefault(); all[(to + all.length) % all.length]?.focus(); } else if (e.key === 'Escape' || e.key === 'Tab') { if (e.key === 'Escape') e.stopPropagation(); this.back(); } else if (e.key.length === 1 && e.key !== ' ') all.find((b, k) => k > i && b.textContent!.trim().toLowerCase().startsWith(e.key.toLowerCase()))?.focus(); }); p.addEventListener('pointermove', e => (e.target as Element).closest<HTMLElement>('button:not(:disabled)')?.focus()); }
  private back() { this.open = false; (this.firstElementChild as HTMLElement | null)?.focus(); }
  protected unmounted() { this.close?.(); this.close = undefined; }
  protected update() {
    const p = this.$('.pop'), t = this.firstElementChild; t?.setAttribute('aria-haspopup', 'menu'); t?.setAttribute('aria-expanded', String(this.open));
    if (this.open && !this.close) { p.replaceChildren(...(this.items ?? []).map(m => { if (m === '-') return h('hr'); const b = h('button', { type: 'button', role: 'menuitem', tabindex: -1, disabled: m.disabled, class: m.danger ? 'danger' : '', onclick: () => { this.back(); this.emit('select', m.value ?? m.label); } }, h('span', {}, m.label), m.note ? h('small', {}, m.note) : null); if (m.icon) b.prepend(icon(m.icon)); return b; })); this.close = float(this, p, { align: this.align, onAway: () => { this.open = false; } }); p.querySelector<HTMLElement>('button:not(:disabled)')?.focus(); }
    else if (!this.open) this.unmounted();
  }
}
let tray: HTMLElement | null = null;
/** Brief message in the corner. Returns a function that removes it early. */
export type ToastPlace = 'bottom-end' | 'bottom-start' | 'bottom' | 'top-end' | 'top-start' | 'top';
const PLACE: Record<ToastPlace, string> = { 'bottom-end': 'inset:auto 16px 16px auto', 'bottom-start': 'inset:auto auto 16px 16px', bottom: 'inset:auto 0 16px 0;margin-inline:auto', 'top-end': 'inset:16px 16px auto auto', 'top-start': 'inset:16px auto auto 16px', top: 'inset:16px 0 auto 0;margin-inline:auto' };
/** A short message in a corner that goes away by itself. `animation` is any name from ANIMATIONS; `place` picks the corner. Returns a function that removes it. */
export function toast(message: string, o: { tone?: 'info' | 'good' | 'warn' | 'bad'; heading?: string; duration?: number; action?: { label: string; run(): void }; animation?: string; place?: ToastPlace } = {}): () => void {
  if (isServer) return () => {};
  if (!tray?.isConnected) { tray = h('div', { role: 'region', 'aria-label': t('Notifications') }); document.body.append(tray); tray.popover = 'manual'; }
  tray.style.cssText = `position:fixed;${PLACE[o.place ?? 'bottom-end'] ?? PLACE['bottom-end']};margin:0;padding:8px;border:0;background:none;display:flex;flex-direction:${(o.place ?? '').startsWith('top') ? 'column-reverse' : 'column'};gap:10px;width:min(380px,calc(100vw - 32px));overflow:visible`;
  // Showing it again lifts it above any dialog opened since.
  if (tray.matches(':popover-open')) tray.hidePopover(); tray.showPopover();
  const el = h('hk-alert', { tone: o.tone ?? 'info', heading: o.heading, closable: true, raised: true, animation: o.animation, role: o.tone === 'bad' ? 'alert' : 'status' }, message), life = o.duration ?? (o.action ? 10000 : 5000); let timer = 0;
  const away = () => { clearTimeout(timer); el.remove(); if (tray && !tray.childElementCount && tray.matches(':popover-open')) tray.hidePopover(); }, start = () => { if (life > 0) timer = window.setTimeout(away, life); };
  if (o.action) el.append(h('hk-button', { slot: 'actions', size: 'sm', variant: 'outline', onclick: () => { o.action!.run(); away(); } }, o.action.label));
  el.addEventListener('close', away); el.addEventListener('pointerenter', () => clearTimeout(timer)); el.addEventListener('pointerleave', start); tray.append(el); start(); return away;
}
define('hk-dialog', HkDialog); define('hk-drawer', HkDrawer); define('hk-popover', HkPopover); define('hk-tooltip', HkTooltip); define('hk-menu', HkMenu);
