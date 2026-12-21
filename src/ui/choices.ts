import { FIELD, FIELD_PROPS, Field, define, h, icon, stop, t, th } from './base';

export type Choice = string | { value: string; label?: string; disabled?: boolean; icon?: string };
const norm = (o: Choice) => (typeof o === 'string' ? { value: o, label: o } : { ...o, label: o.label ?? o.value });

const TICK = FIELD + `:host{display:inline-block}.row{display:inline-flex;align-items:flex-start;gap:10px;min-height:24px;cursor:pointer}.row slot{display:inline}
input{appearance:none;position:relative;flex:none;width:18px;height:18px;margin:1px 0 0!important;background:var(--hk-surface);border:1.5px solid var(--hk-edge);border-radius:min(5px,var(--hk-control-radius));cursor:inherit;transition:background-color var(--hk-duration),border-color var(--hk-duration)}input:hover{border-color:var(--hk-accent)}input:is(:checked,:indeterminate){background:var(--hk-accent);border-color:var(--hk-accent);animation:tick calc(var(--hk-duration) * 2) cubic-bezier(.2,.8,.2,1)}input:active{transform:scale(.9)}input::after{animation:mark calc(var(--hk-duration) * 1.6) cubic-bezier(.2,.8,.2,1)}@keyframes tick{40%{transform:scale(1.14)}}@keyframes mark{from{opacity:0;scale:.4}}
.bad input{border-color:var(--hk-danger)}`;
abstract class Tick extends Field {
  static props = { label: ['s'], hint: ['s'], error: ['s'], name: ['s'], disabled: ['b'], required: ['b'], value: ['s', 'on'], checked: ['b'] } as any;
  declare checked: boolean;
  private start?: boolean;
  protected role2 = '';
  protected build() { this.root.innerHTML = `<div class="wrap"><label class="row"><input id="c" type="checkbox"${this.role2}><span><span id="t"></span><slot></slot></span></label><div class="msg" id="m"></div></div>`; const c = this.control(); c.addEventListener('input', stop); c.addEventListener('change', () => { this.checked = c.checked; this.sync(); this.emit('input', c.checked); this.emit('change', c.checked); }); }
  protected mounted() { this.start ??= this.checked; }
  protected control() { return this.$<HTMLInputElement>('#c'); }
  protected empty() { return !this.checked; }
  protected formValue() { return this.checked ? this.value : null; }
  protected update() { this.control().checked = this.checked; this.$('#t').textContent = this.label; this.sync(); const a = this.getAttribute('aria-label'); if (a) this.control().setAttribute('aria-label', a); else this.control().removeAttribute('aria-label'); }
  formResetCallback() { this.checked = !!this.start; }
}
export class HkCheckbox extends Tick {
  static props = { ...Tick.props, indeterminate: ['b'] } as any;
  static css = TICK + `input:checked::after{content:"";position:absolute;left:4.5px;top:1px;width:5px;height:9px;border:solid var(--hk-on-accent);border-width:0 2px 2px 0;transform:rotate(43deg);transform-origin:40% 60%}input:indeterminate::after{content:"";position:absolute;left:3px;right:3px;top:6.5px;width:auto;height:2px;border:0;background:var(--hk-on-accent);transform:none}`;
  declare indeterminate: boolean;
  protected update() { super.update(); this.control().indeterminate = this.indeterminate && !this.checked; }
}
export class HkSwitch extends Tick {
  static css = TICK + `input{width:38px;height:22px;margin:0!important;border-radius:11px}input::after{content:"";position:absolute;inset-inline-start:3px;top:3px;width:13px;height:13px;border-radius:50%;background:var(--hk-edge);transition:transform var(--hk-duration)}input:checked::after{background:var(--hk-on-accent);transform:translateX(16px)}:host(:dir(rtl)) input:checked::after{transform:translateX(-16px)}input,input:is(:checked,:indeterminate),input::after{animation:none}input:active{transform:none}input::after{transition:transform calc(var(--hk-duration) * 1.6) cubic-bezier(.3,1.4,.5,1),width var(--hk-duration),background-color var(--hk-duration)}input:active::after{width:17px}input:checked:active::after{transform:translateX(12px)}:host(:dir(rtl)) input:checked:active::after{transform:translateX(-12px)}`;
  protected role2 = ' role="switch"';
}

abstract class Group extends Field {
  static props = { ...FIELD_PROPS, options: ['j'] } as any;
  declare options: Choice[] | undefined;
  private key = '';
  protected abstract item(o: ReturnType<typeof norm>, input: HTMLInputElement): HTMLElement;
  protected build() { this.frame('<div class="set" id="c" role="radiogroup" aria-labelledby="l"></div>', ''); this.$('#c').addEventListener('change', e => { stop(e); this.commit((e.target as HTMLInputElement).value); }); this.$('#c').addEventListener('input', stop); }
  protected control() { return this.$('#c'); }
  protected update() {
    const list = (this.options ?? []).map(norm), key = JSON.stringify(list);
    if (key !== this.key) { this.key = key; this.$('#c').replaceChildren(...list.map(o => this.item(o, h('input', { type: 'radio', name: 'r', value: o.value, disabled: o.disabled, 'data-off': o.disabled }) as HTMLInputElement))); }
    this.root.querySelectorAll<HTMLInputElement>('input').forEach(i => { i.checked = i.value === this.value; i.disabled = this.disabled || i.hasAttribute('data-off'); }); this.sync();
  }
}
export class HkRadioGroup extends Group {
  static props = { ...Group.props, inline: ['b'] } as any;
  static css = TICK + `:host{display:block}.set{display:flex;flex-direction:column;gap:8px}:host([inline]) .set{flex-flow:row wrap;gap:8px 20px}input{border-radius:50%}input:checked::after{content:"";position:absolute;inset:4px;border-radius:50%;background:var(--hk-on-accent)}`;
  declare inline: boolean;
  protected item(o: any, i: HTMLInputElement) { return h('label', { class: 'row' }, i, h('span', {}, o.label)); }
}
/** Several yes/no choices that belong together. The value is the list of checked values. */
export class HkCheckboxGroup extends Field {
  static props = { ...FIELD_PROPS, value: ['j', []], options: ['j'], inline: ['b'], all: ['b'], max: ['n'] } as any;
  static css = TICK + `:host{display:block}.set{display:flex;flex-direction:column;gap:8px}:host([inline]) .set{flex-flow:row wrap;gap:8px 20px}.all{padding-bottom:8px;margin-bottom:2px;border-bottom:1px solid var(--hk-line)}input:checked::after{content:"";position:absolute;left:4.5px;top:1px;width:5px;height:9px;border:solid var(--hk-on-accent);border-width:0 2px 2px 0;transform:rotate(43deg)}input:indeterminate::after{content:"";position:absolute;left:3px;right:3px;top:6.5px;height:2px;background:var(--hk-on-accent)}`;
  declare options: Choice[] | undefined; /** Show a "Select all" box above the list. */ declare all: boolean; /** At most this many can be checked; the rest turn off at the limit. */ declare max: number | undefined; /** Side by side instead of one per line. */ declare inline: boolean;
  private key = '';
  protected build() {
    this.frame('<div class="set" id="c" role="group" aria-labelledby="l"></div>', '');
    const set = this.$('#c'); set.addEventListener('input', stop);
    set.addEventListener('change', e => {
      stop(e); const i = e.target as HTMLInputElement, list = (this.options ?? []).map(norm).filter(o => !o.disabled).map(o => o.value);
      if (i.dataset.all !== undefined) { this.commit(i.checked ? list.slice(0, this.max ?? list.length) : []); return; }
      const now = new Set(this.chosen); if (i.checked) now.add(i.value); else now.delete(i.value);
      this.commit((this.options ?? []).map(norm).map(o => o.value).filter(v => now.has(v)));
    });
  }
  private get chosen(): string[] { return Array.isArray(this.value) ? this.value.map(String) : []; }
  protected control() { return this.$('#c'); }
  protected update() {
    const list = (this.options ?? []).map(norm), key = JSON.stringify([list, this.all]);
    if (key !== this.key) {
      this.key = key; const rows = list.map(o => h('label', { class: 'row' }, h('input', { type: 'checkbox', value: o.value, 'data-off': o.disabled ? '' : undefined }), h('span', {}, o.label)));
      if (this.all) rows.unshift(h('label', { class: 'row all' }, h('input', { type: 'checkbox', 'data-all': '' }), h('span', {}, t('Select all'))));
      this.$('#c').replaceChildren(...rows);
    }
    const on = new Set(this.chosen), full = this.max !== undefined && on.size >= this.max, usable = list.filter(o => !o.disabled);
    this.root.querySelectorAll<HTMLInputElement>('input:not([data-all])').forEach(i => { i.checked = on.has(i.value); i.disabled = this.disabled || i.hasAttribute('data-off') || (full && !i.checked); });
    const a = this.root.querySelector<HTMLInputElement>('input[data-all]'); if (a) { const n = usable.filter(o => on.has(o.value)).length; a.checked = !!n && n === usable.length; a.indeterminate = n > 0 && n < usable.length; a.disabled = this.disabled; }
    this.sync();
  }
}
/** A short set of choices shown as one joined control. */
export class HkSegmented extends Group {
  static css = FIELD + `.set{display:inline-flex;position:relative;max-width:100%;overflow-x:auto;scrollbar-width:thin;gap:3px;padding:3px;border-radius:calc(var(--hk-control-radius) + 2px);background:color-mix(in srgb,var(--hk-text) 8%,var(--hk-surface))}.set label{display:flex;flex:none;white-space:nowrap;align-items:center;gap:7px;height:calc(var(--h) - 6px);padding:0 14px;border-radius:var(--hk-control-radius);font-weight:500;color:var(--hk-muted);cursor:pointer;transition:background-color var(--hk-duration)}.set label:hover{color:var(--hk-text)}.set label:has(:checked){color:var(--hk-text);background:var(--hk-surface);box-shadow:var(--hk-sh-1)}.set label:has(:focus-visible){outline:2px solid var(--hk-accent)}.set label:has(:disabled){opacity:.5}input{position:absolute;opacity:0;width:1px;height:1px}`;
  protected item(o: any, i: HTMLInputElement) { const l = h('label', {}, i, o.label); if (o.icon) i.after(icon(o.icon)); return l; }
}
export class HkRating extends Group {
  static props = { ...Group.props, max: ['n', 5], icon: ['s', 'star'], color: ['s'] } as any;
  static css = FIELD + `.set{display:inline-flex}.set label{padding:2px;color:var(--hk-edge);cursor:pointer}.set label:has(~label :checked),.set label:has(:checked),.set:hover label:has(~label:hover),.set:hover label:hover{color:var(--star,var(--hk-warn))}.set label:has(~label :checked) path,.set label:has(:checked) path{fill:currentColor}.set:hover label:hover~label{color:var(--hk-edge)}.set label:has(:focus-visible){outline:2px solid var(--hk-accent);border-radius:4px}input{position:absolute;opacity:0;width:1px;height:1px}`;
  declare max: number; /** Any icon name, such as heart. */ declare icon: string; /** Any CSS colour for the chosen icons. */ declare color: string;
  private drawn = '';
  protected item(o: any, i: HTMLInputElement) { i.setAttribute('aria-label', t('{0} of ', o.value) + this.max); const l = h('label', {}, i); l.append(icon(this.icon || 'star', 22)); return l; }
  protected update() { if (this.color) this.style.setProperty('--star', this.color); else this.style.removeProperty('--star'); if (this.drawn !== this.icon) { this.drawn = this.icon; (this as any).key = ''; } if (this.options?.length !== this.max) this.p.options = Array.from({ length: this.max }, (_, i) => String(i + 1)); this.p.value = String(this.p.value ?? ''); super.update(); }
}
/** One value, or two with `range` (value is then `[low, high]`). */
export class HkSlider extends Field {
  static props = { ...FIELD_PROPS, value: ['j', 0], min: ['n', 0], max: ['n', 100], step: ['n', 1], range: ['b'], unit: ['s'], marks: ['j'] } as any;
  static css = FIELD + `.top{display:flex;justify-content:space-between}.top output{color:var(--hk-muted)}.rail{position:relative;height:24px;--a:0%;--b:0%}.rail::before,.rail::after{content:"";position:absolute;top:10px;height:5px;border-radius:3px;inset-inline:0;background:color-mix(in srgb,var(--hk-text) 16%,var(--hk-surface))}.rail::after{inset-inline:var(--a) calc(100% - var(--b));background:var(--hk-accent)}
input{appearance:none;position:absolute;z-index:1;inset:0;width:100%;height:24px;background:none;outline:0;pointer-events:none}input::-webkit-slider-thumb{appearance:none;pointer-events:auto;width:20px;height:20px;border-radius:50%;background:var(--hk-surface);border:2px solid var(--hk-accent);box-shadow:var(--hk-sh-1);cursor:grab}input::-moz-range-thumb{pointer-events:auto;width:16px;height:16px;border-radius:50%;background:var(--hk-surface);border:2px solid var(--hk-accent);cursor:grab}:host(:not([range])) input{pointer-events:auto;cursor:pointer}input:focus-visible::-webkit-slider-thumb{outline:3px solid color-mix(in srgb,var(--hk-accent) 35%,transparent)}input:focus-visible::-moz-range-thumb{outline:3px solid color-mix(in srgb,var(--hk-accent) 35%,transparent)}.marks{position:relative;height:20px;margin:0 10px;font-size:.86em;color:var(--hk-muted)}.marks:empty{display:none}.marks span{position:absolute;translate:-50% 0;white-space:nowrap}:host(:dir(rtl)) .marks span{translate:50% 0}`;
  declare min: number; declare max: number; declare step: number; declare range: boolean; declare unit: string; /** Labels under the rail: numbers, or `{ value, label }`. */ declare marks: (number | { value: number; label: string })[] | undefined;
  protected build() {
    this.root.innerHTML = `<div class="wrap"><div class="top"><label class="label" id="l" for="c"></label><output></output></div><div class="rail"><input type="range" id="c"><input type="range" id="d" aria-label="${th('Highest')}"></div><div class="marks" aria-hidden="true"></div><div class="msg" id="m"></div></div>`;
    const c = this.control(), d = this.$<HTMLInputElement>('#d'), read = (e: Event) => { if (!this.range) return +c.value; if (+c.value > +d.value) { if (e.target === c) c.value = d.value; else d.value = c.value; } return [+c.value, +d.value]; };
    for (const i of [c, d]) { i.addEventListener('input', e => { stop(e); this.commit(read(e), 'input'); }); i.addEventListener('change', e => this.commit(read(e), 'change')); }
  }
  protected control() { return this.$<HTMLInputElement>('#c'); }
  protected empty() { return false; }
  protected update() {
    const c = this.control(), d = this.$<HTMLInputElement>('#d'), v = this.value, [a, b] = this.range ? (Array.isArray(v) ? v : [this.min, this.max]) : [Array.isArray(v) ? v[0] : +v, 0], pc = (x: number) => `${((x - this.min) / (this.max - this.min || 1)) * 100}%`;
    for (const i of [c, d]) { i.min = String(this.min); i.max = String(this.max); i.step = String(this.step); i.disabled = this.disabled; } c.value = String(a); d.value = String(b); d.hidden = !this.range; this.$('.top').toggleAttribute('aria-disabled', false); if (this.disabled) this.$('.top').setAttribute('aria-disabled', 'true');
    const r = this.$('.rail'); r.style.setProperty('--a', this.range ? pc(a) : '0%'); r.style.setProperty('--b', this.range ? pc(b) : pc(a)); this.$('.marks').replaceChildren(...(this.marks ?? []).map(m => { const o = typeof m === 'number' ? { value: m, label: `${m}${this.unit}` } : m; return h('span', { style: `inset-inline-start:${((o.value - this.min) / (this.max - this.min || 1)) * 100}%` }, o.label); })); this.$('output').textContent = this.range ? `${a}${this.unit} ${t('to')} ${b}${this.unit}` : `${a}${this.unit}`; this.sync();
  }
}
define('hk-checkbox', HkCheckbox); define('hk-checkbox-group', HkCheckboxGroup); define('hk-switch', HkSwitch); define('hk-radio-group', HkRadioGroup); define('hk-segmented', HkSegmented); define('hk-rating', HkRating); define('hk-slider', HkSlider);
