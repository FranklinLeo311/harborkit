import { Hk, POP, define, float, icon, t, type Side } from './base';
import './display';

/** Asks "are you sure?" right next to the button that was pressed. Put the trigger inside; listen for `confirm`. */
export class HkPopconfirm extends Hk {
  static opens = true;
  static props = { heading: ['s'], text: ['s'], yes: ['s'], no: ['s'], danger: ['b'], side: ['s', 'top'], open: ['b'] } as any;
  static css = POP + `.pop{width:max-content;max-width:300px;padding:14px 16px}.r{display:flex;gap:10px}.r svg{flex:none;margin-top:2px;color:var(--hk-warn)}b{display:block;font-weight:650;margin-bottom:2px}b:empty{display:none}.f{display:flex;justify-content:flex-end;gap:8px;margin-top:14px}`;
  declare heading: string; declare text: string; /** Text of the confirm button. */ declare yes: string; declare no: string; declare danger: boolean; declare side: Side; declare open: boolean;
  private close?: () => void;
  protected build() {
    this.root.innerHTML = '<slot></slot><div class="pop" role="alertdialog" aria-labelledby="h" aria-describedby="d" part="popup"><div class="r"><span id="i"></span><div><b id="h"></b><div id="d"></div></div></div><div class="f"><hk-button size="sm" variant="outline" id="n"></hk-button><hk-button size="sm" id="y"></hk-button></div></div>';
    this.$('#i').append(icon('warn', 18)); this.$('slot').addEventListener('click', () => { this.open = !this.open; });
    this.$('#y').addEventListener('click', () => this.answer(true)); this.$('#n').addEventListener('click', () => this.answer(false));
    this.$('.pop').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); this.answer(false); } });
  }
  private answer(ok: boolean) { this.open = false; this.emit(ok ? 'confirm' : 'cancel'); (this.firstElementChild as HTMLElement | null)?.focus(); }
  protected unmounted() { this.close?.(); this.close = undefined; }
  protected update() {
    this.$('#h').textContent = this.heading; this.$('#d').textContent = this.text; this.$('#y').textContent = this.yes || t('OK'); this.$('#n').textContent = this.no || t('Cancel'); this.$('#y').toggleAttribute('tone', false); if (this.danger) this.$('#y').setAttribute('tone', 'danger');
    const trig = this.firstElementChild; trig?.setAttribute('aria-haspopup', 'dialog'); trig?.setAttribute('aria-expanded', String(this.open));
    if (this.open && !this.close) { this.close = float(this, this.$('.pop'), { side: this.side, align: 'center', onAway: () => { this.open = false; } }); requestAnimationFrame(() => this.$<HTMLElement>('#n').focus()); this.emit('open'); }
    else if (!this.open && this.close) { this.unmounted(); this.emit('close'); }
  }
}

export interface TourStep { /** CSS selector of the element to point at; leave out for a centred step. */ target?: string; title: string; text?: string; side?: Side }
/** Walks a new user through the page, one highlighted element at a time. */
export class HkTour extends Hk {
  static opens = true;
  static props = { steps: ['j'], open: ['b'], current: ['n', 0] } as any;
  static css = POP + `.mask:not(:popover-open){display:none}.mask{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:none;overflow:visible}.hole{position:fixed;border-radius:var(--hk-radius);box-shadow:0 0 0 9999px #0b120f8c;transition:all var(--hk-duration) ease-out;pointer-events:none}.pop{width:340px;max-width:calc(100vw - 24px);padding:18px 20px}b{display:block;font-size:1.1em;font-weight:650;margin-bottom:4px}p{margin:0;color:var(--hk-muted)}.f{display:flex;align-items:center;gap:8px;margin-top:18px}.f span{flex:1;color:var(--hk-muted);font-size:.9em}.x{position:absolute;top:10px;inset-inline-end:10px;display:grid;place-items:center;width:28px;height:28px;border-radius:6px;color:var(--hk-muted)}.x:hover{background:color-mix(in srgb,var(--hk-text) 8%,transparent)}`;
  declare steps: TourStep[] | undefined; declare open: boolean; /** The step shown, counting from 0. */ declare current: number;
  private shut?: () => void; private frame = 0; private target: Element | null = null;
  protected build() {
    this.root.innerHTML = '<div class="mask"><div class="hole"></div></div><div class="pop" role="dialog" aria-modal="true" aria-labelledby="t" aria-describedby="d" tabindex="-1" part="popup"><button class="x" type="button"></button><b id="t"></b><p id="d"></p><div class="f"><span id="n"></span><hk-button size="sm" variant="outline" id="pv"></hk-button><hk-button size="sm" id="nx"></hk-button></div></div>';
    this.$('.x').append(icon('close', 14)); this.$('.x').addEventListener('click', () => this.end('close')); this.$('#pv').addEventListener('click', () => this.go(this.current - 1)); this.$('#nx').addEventListener('click', () => (this.current >= this.count - 1 ? this.end('finish') : this.go(this.current + 1)));
  }
  private get count() { return this.steps?.length ?? 0; }
  private go(i: number) { this.current = Math.max(0, Math.min(this.count - 1, i)); this.emit('change', this.current); }
  private end(why: 'finish' | 'close') { this.open = false; this.emit(why); }
  private keys = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); this.end('close'); } else if (e.key === 'ArrowRight' && !(e.target as Element).closest?.('input,textarea')) this.go(this.current + 1); else if (e.key === 'ArrowLeft' && !(e.target as Element).closest?.('input,textarea')) this.go(this.current - 1); else if (e.key === 'Tab') { const all = [...this.root.querySelectorAll<HTMLElement>('.x,#pv,#nx')].filter(x => !x.hidden), i = all.indexOf(this.root.activeElement as HTMLElement); if (i === (e.shiftKey ? 0 : all.length - 1) || i < 0) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); } } };
  private place = () => { cancelAnimationFrame(this.frame); this.frame = requestAnimationFrame(() => { const hole = this.$('.hole'), r = this.target?.getBoundingClientRect(), pad = 6; Object.assign(hole.style, r ? { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` } : { left: '50%', top: '42%', width: '0px', height: '0px' }); }); };
  protected unmounted() { this.shut?.(); this.shut = undefined; const m = this.$('.mask'); if (m.matches(':popover-open')) m.hidePopover(); document.removeEventListener('keydown', this.keys, true); removeEventListener('resize', this.place); removeEventListener('scroll', this.place, true); }
  protected update() {
    const s = this.steps?.[this.current], m = this.$('.mask'), pop = this.$('.pop');
    if (!this.open || !s) { if (this.shut) this.unmounted(); return; }
    this.target = s.target ? document.querySelector(s.target) : null; this.target?.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
    if (!m.matches(':popover-open')) { m.popover = 'manual'; m.showPopover(); document.addEventListener('keydown', this.keys, true); addEventListener('resize', this.place); addEventListener('scroll', this.place, true); }
    this.$('#t').textContent = s.title; this.$('#d').textContent = s.text ?? ''; this.$('#n').textContent = `${this.current + 1} / ${this.count}`; this.$('#pv').textContent = t('Back'); this.$('#pv').hidden = this.current === 0; this.$('#nx').textContent = this.current >= this.count - 1 ? t('Finish') : t('Next'); this.$('.x').setAttribute('aria-label', t('Close'));
    this.place(); this.shut?.(); if (pop.matches(':popover-open')) pop.hidePopover();
    requestAnimationFrame(() => { if (!this.open) return; if (this.target) this.shut = float(this.$('.hole'), pop, { side: s.side ?? 'bottom', gap: 12 }); else { pop.popover = 'manual'; pop.showPopover(); pop.style.left = `${Math.max(12, (innerWidth - pop.offsetWidth) / 2)}px`; pop.style.top = `${innerHeight * 0.3}px`; this.shut = () => { if (pop.matches(':popover-open')) pop.hidePopover(); }; } this.$<HTMLElement>('#nx').focus(); });
  }
}
define('hk-popconfirm', HkPopconfirm); define('hk-tour', HkTour);
