import { Field, Hk, define, h, t } from './base';

export interface FormError { name: string; label: string; message: string }
const NATIVE = 'input,select,textarea';
/**
 * Lays out fields, checks them all on submit, and hands you the values as one object with real types:
 * numbers stay numbers, multi-selects are arrays, checkboxes are true or false. Works without a <form> element.
 */
export class HkForm extends Hk {
  static props = { columns: ['n'], gap: ['n', 16], disabled: ['b'], busy: ['b'], summary: ['b'] } as any;
  static css = `:host{display:grid;align-items:start}::slotted([wide]),::slotted(hk-stack),::slotted(hk-form-actions),::slotted(.wide){grid-column:1/-1}.sum{grid-column:1/-1;padding:12px 16px;border-radius:var(--hk-radius);border:1px solid color-mix(in srgb,var(--hk-danger) 40%,var(--hk-surface));background:color-mix(in srgb,var(--hk-danger) 7%,var(--hk-surface))}.sum b{display:block;margin-bottom:4px}.sum ul{margin:0;padding-inline-start:20px}.sum button{color:var(--hk-danger);text-decoration:underline;text-align:start}`;
  /** Up to 12: this many columns, fewer when there is no room (each stays at least 200px). Above 12: columns at least this many pixels wide. Children with a `wide` attribute span every column. */ declare columns: number | undefined; declare gap: number; declare disabled: boolean; /** Puts submit buttons in their loading state while you save. */ declare busy: boolean; /** List every problem at the top after a failed submit. */ declare summary: boolean;
  private pending = false; private kept = new Map<Element, boolean>();
  protected build() {
    this.root.innerHTML = '<div class="sum" role="alert" tabindex="-1" hidden><b></b><ul></ul></div><slot></slot>';
    this.addEventListener('change', () => { if (this.pending) return; this.pending = true; queueMicrotask(() => { this.pending = false; this.emit('valueschange', this.values); }); });
  }
  /** Every named field inside, not counting nested forms. */
  get fields(): HTMLElement[] { return [...this.querySelectorAll<HTMLElement>('[name]')].filter(e => e.closest('hk-form') === (this as Element) && (e instanceof Field || e.matches(NATIVE))); }
  /** The current values, keyed by field name. */
  get values(): Record<string, any> {
    const out: Record<string, any> = {}, f = this.fields, count = (n: string) => f.filter(e => e.getAttribute('name') === n).length;
    for (const e of f as any[]) {
      const n = e.getAttribute('name')!;
      if (e instanceof Field) { if (e.localName === 'hk-checkbox' || e.localName === 'hk-switch') { if (count(n) > 1) { out[n] ??= []; if ((e as any).checked) out[n].push((e as any).value); } else out[n] = (e as any).checked; } else out[n] = e.localName === 'hk-upload' ? (e as any).files : e.value; continue; }
      if (e.type === 'checkbox') { if (count(n) > 1) { out[n] ??= []; if (e.checked) out[n].push(e.value); } else out[n] = e.checked; }
      else if (e.type === 'radio') { out[n] ??= null; if (e.checked) out[n] = e.value; }
      else if (e.type === 'number' || e.type === 'range') out[n] = e.value === '' ? null : e.valueAsNumber;
      else if (e.type === 'file') out[n] = [...e.files];
      else if (e.localName === 'select' && e.multiple) out[n] = [...e.selectedOptions].map((o: HTMLOptionElement) => o.value);
      else out[n] = e.value;
    }
    return out;
  }
  /** Fill fields from an object; names that are missing are left as they are. */
  setValues(v: Record<string, any>) {
    for (const e of this.fields as any[]) { const n = e.getAttribute('name')!; if (!(n in v)) continue; const x = v[n];
      if (e.localName === 'hk-checkbox' || e.localName === 'hk-switch' || e.type === 'checkbox') e.checked = Array.isArray(x) ? x.includes(e.value) : !!x; else if (e.type === 'radio') e.checked = e.value === x; else if (e.type !== 'file' && e.localName !== 'hk-upload') e.value = x ?? ''; }
  }
  /** The problems right now, without showing them. */
  get errors(): FormError[] { return this.fields.filter((e: any) => e.checkValidity && !e.checkValidity()).map((e: any) => ({ name: e.getAttribute('name')!, label: e.label || e.labels?.[0]?.textContent?.trim() || e.getAttribute('aria-label') || e.getAttribute('name')!, message: e.validationMessage })); }
  /** Show every problem and move to the first. Returns true when all is well. */
  validate(): boolean {
    const bad = this.fields.filter((e: any) => e.checkValidity && !e.checkValidity()); for (const e of bad) if (e instanceof Field) e.showValidity();
    const sum = this.$('.sum'), errs = this.errors; sum.hidden = !this.summary || !errs.length;
    if (!sum.hidden) { this.$('b').textContent = t('Please fix {0} problems', errs.length); this.$('ul').replaceChildren(...errs.map((x, i) => h('li', {}, h('button', { type: 'button', onclick: () => bad[i].focus() }, `${x.label}: ${x.message}`)))); }
    if (bad.length) { const first = bad[0] as any; if (first instanceof Field) first.focus(); else first.reportValidity(); }
    return !bad.length;
  }
  /** Check the fields, then fire `finish` with the values or `fail` with the problems. */
  submit() { if (this.busy || this.disabled) return; if (this.validate()) this.emit('finish', this.values); else this.emit('fail', this.errors); }
  reset() { for (const e of this.fields as any[]) { if (e instanceof Field) (e as any).formResetCallback(); else if (e.type === 'checkbox' || e.type === 'radio') e.checked = e.defaultChecked; else if (e.localName === 'select') for (const o of e.options) o.selected = o.defaultSelected; else e.value = e.defaultValue; } this.$('.sum').hidden = true; this.emit('reset'); }
  protected update() {
    const n = this.columns ?? 0, gap = Math.max(this.gap, 20); this.style.gridTemplateColumns = !n ? '1fr' : n <= 12 ? `repeat(auto-fit, minmax(max(min(200px, 100%), calc((100% - ${n - 1} * ${gap}px) / ${n})), 1fr))` : `repeat(auto-fill, minmax(min(${n}px, 100%), 1fr))`; this.style.gap = `${this.gap}px ${Math.max(this.gap, 20)}px`; this.setAttribute('role', 'form');
    for (const e of this.fields as any[]) { if (this.disabled) { if (!this.kept.has(e)) this.kept.set(e, !!e.disabled); e.disabled = true; } else if (this.kept.has(e)) { e.disabled = this.kept.get(e); this.kept.delete(e); } }
    for (const b of this.querySelectorAll<any>('hk-button[type=submit]')) b.loading = this.busy;
  }
}
/**
 * The row of buttons at the end of a form. With `sticky` it stays at the bottom of the window (or of the dialog, drawer or box that scrolls)
 * while the form is longer than the screen, so Save is always in reach; it gets a line and a shadow while it floats.
 * Put buttons in it; the `start` slot holds text on the other side, such as "3 unsaved changes".
 */
export class HkFormActions extends Hk {
  static props = { sticky: ['b'], align: ['s', 'end'], offset: ['n', 0] } as any;
  static css = `:host{display:flex;flex-wrap:wrap;align-items:center;gap:10px;grid-column:1/-1}.s{flex:1;min-width:0;color:var(--hk-muted)}.b{display:flex;flex-wrap:wrap;gap:10px}
:host([align=start]) .b{order:-1}:host([align=start]) .s{text-align:end}:host([align=center]){justify-content:center}:host([align=center]) .s{flex:none}:host([align=stretch]) .b{flex:1}:host([align=stretch]) ::slotted(*){flex:1}
:host([sticky]){position:sticky;bottom:calc(var(--o,0px) - 1px);z-index:6;padding:12px 0 13px;background:var(--hk-form-actions-bg,var(--hk-surface));border-top:1px solid transparent;transition:border-color var(--hk-duration),box-shadow var(--hk-duration)}
:host([stuck]){border-top-color:var(--hk-line);box-shadow:0 -10px 20px -14px light-dark(#0b1a1466,#000c);padding-inline:var(--hk-form-actions-pad,0)}`;
  /** Keep the buttons in view at the bottom while the form scrolls. */ declare sticky: boolean;
  /** Where the buttons go: `end` (default), `start`, `center` or `stretch` (full width, good on phones). */ declare align: 'end' | 'start' | 'center' | 'stretch';
  /** Space below the bar while it floats, in pixels, for example above a bottom navigation bar. */ declare offset: number;
  private frame = 0;
  private check = () => { cancelAnimationFrame(this.frame); this.frame = requestAnimationFrame(() => {
    // It floats when it sits above the place it would have in the form (the end of its parent).
    const p = this.parentElement; if (!this.sticky || !p) { this.removeAttribute('stuck'); return; }
    this.toggleAttribute('stuck', p.getBoundingClientRect().bottom - this.getBoundingClientRect().bottom > 2);
  }); };
  protected build() { this.root.innerHTML = '<div class="s" part="start"><slot name="start"></slot></div><div class="b" part="buttons"><slot></slot></div>'; }
  protected mounted() { document.addEventListener('scroll', this.check, { capture: true, passive: true }); addEventListener('resize', this.check, { passive: true }); this.check(); }
  protected unmounted() { document.removeEventListener('scroll', this.check, { capture: true }); removeEventListener('resize', this.check); cancelAnimationFrame(this.frame); }
  protected update() { this.style.setProperty('--o', `${this.offset}px`); this.setAttribute('role', 'group'); if (!this.getAttribute('aria-label')) this.setAttribute('aria-label', t('Form actions')); this.check(); }
}
define('hk-form', HkForm);
define('hk-form-actions', HkFormActions);
