import { Hk, POP, define, float, h, icon, t } from './base';
import { type NavItem } from './layout';
import './layout';

const key = (i: NavItem) => i.value ?? i.href ?? i.label;
const has = (i: NavItem, v: string): boolean => !!v && (key(i) === v || !!i.children?.some(c => has(c, v)));
const safe = (u: string) => (/^\s*(javascript|data|vbscript):/i.test(u) ? '#' : u);
const shown = (b: unknown) => b !== undefined && b !== null && b !== '' && b !== false;

/** How many items fit in a row `avail` pixels wide. When not all of them fit, room is kept for a "More" button `moreWidth` wide. */
export function fitCount(widths: number[], avail: number, moreWidth: number, gap = 0): number {
  const total = widths.reduce((s, w, i) => s + w + (i ? gap : 0), 0);
  if (total <= avail + 0.5) return widths.length;
  let used = moreWidth, n = 0;
  for (const w of widths) { const next = used + gap + w; if (next > avail + 0.5) break; used = next; n++; }
  return n;
}

/** Drop-down and fly-out lists shared by the navigation bar and the rail. */
const MENU = `.ml{list-style:none;margin:0;padding:0;min-width:200px}.mi{display:flex;align-items:center;gap:10px;width:100%;min-height:36px;padding:0 10px;border-radius:calc(var(--hk-control-radius) - 1px);color:var(--hk-text);text-decoration:none;text-align:start;white-space:nowrap;font-weight:400}
.mi:hover{background:color-mix(in srgb,var(--hk-text) 7%,transparent)}.mi:focus-visible{outline-offset:-2px}.mi[aria-current=page]{color:var(--hk-accent);font-weight:600;background:color-mix(in srgb,var(--hk-accent) 11%,transparent)}.mi[aria-disabled=true]{opacity:.45;cursor:not-allowed}.mi svg{color:var(--hk-muted)}.mi[aria-current=page] svg{color:inherit}.mi .lb{flex:1}
.gl{display:block;padding:8px 10px 4px;font-size:.78em;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--hk-muted)}.ml>li+li>.gl{margin-top:4px;padding-top:10px;border-top:1px solid var(--hk-line)}.ml .ml{min-width:0}.ml .ml .mi{padding-inline-start:18px}
.mb{flex:none;padding:0 7px;border-radius:9px;font-size:.82em;font-weight:600;line-height:18px;color:var(--hk-good);background:color-mix(in srgb,var(--hk-good) 13%,var(--hk-surface))}`;

/** A list for a drop-down: leaves are links or buttons, items with children become a heading over their own items. */
function menu(items: NavItem[], value: string, label?: string): HTMLElement {
  const ul = h('ul', { class: 'ml' });
  if (label) ul.append(h('li', {}, h('span', { class: 'gl' }, label)));
  for (const i of items) {
    const k = key(i);
    if (i.children?.length) { ul.append(h('li', {}, h('span', { class: 'gl' }, i.label), menu(i.children, value))); continue; }
    if (i.group) continue;
    const a = i.href ? h('a', { class: 'mi', href: safe(i.href), 'data-k': k }) : h('button', { type: 'button', class: 'mi', 'data-k': k });
    if (k === value) a.setAttribute('aria-current', 'page'); if (i.disabled) a.setAttribute('aria-disabled', 'true');
    if (i.icon) a.append(icon(i.icon)); a.append(h('span', { class: 'lb' }, i.label)); if (shown(i.badge)) a.append(h('span', { class: 'mb' }, String(i.badge)));
    ul.append(h('li', {}, a));
  }
  return ul;
}
/** Arrow keys, Home and End inside an open drop-down. Returns true when the key was used. */
function moveIn(pop: HTMLElement, active: Element | null, k: string): boolean {
  const all = [...pop.querySelectorAll<HTMLElement>('.mi:not([aria-disabled=true])')], i = all.indexOf(active as HTMLElement);
  if (!all.length) return false;
  if (k === 'ArrowDown') all[(i + 1) % all.length].focus(); else if (k === 'ArrowUp') all[(i - 1 + all.length) % all.length].focus();
  else if (k === 'Home') all[0].focus(); else if (k === 'End') all[all.length - 1].focus(); else return false;
  return true;
}

// ---- Navigation bar ---------------------------------------------------------------
const MORE = '__more';
/** A horizontal bar across the top of an app or site: brand, links with drop-down menus, and actions at the end. Items that do not fit move into a More menu; on narrow screens the links fold into a menu button that opens a side panel. */
export class HkNavbar extends Hk {
  static props = { items: ['j'], value: ['s'], label: ['s', 'Main'], breakpoint: ['n', 720], open: ['b'], align: ['s', 'start'], flat: ['b'] } as any;
  static css = POP + MENU + `:host{display:block}.bar{display:flex;align-items:center;gap:12px;min-height:var(--hk-navbar-height,56px);padding:0 16px;background:var(--hk-surface);border-bottom:1px solid var(--hk-line)}:host([flat]) .bar{min-height:0;padding:0;background:none;border:0}
.brand{display:flex;align-items:center;gap:8px;flex:none;font-weight:700}.acts{display:flex;align-items:center;gap:8px;flex:none}
nav{flex:1 1 0;min-width:0;overflow:clip;overflow-clip-margin:6px}.list{display:flex;align-items:center;gap:2px;margin:0;padding:0;list-style:none}:host([align=center]) .list{justify-content:center}:host([align=end]) .list{justify-content:flex-end}.list>li{flex:none}
.t{position:relative;display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 12px;border-radius:var(--hk-control-radius);color:var(--hk-text);text-decoration:none;font-weight:500;white-space:nowrap;transition:background-color var(--hk-duration),color var(--hk-duration)}.t:hover,.t[aria-expanded=true]{background:color-mix(in srgb,var(--hk-text) 6%,transparent)}.t svg{color:var(--hk-muted)}
.t:is([aria-current=page],.on){color:var(--hk-accent);font-weight:600}.t:is([aria-current=page],.on) svg{color:inherit}.t:is([aria-current=page],.on)::after{content:"";position:absolute;inset-inline:12px;bottom:0;height:2.5px;border-radius:2px;background:var(--hk-accent);animation:bar calc(var(--hk-duration) * 2) cubic-bezier(.2,.8,.2,1)}@keyframes bar{from{transform:scaleX(0);opacity:0}}
.t[aria-disabled=true]{opacity:.45;cursor:not-allowed}.ch{transition:transform var(--hk-duration)}.t[aria-expanded=true] .ch{transform:rotate(180deg)}.mb.t-b{margin-inline-start:2px}
.burger{display:none;place-items:center;flex:none;width:36px;height:36px;border-radius:var(--hk-control-radius);color:var(--hk-text)}.burger:hover,.x:hover{background:color-mix(in srgb,var(--hk-text) 7%,transparent)}:host([narrow]) .burger{display:grid}:host([narrow]) .list{display:none}:host([flat][narrow]) .burger{margin-inline-start:-6px}
.dr{position:fixed;inset:0 auto 0 0;width:min(320px,86vw);max-width:none;height:100dvh;max-height:none;margin:0;padding:12px;overflow:auto;color:var(--hk-text);background:var(--hk-surface);border:0;box-shadow:var(--hk-sh-2)}:host(:dir(rtl)) .dr{inset:0 0 0 auto}.dr[open]{animation:in calc(var(--hk-duration) * 2) cubic-bezier(.2,.8,.2,1)}@keyframes in{from{transform:translateX(calc(-100% * var(--d,1)))}}:host(:dir(rtl)){--d:-1}.dr::backdrop{background:#0d1714;opacity:.4}
.dh{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 4px 12px;font-weight:700}.x{display:grid;place-items:center;width:36px;height:36px;border-radius:var(--hk-control-radius)}
@media (prefers-reduced-motion:reduce){.t::after,.dr[open]{animation:none}}`;
  /** Links: `{ label, value, href, icon, badge, disabled, children }`, the same shape as `hk-nav`. Items with `children` open a drop-down. */ declare items: NavItem[] | undefined;
  /** The current page: marked, and its parent too. */ declare value: string; /** Name of the navigation for screen readers. */ declare label: string;
  /** Below this width in pixels the links fold into a menu button. */ declare breakpoint: number; /** The side panel is showing (narrow screens). */ declare open: boolean;
  /** Where the links sit: `start`, `center` or `end`. */ declare align: 'start' | 'center' | 'end';
  /** No background, border or padding of its own, for use inside a layout header. */ declare flat: boolean;
  private off?: () => void; private at = ''; private ro?: ResizeObserver; private cut = 0;
  protected build() {
    this.root.innerHTML = `<div class="bar" part="bar"><button class="burger" type="button" aria-controls="d" aria-expanded="false"></button><div class="brand" part="brand"><slot name="brand"></slot></div><nav part="nav"><ul class="list"></ul></nav><div class="acts" part="actions"><slot name="actions"></slot></div></div><div class="pop" id="p" part="popup"></div><dialog id="d" class="dr" part="drawer"><div class="dh"><span class="dt"></span><button class="x" type="button"></button></div><hk-nav class="dn"></hk-nav></dialog>`;
    this.$('.x').append(icon('close'));
    const dlg = this.$<HTMLDialogElement>('dialog'), dn = this.$('.dn');
    dlg.addEventListener('close', () => { if (this.open) this.open = false; });
    dlg.addEventListener('click', e => { if (e.target === dlg) this.open = false; });
    dn.addEventListener('change', e => { e.stopPropagation(); this.choose((e as CustomEvent).detail); this.open = false; });
    dn.addEventListener('toggle', e => e.stopPropagation());
    for (const s of this.root.querySelectorAll('slot')) s.addEventListener('slotchange', () => this.refresh());
    this.root.addEventListener('click', e => {
      const el = e.target as Element;
      if (el.closest('.burger')) { this.open = !this.open; return; }
      if (el.closest('.x')) { this.open = false; return; }
      const trig = el.closest<HTMLElement>('[data-t]');
      if (trig) { if (this.at === trig.dataset.t) this.close(); else this.show(trig, (e as MouseEvent).detail === 0); return; }
      const a = el.closest<HTMLElement>('[data-k]'); if (!a || !this.root.contains(a)) return;
      if (a.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
      const inPop = !!a.closest('.pop'), back = inPop ? this.trigger() : null;
      this.choose(a.dataset.k!); if (inPop) { this.close(); back?.focus(); }
    });
    this.$('.pop').addEventListener('focusout', e => { const r = (e as FocusEvent).relatedTarget as Node | null; if (r && !this.$('.pop').contains(r) && r !== this.trigger()) this.close(); });
    this.root.addEventListener('keydown', e => {
      const k = (e as KeyboardEvent).key, el = this.root.activeElement as HTMLElement | null; if (!el) return;
      if (el.closest('.pop')) {
        if (moveIn(this.$('.pop'), el, k)) { e.preventDefault(); return; }
        if (k === 'Escape' || k === 'Tab') { const back = this.trigger(); this.close(); if (k === 'Escape') { e.preventDefault(); back?.focus(); } }
        if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); const back = this.trigger(); this.close(); if (back) this.step(back, k, true); }
        return;
      }
      if (!el.classList.contains('t')) return;
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'Home' || k === 'End') { e.preventDefault(); this.step(el, k, false); }
      else if (k === 'ArrowDown' && el.dataset.t) { e.preventDefault(); this.show(el, true); }
      else if (k === 'Escape' && this.at) { e.preventDefault(); this.close(); }
    });
  }
  /** Move to the next or previous link in the bar; `reopen` opens its drop-down when it has one. */
  private step(from: HTMLElement, k: string, reopen: boolean) {
    const tops = [...this.root.querySelectorAll<HTMLElement>('.list>li:not([hidden])>.t')], i = tops.indexOf(from), rtl = getComputedStyle(this).direction === 'rtl';
    const fwd = (k === 'ArrowRight') !== rtl, to = k === 'Home' ? tops[0] : k === 'End' ? tops[tops.length - 1] : tops[(i + (fwd ? 1 : tops.length - 1)) % tops.length];
    to?.focus(); if (reopen && to?.dataset.t) this.show(to, true);
  }
  private find(list: NavItem[], k: string): NavItem | undefined { for (const i of list) { if (key(i) === k) return i; const c = i.children && this.find(i.children, k); if (c) return c; } }
  private trigger() { return this.at ? this.root.querySelector<HTMLElement>(`[data-t="${CSS.escape(this.at)}"]`) : null; }
  private choose(k: string) { if (k !== this.value) { this.value = k; this.emit('change', k); } }
  private show(trig: HTMLElement, focus: boolean) {
    this.close(); const k = trig.dataset.t!, pop = this.$('.pop'), top = (this.items ?? []).filter(i => !i.group || i.children?.length);
    pop.replaceChildren(menu(k === MORE ? top.slice(this.cut) : this.find(this.items ?? [], k)?.children ?? [], this.value));
    this.at = k; trig.setAttribute('aria-expanded', 'true');
    this.off = float(trig, pop, { side: 'bottom', align: 'start', onAway: () => this.close() });
    if (focus) (pop.querySelector<HTMLElement>('.mi[aria-current=page]') ?? pop.querySelector<HTMLElement>('.mi:not([aria-disabled=true])'))?.focus();
  }
  /** Close any open drop-down. */
  close() { this.off?.(); this.off = undefined; this.trigger()?.setAttribute('aria-expanded', 'false'); this.at = ''; }
  protected mounted() {
    this.ro ??= new ResizeObserver(() => { const n = this.clientWidth > 0 && this.clientWidth < this.breakpoint; if (n !== this.hasAttribute('narrow')) this.refresh(); else this.fit(); });
    this.ro.observe(this); this.ro.observe(this.$('nav'));
  }
  protected unmounted() { this.ro?.disconnect(); this.close(); }
  /** Hide the links that do not fit and show them under More instead. */
  private fit() {
    if (this.hasAttribute('narrow')) return;
    const lis = [...this.root.querySelectorAll<HTMLElement>('.list>li')], more = lis.pop(); if (!more) return;
    for (const l of lis) l.hidden = false; more.hidden = false;
    const ws = lis.map(l => l.offsetWidth), gap = parseFloat(getComputedStyle(this.$('.list')).columnGap) || 0;
    const n = fitCount(ws, this.$('nav').clientWidth, more.offsetWidth, gap);
    lis.forEach((l, i) => { l.hidden = i >= n; }); more.hidden = n >= lis.length; this.cut = n;
    const top = (this.items ?? []).filter(i => !i.group || i.children?.length);
    more.firstElementChild!.classList.toggle('on', top.slice(n).some(i => has(i, this.value)));
    const open = this.trigger(); if (open && open.closest('li')!.hidden) this.close();
  }
  protected update() {
    this.close();
    const narrow = this.clientWidth > 0 && this.clientWidth < this.breakpoint; this.toggleAttribute('narrow', narrow);
    const list = this.$('.list'), items = (this.items ?? []).filter(i => !i.group || i.children?.length);
    list.replaceChildren(...items.map(i => {
      const k = key(i), kids = !!i.children?.length;
      const a = kids ? h('button', { type: 'button', class: `t${has(i, this.value) ? ' on' : ''}`, 'data-t': k, 'aria-expanded': 'false', 'aria-haspopup': 'true', 'aria-controls': 'p' })
        : i.href ? h('a', { class: 't', href: safe(i.href), 'data-k': k }) : h('button', { type: 'button', class: 't', 'data-k': k });
      if (!kids && k === this.value) a.setAttribute('aria-current', 'page'); if (i.disabled) a.setAttribute('aria-disabled', 'true');
      if (i.icon) a.append(icon(i.icon)); a.append(h('span', {}, i.label)); if (shown(i.badge)) a.append(h('span', { class: 'mb t-b' }, String(i.badge)));
      if (kids) { const c = icon('down', 14); c.classList.add('ch'); a.append(c); }
      return h('li', {}, a);
    }));
    const more = h('button', { type: 'button', class: 't', 'data-t': MORE, 'aria-expanded': 'false', 'aria-haspopup': 'true', 'aria-controls': 'p' }, h('span', {}, t('More')));
    const c = icon('down', 14); c.classList.add('ch'); more.append(c); list.append(h('li', { hidden: true }, more));
    this.$('nav').setAttribute('aria-label', this.label);
    const fill = (n: string) => !!this.querySelector(`:scope > [slot=${n}]`); this.$('.brand').hidden = !fill('brand'); this.$('.acts').hidden = !fill('actions');
    // In the header of a hk-layout that has its own side-menu button, this button shows "more" so the two are told apart.
    const host = this.parentElement, twin = host?.localName === 'hk-layout' && this.slot === 'header' && !!host.querySelector(':scope > [slot=sider]') && !(host as any).notrigger;
    const b = this.$('.burger'); if (b.dataset.i !== String(twin)) { b.dataset.i = String(twin); b.replaceChildren(icon(twin ? 'more' : 'menu', 18)); } b.setAttribute('aria-label', t(twin ? 'More pages' : 'Open menu')); b.setAttribute('aria-expanded', String(this.open && narrow)); b.hidden = !items.length;
    this.$('.x').setAttribute('aria-label', t('Close menu')); this.$('.dt').textContent = this.label;
    const dn = this.$('.dn') as any; dn.items = this.items; dn.value = this.value; dn.label = this.label;
    const dlg = this.$<HTMLDialogElement>('dialog'); dlg.setAttribute('aria-label', this.label);
    if (this.open && narrow && !dlg.open && this.isConnected) dlg.showModal(); else if ((!this.open || !narrow) && dlg.open) { dlg.close(); if (!narrow && this.open) this.open = false; b.focus(); }
    this.fit();
  }
}

// ---- Navigation rail ---------------------------------------------------------------
/** A narrow vertical bar of icons with their names underneath, like the side rail of a desktop or tablet app. Items with children open a panel beside it. */
export class HkNavRail extends Hk {
  static props = { items: ['j'], bottom: ['j'], value: ['s'], label: ['s', 'Main'], nolabels: ['b'] } as any;
  static css = POP + MENU + `:host{display:flex;flex-direction:column;width:var(--hk-rail-width,80px);height:100%;min-height:0;padding:8px 0}
.hd,.ft{display:flex;flex-direction:column;align-items:center;gap:8px;flex:none;padding:4px 0 10px}.ft{padding:10px 0 4px}nav{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;overflow:auto;scrollbar-width:none;padding:2px 4px}
nav ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}.bot{margin-top:auto;padding-top:10px}.bot:empty{display:none}.sep{height:1px;margin:4px 14px;background:var(--hk-line)}
.ri{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;width:100%;padding:4px 2px;border-radius:var(--hk-control-radius);color:var(--hk-muted);text-decoration:none;font-size:.75em;font-weight:500;line-height:1.25}.ri:focus-visible{outline-offset:-2px}.ri:hover{color:var(--hk-text)}.ri:hover .ic{background:color-mix(in srgb,var(--hk-text) 7%,transparent)}
.ic{position:relative;display:grid;place-items:center;width:52px;height:30px;border-radius:15px;font-size:1.25em;font-weight:650;transition:background-color calc(var(--hk-duration) * 2)}.ic svg{width:20px;height:20px}
.ri:is([aria-current=page],.on){color:var(--hk-accent);font-weight:650}.ri:is([aria-current=page],.on) .ic{background:color-mix(in srgb,var(--hk-accent) 14%,transparent);animation:pill calc(var(--hk-duration) * 2.4) cubic-bezier(.3,1.4,.5,1)}@keyframes pill{from{transform:scaleX(.4);opacity:.4}}
.ri[aria-expanded=true] .ic{background:color-mix(in srgb,var(--hk-text) 9%,transparent)}.ri[aria-disabled=true]{opacity:.45;cursor:not-allowed}
.lb{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}:host([nolabels]) .lb{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}:host([nolabels]) .ic{width:44px;height:40px;border-radius:12px}
.b{position:absolute;top:-3px;inset-inline-start:calc(50% + 6px);min-width:16px;height:16px;padding:0 4px;border-radius:8px;font-size:.78rem;font-weight:650;line-height:16px;color:#fff;background:var(--hk-danger)}.b.dot{min-width:8px;width:8px;height:8px;padding:0;top:1px;inset-inline-start:calc(50% + 10px)}
@media (prefers-reduced-motion:reduce){.ic{animation:none!important}}`;
  /** Destinations, the same shape as `hk-nav`. An item with `children` (or a group with an `icon`) opens a panel beside the rail; a group without an icon puts its items straight in the rail under a divider. A `badge` of `""` shows a dot. */ declare items: NavItem[] | undefined;
  /** Items pinned to the bottom of the rail, such as Settings or Help. */ declare bottom: NavItem[] | undefined;
  declare value: string; declare label: string; /** Icons only; the names show as tooltips and are still read by screen readers. */ declare nolabels: boolean;
  private off?: () => void; private at = '';
  protected build() {
    this.root.innerHTML = '<div class="hd" part="header"><slot name="header"></slot></div><nav part="nav"><ul class="top"></ul><ul class="bot"></ul></nav><div class="ft" part="footer"><slot name="footer"></slot></div><div class="pop" part="popup"></div>';
    for (const s of this.root.querySelectorAll('slot')) s.addEventListener('slotchange', () => this.refresh());
    this.root.addEventListener('click', e => {
      const a = (e.target as Element).closest<HTMLElement>('[data-k]'); if (!a || !this.root.contains(a)) return;
      if (a.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
      const k = a.dataset.k!;
      if (a.hasAttribute('aria-expanded')) { if (this.at === k) this.close(); else this.fly(a, (e as MouseEvent).detail === 0); return; }
      const back = a.closest('.pop') ? this.anchor() : null; this.close(); back?.focus();
      if (k !== this.value) { this.value = k; this.emit('change', k); }
    });
    this.$('.pop').addEventListener('focusout', e => { const r = (e as FocusEvent).relatedTarget as Node | null; if (r && !this.$('.pop').contains(r) && r !== this.anchor()) this.close(); });
    this.root.addEventListener('keydown', e => {
      const k = (e as KeyboardEvent).key, el = this.root.activeElement as HTMLElement | null; if (!el) return;
      const rtl = getComputedStyle(this).direction === 'rtl', out = rtl ? 'ArrowLeft' : 'ArrowRight', back = rtl ? 'ArrowRight' : 'ArrowLeft';
      if (el.closest('.pop')) {
        if (moveIn(this.$('.pop'), el, k)) { e.preventDefault(); return; }
        if (k === 'Escape' || k === back) { e.preventDefault(); const a = this.anchor(); this.close(); a?.focus(); } else if (k === 'Tab') this.close();
        return;
      }
      if (!el.classList.contains('ri')) return;
      const all = [...this.root.querySelectorAll<HTMLElement>('nav .ri')], i = all.indexOf(el);
      const to = k === 'ArrowDown' ? all[(i + 1) % all.length] : k === 'ArrowUp' ? all[(i - 1 + all.length) % all.length] : k === 'Home' ? all[0] : k === 'End' ? all[all.length - 1] : null;
      if (to) { e.preventDefault(); to.focus(); } else if (k === out && el.hasAttribute('aria-expanded')) { e.preventDefault(); this.fly(el, true); } else if (k === 'Escape' && this.at) { e.preventDefault(); this.close(); }
    });
  }
  private find(list: NavItem[], k: string): NavItem | undefined { for (const i of list) { if (key(i) === k) return i; const c = i.children && this.find(i.children, k); if (c) return c; } }
  private anchor() { return this.at ? this.root.querySelector<HTMLElement>(`nav [data-k="${CSS.escape(this.at)}"]`) : null; }
  private fly(a: HTMLElement, focus: boolean) {
    this.close(); const k = a.dataset.k!, it = this.find([...this.items ?? [], ...this.bottom ?? []], k), pop = this.$('.pop');
    pop.replaceChildren(menu(it?.children ?? [], this.value, it?.label)); this.at = k; a.setAttribute('aria-expanded', 'true');
    this.off = float(a, pop, { side: 'right', align: 'start', onAway: () => this.close() });
    if (focus) (pop.querySelector<HTMLElement>('.mi[aria-current=page]') ?? pop.querySelector<HTMLElement>('.mi:not([aria-disabled=true])'))?.focus();
  }
  /** Close the panel beside the rail. */
  close() { this.off?.(); this.off = undefined; this.anchor()?.setAttribute('aria-expanded', 'false'); this.at = ''; }
  protected unmounted() { this.close(); }
  private draw(list: NavItem[], ul: HTMLElement) {
    for (const i of list) {
      if (i.group && !i.icon) { if (ul.childElementCount) ul.append(h('li', { class: 'sep', 'aria-hidden': 'true' })); this.draw(i.children ?? [], ul); continue; }
      const k = key(i), kids = !!i.children?.length, b = i.badge, dot = b === '' || b === (true as any), counted = shown(b) && !dot;
      const a = kids || !i.href ? h('button', { type: 'button', class: `ri${kids && has(i, this.value) ? ' on' : ''}`, 'data-k': k, 'aria-expanded': kids ? 'false' : undefined, 'aria-haspopup': kids ? 'true' : undefined })
        : h('a', { class: 'ri', href: safe(i.href!), 'data-k': k });
      if (!kids && k === this.value) a.setAttribute('aria-current', 'page'); if (i.disabled) a.setAttribute('aria-disabled', 'true');
      if (this.nolabels) a.setAttribute('title', i.label); if (counted) a.setAttribute('aria-label', `${i.label} (${b})`);
      const ic = h('span', { class: 'ic', 'aria-hidden': 'true' }, i.icon ? icon(i.icon) : i.label.slice(0, 1).toUpperCase());
      if (counted || dot) ic.append(h('span', { class: `b${dot ? ' dot' : ''}` }, counted ? String(b) : ''));
      a.append(ic, h('span', { class: 'lb' }, i.label)); ul.append(h('li', {}, a));
    }
  }
  protected update() {
    this.close();
    const top = this.$('.top'), bot = this.$('.bot'); top.replaceChildren(); bot.replaceChildren();
    this.draw(this.items ?? [], top); this.draw(this.bottom ?? [], bot);
    this.$('nav').setAttribute('aria-label', this.label);
    const fill = (n: string) => !!this.querySelector(`:scope > [slot=${n}]`); this.$('.hd').hidden = !fill('header'); this.$('.ft').hidden = !fill('footer');
  }
}
for (const [n, c] of Object.entries({ navbar: HkNavbar, navrail: HkNavRail })) define(`hk-${n}`, c);
