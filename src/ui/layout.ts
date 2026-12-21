import { Hk, POP, define, float, h, icon, t } from './base';

export interface NavItem { label: string; value?: string; href?: string; icon?: string; badge?: string | number; disabled?: boolean; /** A heading with items under it. With `collapsible` on the nav it folds; in icons-only mode a group with an `icon` becomes one button whose items open beside it. */ group?: boolean; children?: NavItem[] }
const key = (i: NavItem) => i.value ?? i.href ?? i.label;
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Side menu for an app or a documentation site: groups, nested items, badges, a filter, and an icons-only mode. Put a logo in the `header` slot and the signed-in user in the `footer` slot to make it a full-height bar. */
export class HkNav extends Hk {
  static props = { items: ['j'], value: ['s'], filter: ['s'], collapsed: ['b'], label: ['s', 'Main'], collapsible: ['b'], persist: ['s'], counts: ['b'], groups: ['s', 'tinted'] } as any;
  static css = POP + `:host{display:flex;flex-direction:column;min-height:0}.hd,.ft{flex:none}.hd{padding:2px 4px 12px}.ft{margin-top:auto;padding:12px 4px 2px;border-top:1px solid var(--hk-line)}:host([framed]) nav{flex:1 1 auto;min-height:0;overflow:auto;scrollbar-width:thin;margin:-3px;padding:3px}ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}.i{display:flex;align-items:center;gap:10px;width:100%;min-height:38px;padding:0 12px;border-radius:var(--hk-control-radius);color:var(--hk-text);text-decoration:none;text-align:start;transition:background-color var(--hk-duration)}
.i:hover{background:color-mix(in srgb,var(--hk-text) 6%,transparent)}.i:is([aria-current=page],[aria-current=true]){color:var(--hk-accent);font-weight:600;background:color-mix(in srgb,var(--hk-accent) 11%,transparent)}.i[aria-current=true] svg{color:inherit}.pop .gl.ft{display:block;margin:4px 12px 6px}.i[aria-disabled=true]{opacity:.45;cursor:not-allowed}.i svg{color:var(--hk-muted)}.i[aria-current=page] svg{color:inherit}
.lb{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.b{flex:none;padding:0 7px;border-radius:9px;font-size:.82em;font-weight:600;line-height:18px;color:var(--hk-good);background:color-mix(in srgb,var(--hk-good) 13%,var(--hk-surface))}
.gl{display:block;margin:16px 12px 6px;font-size:.92em;color:var(--hk-muted)}li:first-child>.gl{margin-top:4px}.ch{transition:transform var(--hk-duration)}[aria-expanded=false] .ch{transform:rotate(-90deg)}:host(:dir(rtl)) [aria-expanded=false] .ch{transform:rotate(90deg)}.sub{margin-top:2px}.none{padding:12px;color:var(--hk-muted)}
:host([collapsed]) nav :is(.lb,.b,.gl,.ch,.sub){display:none}:host([collapsed]) nav .i{justify-content:center;width:40px;padding:0}:host([collapsed]) nav li.g{border-top:1px solid var(--hk-line);padding-top:4px;margin-top:4px}.pop{min-width:200px}
.gh{display:flex;align-items:center;gap:8px;width:100%;margin:12px 0 4px;padding:6px 12px;border-radius:var(--hk-control-radius);font-size:.92em;font-weight:600;color:var(--hk-muted);text-align:start;transition:color var(--hk-duration),background-color var(--hk-duration)}li:first-child>.gh{margin-top:2px}.gh:hover{color:var(--hk-text);background:color-mix(in srgb,var(--hk-text) 5%,transparent)}.gh .lb{text-transform:none;letter-spacing:.01em}.gh svg{color:inherit}
.n{flex:none;min-width:22px;padding:0 6px;border-radius:9px;font-size:.8em;line-height:18px;text-align:center;color:var(--hk-muted);background:color-mix(in srgb,var(--hk-text) 7%,transparent);transition:opacity var(--hk-duration)}.g:not(.shut) .gh .n{background:none}
.hk{display:grid;grid-template-rows:1fr;transition:grid-template-rows calc(var(--hk-duration) * 1.8) cubic-bezier(.2,.8,.2,1),opacity calc(var(--hk-duration) * 1.8),visibility 0s}.hk>div{min-height:0;overflow:hidden}.shut>.hk{grid-template-rows:0fr;opacity:0;visibility:hidden;transition:grid-template-rows calc(var(--hk-duration) * 1.8) cubic-bezier(.2,.8,.2,1),opacity calc(var(--hk-duration) * 1.8),visibility 0s calc(var(--hk-duration) * 1.8)}.shut>.gh .ch{transform:rotate(-90deg)}:host(:dir(rtl)) .shut>.gh .ch{transform:rotate(90deg)}
.i{position:relative}.i[aria-current=page]::before{content:"";position:absolute;inset-block:8px;inset-inline-start:0;width:3px;border-radius:3px;background:var(--hk-accent);animation:mark calc(var(--hk-duration) * 2) cubic-bezier(.2,.8,.2,1)}@keyframes mark{from{transform:scaleY(0);opacity:0}}
.sub{animation:open calc(var(--hk-duration) * 1.6) cubic-bezier(.2,.8,.2,1)}@keyframes open{from{opacity:0;transform:translateY(-4px)}}
:host{--hk-nav-group:color-mix(in srgb,var(--hk-accent) 82%,var(--hk-text));--hk-nav-group-bg:color-mix(in srgb,var(--hk-accent) 8%,transparent);--hk-nav-child:color-mix(in srgb,var(--hk-text) 80%,var(--hk-muted));--hk-nav-guide:color-mix(in srgb,var(--hk-accent) 22%,var(--hk-line))}
:host(:not([groups=plain])) :is(.gh,.gl){color:var(--hk-nav-group);font-size:.8em;font-weight:700;text-transform:uppercase;letter-spacing:.07em}:host(:not([groups=plain])) .gh{min-height:34px;background:var(--hk-nav-group-bg)}:host(:not([groups=plain])) .gh:hover{color:var(--hk-nav-group);background:color-mix(in srgb,var(--hk-accent) 15%,transparent)}:host(:not([groups=plain])) .gh .lb{text-transform:inherit;letter-spacing:inherit}:host(:not([groups=plain])) .gh .n{color:var(--hk-nav-group);background:color-mix(in srgb,var(--hk-accent) 14%,transparent);letter-spacing:0}:host(:not([groups=plain])) .g:not(.shut) .gh .n{background:color-mix(in srgb,var(--hk-accent) 14%,transparent)}
:host(:not([groups=plain])) :is(.g>.hk>div>ul,.g>ul){margin-inline-start:18px;padding-inline-start:6px;border-inline-start:1.5px solid var(--hk-nav-guide)}:host(:not([groups=plain])) .g .i:not([aria-current=page]){color:var(--hk-nav-child)}:host(:not([groups=plain])) .g .i[aria-current=page]::before{inset-inline-start:-7.5px;inset-block:6px}
:host(:not([groups=plain])) .i[aria-expanded]{font-weight:600}:host(:not([groups=plain])) .sub .i:not([aria-current=page]){color:var(--hk-nav-child)}
:host([collapsed]) nav :is(.g>.hk>div>ul,.g>ul){margin:0;padding:0;border:0}
@media (prefers-reduced-motion:reduce){.hk,.sub,.i::before{transition:none;animation:none}}`;
  declare items: NavItem[] | undefined; declare value: string; /** Show only items whose label contains this text. */ declare filter: string; /** Icons only; nested items open in a small panel. */ declare collapsed: boolean; declare label: string;
  /** Group headings fold and unfold their items. */ declare collapsible: boolean;
  /** Remember which groups are folded, under this key in localStorage. */ declare persist: string;
  /** Show how many items each group holds. */ declare counts: boolean;
  /** `tinted` (the default) sets group headings apart in the accent colour, with their items indented on a guide line; `plain` draws headings as quiet text. Colours: --hk-nav-group, --hk-nav-group-bg, --hk-nav-child, --hk-nav-guide. */ declare groups: 'tinted' | 'plain';
  private shut = new Set<string>(); private loaded = '';
  private open = new Set<string>(); private last = ''; private flyOff?: () => void;
  protected build() {
    this.root.innerHTML = '<div class="hd" part="header" hidden><slot name="header"></slot></div><nav part="nav"></nav><div class="ft" part="footer" hidden><slot name="footer"></slot></div><div class="pop" part="popup"></div>';
    // Header and footer slots: a logo above the menu and, say, the signed-in user pinned below it; the menu scrolls between them.
    for (const s of this.root.querySelectorAll('slot')) s.addEventListener('slotchange', () => { const hd = !!this.querySelector(':scope > [slot=header]'), ft = !!this.querySelector(':scope > [slot=footer]'); this.$('.hd').hidden = !hd; this.$('.ft').hidden = !ft; this.toggleAttribute('framed', hd || ft); });
    this.root.addEventListener('click', e => {
      const g = (e.target as Element).closest<HTMLElement>('[data-g]'); if (g) { this.fold(g.dataset.g!); return; }
      const a = (e.target as Element).closest<HTMLElement>('[data-k]'); if (!a) return; const k = a.dataset.k!;
      if (a.hasAttribute('aria-expanded')) { if (this.collapsed && !a.closest('.pop')) return this.fly(a, k); if (this.open.has(k)) this.open.delete(k); else this.open.add(k); this.update(); return; }
      if (a.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
      this.closeFly(); if (k !== this.value) { this.value = k; this.emit('change', k); }
    });
  }
  /** Fold or unfold one group in place, so the change can animate. */
  fold(k: string, open = this.shut.has(k)) {
    if (open) this.shut.delete(k); else this.shut.add(k);
    const li = [...this.root.querySelectorAll<HTMLElement>('li.g')].find(l => l.dataset.key === k);
    if (li) { li.classList.toggle('shut', !open); li.querySelector('.gh')?.setAttribute('aria-expanded', String(open)); li.querySelector('.hk')?.toggleAttribute('inert', !open); }
    if (this.persist) try { localStorage.setItem(this.persist, JSON.stringify([...this.shut])); } catch { /* storage off */ }
    this.emit('toggle', { group: k, open });
  }
  /** Fold every group (`false`) or open them all (`true`). */
  foldAll(open: boolean) { for (const i of this.items ?? []) if (i.group) this.fold(key(i), open); }
  private leaves(i: NavItem): number { return i.children?.length ? i.children.reduce((n, c) => n + this.leaves(c), 0) : 1; }
  private find(list: NavItem[], k: string): NavItem | undefined { for (const i of list) { if (key(i) === k) return i; const c = i.children && this.find(i.children, k); if (c) return c; } }
  private fly(anchor: HTMLElement, k: string) { const it = this.find(this.items ?? [], k), p = this.$('.pop'); this.closeFly(); p.replaceChildren(...(it?.group ? [h('span', { class: 'gl ft' }, it.label)] : []), this.list(it?.children ?? [], 0, '')); this.flyOff = float(anchor, p, { side: 'right', onAway: () => this.closeFly() }); p.querySelector<HTMLElement>('.i')?.focus(); }
  private closeFly() { this.flyOff?.(); this.flyOff = undefined; }
  private hit(i: NavItem, q: string): boolean { return !q || i.label.toLowerCase().includes(q) || !!i.children?.some(c => this.hit(c, q)); }
  private has(i: NavItem, v: string): boolean { return key(i) === v || !!i.children?.some(c => this.has(c, v)); }
  private list(items: NavItem[], depth: number, q: string): HTMLElement {
    const ul = h('ul', { class: depth ? 'sub' : '' });
    for (const i of items) {
      if (!this.hit(i, q)) continue; const k = key(i), inner = q && i.label.toLowerCase().includes(q) ? '' : q;
      if (i.group) {
        const id = `g-${k}`.replace(/\W/g, '-');
        if (this.collapsed && i.icon && !depth) { const b = h('button', { type: 'button', class: 'i', 'data-k': k, 'aria-expanded': 'false', title: i.label, 'aria-label': i.label }); b.append(icon(i.icon)); if (i.children?.some(c => this.has(c, this.value))) b.setAttribute('aria-current', 'true'); ul.append(h('li', { class: 'g' }, b)); continue; }
        if (!this.collapsible || this.collapsed) { ul.append(h('li', { class: 'g' }, h('span', { class: 'gl', id }, i.label), this.list(i.children ?? [], depth, inner))); continue; }
        const open = !!q || !this.shut.has(k), head = h('button', { type: 'button', class: 'gh', id, 'data-g': k, 'aria-expanded': String(open), 'aria-controls': `${id}-l` });
        if (i.icon) head.append(icon(i.icon)); head.append(h('span', { class: 'lb' }, i.label)); if (this.counts) head.append(h('span', { class: 'n', 'aria-label': t('{0} items', this.leaves(i)) }, String(this.leaves(i)))); const c = icon('down', 14); c.classList.add('ch'); head.append(c);
        const body = h('div', { class: 'hk', id: `${id}-l`, role: 'group', 'aria-labelledby': id }, h('div', {}, this.list(i.children ?? [], depth, inner))); if (!open) body.setAttribute('inert', '');
        ul.append(h('li', { class: `g${open ? '' : ' shut'}`, 'data-key': k }, head, body)); continue;
      }
      const kids = !!i.children?.length, on = kids && (this.open.has(k) || !!q), pad = `padding-inline-start:${12 + depth * 16}px`;
      const a = kids || !i.href ? h('button', { type: 'button', class: 'i', 'data-k': k, style: pad, 'aria-expanded': kids ? String(on) : undefined, 'aria-current': !kids && k === this.value ? 'page' : undefined, 'aria-disabled': i.disabled ? 'true' : undefined, title: this.collapsed ? i.label : undefined })
        : h('a', { class: 'i', href: /^\s*(javascript|data|vbscript):/i.test(i.href!) ? '#' : i.href, 'data-k': k, style: pad, 'aria-current': k === this.value ? 'page' : undefined, 'aria-disabled': i.disabled ? 'true' : undefined, title: this.collapsed ? i.label : undefined });
      if (i.icon) a.append(icon(i.icon)); a.append(h('span', { class: 'lb' }, i.label)); if (i.badge !== undefined && i.badge !== '') a.append(h('span', { class: 'b' }, String(i.badge))); if (kids) { const c = icon('down', 14); c.classList.add('ch'); a.append(c); }
      ul.append(h('li', {}, a, on ? this.list(i.children!, depth + 1, inner) : null));
    }
    return ul;
  }
  protected update() {
    const list = this.items ?? [], q = this.filter.trim().toLowerCase();
    if (this.persist && this.loaded !== this.persist) { this.loaded = this.persist; try { this.shut = new Set(JSON.parse(localStorage.getItem(this.persist) ?? '[]')); } catch { /* storage off or bad value */ } }
    if (this.value !== this.last) { this.last = this.value; const walk = (l: NavItem[]) => { for (const i of l) if (i.children && this.has(i, this.value)) { if (!i.group) this.open.add(key(i)); else this.shut.delete(key(i)); walk(i.children); } }; walk(list); }
    const focus = (this.root.activeElement as HTMLElement | null)?.dataset.k ?? (this.root.activeElement as HTMLElement | null)?.dataset.g, nav = this.$('nav'), body = this.list(list, 0, q);
    nav.setAttribute('aria-label', this.label); nav.replaceChildren(body.childElementCount ? body : h('p', { class: 'none' }, t('No matches')));
    if (focus) nav.querySelector<HTMLElement>(`[data-k="${CSS.escape(focus)}"],[data-g="${CSS.escape(focus)}"]`)?.focus();
  }
  protected unmounted() { this.closeFly(); }
}

export interface AnchorItem { id: string; label: string; level?: number }
/** Table of contents that follows the reader: links to headings on the page, with the one in view marked. */
export class HkAnchor extends Hk {
  static props = { items: ['j'], offset: ['n', 80], label: ['s', 'On this page'] } as any;
  static css = `:host{display:block}p{margin:0 0 8px;padding-inline-start:14px;font-size:.88em;font-weight:600;color:var(--hk-muted)}p:empty{display:none}ul{list-style:none;margin:0;padding:0;border-inline-start:1.5px solid var(--hk-line)}a{display:block;margin-inline-start:-1.5px;padding:4px 14px;border-inline-start:1.5px solid transparent;color:var(--hk-muted);text-decoration:none;font-size:.93em;line-height:1.45;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}a:hover{color:var(--hk-text)}a[aria-current]{color:var(--hk-accent);border-color:var(--hk-accent);font-weight:500}.l2 a{padding-inline-start:26px}.l3 a{padding-inline-start:38px}`;
  declare items: AnchorItem[] | undefined; /** Height of anything fixed at the top of the page, in pixels. */ declare offset: number; declare label: string;
  private at = ''; private frame = 0; private lock = 0;
  protected build() { this.root.innerHTML = '<nav><p></p><ul></ul></nav>'; this.$('ul').addEventListener('click', e => { const a = (e.target as Element).closest<HTMLElement>('a[data-id]'); if (!a) return; e.preventDefault(); this.go(a.dataset.id!); }); }
  /** Scroll to a heading by id. */
  go(id: string) {
    const el = document.getElementById(id); if (!el) return;
    scrollTo({ top: el.getBoundingClientRect().top + scrollY - this.offset, behavior: reduce() ? 'auto' : 'smooth' }); this.lock = performance.now() + 900; this.mark(id);
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); this.emit('change', id);
  }
  private spy = () => { cancelAnimationFrame(this.frame); this.frame = requestAnimationFrame(() => {
    if (performance.now() < this.lock) return; const list = this.items ?? []; let cur = list[0]?.id ?? '';
    for (const i of list) { const el = document.getElementById(i.id); if (el && el.getBoundingClientRect().top - this.offset <= 8) cur = i.id; }
    if (list.length && innerHeight + scrollY >= document.documentElement.scrollHeight - 2 && document.getElementById(list[list.length - 1].id)) cur = list[list.length - 1].id;
    this.mark(cur);
  }); };
  private mark(id: string) { if (id === this.at) return; this.at = id; this.root.querySelectorAll<HTMLElement>('a').forEach(a => { if (a.dataset.id === id) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); }); }
  protected mounted() { addEventListener('scroll', this.spy, { passive: true }); addEventListener('resize', this.spy); }
  protected unmounted() { removeEventListener('scroll', this.spy); removeEventListener('resize', this.spy); cancelAnimationFrame(this.frame); }
  protected update() { this.$('p').textContent = this.label; this.$('nav').setAttribute('aria-label', this.label || t('On this page')); this.$('ul').replaceChildren(...(this.items ?? []).map(i => h('li', { class: `l${i.level ?? 1}` }, h('a', { href: `#${i.id}`, 'data-id': i.id }, i.label)))); this.at = ''; this.spy(); }
}

/** Button that appears once the page (or a box, with `target`) is scrolled down and takes people back to the top. A ring round it fills as they read. */
export class HkBackTop extends Hk {
  static props = { threshold: ['n', 400], label: ['s', 'Back to top'], text: ['s'], target: ['s'], variant: ['s', 'solid'], position: ['s', 'end'], offset: ['n', 32], progress: ['b', true], shape: ['s', 'circle'] } as any;
  static css = `:host{position:fixed;bottom:var(--o);inset-inline-end:var(--o);z-index:30;--o:32px}:host([position=start]){inset-inline:var(--o) auto}:host([position=center]){inset-inline:0;display:flex;justify-content:center;pointer-events:none}:host([position=center]) button{pointer-events:auto}
:host([target]){position:sticky;display:flex;justify-content:flex-end;height:0;inset:auto;bottom:calc(var(--o) + 48px);margin-top:-1px;pointer-events:none}:host([target][position=start]){justify-content:flex-start}:host([target][position=center]){justify-content:center}:host([target]) button{pointer-events:auto;margin-inline:var(--o)}
button{position:relative;display:flex;align-items:center;justify-content:center;gap:8px;min-width:48px;height:48px;padding:0 14px;border-radius:24px;font-weight:600;color:var(--hk-on-accent);background:var(--hk-accent);border:0;box-shadow:0 6px 20px -6px color-mix(in srgb,var(--hk-accent) 75%,transparent),var(--hk-sh-1);transition:opacity var(--hk-duration),transform calc(var(--hk-duration) * 1.5) cubic-bezier(.2,.8,.2,1),visibility var(--hk-duration),background-color var(--hk-duration)}
:host([shape=square]) button{border-radius:var(--hk-radius)}button:hover{background:color-mix(in srgb,var(--hk-accent) 86%,var(--hk-text));transform:translateY(-2px)}button:active{transform:none}
:host([variant=soft]) button{color:var(--hk-accent);background:color-mix(in srgb,var(--hk-accent) 14%,var(--hk-surface));box-shadow:var(--hk-sh-1)}:host([variant=outline]) button{color:var(--hk-text);background:var(--hk-surface);border:1px solid var(--hk-edge);box-shadow:var(--hk-sh-2)}:host(:is([variant=soft],[variant=outline])) button:hover{color:var(--hk-accent);background:color-mix(in srgb,var(--hk-accent) 20%,var(--hk-surface))}
.ring{position:absolute;inset:-5px;width:calc(100% + 10px);height:calc(100% + 10px);pointer-events:none;overflow:visible}.ring rect{fill:none;stroke-width:2.5;stroke-linecap:round}.ring .tr{stroke:color-mix(in srgb,var(--hk-accent) 18%,transparent)}.ring .on{stroke:var(--hk-accent);transition:stroke-dashoffset .1s linear}
.off{opacity:0;visibility:hidden;transform:translateY(16px) scale(.9)}@media (max-width:600px){:host{--o:16px}}`;
  /** How far down, in pixels, before the button shows. */ declare threshold: number;
  /** Name read by screen readers (and the tooltip). */ declare label: string;
  /** Text next to the arrow, such as `Top`. Without it the button is round. */ declare text: string;
  /** CSS selector of the box that scrolls, when it is not the page. Put the element as the last child inside that box. */ declare target: string;
  /** `solid` (default, accent colour), `soft` or `outline`. */ declare variant: 'solid' | 'soft' | 'outline';
  /** Corner: `end` (default), `start` or `center`. */ declare position: 'end' | 'start' | 'center';
  /** Distance from the edges, in pixels. */ declare offset: number;
  /** A ring round the button that fills as you read down. */ declare progress: boolean;
  /** `circle` (default) or `square`. */ declare shape: 'circle' | 'square';
  private box: HTMLElement | null = null;
  private scroller(): HTMLElement | null { if (!this.target) return null; try { return this.closest<HTMLElement>(this.target) ?? document.querySelector<HTMLElement>(this.target); } catch { return null; } }
  private check = () => {
    const el = this.box, top = el ? el.scrollTop : scrollY, max = el ? el.scrollHeight - el.clientHeight : document.documentElement.scrollHeight - innerHeight;
    const b = this.$('button'); b.classList.toggle('off', top < this.threshold); b.tabIndex = top < this.threshold ? -1 : 0;
    const r = this.root.querySelector<SVGRectElement>('.on'); if (r) { const len = r.getTotalLength?.() || 1; r.style.strokeDasharray = `${len}`; r.style.strokeDashoffset = `${len * (1 - Math.min(1, max > 0 ? top / max : 0))}`; }
  };
  private listen(on: boolean) { const t: EventTarget = this.box ?? window; if (on) t.addEventListener('scroll', this.check, { passive: true }); else t.removeEventListener('scroll', this.check); }
  protected build() {
    const b = h('button', { type: 'button', class: 'off', part: 'button', onclick: () => { (this.box ?? window).scrollTo({ top: 0, behavior: reduce() ? 'auto' : 'smooth' }); this.emit('top'); } });
    b.innerHTML = '<svg class="ring" aria-hidden="true"><rect class="tr" x="1.25" y="1.25" rx="28" ry="28"></rect><rect class="on" x="1.25" y="1.25" rx="28" ry="28"></rect></svg>';
    b.append(icon('top', 18), h('span', { class: 'tx' })); this.root.append(b);
  }
  protected mounted() { this.box = this.scroller(); this.listen(true); requestAnimationFrame(() => this.update()); }
  protected unmounted() { this.listen(false); }
  protected update() {
    const box = this.scroller(); if (box !== this.box && this.isConnected) { this.listen(false); this.box = box; this.listen(true); }
    this.style.setProperty('--o', `${this.offset}px`);
    const b = this.$('button'), tx = this.$('.tx'); b.setAttribute('aria-label', this.label); b.title = this.label; tx.textContent = this.text; tx.hidden = !this.text; this.$<any>('.ring').style.display = this.progress ? '' : 'none';
    for (const r of this.root.querySelectorAll<SVGRectElement>('.ring rect')) { const w = b.offsetWidth + 7.5, hh = b.offsetHeight + 7.5, rad = this.shape === 'square' ? 12 : hh / 2; r.setAttribute('width', String(Math.max(0, w))); r.setAttribute('height', String(Math.max(0, hh))); r.setAttribute('rx', String(rad)); r.setAttribute('ry', String(rad)); }
    this.check();
  }
}

/** Repeats faint text over its content, such as "Draft" or a user's name on a screenshot-able page. */
export class HkWatermark extends Hk {
  static props = { text: ['s'], gap: ['n', 120], rotate: ['n', -22], size: ['n', 15], strength: ['n', 10] } as any;
  static css = `:host{display:block;position:relative}.w{position:absolute;inset:0;z-index:9;pointer-events:none;background:var(--hk-text)}`;
  declare text: string; declare gap: number; declare rotate: number; /** Font size in pixels. */ declare size: number; /** Opacity in percent. */ declare strength: number;
  protected build() { this.root.innerHTML = '<slot></slot><div class="w" aria-hidden="true"></div>'; }
  protected update() {
    const s = this.size, txt = this.text.replace(/[&<>'"]/g, c => `&#${c.charCodeAt(0)};`), w = Math.round(s * this.text.length * 0.62 + this.gap), ht = s + this.gap, el = this.$('.w');
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${ht}'><text x='50%' y='50%' text-anchor='middle' dominant-baseline='middle' font-family='system-ui,sans-serif' font-size='${s}' transform='rotate(${this.rotate} ${w / 2} ${ht / 2})'>${txt}</text></svg>`, url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    el.style.maskImage = el.style.webkitMaskImage = url; el.style.opacity = String(Math.max(0, Math.min(100, this.strength)) / 100); el.hidden = !this.text;
  }
}
for (const [n, c] of Object.entries({ nav: HkNav, anchor: HkAnchor, 'back-top': HkBackTop, watermark: HkWatermark })) define(`hk-${n}`, c);
