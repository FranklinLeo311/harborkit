import { CUE, FIELD, FIELD_PROPS, Field, listHeight, POP, VirtualRows, define, float, h, icon, stop, t, th } from './base';

export type SelectOption = string | { value: string; label?: string; group?: string; note?: string; disabled?: boolean };
type Item = { value: string; label: string; group?: string; note?: string; disabled?: boolean };
type Line = { head: string } | { item: Item } | { create: string };

/**
 * Dropdown, multi-select, autocomplete and tag input in one.
 * Options come from `options`, or from plain <option> children. Only rows in view are drawn.
 */
export class HkSelect extends Field {
  static opens = true;
  static props = { ...FIELD_PROPS, value: ['j'], options: ['j'], multiple: ['b'], searchable: ['b'], clearable: ['b'], creatable: ['b'], remote: ['b'], loading: ['b'], maxTags: ['n', 4], sortable: ['b'] } as any;
  static css = FIELD + POP + `.box{flex-wrap:wrap;gap:4px;padding-block:3px;padding-inline-end:6px;cursor:pointer}.box input{width:40px;flex:1 1 60px;height:26px;text-overflow:ellipsis}.box input[readonly]{cursor:pointer}
.tag{display:inline-flex;align-items:center;gap:3px;max-width:180px;height:24px;padding-inline:9px 3px;border-radius:calc(var(--hk-control-radius) - 2px);color:var(--hk-text);background:color-mix(in srgb,var(--hk-accent) 14%,transparent)}.tag.more{padding-inline-end:9px}.tag[data-k]{cursor:grab;touch-action:none;user-select:none;padding-inline-start:5px}.tag[data-k]::before{content:"";flex:none;width:6px;height:11px;opacity:.55;background:radial-gradient(circle,currentColor 1px,transparent 1.3px) 0 0/3px 3.67px}.tag[data-k]:focus-visible{outline:2px solid var(--hk-accent);outline-offset:1px}.tag.drag{position:relative;z-index:3;cursor:grabbing;box-shadow:var(--hk-sh-2);background:color-mix(in srgb,var(--hk-accent) 22%,var(--hk-surface))}.tag.ins-b{box-shadow:calc(-4px * var(--hk-dir,1)) 0 0 -1px var(--hk-accent)}.tag.ins-a{box-shadow:calc(4px * var(--hk-dir,1)) 0 0 -1px var(--hk-accent)}.tag span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tag button{display:grid;place-items:center;width:18px;height:18px;border-radius:4px}.tag button:hover{background:color-mix(in srgb,var(--hk-accent) 25%,transparent)}
.list{max-height:${listHeight(34)};overflow:auto;scrollbar-width:var(--hk-scroll,thin);background:${CUE}}.pop{overflow:hidden}.opt{display:flex;align-items:center;gap:10px;padding:0 10px;border-radius:calc(var(--hk-control-radius) - 1px);cursor:pointer;white-space:nowrap}.opt>span{flex:1;overflow:hidden;text-overflow:ellipsis}.opt small{color:var(--hk-muted)}.opt.at{background:color-mix(in srgb,var(--hk-text) 7%,transparent)}.opt[aria-selected=true]{color:var(--hk-accent);font-weight:600}.opt svg{opacity:0}.opt[aria-selected=true] svg{opacity:1}.opt[aria-disabled=true]{opacity:.45;cursor:default}.head{display:flex;align-items:flex-end;padding:0 10px 5px;font-size:.9em;font-weight:600;color:var(--hk-muted)}.none{padding:12px;color:var(--hk-muted)}.arrow{transition:transform var(--hk-duration)}.open .arrow{transform:rotate(180deg)}`;
  declare options: SelectOption[] | undefined; declare multiple: boolean; declare searchable: boolean; declare clearable: boolean; declare creatable: boolean;
  /** Filter on the server: listen for `search` and set `options`. */ declare remote: boolean;
  declare loading: boolean; declare maxTags: number;
  /** With `multiple`: people can drag the chosen tags to put them in order (or focus a tag and press Alt with an arrow key). The value keeps that order. Every tag shows. */ declare sortable: boolean;
  private close?: () => void; private query = ''; private at = -1; private lines: Line[] = []; private rows!: VirtualRows; private seen?: MutationObserver; private known = new Map<string, string>(); private typed = ''; private typedAt = 0;
  protected build() {
    this.frame(`<div class="box" part="box"><input id="c" role="combobox" autocomplete="off" aria-autocomplete="list" aria-expanded="false" aria-controls="list"><button class="mini" id="x" type="button" tabindex="-1" aria-label="${th('Clear')}"></button><span class="mini arrow" id="a"></span></div><div class="pop" part="popup"><div class="list" id="list" role="listbox"></div><div class="none" role="status"></div></div>`);
    this.$('#x').append(icon('close', 14)); this.$('#a').append(icon('down'));
    const i = this.control(), box = this.$('.box'), list = this.$('#list'); this.rows = new VirtualRows(list, 34, n => this.line(n));
    box.addEventListener('pointerdown', e => { const tag = (e.target as Element).closest<HTMLElement>('.tag[data-k]'); if (tag && !this.disabled && !(e.target as Element).closest('button')) { this.drag(e, tag); return; } if ((e.target as Element).closest('button') || this.disabled) return; if (e.target !== i) e.preventDefault(); i.focus(); if (this.close && !this.typing) this.hide(); else this.show(); });
    this.$('#x').addEventListener('click', () => { this.pick(this.multiple ? [] : ''); i.focus(); });
    i.addEventListener('input', e => { stop(e); this.query = i.value; this.show(); this.filter(); this.emit('search', this.query); }); i.addEventListener('change', stop);
    i.addEventListener('keydown', e => this.key(e)); i.addEventListener('blur', () => this.hide());
    list.addEventListener('pointerdown', e => { e.preventDefault(); }); list.addEventListener('click', e => { const o = (e.target as Element).closest<HTMLElement>('[data-i]'); if (o) this.choose(+o.dataset.i!); });
    list.addEventListener('pointermove', e => { const o = (e.target as Element).closest<HTMLElement>('[data-i]'); if (o && +o.dataset.i! !== this.at) { this.at = +o.dataset.i!; this.mark(); } });
  }
  protected mounted() { super.mounted(); this.seen = new MutationObserver(() => this.refresh()); this.seen.observe(this, { childList: true, subtree: true, characterData: true }); }
  protected unmounted() { this.hide(); this.seen?.disconnect(); }
  protected control() { return this.$<HTMLInputElement>('#c'); }
  private get typing() { return this.searchable || this.creatable || this.remote; }
  private items(): Item[] {
    if (this.options) return this.options.map(o => (typeof o === 'string' ? { value: o, label: o } : { ...o, value: String(o.value), label: o.label ?? String(o.value) }));
    return [...this.querySelectorAll('option')].map(o => ({ value: o.value, label: o.label, disabled: o.disabled, group: o.closest('optgroup')?.label }));
  }
  private get chosen(): string[] { const v = this.value; return Array.isArray(v) ? v.map(String) : v === undefined || v === null || v === '' ? [] : [String(v)]; }
  private filter() {
    const q = this.remote ? '' : this.query.trim().toLowerCase(), all = this.items(), hit = q ? all.filter(o => o.label.toLowerCase().includes(q)) : all; this.lines = []; let g: string | undefined;
    for (const item of hit) { if (item.group !== g) { g = item.group; if (g) this.lines.push({ head: g }); } this.lines.push({ item }); }
    const text = this.query.trim(); if (this.creatable && text && !all.some(o => o.label.toLowerCase() === text.toLowerCase())) this.lines.push({ create: text });
    const on = this.lines.findIndex(l => 'item' in l && this.chosen.includes(l.item.value)); this.at = this.query || on < 0 ? this.step(-1, 1) : on;
    this.rows.set(this.lines.length); const none = this.$('.none'); none.hidden = !!this.lines.length && !this.loading; none.textContent = this.loading ? t('Loading') : t('No matches'); this.$('#list').hidden = !this.lines.length; this.mark();
  }
  private usable(i: number) { const l = this.lines[i]; return !!l && ('create' in l || ('item' in l && !l.item.disabled)); }
  private step(from: number, d: number) { for (let i = from + d; i >= 0 && i < this.lines.length; i += d) if (this.usable(i)) return i; return from; }
  private line(n: number) {
    const l = this.lines[n]; if ('head' in l) return h('div', { class: 'head', role: 'presentation' }, l.head);
    const make = 'create' in l, on = !make && this.chosen.includes(l.item.value), e = h('div', { class: `opt${n === this.at ? ' at' : ''}`, role: 'option', id: `o${n}`, 'data-i': n, 'aria-selected': String(on), 'aria-disabled': !make && l.item.disabled ? 'true' : undefined, 'aria-setsize': this.lines.length, 'aria-posinset': n + 1 }, h('span', {}, make ? t('Add “{0}”', l.create) : l.item.label), !make && l.item.note ? h('small', {}, l.item.note) : null);
    e.append(icon('check')); return e;
  }
  private mark() { if (!this.close) return; if (this.at >= 0) this.rows.show(this.at); this.root.querySelectorAll('.opt').forEach(o => o.classList.toggle('at', o.id === `o${this.at}`)); const c = this.control(); if (this.at >= 0) c.setAttribute('aria-activedescendant', `o${this.at}`); else c.removeAttribute('aria-activedescendant'); }
  show() { if (this.close || this.disabled) return; const box = this.$('.box'); this.close = float(box, this.$('.pop'), { match: true, onAway: () => this.hide() }); box.classList.add('open'); this.control().setAttribute('aria-expanded', 'true'); this.filter(); }
  hide() { if (!this.close) return; this.close(); this.close = undefined; this.query = ''; this.$('.box').classList.remove('open'); const c = this.control(); c.setAttribute('aria-expanded', 'false'); c.removeAttribute('aria-activedescendant'); this.update(); }
  private pick(v: string | string[]) { this.commit(v); }
  private reorder(from: number, to: number, focus = false) {
    const c = [...this.chosen]; if (from === to || from < 0 || to < 0 || to >= c.length) return; const [v] = c.splice(from, 1); c.splice(to, 0, v); this.pick(c); this.update();
    this.announce(t('{0} moved to place {1} of {2}', this.known.get(v) ?? v, to + 1, c.length)); if (focus) this.focusTag(to);
  }
  private keepFocus = -1;
  /** Focus a tag now and again after the next redraw (which rebuilds the tags). */
  private focusTag(k: number) { this.keepFocus = k; setTimeout(() => { this.keepFocus = -1; }, 400); this.root.querySelector<HTMLElement>(`.tag[data-k="${k}"]`)?.focus(); }
  private announce(text: string) { let r = this.root.querySelector<HTMLElement>('.sr-live'); if (!r) { r = h('span', { class: 'sr-live', role: 'status', style: 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)' }); this.root.append(r); } r.textContent = text; }
  private drag(e: PointerEvent, tag: HTMLElement) {
    e.preventDefault(); const from = +tag.dataset.k!, tags = [...this.root.querySelectorAll<HTMLElement>('.tag[data-k]')], rects = tags.map(x => x.getBoundingClientRect()), sx = e.clientX, sy = e.clientY; let to = from, moved = false;
    tag.setPointerCapture(e.pointerId);
    const move = (m: PointerEvent) => {
      const dx = m.clientX - sx, dy = m.clientY - sy; if (!moved && Math.hypot(dx, dy) < 5) return; moved = true; tag.classList.add('drag'); tag.style.transform = `translate(${dx}px,${dy}px)`;
      let bd = Infinity; rects.forEach((r, i) => { const d = Math.hypot(m.clientX - (r.left + r.width / 2), (m.clientY - (r.top + r.height / 2)) * 2.5); if (d < bd) { bd = d; to = i; } });
      tags.forEach((x, i) => { x.classList.toggle('ins-b', i === to && to < from); x.classList.toggle('ins-a', i === to && to > from); });
    };
    const up = () => { tag.removeEventListener('pointermove', move); tag.removeEventListener('pointerup', up); tag.removeEventListener('pointercancel', up); tags.forEach(x => { x.classList.remove('ins-a', 'ins-b', 'drag'); x.style.transform = ''; }); if (moved) this.reorder(from, to); else this.control().focus(); };
    tag.addEventListener('pointermove', move); tag.addEventListener('pointerup', up); tag.addEventListener('pointercancel', up);
  }
  private choose(i: number) {
    if (!this.usable(i)) return; const l = this.lines[i], v = 'create' in l ? l.create : 'item' in l ? l.item.value : ''; if ('create' in l) this.known.set(v, v); if ('item' in l) this.known.set(v, l.item.label);
    if (!this.multiple) { this.query = ''; this.hide(); this.pick(v); return; }
    const c = this.chosen; this.query = ''; this.pick(c.includes(v) ? c.filter(x => x !== v) : [...c, v]); const at = this.at; this.update(); this.filter(); if (this.usable(at)) { this.at = at; this.mark(); }
  }
  private tagKey(e: KeyboardEvent, k: number) {
    const rtl = this.matches(':dir(rtl)'), back = e.key === (rtl ? 'ArrowRight' : 'ArrowLeft') || e.key === 'ArrowUp', fwd = e.key === (rtl ? 'ArrowLeft' : 'ArrowRight') || e.key === 'ArrowDown', n = this.chosen.length;
    const focus = (j: number) => this.focusTag(Math.max(0, Math.min(n - 1, j)));
    if ((back || fwd) && (e.altKey || e.ctrlKey || e.metaKey)) { e.preventDefault(); this.reorder(k, k + (back ? -1 : 1), true); }
    else if (back || fwd) { e.preventDefault(); if (fwd && k === n - 1) this.control().focus(); else focus(k + (back ? -1 : 1)); }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); if (e.altKey) this.reorder(k, e.key === 'Home' ? 0 : n - 1, true); else focus(e.key === 'Home' ? 0 : n - 1); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); const v = this.chosen[k]; this.pick(this.chosen.filter(x => x !== v)); this.update(); if (this.chosen.length) focus(Math.min(k, this.chosen.length - 1)); else { this.keepFocus = -1; this.control().focus(); } }
  }
  private key(e: KeyboardEvent) {
    if (e.isComposing) return; const open = !!this.close, i = this.control();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!open) this.show(); else { this.at = this.step(this.at, e.key === 'ArrowDown' ? 1 : -1); this.mark(); } }
    else if (e.key === 'Enter') { if (open && this.at >= 0) { e.preventDefault(); this.choose(this.at); } } else if (e.key === 'Escape') { if (open) { e.preventDefault(); e.stopPropagation(); this.hide(); } }
    else if (open && (e.key === 'Home' || e.key === 'End') && !this.query) { e.preventDefault(); this.at = e.key === 'Home' ? this.step(-1, 1) : this.step(this.lines.length, -1); this.mark(); }
    else if (e.key === 'Backspace' && this.multiple && !i.value && this.chosen.length) this.pick(this.chosen.slice(0, -1));
    else if (!this.typing && e.key === ' ') { e.preventDefault(); if (!open) this.show(); else this.choose(this.at); }
    else if (!this.typing && e.key.length === 1 && !e.ctrlKey && !e.metaKey) { this.show(); const now = Date.now(); this.typed = now - this.typedAt < 700 ? this.typed + e.key : e.key; this.typedAt = now; const f = this.lines.findIndex(l => 'item' in l && l.item.label.toLowerCase().startsWith(this.typed.toLowerCase())); if (f >= 0) { this.at = f; this.mark(); } }
  }
  protected update() {
    const i = this.control(), chosen = this.chosen; for (const o of chosen.length ? this.items() : []) if (chosen.includes(o.value)) this.known.set(o.value, o.label); const name = (v: string) => this.known.get(v) ?? v;
    i.readOnly = !this.typing; this.root.querySelectorAll('.tag').forEach(t => t.remove());
    if (this.multiple) { const sort = this.sortable && !this.disabled, shown = sort ? chosen : chosen.slice(0, this.maxTags); shown.forEach((v, k) => { const b = h('button', { type: 'button', tabindex: -1, 'aria-label': t('Remove {0}', name(v)), onclick: () => this.pick(this.chosen.filter(x => x !== v)) }); b.append(icon('close', 12)); const tag = h('span', { class: 'tag', part: 'tag' }, h('span', {}, name(v)), b); if (sort) { Object.assign(tag.dataset, { k: String(k) }); tag.tabIndex = 0; tag.setAttribute('role', 'group'); tag.setAttribute('aria-roledescription', t('sortable tag')); tag.setAttribute('aria-label', t('{0}, {1} of {2}. Alt and arrow keys move it, Delete removes it.', name(v), k + 1, chosen.length)); tag.addEventListener('keydown', e => this.tagKey(e, k)); } i.before(tag); }); if (sort && this.keepFocus >= 0) { const k = Math.min(this.keepFocus, chosen.length - 1), el = this.root.querySelector<HTMLElement>(`.tag[data-k="${k}"]`); if (el) queueMicrotask(() => { if (el.isConnected && (document.activeElement === document.body || document.activeElement === this)) el.focus(); }); } if (!sort && chosen.length > this.maxTags) i.before(h('span', { class: 'tag more' }, `+${chosen.length - this.maxTags}`)); }
    const text = this.close && this.typing ? this.query : this.multiple ? '' : chosen.length ? name(chosen[0]) : ''; if (i.value !== text) i.value = text;
    i.placeholder = this.close && this.typing && !this.multiple && chosen.length ? name(chosen[0]) : chosen.length ? '' : this.placeholder || t('Choose'); this.$('#x').hidden = !(this.clearable && chosen.length && !this.disabled); this.$('#list').setAttribute('aria-multiselectable', String(this.multiple)); this.$('#list').setAttribute('aria-label', this.label || t('Options'));
    this.sync(); if (this.multiple && chosen.length) i.setAttribute('aria-description', chosen.map(name).join(', ')); else i.removeAttribute('aria-description'); if (this.close) { const at = this.at; this.filter(); if (this.usable(at) && !this.query) { this.at = at; this.mark(); } }
  }
}
define('hk-select', HkSelect);
