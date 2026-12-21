import { FIELD, FIELD_PROPS, Field, POP, define, float, h, icon, stop, t, th } from './base';
import { colorName, formatColor, hslToRgb, hsvToRgb, isColor, parseColor, rgbToHsl, rgbToHsv, toHex, type ColorFormat, type Hsva, type Rgba } from '../react/color';
export { parseColor, formatColor, convertColor, isColor, toHex, rgbToHsv, hsvToRgb, rgbToHsl, hslToRgb, contrastRatio, luminance, mixColors, colorName, type Rgba, type Hsva, type Hsla, type ColorFormat } from '../react/color';
export { themeFromAccent, type AccentThemeOptions } from '../react/theme';

/** Single-line text: text, email, url, tel, password, search, time. Slots: `start`, `end`. */
export class HkInput extends Field {
  static props = { ...FIELD_PROPS, type: ['s', 'text'], clearable: ['b'], readonly: ['b'], maxlength: ['n'], pattern: ['s'], autocomplete: ['s'], prefix: ['s'], suffix: ['s'], icon: ['s'], counter: ['b'], transform: ['s'] } as any;
  static css = FIELD + `input::-webkit-search-cancel-button{display:none}::slotted(*){flex:none}.ad{flex:none;white-space:nowrap}.ad:empty,#ic:empty{display:none}#ic{display:inline-flex}.cnt{float:inline-end;margin-top:6px;font-size:.93em;color:var(--hk-muted);font-variant-numeric:tabular-nums}.cnt:empty{display:none}`;
  declare type: string; declare clearable: boolean; declare readonly: boolean; declare maxlength: number | undefined; declare pattern: string; declare autocomplete: string;
  /** Text before the value, such as https:// or +44. */ declare prefix: string; /** Text after the value, such as .com. */ declare suffix: string; /** Icon at the start, by name. */ declare icon: string; /** Show the number of characters (and the limit). */ declare counter: boolean; /** Change the text as it is typed: upper, lower, capitalize or trim. */ declare transform: '' | 'upper' | 'lower' | 'capitalize' | 'trim';
  private shown = false;
  protected build() {
    this.frame(`<div class="box" part="box"><span id="ic"></span><slot name="start"></slot><span class="ad" id="pre" part="prefix"></span><input id="c" part="input"><span class="ad" id="suf" part="suffix"></span><button class="mini" id="x" type="button" tabindex="-1" aria-label="${th('Clear')}"></button><button class="mini" id="eye" type="button" aria-label="${th('Show password')}"></button><slot name="end"></slot></div>`); this.$('.wrap').append(h('span', { class: 'cnt', 'aria-live': 'polite' }));
    const i = this.control(); this.$('#x').append(icon('close', 14)); this.$('#eye').append(icon('eye'));
    const shape = (v: string, done = false) => { const out = this.tx(v, done); if (out !== v) { const at = i.selectionStart; i.value = out; if (at !== null && !done) i.setSelectionRange(at, at); } return out; };
    i.addEventListener('input', e => { stop(e); this.commit(shape(i.value), 'input'); }); i.addEventListener('change', () => this.commit(shape(i.value, true), 'change'));
    i.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { if (this.internals.form) this.internals.form.requestSubmit(); else (this.closest('hk-form') as any)?.submit(); } });
    this.$('#x').addEventListener('click', () => { this.commit(''); i.focus(); }); this.$('#eye').addEventListener('click', () => { this.shown = !this.shown; this.refresh(); });
  }
  /** The value after `transform`; trimming waits until typing is done. */
  private tx(v: string, done: boolean) { const k = this.transform; return k === 'upper' ? v.toUpperCase() : k === 'lower' ? v.toLowerCase() : k === 'capitalize' ? v.replace(/(^|\s)(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : k === 'trim' && done ? v.trim() : v; }
  protected control() { return this.$<HTMLInputElement>('#c'); }
  protected check() { const v = this.value; if (!v) return ''; const i = this.control(); i.value = v; return i.validity.typeMismatch ? (this.type === 'email' ? t('Enter a valid email address') : t('Enter a valid address')) : i.validity.patternMismatch ? this.title || t('This does not match the expected format') : ''; }
  protected update() {
    // A value set in code or markup gets the same transform as typing.
    if (this.transform && typeof this.p.value === 'string' && this.control() !== this.root.activeElement) { const v = this.tx(this.p.value, true); if (v !== this.p.value) this.p.value = v; }
    const i = this.control(); i.type = this.type === 'password' && this.shown ? 'text' : this.type; i.placeholder = this.placeholder; i.readOnly = this.readonly; if (this.maxlength) i.maxLength = this.maxlength; else i.removeAttribute('maxlength');
    if (this.pattern) i.pattern = this.pattern; else i.removeAttribute('pattern'); i.autocomplete = (this.autocomplete || '') as any; if (i.value !== String(this.value ?? '')) i.value = this.value ?? '';
    this.$('#pre').textContent = this.prefix; this.$('#suf').textContent = this.suffix; this.$('#ic').replaceChildren(...(this.icon ? [icon(this.icon)] : [])); this.$('.cnt').textContent = this.counter ? `${String(this.value ?? '').length}${this.maxlength ? ` / ${this.maxlength}` : ''}` : '';
    this.$('#x').hidden = !(this.clearable && this.value && !this.disabled); const eye = this.$('#eye'); eye.hidden = this.type !== 'password'; eye.setAttribute('aria-pressed', String(this.shown)); this.sync();
  }
}
export class HkTextarea extends Field {
  static props = { ...FIELD_PROPS, rows: ['n', 3], maxlength: ['n'], readonly: ['b'] } as any;
  static css = FIELD + `.box{padding:0}.box textarea{display:block;padding:9px 11px;resize:vertical;field-sizing:content;max-height:420px}.count{float:inline-end;margin-top:6px;font-size:.93em;color:var(--hk-muted)}`;
  declare rows: number; declare maxlength: number | undefined; declare readonly: boolean;
  protected build() { this.frame('<div class="box" part="box"><textarea id="c"></textarea></div><span class="count"></span>'); const t = this.control(); t.addEventListener('input', e => { stop(e); this.commit(t.value, 'input'); }); t.addEventListener('change', () => this.commit(t.value, 'change')); }
  protected control() { return this.$<HTMLTextAreaElement>('#c'); }
  protected update() { const t = this.control(); t.rows = this.rows; t.placeholder = this.placeholder; t.readOnly = this.readonly; if (this.maxlength) t.maxLength = this.maxlength; else t.removeAttribute('maxlength'); t.style.minHeight = `${this.rows * 1.45 + 1.4}em`; if (t.value !== this.value) t.value = this.value ?? ''; this.$('.count').textContent = this.maxlength ? `${t.value.length} / ${this.maxlength}` : ''; this.sync(); }
}
/** Number with step buttons. `value` is a number, or null when empty. */
/** A number with steps and limits. Shows it formatted (currency, percent, decimals, grouping) in any locale, and plain while you type. */
export class HkNumber extends Field {
  static props = { ...FIELD_PROPS, value: ['j', null], min: ['n'], max: ['n'], step: ['n', 1], unit: ['s'], format: ['s', 'decimal'], currency: ['s'], currencies: ['j'], currencyDisplay: ['s', 'symbol'], decimals: ['n'], locale: ['s'], nogrouping: ['b'], prefix: ['s'], suffix: ['s'], nocontrols: ['b'] } as any;
  static css = FIELD + `.box{padding-inline-end:5px}.mini{margin:0}.ad{flex:none;color:var(--hk-muted);white-space:nowrap}.ad:empty{display:none}select{flex:none;margin-inline-start:-6px;padding:2px 4px;font:inherit;font-weight:600;color:var(--hk-text);background:color-mix(in srgb,var(--hk-text) 6%,transparent);border:0;border-radius:calc(var(--hk-control-radius) - 2px);cursor:pointer}select:focus-visible{outline:2px solid var(--hk-accent)}:host([nocontrols]) .mini{display:none}input{font-variant-numeric:tabular-nums}`;
  declare min: number | undefined; declare max: number | undefined; declare step: number; /** Text after the number, such as kg. */ declare unit: string;
  /** decimal, currency or percent (the value 25 shows as 25%). Setting `currency` alone means currency. */ declare format: 'decimal' | 'currency' | 'percent';
  /** ISO code such as USD, EUR, INR or JPY. */ declare currency: string; /** Codes to choose from in the field, such as ["USD","EUR","GBP"]. Changing it fires `currencychange`. */ declare currencies: string[] | undefined;
  /** symbol ($), narrowSymbol, code (USD) or name (US dollars). */ declare currencyDisplay: 'symbol' | 'narrowSymbol' | 'code' | 'name';
  /** Exactly this many decimals, shown and kept. Leave out for the currency's own (2 for USD, 0 for JPY) or any. */ declare decimals: number | undefined;
  /** Language for separators, such as de-DE (1.234,50) or en-IN (1,23,456). Defaults to the page. */ declare locale: string;
  /** No thousands separators. */ declare nogrouping: boolean; /** Text before the number. */ declare prefix: string; /** Text after the number. */ declare suffix: string; /** Hide the + and - buttons. */ declare nocontrols: boolean;
  protected build() {
    this.frame(`<div class="box" part="box"><select id="cur" aria-label="${th('Currency')}" hidden></select><span class="ad" id="pre" part="prefix"></span><input id="c" inputmode="decimal" role="spinbutton" autocomplete="off"><span class="ad" id="u" part="suffix"></span><button class="mini" id="a" type="button" tabindex="-1" aria-label="${th('Decrease')}"></button><button class="mini" id="b" type="button" tabindex="-1" aria-label="${th('Increase')}"></button></div>`);
    const i = this.control(); this.$('#a').append(icon('minus')); this.$('#b').append(icon('plus'));
    const move = (d: number) => { if (this.disabled) return; const places = (String(this.step).split('.')[1] ?? '').length; this.commit(this.round(this.clamp(+((Number(this.value) || 0) + d * this.step).toFixed(Math.max(places, (String(this.value ?? '').split('.')[1] ?? '').length))))); };
    this.$('#a').addEventListener('click', () => move(-1)); this.$('#b').addEventListener('click', () => move(1));
    i.addEventListener('input', e => { stop(e); const n = this.parse(i.value); this.p.value = n; this.sync(); this.emit('input', n); });
    i.addEventListener('change', () => { const n = this.parse(i.value); this.commit(typeof n === 'number' && n === n ? this.round(this.clamp(n)) : n, 'change'); });
    i.addEventListener('focus', () => { const v = this.value; if (typeof v === 'number') i.value = this.plain(v); });
    i.addEventListener('blur', () => this.refresh());
    i.addEventListener('keydown', e => { const d = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key]; if (d) { e.preventDefault(); move(d); } });
    const cur = this.$<HTMLSelectElement>('#cur'); cur.addEventListener('change', e => { stop(e); this.currency = cur.value; this.emit('currencychange', cur.value); });
  }
  private get kind() { return this.format === 'percent' ? 'percent' : this.currency || this.format === 'currency' ? 'currency' : 'decimal'; }
  private nf(plain = false) {
    const k = this.kind, o: Intl.NumberFormatOptions = { useGrouping: plain ? false : !this.nogrouping };
    if (k === 'currency' && !plain) Object.assign(o, { style: 'currency', currency: this.currency || 'USD', currencyDisplay: this.currencyDisplay });
    if (this.decimals !== undefined) Object.assign(o, { minimumFractionDigits: this.decimals, maximumFractionDigits: this.decimals });
    else if (k === 'currency') { const d = new Intl.NumberFormat('en', { style: 'currency', currency: this.currency || 'USD' }).resolvedOptions().maximumFractionDigits; Object.assign(o, { minimumFractionDigits: plain ? 0 : d, maximumFractionDigits: d }); }
    else o.maximumFractionDigits = 10;
    try { return new Intl.NumberFormat(this.locale || document.documentElement.lang || undefined, o); } catch { return new Intl.NumberFormat(undefined, { maximumFractionDigits: 10 }); }
  }
  /** The value as people read it: "€1,234.50", "25%", "1.234,5". */
  get formatted() { const v = this.value; return typeof v === 'number' && v === v ? this.nf().format(v) + (this.kind === 'percent' ? '%' : '') : ''; }
  private plain(v: number) { return this.nf(true).format(v); }
  private round(n: number) { const d = this.decimals ?? (this.kind === 'currency' ? this.nf().resolvedOptions().maximumFractionDigits : undefined); return d === undefined ? n : +n.toFixed(d); }
  private clamp(n: number) { return Math.min(this.max ?? Infinity, Math.max(this.min ?? -Infinity, n)); }
  private parse(text: string) {
    const parts = this.nf(true).formatToParts(1.5), dec = parts.find(p => p.type === 'decimal')?.value ?? '.';
    let t = text.trim(); if (t === '') return null;
    t = t.replace(new RegExp(`[^0-9\\-${dec === '.' ? '\\.' : dec}]`, 'g'), '').replace(dec, '.');
    return t === '' || t === '-' ? Number.NaN : Number(t);
  }
  protected control() { return this.$<HTMLInputElement>('#c'); }
  protected check() { const v = this.value; if (v === null || v === undefined || v === '') return ''; const n = Number(v); return Number.isNaN(n) ? t('Enter a number') : this.min !== undefined && n < this.min ? t('Enter {0} or more', this.min) : this.max !== undefined && n > this.max ? t('Enter {0} or less', this.max) : ''; }
  protected update() {
    const i = this.control(), v = this.value, ok = typeof v === 'number' && v === v, typing = this.root.activeElement === i;
    i.placeholder = this.placeholder;
    if (!typing) { if (ok) i.value = this.formatted; else if (v === null || v === undefined || v === '') i.value = ''; else if (!i.value) i.value = String(v); }
    else if (!(Number.isNaN(v) && i.value) && this.parse(i.value) !== (ok ? v : null)) i.value = ok ? this.plain(v) : '';
    this.$('#pre').textContent = this.prefix; this.$('#u').textContent = [this.unit, this.suffix].filter(Boolean).join(' ');
    const cur = this.$<HTMLSelectElement>('#cur'), list = this.currencies ?? [];
    cur.hidden = !list.length; if (list.length && (cur.options.length !== list.length || [...cur.options].some((o, k) => o.value !== list[k]))) cur.replaceChildren(...list.map(c => h('option', { value: c }, c)));
    if (list.length) cur.value = this.currency || list[0]; cur.disabled = this.disabled;
    for (const [k, x] of [['valuenow', ok ? String(v) : ''], ['valuetext', this.formatted], ['valuemin', this.min], ['valuemax', this.max]] as const) if (x === undefined || x === '') i.removeAttribute(`aria-${k}`); else i.setAttribute(`aria-${k}`, String(x));
    (this.$('#a') as HTMLButtonElement).disabled = this.disabled; (this.$('#b') as HTMLButtonElement).disabled = this.disabled; this.sync();
  }
}
/** One-time code. A single real input, so pasting and phone autofill work. */
export class HkPin extends Field {
  static props = { ...FIELD_PROPS, length: ['n', 6], masked: ['b'] } as any;
  static css = FIELD + `.pins{position:relative;display:inline-flex;gap:8px}.pins span{display:grid;place-items:center;width:40px;height:46px;font-size:1.4em;font-weight:600;background:var(--hk-surface);border:1px solid var(--hk-edge);border-radius:var(--hk-control-radius)}input{position:absolute;inset:0;width:100%;opacity:0;cursor:text}.pins:focus-within .on{border-color:var(--hk-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--hk-accent) 22%,transparent)}.bad span{border-color:var(--hk-danger)}`;
  declare length: number; declare masked: boolean;
  protected build() { this.frame('<div class="pins"><input id="c" inputmode="numeric" autocomplete="one-time-code"></div>'); const i = this.control(); i.addEventListener('input', e => { stop(e); const v = i.value.replace(/\D/g, '').slice(0, this.length); i.value = v; this.commit(v, v.length === this.length ? 'both' : 'input'); }); }
  protected control() { return this.$<HTMLInputElement>('#c'); }
  protected check() { return this.value && this.value.length < this.length ? t('Enter all {0} digits', this.length) : ''; }
  protected update() { const i = this.control(), v = String(this.value ?? ''); if (i.value !== v) i.value = v; this.root.querySelectorAll('.pins span').forEach(s => s.remove()); for (let k = 0; k < this.length; k++) i.before(h('span', { class: k === Math.min(v.length, this.length - 1) ? 'on' : '', 'aria-hidden': 'true' }, v[k] ? (this.masked ? '•' : v[k]) : '')); this.sync(); }
}
/** Pick or drop files. Read `files`, or submit the form as usual. */
export class HkUpload extends Field {
  static props = { ...FIELD_PROPS, accept: ['s'], multiple: ['b'], maxSize: ['n'] } as any;
  static css = FIELD + `.drop{display:flex;flex-direction:column;align-items:center;gap:6px;padding:24px;text-align:center;color:var(--hk-muted);border:1.5px dashed var(--hk-edge);border-radius:var(--hk-radius);cursor:pointer;transition:background-color var(--hk-duration)}.drop:hover,.drop.over{border-color:var(--hk-accent);background:color-mix(in srgb,var(--hk-accent) 7%,transparent)}.drop b{color:var(--hk-accent)}.drop:has(:focus-visible){outline:2px solid var(--hk-accent);outline-offset:2px}input{position:absolute;opacity:0;width:1px;height:1px}ul{list-style:none;margin:8px 0 0;padding:0}li{display:flex;align-items:center;gap:10px;padding:8px 12px;margin-top:6px;border:1px solid var(--hk-line);border-radius:var(--hk-control-radius)}li span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}li small{color:var(--hk-muted)}`;
  declare accept: string; declare multiple: boolean; /** Largest file in bytes. */ declare maxSize: number | undefined;
  files: File[] = []; private problem = '';
  protected build() {
    this.frame(`<label class="drop"><input id="c" type="file"><span id="i"></span><span><b>${th('Choose a file')}</b> ${th('or drop it here')}</span></label><ul></ul>`, ''); this.$('#i').append(icon('upload', 22));
    const i = this.control(), d = this.$('.drop'); i.addEventListener('change', () => { this.add([...i.files!]); i.value = ''; }); i.addEventListener('input', stop);
    d.addEventListener('dragover', e => { e.preventDefault(); d.classList.add('over'); }); d.addEventListener('dragleave', () => d.classList.remove('over')); d.addEventListener('drop', e => { e.preventDefault(); d.classList.remove('over'); if (!this.disabled) this.add([...(e as DragEvent).dataTransfer!.files]); });
  }
  private fits(f: File) { return !this.accept || this.accept.split(',').some(a => { a = a.trim().toLowerCase(); return a.startsWith('.') ? f.name.toLowerCase().endsWith(a) : a.endsWith('/*') ? f.type.startsWith(a.slice(0, -1)) : f.type === a; }); }
  private add(list: File[]) { const good = list.filter(f => this.fits(f) && (!this.maxSize || f.size <= this.maxSize)), bad = list.length - good.length; this.problem = bad ? t('Not added, wrong type or too large: {0}', bad) : ''; this.keep(this.multiple ? [...this.files, ...good] : good.length ? [good[0]] : this.files); }
  private keep(f: File[]) { this.files = f; this.commit(f.map(x => x.name)); }
  protected empty() { return !this.files.length; }
  protected check() { return ''; }
  protected formValue() { const d = new FormData(); for (const f of this.files) d.append(this.name, f); return d; }
  protected control() { return this.$<HTMLInputElement>('#c'); }
  protected update() { const i = this.control(); i.accept = this.accept; i.multiple = this.multiple; this.$('ul').replaceChildren(...this.files.map(f => { const b = h('button', { class: 'mini', type: 'button', 'aria-label': t('Remove {0}', f.name), onclick: () => this.keep(this.files.filter(x => x !== f)) }); b.append(icon('close', 14)); const li = h('li', {}, h('span', {}, f.name), h('small', {}, f.size < 1e6 ? `${Math.ceil(f.size / 1e3)} kB` : `${(f.size / 1e6).toFixed(1)} MB`), b); li.prepend(icon('file')); return li; })); this.sync(); if (this.problem) { const m = this.$('#m'); m.textContent = this.problem; m.className = 'msg err'; } }
  formResetCallback() { this.files = []; this.problem = ''; super.formResetCallback(); }
}
const RECENT_KEY = 'hk-color-recent';
const readRecent = (): string[] => { try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string' && isColor(x)).slice(0, 16) : []; } catch { return []; } };
const CHECKER = 'repeating-conic-gradient(#c5cbc8 0 25%,#fff 0 50%) 0 0/8px 8px';
const PIPETTE = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M9.2 4.6l2.2 2.2M11.6 2.4a1.6 1.6 0 0 1 2.3 2.3l-1.7 1.7-2.3-2.3zM10 5.4 3.6 11.8l-.6 1.7.5.5 1.7-.6 6.4-6.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const lim = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const FORMATS: ColorFormat[] = ['hex', 'rgb', 'hsl'];
/**
 * A colour. The field shows a swatch and the value; the swatch opens a picker with a saturation and brightness area, hue and
 * opacity sliders, HEX, RGB and HSL inputs, an eyedropper (where the browser has one), swatches and recent colours.
 * Typed `#hex`, `rgb()` and `hsl()` are accepted. The value is `#rrggbb` unless `format` or `alpha` say otherwise.
 */
export class HkColor extends Field {
  static opens = true;
  static props = { ...FIELD_PROPS, value: ['v', '#1d6b57'], swatches: ['j'], alpha: ['b'], format: ['s', 'hex'], recent: ['b'], inline: ['b'], nopicker: ['b'], readonly: ['b'] } as any;
  static css = FIELD + POP + `.box{padding-inline-start:5px;cursor:text}.box input{font-variant-numeric:tabular-nums}
.chip,.sws button,.set button,.now{position:relative;flex:none;overflow:hidden;background:${CHECKER}}.chip i,.sws i,.set i,.now i{position:absolute;inset:0;background:var(--c,transparent);border-radius:inherit;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--hk-text) 16%,transparent)}
.chip{width:30px;height:max(18px,min(26px,calc(var(--h) - 12px)));border-radius:calc(var(--hk-control-radius) - 3px);cursor:pointer}.chip:disabled{cursor:not-allowed}.chip.none{background:var(--hk-surface)}.chip.none i{background:linear-gradient(to top right,transparent calc(50% - .8px),var(--hk-danger) 50%,transparent calc(50% + .8px))}
.box .mini{margin-inline-start:-4px}.set{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.set:empty{display:none}.set button{width:24px;height:24px;border-radius:50%}
.set [aria-pressed=true],.sws [aria-pressed=true]{outline:2px solid var(--hk-accent);outline-offset:2px}
.panel{display:flex;flex-direction:column;gap:12px;width:256px;max-width:100%;padding:12px;font-size:var(--hk-font-size)}.pop.panel{padding:12px}.inl{margin-top:2px;background:var(--hk-surface);border:1px solid var(--hk-line);border-radius:var(--hk-radius)}
.pick{display:flex;flex-direction:column;gap:12px}.area{position:relative;height:148px;border-radius:calc(var(--hk-control-radius) - 2px);background:linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl(var(--hue,0) 100% 50%));cursor:crosshair;touch-action:none;direction:ltr}
.knob{position:absolute;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;border:2.5px solid #fff;background:var(--k,transparent);box-shadow:0 0 0 1px #0005,0 1px 4px #0006;pointer-events:none}.area .knob{left:var(--x,0);top:var(--y,0)}
.mid{display:flex;align-items:center;gap:10px}.now{width:30px;height:30px;border-radius:50%}.rails{display:flex;flex-direction:column;gap:12px;flex:1;min-width:0}
.rail{position:relative;height:12px;border-radius:6px;cursor:pointer;touch-action:none;direction:ltr;box-shadow:inset 0 0 0 1px #0002}.rail .knob{top:50%;left:var(--x,0);width:14px;height:14px;margin:-7px 0 0 -7px}
.hue{background:linear-gradient(to right,#f00,#ff0 17%,#0f0 33%,#0ff 50%,#00f 67%,#f0f 83%,#f00)}.alp{background:linear-gradient(to right,transparent,var(--solid,#000)),${CHECKER}}
.area:focus-visible,.rail:focus-visible{outline:2px solid var(--hk-accent);outline-offset:3px}.eye{width:30px;height:30px;margin:0;border:1px solid var(--hk-line)}
.seg{display:flex;padding:2px;gap:2px;border-radius:var(--hk-control-radius);background:color-mix(in srgb,var(--hk-text) 7%,transparent)}.seg button{flex:1;padding:3px 0;font-size:.8em;font-weight:600;letter-spacing:.04em;color:var(--hk-muted);border-radius:calc(var(--hk-control-radius) - 2px)}.seg button:hover{color:var(--hk-text)}.seg [aria-pressed=true]{color:var(--hk-text);background:var(--hk-surface);box-shadow:0 1px 2px #0002}
.ins{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px}.ins label{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;font-size:.76em;font-weight:600;letter-spacing:.04em;color:var(--hk-muted)}.ins.hex{grid-auto-columns:auto}
.ins input{width:100%;height:30px;padding:0 4px;text-align:center;font-size:calc(var(--hk-font-size) - .5px);font-variant-numeric:tabular-nums;color:var(--hk-text);background:var(--hk-surface);border:1px solid var(--hk-edge);border-radius:calc(var(--hk-control-radius) - 2px);outline:0}.ins input:focus{border-color:var(--hk-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--hk-accent) 22%,transparent)}
.sws{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:7px}.sws:empty{display:none}.sws button{aspect-ratio:1;border-radius:6px}.sws button:hover i{transform:scale(1.08)}.sec{padding-top:12px;border-top:1px solid var(--hk-line)}.pick[hidden]+.sec{padding-top:0;border:0}
.cap{display:block;margin-bottom:6px;font-size:.8em;font-weight:600;color:var(--hk-muted)}:host([inline]) .box,:host([inline]) .set{display:none}:host([nopicker]) .panel{width:236px}`;
  /** Ready-made colours to choose from, such as `["#1d6b57","#2a62b0"]`. Shown under the field and in the picker. */ declare swatches: string[] | undefined;
  /** Allow see-through colours: adds an opacity slider, and the value becomes `#rrggbbaa` (or rgba/hsla) when not fully opaque. */ declare alpha: boolean;
  /** How the value is written: `hex` (#rrggbb, the default), `rgb` or `hsl`. */ declare format: ColorFormat;
  /** Show the colours chosen most recently (kept in this browser, shared by every colour field). */ declare recent: boolean;
  /** Show the picker on the page instead of a field with a pop-up. */ declare inline: boolean;
  /** Only the swatches (and recent colours): no area, sliders or inputs in the picker. */ declare nopicker: boolean;
  /** Show the colour but do not allow changes. */ declare readonly: boolean;
  private hsv: Hsva = { h: 160, s: 73, v: 42, a: 1 }; private seen: string | null = null; private view: ColorFormat | '' = ''; private insKey = ''; private swKey = ''; private setKey = ''; private recKey = '';
  private close?: () => void; private atOpen = ''; private panel!: HTMLElement;
  protected build() {
    this.frame(`<div class="box" part="box"><button id="open" class="chip" type="button" aria-haspopup="dialog" aria-expanded="false" aria-label="${th('Open colour picker')}"><i></i></button><input id="c" part="input" spellcheck="false" autocomplete="off" autocapitalize="off"><button class="mini" id="more" type="button" tabindex="-1" aria-hidden="true"></button></div><div class="set" role="group" aria-label="${th('Swatches')}"></div>`);
    this.panel = h('div', { id: 'pop', part: 'panel' });
    this.panel.innerHTML = `<div class="pick"><div class="area" id="area" role="slider" tabindex="0" aria-label="${th('Saturation and brightness')}" aria-valuemin="0" aria-valuemax="100"><span class="knob"></span></div>
<div class="mid"><span class="now" aria-hidden="true"><i></i></span><div class="rails"><div class="rail hue" id="hue" role="slider" tabindex="0" aria-label="${th('Hue')}" aria-valuemin="0" aria-valuemax="360"><span class="knob"></span></div><div class="rail alp" id="alp" role="slider" tabindex="0" aria-label="${th('Opacity')}" aria-valuemin="0" aria-valuemax="100"><span class="knob"></span></div></div><button class="mini eye" id="eye" type="button" aria-label="${th('Pick a colour from the screen')}">${PIPETTE}</button></div>
<div class="seg" role="group" aria-label="${th('Format')}">${FORMATS.map(f => `<button type="button" data-f="${f}">${f.toUpperCase()}</button>`).join('')}</div><div class="ins" id="ins"></div></div>
<div class="sws sec" id="sws" role="group" aria-label="${th('Swatches')}"></div><div class="rec sec" id="rec"><span class="cap">${th('Recent')}</span><div class="sws" role="group" aria-label="${th('Recent colours')}"></div></div>`;
    this.root.append(this.panel); this.$('#more').append(icon('down'));
    const c = this.$<HTMLInputElement>('#c'), p = this.panel;
    // Typing: whole colours preview at once; the rest waits for Enter or leaving the field.
    c.addEventListener('input', e => { stop(e); const x = c.value.trim(); if (/^#?([0-9a-f]{6}|[0-9a-f]{8})$|\)$/i.test(x) && parseColor(x)) this.take(parseColor(x)!, 'input'); });
    c.addEventListener('change', () => { const x = c.value.trim(), col = parseColor(x); if (!x) this.commit(''); else if (col) { this.take(col, 'both'); c.value = String(this.value); this.remember(); } else this.commit(x); });
    c.addEventListener('keydown', e => { if ((e.key === 'ArrowDown' && e.altKey) || (e.key === 'Escape' && this.close)) { e.preventDefault(); if (this.close) this.hide(); else this.show(); } });
    this.$('#open').addEventListener('click', () => (this.close ? this.hide() : this.show()));
    this.$('#more').addEventListener('click', () => (this.close ? this.hide() : this.show()));
    this.$('.box').addEventListener('click', e => { if (e.target === e.currentTarget) c.focus(); });
    p.addEventListener('input', stop);
    p.addEventListener('keydown', e => { if (e.key === 'Escape' && this.close) { e.preventDefault(); e.stopPropagation(); this.hide(); } });
    p.addEventListener('focusout', e => { const to = e.relatedTarget as Node | null; if (this.close && to && !this.root.contains(to)) this.hide(false); });
    const drag = (el: HTMLElement, move: (x: number, y: number) => Partial<Hsva>) => {
      el.addEventListener('pointerdown', e => {
        if (!this.live || e.button !== 0) return; e.preventDefault(); el.focus({ preventScroll: true }); el.setPointerCapture?.(e.pointerId);
        const at = (ev: PointerEvent) => { const r = el.getBoundingClientRect(); this.set(move(lim((ev.clientX - r.left) / (r.width || 1), 0, 1), lim((ev.clientY - r.top) / (r.height || 1), 0, 1)), 'input'); };
        const end = () => { el.removeEventListener('pointermove', at); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end); this.commit(this.value, 'change'); if (!this.close) this.remember(); };
        at(e); el.addEventListener('pointermove', at); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
      });
    };
    const keys = (el: HTMLElement, step: (k: string, big: boolean) => Partial<Hsva> | null) => el.addEventListener('keydown', e => { if (!this.live) return; const n = step(e.key, e.shiftKey); if (n) { e.preventDefault(); this.set(n, 'both'); } });
    const area = this.$('#area'), hue = this.$('#hue'), alp = this.$('#alp');
    drag(area, (x, y) => ({ s: x * 100, v: (1 - y) * 100 })); drag(hue, x => ({ h: x * 360 })); drag(alp, x => ({ a: Math.round(x * 100) / 100 }));
    keys(area, (k, big) => { const d = big ? 10 : 1, { s, v } = this.hsv; return ({ ArrowLeft: { s: lim(s - d, 0, 100) }, ArrowRight: { s: lim(s + d, 0, 100) }, ArrowUp: { v: lim(v + d, 0, 100) }, ArrowDown: { v: lim(v - d, 0, 100) }, PageUp: { v: lim(v + 10, 0, 100) }, PageDown: { v: lim(v - 10, 0, 100) }, Home: { s: 0 }, End: { s: 100 } } as Record<string, Partial<Hsva>>)[k] ?? null; });
    keys(hue, (k, big) => { const d = big ? 10 : 1, m: Record<string, number> = { ArrowLeft: -d, ArrowDown: -d, ArrowRight: d, ArrowUp: d, PageDown: -30, PageUp: 30 }; return m[k] !== undefined ? { h: lim(Math.round(this.hsv.h) + m[k], 0, 360) } : k === 'Home' ? { h: 0 } : k === 'End' ? { h: 360 } : null; });
    keys(alp, (k, big) => { const d = big ? 0.1 : 0.01, a = this.hsv.a, m: Record<string, number> = { ArrowLeft: -d, ArrowDown: -d, ArrowRight: d, ArrowUp: d, PageDown: -0.1, PageUp: 0.1 }; return m[k] !== undefined ? { a: Math.round(lim(a + m[k], 0, 1) * 100) / 100 } : k === 'Home' ? { a: 0 } : k === 'End' ? { a: 1 } : null; });
    p.querySelector('.seg')!.addEventListener('click', e => { const f = (e.target as HTMLElement).closest<HTMLElement>('[data-f]')?.dataset.f as ColorFormat | undefined; if (f) { this.view = f; this.paint(); } });
    const ins = this.$('#ins');
    ins.addEventListener('change', () => this.fromInputs());
    ins.addEventListener('keydown', e => {
      const i = e.target as HTMLInputElement; if (e.key === 'Enter') { e.preventDefault(); this.fromInputs(); return; }
      if (i.dataset.n === undefined || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return; e.preventDefault();
      const max = Number(i.dataset.n), n = Number(i.value.replace(/[^\d.-]/g, '')) || 0; i.value = String(lim(Math.round(n + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1)), 0, max)); this.fromInputs();
    });
    this.$('#eye').addEventListener('click', () => { const E = (globalThis as any).EyeDropper; if (E && this.live) new E().open().then((r: any) => this.pick(r.sRGBHex, false)).catch(() => {}); });
    const choose = (e: Event) => { const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-v]'); if (b && this.live) this.pick(b.dataset.v!, true); };
    p.addEventListener('click', choose); this.$('.set').addEventListener('click', choose);
    // Arrow keys move between swatches in a row.
    const roam = (e: KeyboardEvent) => { const d = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key], b = e.target as HTMLElement; if (!d || !b.matches('button[data-v]')) return; const all = [...b.parentElement!.children] as HTMLElement[], flip = /Left|Right/.test(e.key) && getComputedStyle(this).direction === 'rtl' ? -1 : 1; e.preventDefault(); all[(all.indexOf(b) + d * flip + all.length) % all.length]?.focus(); };
    p.addEventListener('keydown', roam); this.$('.set').addEventListener('keydown', roam);
  }
  protected unmounted() { this.hide(false); }
  protected control() { return this.inline ? this.panel : this.$<HTMLInputElement>('#c'); }
  protected check() { const v = String(this.value ?? ''); return v && !parseColor(v) ? t('Use a colour such as #1d6b57') : ''; }
  /** Changes are allowed. */
  private get live() { return !this.disabled && !this.readonly; }
  private get fmt(): ColorFormat { return FORMATS.includes(this.format) ? this.format : 'hex'; }
  /** The value written for the current colour. */
  private out() { return formatColor(hsvToRgb(this.hsv), this.fmt, this.alpha); }
  private set(n: Partial<Hsva>, type: 'input' | 'change' | 'both') { this.hsv = { ...this.hsv, ...n }; const v = this.out(); this.seen = v; this.commit(v, type); }
  /** Take a colour, keeping hue and saturation when they cannot be read from it (greys, black). */
  private take(c: Rgba, type: 'input' | 'change' | 'both') { this.set(this.hsvOf(c), type); }
  private hsvOf(c: Rgba): Hsva { const n = rgbToHsv(c); if (!n.s || !n.v) n.h = this.hsv.h; if (!n.v) n.s = this.hsv.s; if (!this.alpha) n.a = 1; return n; }
  private pick(v: string, fromList: boolean) { const c = parseColor(v); if (!c) return; this.take(c, 'both'); this.remember(); if (fromList && this.nopicker && this.close) this.hide(); }
  /** Add the value to the recent colours. */
  private remember() { if (!this.recent) return; const v = String(this.value ?? ''); if (!isColor(v)) return; try { localStorage.setItem(RECENT_KEY, JSON.stringify([v, ...readRecent().filter(x => x.toLowerCase() !== v.toLowerCase())].slice(0, 16))); } catch { /* storage full or blocked */ } this.paint(); }
  private fromInputs() {
    const vals = [...this.$('#ins').querySelectorAll('input')].map(i => i.value.trim()), v = this.view || this.fmt;
    if (v === 'hex') { const c = parseColor(vals[0]); if (c) this.take(this.alpha ? c : { ...c, a: 1 }, 'both'); this.paint(true); return; }
    const n = vals.map(x => Number(x.replace(/[^\d.-]/g, ''))); if (n.slice(0, 3).some(x => !Number.isFinite(x))) { this.paint(true); return; }
    const a = this.alpha && n[3] !== undefined && Number.isFinite(n[3]) ? lim(n[3], 0, 100) / 100 : this.alpha ? this.hsv.a : 1;
    const c = v === 'rgb' ? { r: lim(Math.round(n[0]), 0, 255), g: lim(Math.round(n[1]), 0, 255), b: lim(Math.round(n[2]), 0, 255), a } : hslToRgb({ h: lim(n[0], 0, 360), s: lim(n[1], 0, 100), l: lim(n[2], 0, 100), a });
    const next = this.hsvOf(c); if (v === 'hsl') next.h = lim(n[0], 0, 360); this.set(next, 'both'); this.paint(true);
  }
  /** Open the picker. */
  show() {
    if (this.close || this.inline || !this.live) return;
    this.atOpen = String(this.value ?? ''); this.paint(true);
    this.close = float(this.$('.box'), this.panel, { onAway: () => this.hide(false) }); this.$('#open').setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => (this.nopicker ? this.panel.querySelector<HTMLElement>('.sws [aria-pressed=true]') ?? this.panel.querySelector<HTMLElement>('.sws button') : this.$('#area'))?.focus({ preventScroll: true }));
  }
  /** Close the picker; focus goes back to the swatch unless `back` is false. */
  hide(back = true) {
    if (!this.close) return; this.close(); this.close = undefined; this.$('#open').setAttribute('aria-expanded', 'false');
    if (String(this.value ?? '') !== this.atOpen) this.remember(); if (back) this.$('#open').focus();
  }
  private swatch(v: string, on: string) { const c = parseColor(v); return h('button', { type: 'button', 'data-v': v, style: c ? `--c:${formatColor(c, 'rgb')}` : undefined, 'aria-label': v, title: v, 'aria-pressed': String(!!c && on === toHex(c)), disabled: !this.live }, h('i')); }
  private list(box: HTMLElement, items: string[], key: string, on: string): string {
    const k = JSON.stringify([items, this.live]);
    if (k !== key) box.replaceChildren(...items.filter(isColor).map(s => this.swatch(s, on)));
    else box.querySelectorAll<HTMLElement>('button').forEach(b => { const c = parseColor(b.dataset.v!); b.setAttribute('aria-pressed', String(!!c && on === toHex(c))); });
    return k;
  }
  /** Draw the picker from the current colour. `all` also rewrites the input being typed in. */
  private paint(all = false) {
    const p = this.panel, rgb = hsvToRgb(this.hsv), { h: hh, s, v, a } = this.hsv, now = String(this.value ?? ''), cur = parseColor(now), on = cur ? toHex(cur) : '';
    const view = this.view || this.fmt, solid = formatColor({ ...rgb, a: 1 }, 'rgb'), area = this.$('#area'), hue = this.$('#hue'), alp = this.$('#alp');
    p.style.setProperty('--hue', String(Math.round(hh))); area.style.setProperty('--x', `${s}%`); area.style.setProperty('--y', `${100 - v}%`); area.style.setProperty('--k', solid);
    hue.style.setProperty('--x', `${(hh / 360) * 100}%`); hue.style.setProperty('--k', `hsl(${Math.round(hh)} 100% 50%)`);
    alp.style.setProperty('--x', `${a * 100}%`); alp.style.setProperty('--solid', solid); alp.style.setProperty('--k', formatColor(rgb, 'rgb')); alp.hidden = !this.alpha;
    (this.$('.now i') as HTMLElement).style.setProperty('--c', formatColor(rgb, 'rgb'));
    const name = colorName(rgb);
    for (const [el, now2, text] of [[area, Math.round(s), `${name}, ${t('saturation')} ${Math.round(s)}%, ${t('brightness')} ${Math.round(v)}%`], [hue, Math.round(hh), `${Math.round(hh)}°, ${colorName({ ...hsvToRgb({ h: hh, s: 100, v: 100, a: 1 }) })}`], [alp, Math.round(a * 100), `${Math.round(a * 100)}%`]] as const) {
      el.setAttribute('aria-valuenow', String(now2)); el.setAttribute('aria-valuetext', text); el.tabIndex = this.live ? 0 : -1; el.setAttribute('aria-disabled', String(!this.live));
    }
    const eye = this.$<HTMLButtonElement>('#eye'); eye.hidden = !(globalThis as any).EyeDropper; eye.disabled = !this.live;
    p.querySelectorAll<HTMLButtonElement>('.seg button').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.f === view)); b.disabled = this.disabled; });
    const ins = this.$('#ins'), key = view + this.alpha;
    if (key !== this.insKey) {
      this.insKey = key; ins.className = `ins ${view}`;
      const f: [string, number][] = view === 'hex' ? [['HEX', 0]] : view === 'rgb' ? [['R', 255], ['G', 255], ['B', 255]] : [['H', 360], ['S', 100], ['L', 100]];
      if (view !== 'hex' && this.alpha) f.push(['A', 100]);
      ins.replaceChildren(...f.map(([l, max]) => { const i = h('input', { 'aria-label': `${l === 'A' ? t('Opacity') : l === 'HEX' ? t('Hex') : l}`, spellcheck: 'false', autocomplete: 'off', inputmode: view === 'hex' ? undefined : 'decimal', 'data-n': view === 'hex' ? undefined : max }); return h('label', {}, i, view === 'hex' ? '' : String(l)); }));
    }
    const hsl = rgbToHsl(rgb), vals: (string | number)[] = view === 'hex' ? [toHex(rgb, this.alpha)] : view === 'rgb' ? [rgb.r, rgb.g, rgb.b] : [Math.round(hh), Math.round(hsl.s), Math.round(hsl.l)];
    if (view !== 'hex' && this.alpha) vals.push(Math.round(a * 100));
    ins.querySelectorAll('input').forEach((i, k) => { if (all || this.root.activeElement !== i) i.value = String(vals[k] ?? ''); i.readOnly = !this.live; i.disabled = this.disabled; });
    (p.querySelector('.pick') as HTMLElement).hidden = this.nopicker;
    this.swKey = this.list(this.$('#sws'), this.swatches ?? [], this.swKey, on);
    const rec = this.recent ? readRecent() : [], rb = this.$('#rec'); rb.hidden = !rec.length;
    this.recKey = this.list(rb.querySelector('.sws') as HTMLElement, rec, this.recKey, on);
  }
  protected update() {
    const v = String(this.value ?? '');
    if (v !== this.seen) { this.seen = v; const c = parseColor(v); if (c) this.hsv = this.hsvOf(c); }
    const c = this.$<HTMLInputElement>('#c'), col = parseColor(v), open = this.$<HTMLButtonElement>('#open'), p = this.panel;
    if (this.root.activeElement !== c && c.value !== v) c.value = v;
    c.placeholder = this.placeholder || '#rrggbb'; c.readOnly = this.readonly;
    open.classList.toggle('none', !col); (open.firstElementChild as HTMLElement).style.setProperty('--c', col ? formatColor(col, 'rgb') : 'transparent'); open.disabled = !this.live; this.$<HTMLButtonElement>('#more').hidden = !this.live;
    open.setAttribute('aria-label', `${t('Open colour picker')}${col ? `, ${colorName(col)}` : ''}`);
    if (this.inline) {
      if (this.close) this.hide(false);
      if (p.parentNode !== this.$('.wrap')) this.$('#m').before(p);
      p.className = 'panel inl'; p.removeAttribute('popover'); p.setAttribute('role', 'group'); p.removeAttribute('aria-label'); if (this.label) p.setAttribute('aria-labelledby', 'l'); else p.removeAttribute('aria-labelledby');
    } else {
      if (p.parentNode !== this.root) this.root.append(p);
      p.className = 'pop panel'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', this.label ? t('{0}: colour picker', this.label) : t('Colour picker')); p.removeAttribute('aria-labelledby');
    }
    this.setKey = this.list(this.$('.set'), this.inline ? [] : this.swatches ?? [], this.setKey, col ? toHex(col) : '');
    if (this.inline || this.close) this.paint();
    this.sync();
    if (this.inline && !this.label) p.setAttribute('aria-label', this.getAttribute('aria-label') || t('Colour picker'));
  }
}
define('hk-input', HkInput); define('hk-textarea', HkTextarea); define('hk-number', HkNumber); define('hk-pin', HkPin); define('hk-upload', HkUpload); define('hk-color', HkColor);
