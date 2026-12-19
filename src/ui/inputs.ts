import { FIELD, FIELD_PROPS, Field, define, h, icon, stop, t, th } from './base';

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
/** Colour as #rrggbb, with optional ready-made swatches. */
export class HkColor extends Field {
  static opens = true;
  static props = { ...FIELD_PROPS, value: ['v', '#1d6b57'], swatches: ['j'] } as any;
  static css = FIELD + `input[type=color]{flex:none;width:26px;height:26px;padding:0;border-radius:6px;overflow:hidden;cursor:pointer}::-webkit-color-swatch-wrapper{padding:0}::-webkit-color-swatch{border:1px solid var(--hk-edge);border-radius:6px}.set{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.set button{width:26px;height:26px;border-radius:50%;box-shadow:0 0 0 1px var(--hk-edge)}.set [aria-pressed=true]{outline:2px solid var(--hk-accent);outline-offset:2px}`;
  declare swatches: string[] | undefined;
  protected build() { this.frame(`<div class="box"><input type="color" id="p" aria-label="${th('Pick a colour')}"><input id="c" maxlength="7" spellcheck="false"></div><div class="set"></div>`); const p = this.$<HTMLInputElement>('#p'), c = this.control(); p.addEventListener('input', e => { stop(e); this.commit(p.value, 'input'); }); p.addEventListener('change', () => this.commit(p.value, 'change')); c.addEventListener('input', stop); c.addEventListener('change', () => { const v = (c.value[0] === '#' ? '' : '#') + c.value.trim().toLowerCase(); this.commit(/^#[0-9a-f]{3}$/.test(v) ? '#' + [...v.slice(1)].map(x => x + x).join('') : v); }); }
  protected control() { return this.$<HTMLInputElement>('#c'); }
  protected check() { return this.value && !/^#[0-9a-f]{6}$/i.test(this.value) ? t('Use a colour such as #1d6b57') : ''; }
  protected update() { const v = String(this.value ?? ''); this.control().value = v; if (/^#[0-9a-f]{6}$/i.test(v)) this.$<HTMLInputElement>('#p').value = v; this.$('.set').replaceChildren(...(this.swatches ?? []).map(s => h('button', { type: 'button', style: `background:${/^#[0-9a-f]{3,8}$/i.test(s) ? s : 'none'}`, 'aria-label': s, 'aria-pressed': String(s.toLowerCase() === v.toLowerCase()), onclick: () => this.commit(s) }))); this.sync(); }
}
define('hk-input', HkInput); define('hk-textarea', HkTextarea); define('hk-number', HkNumber); define('hk-pin', HkPin); define('hk-upload', HkUpload); define('hk-color', HkColor);
