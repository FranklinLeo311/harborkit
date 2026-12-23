import { THEME_SPEC, sanitizeTheme, themeValue, cleanCss, type GridTheme, type ThemeKey } from '../react/theme';

/** s: text, n: number, b: boolean (all mirrored to attributes). v: value, j: object or JSON (not mirrored). */
export type Kind = 's' | 'n' | 'b' | 'v' | 'j';
export type Props = Record<string, [Kind, any?]>;
const kebab = (s: string) => s.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);
let words: Record<string, string> = {};
/** Translate or reword built-in text. Keys are the English text; `{0}` marks where a value goes. Call before the page draws. */
export function setLabels(labels: Record<string, string>) { words = { ...words, ...labels }; }
export const t = (s: string, ...v: any[]) => (words[s] ?? s).replace(/\{(\d)\}/g, (m, i) => (+i < v.length ? String(v[+i]) : m));
/** The same, safe inside an HTML template. */
export const th = (s: string) => t(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
export const isServer = typeof document === 'undefined';
const Base = (isServer ? class {} : HTMLElement) as typeof HTMLElement;

const sheets = new Map<string, CSSStyleSheet>();
const sheet = (css: string) => { let s = sheets.get(css); if (!s) { s = new CSSStyleSheet(); s.replaceSync(css); sheets.set(css, s); } return s; };

export const RESET = `:host{display:inline-block;box-sizing:border-box;font-family:var(--hk-font);font-size:var(--hk-font-size);line-height:1.45;color:var(--hk-text);--h:var(--hk-control-height)}
:host([hidden]),[hidden]{display:none!important}:host([size=sm]){--h:calc(var(--hk-control-height) - 6px)}:host([size=lg]){--h:calc(var(--hk-control-height) + 8px)}
*,*::before,*::after{box-sizing:border-box}button,input,textarea{font:inherit;color:inherit;margin:0}button{cursor:pointer;background:none;border:0;padding:0}
:focus-visible{outline:2px solid var(--hk-accent);outline-offset:2px}svg{display:block;flex:none}
@media (prefers-reduced-motion:reduce){*,*::before{animation-duration:.01ms!important;transition:none!important}}`;

/** Small reactive base: typed properties, attributes in step with them, one batched update per change. */
export abstract class Hk extends Base {
  static props: Props = {};
  static css = '';
  static delegates = false;
  static get observedAttributes() { return Object.keys(this.props).map(kebab); }
  protected root!: ShadowRoot;
  protected p: Record<string, any> = {};
  private built = false; private queued = false;
  /** Elements that open a panel (select, dialog, menu…) play their animation when the panel opens, not when they are added. */
  static opens = false;
  /** Colours, sizes and fonts for this element only, as a partial theme. */ declare theme: GridTheme | undefined;
  /** How it appears: one of ANIMATIONS, such as `fade`, `zoom` or `slide-up`. */ declare animation: string;
  /** Your own CSS, added inside this element's shadow root, after its own styles. */ declare styles: string;
  private base: CSSStyleSheet[]; private appeared = false; private dflt = new Set<string>(); private themed = false; private applying = false;
  constructor() {
    super();
    const c = this.constructor as typeof Hk;
    this.root = this.attachShadow({ mode: 'open', delegatesFocus: c.delegates });
    this.root.adoptedStyleSheets = this.base = [sheet(RESET), sheet(c.css)];
    installTokens();
  }
  connectedCallback() {
    // Properties set before the element was defined hide the accessors; hand them over.
    for (const k in (this.constructor as typeof Hk).props) if (Object.hasOwn(this, k)) { const v = (this as any)[k]; delete (this as any)[k]; (this as any)[k] = v; }
    live.add(this); this.look();
    if (!this.built) { this.build(); this.built = true; this.runSetup(); }
    this.mounted(); this.update();
    if (!this.appeared) { this.appeared = true; if (!(this.constructor as typeof Hk).opens) this.play(); }
  }
  disconnectedCallback() { live.delete(this); this.unmounted(); }
  /** The animation in force: this element's own, else one set with customize() for its tag or for every element. */
  get motion(): string { return this.animation || custom.get(this.localName)?.animation || custom.get('*')?.animation || ''; }
  /** Play an animation now: its own by default, or any name from ANIMATIONS (for example `shake` to draw the eye). */
  play(name = this.motion, o?: AnimateOptions) { return animate(this, name, o); }
  /** Runs each customize() `setup` once for this element, including ones added after it was drawn. */
  private runSetup() {
    for (const f of [custom.get(this.localName)?.setup, custom.get('*')?.setup]) { if (!f) continue; let done = setupDone.get(f); if (!done) setupDone.set(f, done = new WeakSet()); if (!done.has(this)) { done.add(this); f(this); } }
  }
  /** Applies customize() settings and the element's own `theme` and `styles`. */
  protected look() {
    const all = custom.get('*'), mine = custom.get(this.localName), c = this.constructor as typeof Hk;
    // Defaults fill only what the page left unset; they are tracked so a later customize() can change or remove them.
    const want: Record<string, any> = { ...all?.defaults, ...mine?.defaults };
    this.applying = true;
    try {
      for (const k of [...this.dflt]) if (!(k in want)) { this.dflt.delete(k); const kind = c.props[k][0]; if (kind === 'b' || kind === 's' || kind === 'n') this.removeAttribute(kebab(k)); else { delete this.p[k]; this.refresh(); } }
      for (const [k, v] of Object.entries(want)) {
        if (!(k in c.props) || k in COMMON) continue; const kind = c.props[k][0], at = kebab(k);
        if ((this.p[k] === undefined && !this.hasAttribute(at)) || this.dflt.has(k)) { this.dflt.add(k); if (kind === 'b') this.toggleAttribute(at, !!v); else if (kind === 's' || kind === 'n') this.setAttribute(at, String(v)); else { this.p[k] = v; this.refresh(); } }
      }
    } finally { this.applying = false; }
    const theme = { ...all?.theme, ...mine?.theme, ...this.theme };
    if (Object.keys(theme).length) { setTheme(theme, this); this.themed = true; } else if (this.themed) { setTheme({}, this); this.themed = false; }
    const extra = [all?.css, mine?.css, this.styles].filter(Boolean).map(css => sheet(cleanCss(css!)));
    this.root.adoptedStyleSheets = [...this.base, ...extra];
    if (this.built) this.runSetup();
  }
  attributeChangedCallback(attr: string, _: string | null, raw: string | null) {
    const k = attr.replace(/-(.)/g, (_, c) => c.toUpperCase()), kind = (this.constructor as typeof Hk).props[k][0];
    let v: any = raw;
    if (kind === 'b') v = raw !== null && raw !== 'false'; else if (raw === null) v = undefined; else if (kind === 'n') v = Number(raw);
    else if (kind === 'j') { try { v = JSON.parse(raw); } catch { v = k === 'value' ? raw : undefined; } }
    this.p[k] = v; if (!this.applying) this.dflt.delete(k); if (k in COMMON && this.isConnected) this.look(); this.refresh();
  }
  /** Ask for an update; many changes in a row draw once. */
  refresh() { if (this.queued || !this.built) return; this.queued = true; queueMicrotask(() => { this.queued = false; if (this.isConnected) this.update(); }); }
  protected $<T extends Element = HTMLElement>(q: string) { return this.root.querySelector(q) as unknown as T; }
  protected emit(type: string, detail?: any, cancelable = false) { return this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true, cancelable })); }
  protected build() { this.root.innerHTML = '<slot></slot>'; }
  protected update() {}
  protected mounted() {}
  protected unmounted() {}
}

/** Every element also has these: a theme of its own, an animation and extra CSS. */
const COMMON: Props = { theme: ['j'], animation: ['s'], styles: ['s'] };
const live = new Set<Hk>();
export interface Customization {
  /** Starting values for properties the page does not set, such as `{ variant: 'soft', size: 'sm' }`. */ defaults?: Record<string, any>;
  /** Colours and sizes for every element of this kind. */ theme?: GridTheme;
  /** CSS added inside every element of this kind (reach the inside with classes, or use ::part from outside). */ css?: string;
  /** Animation for every element of this kind. */ animation?: string;
  /** Runs once for each element, including ones already on the page: add listeners or behaviour of your own. */ setup?(el: HTMLElement): void;
}
const custom = new Map<string, Customization>(), setupDone = new WeakMap<Function, WeakSet<Hk>>();
/** Change one kind of element everywhere (`'hk-button'`), or every element (`'*'`). Elements already on the page update at once. Pass `null` to undo. */
export function customize(tag: string, c: Customization | null) {
  const before = custom.get(tag);
  if (c === null) custom.delete(tag); else custom.set(tag, { ...before, ...c, defaults: { ...before?.defaults, ...c.defaults }, theme: c.theme ?? before?.theme });
  for (const el of live) if (tag === '*' || el.localName === tag) (el as any).look();
}
/** The settings given to customize() for a tag. */
export const customization = (tag: string): Customization | undefined => custom.get(tag);

/** Register an element class under a tag. Use it to make your own element from one of ours: `class MyButton extends HkButton {…}; define('my-button', MyButton)`. */
export function define(tag: string, c: any) {
  if (isServer || customElements.get(tag)) return;
  if (!Object.hasOwn(c, 'props')) c.props = { ...c.props };
  for (const k in COMMON) if (!(k in c.props)) c.props[k] = COMMON[k];
  for (const [k, [kind, def]] of Object.entries(c.props as Props)) Object.defineProperty(c.prototype, k, {
    configurable: true, enumerable: true,
    get(this: any) { return this.p[k] ?? def ?? (kind === 'b' ? false : kind === 's' || kind === 'v' ? '' : undefined); },
    set(this: any, v: any) {
      if (kind === 'b') this.toggleAttribute(kebab(k), !!v);
      else if (kind === 's' || kind === 'n') { if (v === null || v === undefined) this.removeAttribute(kebab(k)); else this.setAttribute(kebab(k), String(v)); }
      else { if (kind === 'j' && typeof v === 'string') { try { v = JSON.parse(v); } catch { if (k !== 'value') v = undefined; } } this.p[k] = v; this.dflt?.delete(k); if (k in COMMON && this.isConnected) this.look(); this.refresh(); }
    },
  });
  customElements.define(tag, c);
}

/** Build an element. `on*` keys add listeners; text is always set as text, never parsed as HTML. */
export function h(tag: string, a: Record<string, any> = {}, ...kids: (Node | string | null | false | undefined)[]): HTMLElement {
  const e = document.createElement(tag);
  for (const k in a) { const v = a[k]; if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : String(v)); }
  for (const c of kids) if (c || c === '') e.append(c);
  return e;
}

// ---- theme ---------------------------------------------------------------
const varName = (k: string) => `--hk-${kebab(k)}`;
let installed = false;
/** Defaults sit in `:where(:root)`, so any page style can override them. */
export function installTokens() {
  if (installed || isServer) return; installed = true;
  document.adoptedStyleSheets = [sheet(tokenCss()), ...document.adoptedStyleSheets];
}
export function tokenCss() {
  let out = 'color-scheme:light dark;';
  for (const [k, f] of Object.entries(THEME_SPEC) as [ThemeKey, any][]) {
    if (f.kind === 'color') out += `${varName(k)}:light-dark(${f.value},${f.dark ?? f.value});`;
    else if (f.kind === 'number') out += `${varName(k)}:${f.value}${f.unit ?? ''};`; else if (k === 'font') out += `${varName(k)}:${f.value};`;
  }
  return `:where(:root){${out}--hk-sh-1:0 1px 2px light-dark(#14241e0f,#0006),0 4px 12px -2px light-dark(#14241e14,#0007);--hk-sh-2:0 2px 4px light-dark(#14241e0f,#0005),0 8px 16px -4px light-dark(#14241e1f,#0009),0 24px 48px -12px light-dark(#14241e33,#000c)}:where(html){scrollbar-color:var(--hk-edge) transparent}:where([dir=rtl]){--hk-dir:-1}`;
}
/** Apply a theme to the page, or to one element and everything inside it. The same object themes the data grid. */
export function setTheme(theme: GridTheme, target: HTMLElement = document.documentElement) {
  installTokens();
  const c = sanitizeTheme(theme), mode = themeValue(c, 'mode'), st = target.style;
  if (target === document.documentElement || c.mode) st.colorScheme = mode === 'auto' ? 'light dark' : mode; else st.removeProperty('color-scheme');
  for (const [k, f] of Object.entries(THEME_SPEC) as [ThemeKey, any][]) {
    if (f.kind === 'color') { if (c[k] || c.dark?.[k]) st.setProperty(varName(k), `light-dark(${c[k] ?? f.value},${c.dark?.[k] ?? f.dark ?? f.value})`); else st.removeProperty(varName(k)); }
    else if (f.kind === 'number' || k === 'font') { const v = k === 'duration' && c.animate === false ? 0 : c[k]; if (v === undefined) st.removeProperty(varName(k)); else st.setProperty(varName(k), `${v}${f.unit ?? ''}`); }
  }
  const sh = themeValue(c, 'shadow'), w = themeValue(c, 'scrollbar');
  for (const n of [1, 2]) if (sh === 'soft') st.removeProperty(`--hk-sh-${n}`); else st.setProperty(`--hk-sh-${n}`, sh === 'none' ? '0 0 #0000' : n === 1 ? '0 2px 4px #0003,0 8px 20px -4px #0004' : '0 4px 8px #0003,0 28px 64px -12px #0008');
  if (w === 'thin') st.removeProperty('--hk-scroll'); else st.setProperty('--hk-scroll', w === 'hidden' ? 'none' : 'auto');
  let el = document.getElementById('hk-custom-css');
  if (c.customCss && target === document.documentElement) { if (!el) document.head.append(el = h('style', { id: 'hk-custom-css' })); el.textContent = cleanCss(c.customCss); } else if (target === document.documentElement) el?.remove();
}

// ---- icons ---------------------------------------------------------------
/** Drawn for this package on a 16px grid with 1.5px round strokes. */
const ICONS: Record<string, string> = {
  check: 'm3.5 8.5 3 3 6-7', close: 'm4 4 8 8m0-8-8 8', down: 'm4.5 6.5 3.5 3.5 3.5-3.5', up: 'M4.5 9.5 8 6l3.5 3.5', right: 'M6.5 4.5 10 8l-3.5 3.5', left: 'M9.5 4.5 6 8l3.5 3.5',
  plus: 'M8 3.5v9M3.5 8h9', minus: 'M3.5 8h9', search: 'M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10.4 10.4l3.1 3.1', calendar: 'M2.5 4h11v9.5h-11zM2.5 7h11M5.5 2.5v3M10.5 2.5v3',
  info: 'M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM8 7.5v3.2M8 5.2v.1', good: 'M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM5.4 8.2l1.8 1.8 3.4-3.8', warn: 'M8 2.5 14 13H2zM8 6.5v3M8 11.2v.1', bad: 'M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM6 6l4 4m0-4-4 4',
  eye: 'M1.5 8S4 3.8 8 3.8 14.5 8 14.5 8 12 12.2 8 12.2 1.5 8 1.5 8zM8 9.8a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z', upload: 'M8 10.5v-7M5 6l3-3 3 3M3 12.8h10', file: 'M4 2.5h5l3 3v8H4zM9 2.5v3h3', copy: 'M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3',
  menu: 'M3 4.5h10M3 8h10M3 11.5h10', more: 'M3.5 8v.1M8 8v.1M12.5 8v.1', home: 'm2.5 7.5 5.5-5 5.5 5M4 6.5v7h8v-7', user: 'M8 8a2.8 2.8 0 1 0 0-5.6A2.8 2.8 0 0 0 8 8zM2.8 13.8c.5-2.6 2.6-4 5.2-4s4.7 1.4 5.2 4', settings: 'M2.5 4.5h6M11.5 4.5h2M2.5 11.5h2M7.5 11.5h6M10 6a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM6 13a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  trash: 'M3 4.5h10M6.2 4.5v-2h3.6v2M4.3 4.5l.6 9h6.2l.6-9', edit: 'M3 13l.6-3L10.5 3l2.5 2.5L6 12.4z', star: 'M8 2.2 9.8 6l4.1.5-3 2.9.8 4.1L8 11.5l-3.7 2 .8-4.1-3-2.9L6.200 6z', bell: 'M4 11V7.2a4 4 0 0 1 8 0V11l1.2 1.2H2.800zM6.800 14h2.400', mail: 'M2.500 4h11v8.500h-11zM2.800 4.500 8 8.700l5.200-4.200', link: 'M6.800 9.200 9.200 6.800M7 4.800l1.300-1.300a2.900 2.900 0 0 1 4.200 4.200L11.200 9M9 11.200l-1.300 1.300a2.900 2.900 0 0 1-4.200-4.200L4.800 7', clock: 'M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM8 4.8V8l2.2 1.6', 'zoom-in': 'M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10.4 10.4l3.1 3.1M5 7h4M7 5v4', 'zoom-out': 'M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10.4 10.4l3.1 3.1M5 7h4', rotate: 'M3 8a5 5 0 1 0 1.5-3.6M3 2.5V5h2.5', 'rotate-right': 'M13 8a5 5 0 1 1-1.5-3.6M13 2.5V5h-2.5', top: 'M3 2.5h10M8 13.5V6M5 9l3-3 3 3', image: 'M2.5 3h11v10h-11zM2.5 11 6 7.5l3 3 2-2 2.5 2.5M10.3 6.2v.1', sun: 'M8 10.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6zM8 1.5v1.3M8 13.2v1.3M1.5 8h1.3M13.2 8h1.3M3.4 3.4l.9.9M11.7 11.7l.9.9M3.4 12.6l.9-.9M11.7 4.3l.9-.9', moon: 'M13.5 9.5A5.5 5.5 0 1 1 6.5 2.5a4.5 4.5 0 0 0 7 7z', code: 'M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5', external: 'M9.5 2.5h4v4M13.5 2.5l-6 6M11.5 9.5v4h-9v-9h4', grid: 'M2.5 2.5H7V7H2.5zM9 2.5h4.5V7H9zM2.5 9H7v4.5H2.5zM9 9h4.5v4.5H9z', book: 'M2.5 3h4A1.5 1.5 0 0 1 8 4.5v9A1.5 1.5 0 0 0 6.5 12h-4zM13.5 3h-4A1.5 1.5 0 0 0 8 4.5v9A1.5 1.5 0 0 1 9.5 12h4z', palette: 'M8 2a6 6 0 0 0 0 12c.9 0 1.3-.6 1.3-1.2 0-.9-.8-1.1-.8-2s.6-1.3 1.5-1.3H12a2 2 0 0 0 2-2A6 6 0 0 0 8 2zM5 7.5v.1M6.8 5v.1M9.7 5v.1', play: 'M5 3.5v9l7.5-4.5z', pause: 'M5.5 3.5v9M10.5 3.5v9', lock: 'M4 7.5h8v6H4zM5.5 7.5V5.2a2.5 2.5 0 0 1 5 0v2.3', filter: 'M2.5 3.5h11L9.3 8.5v4.3l-2.6 1.2V8.5z', globe: 'M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM2 8h12M8 2c1.7 1.7 2.5 3.7 2.5 6S9.7 12.3 8 14C6.3 12.3 5.5 10.3 5.5 8S6.3 3.7 8 2z', chart: 'M2.5 13.5h11M4.5 11V8M8 11V4.5M11.5 11V6.5', cart: 'M1.5 2.5h2L5 10h7.5l1.2-5.5H4.2M6 13v.1M11.5 13v.1', layers: 'm8 2 6 3.2-6 3.2-6-3.2zM2 8.2l6 3.2 6-3.2M2 11.2l6 3.2 6-3.2', heart: 'M8 13.5S2 10 2 5.8A2.9 2.9 0 0 1 8 4.4a2.9 2.9 0 0 1 6 1.4C14 10 8 13.5 8 13.5z', download: 'M8 2.500v7M5 7l3 3 3-3M3 12.800h10', folder: 'M2 4h4.500L8 5.500h6v7.500H2z',
};
/** An icon drawn on any grid: SVG markup inside the <svg>, and its box size. */
export interface IconDef { body: string; width?: number; height?: number }
type Packed = string | [string, number, number];
/** Add or replace icons. A string is path data for a 16 by 16 box drawn with a 1.5 stroke (like the built-in icons); an object is any SVG markup (`body`) on a `width` by `height` grid, so icons from a design tool or the Icon Studio work as they are. Use `currentColor` in the markup to follow the `color` of the icon. */
export function registerIcons(icons: Record<string, string | IconDef>) { for (const [k, v] of Object.entries(icons)) { if (typeof v === 'string') ICONS[k] = v; else CUSTOM[k] = v; } repaint(); }
/** Names of every built-in and registered icon (not the icon packs, which load on demand), sorted. Names starting with _ are left out. */
export function iconNames(): string[] { return [...new Set([...Object.keys(ICONS), ...Object.keys(CUSTOM)])].filter(n => n[0] !== '_').sort(); }
const CUSTOM: Record<string, IconDef> = {};
/** Loaded icon packs: prefix -> grid size and the icons fetched so far. */
const PACKS = new Map<string, { width: number; height: number; icons: Record<string, Packed> }>();
const loading = new Map<string, Promise<void>>(), waiting = new Set<WeakRef<SVGSVGElement>>(), missed = new Set<string>();
/** Version of the `harboricon` package (the icon pack files) this release loads by default. */
export const ICON_VERSION = '0.1.0';
let iconBase = `https://cdn.jsdelivr.net/npm/harboricon@${ICON_VERSION}/icons/`;
/** Where the icon pack files are served from: the `icons` folder of the `harboricon` npm package. By default its jsDelivr copy; copy `node_modules/harboricon/icons` to your site and call `setIconBase('/icons/')` to keep every request on your own site. */
export function setIconBase(url: string) { iconBase = url.endsWith('/') ? url : url + '/'; }
/** Add a whole icon pack at once, for example one imported from `harboricon/icons/tabler.json`. Nothing is fetched for that prefix afterwards. */
export function registerIconSet(prefix: string, set: { width?: number; height?: number; icons: Record<string, Packed> }) {
  const p = PACKS.get(prefix); if (p) Object.assign(p.icons, set.icons); else PACKS.set(prefix, { width: set.width ?? 24, height: set.height ?? 24, icons: { ...set.icons } });
  loading.set(prefix + '/*', Promise.resolve()); repaint();
}
/** What each icon pack is, its size and licence. Fetched from the icon address. */
export interface IconSetInfo { prefix: string; name: string; about: string; count: number; width: number; height: number; license: string; licenseUrl: string; author: string; url: string }
let setsInfo: Promise<IconSetInfo[]> | undefined;
export function iconSets(): Promise<IconSetInfo[]> { return setsInfo ??= fetch(iconBase + 'index.json').then(r => r.json()).then(j => j.sets as IconSetInfo[]).catch(e => { setsInfo = undefined; throw e; }); }
const namesOf = new Map<string, Promise<string[]>>();
/** Every icon name in one pack, without the prefix. */
export function iconPackNames(prefix: string): Promise<string[]> { if (!namesOf.has(prefix)) namesOf.set(prefix, fetch(`${iconBase}${prefix}/names.json`).then(r => { if (!r.ok) throw new Error(`No icon pack ${prefix}`); return r.json(); }).catch(e => { namesOf.delete(prefix); throw e; })); return namesOf.get(prefix)!; }
const split = (name: string): [string, string] | null => { const i = name.indexOf(':'); return i > 0 ? [name.slice(0, i), name.slice(i + 1)] : null; };
/** The drawing for any icon name, if it is ready: built-in, registered, or from a loaded pack. */
export function iconDef(name: string): IconDef | undefined {
  if (CUSTOM[name]) return CUSTOM[name];
  if (ICONS[name] !== undefined) return { body: `<path d="${ICONS[name]}" fill="none" stroke="currentColor" stroke-width="${name === 'more' ? 2.2 : 1.5}" stroke-linecap="round" stroke-linejoin="round"/>`, width: 16, height: 16 };
  const sp = split(name), pack = sp && PACKS.get(sp[0]); if (!pack) return;
  let v = pack.icons[sp![1]]; for (let n = 0; typeof v === 'string' && v[0] === '=' && n < 4; n++) v = pack.icons[v.slice(1)];
  if (v === undefined) return; return typeof v === 'string' ? { body: v, width: pack.width, height: pack.height } : { body: v[0], width: v[1], height: v[2] };
}
/** Fetch the part of a pack that holds this icon. Resolves true when the icon can be drawn. */
export function loadIcon(name: string): Promise<boolean> {
  if (iconDef(name)) return Promise.resolve(true);
  const sp = split(name); if (!sp || !/^[a-z0-9-]+$/.test(sp[0])) return Promise.resolve(false);
  if (loading.has(sp[0] + '/*')) return loading.get(sp[0] + '/*')!.then(() => !!iconDef(name));
  const c = /^[a-z]/.test(sp[1]) ? sp[1][0] : '0', k = `${sp[0]}/${c}`;
  if (!loading.has(k)) loading.set(k, fetch(`${iconBase}${k}.json`).then(r => (r.ok ? r.json() : null)).then(j => { if (j) registerIconSet(sp[0], j), loading.delete(sp[0] + '/*'); }).catch(() => { loading.delete(k); }));
  return loading.get(k)!.then(() => { const ok = !!iconDef(name); if (!ok && !missed.has(name)) { missed.add(name); console.warn(`HarborKit: no icon named "${name}"`); } return ok; });
}
/** Remove scripts, event handlers and script links from icon markup. */
export const cleanSvg = (body: string) => body.replace(/<(script|foreignObject|iframe|style)[\s\S]*?(<\/\1\s*>|$)/gi, '').replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '').replace(/((?:xlink:)?href\s*=\s*["']?)\s*(javascript|data):/gi, '$1#');
function paint(s: SVGSVGElement, name: string): boolean {
  const d = iconDef(name); s.dataset.icon = name;
  if (!d) { s.innerHTML = ''; return false; }
  s.setAttribute('viewBox', `0 0 ${d.width ?? 24} ${d.height ?? 24}`); s.innerHTML = cleanSvg(d.body); return true;
}
function repaint() { for (const r of waiting) { const s = r.deref(); if (!s) { waiting.delete(r); continue; } if (paint(s, s.dataset.icon!)) waiting.delete(r); } }
/** An <svg> for any icon name: built-in (`check`), registered, or from a pack (`tabler:home`, fetched on first use). It takes the text colour. */
export function icon(name: string, size = 16): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg');
  for (const [k, v] of Object.entries({ width: size, height: size, viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false' })) s.setAttribute(k, String(v));
  if (!paint(s, name ?? '') && name && split(name)) { const r = new WeakRef(s); waiting.add(r); loadIcon(name).then(() => repaint()); }
  return s;
}
/** Standalone SVG markup for an icon, ready to save as a file. Options: size, color, stroke width, background. */
export function iconSvg(name: string, o: { size?: number; color?: string; stroke?: number; background?: string; radius?: number; padding?: number } = {}): string {
  const d = iconDef(name); if (!d) return ''; const w = d.width ?? 24, hh = d.height ?? 24, size = o.size ?? 24, pad = o.padding ?? 0, c = o.color ?? 'currentColor';
  let body = cleanSvg(d.body).replace(/currentColor/g, c); if (o.stroke) body = body.replace(/stroke-width="[^"]*"/g, `stroke-width="${o.stroke}"`);
  const vb = `${-pad} ${-pad} ${w + pad * 2} ${hh + pad * 2}`, bg = o.background ? `<rect x="${-pad}" y="${-pad}" width="${w + pad * 2}" height="${hh + pad * 2}" rx="${(o.radius ?? 0) * (w + pad * 2) / 100}" fill="${o.background}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${vb}" color="${c}">${bg}${body}</svg>`;
}

// ---- scroll cue ----------------------------------------------------------
/** Background layers for any scrolling list: a soft shadow shows at the top/bottom edge while there is more to scroll
 *  that way, and disappears at the end. Windows hides overlay scrollbars until hover, so without it a list that is cut
 *  between rows looks complete and its last items seem missing. Append `${CUE}` (then the base colour) to a background. */
export const CUE = 'linear-gradient(var(--hk-surface) 33%,transparent) top/100% 20px no-repeat local,linear-gradient(transparent,var(--hk-surface) 67%) bottom/100% 20px no-repeat local,'
  + 'radial-gradient(farthest-side at 50% 0,color-mix(in srgb,var(--hk-text) 18%,transparent),transparent) top/100% 10px no-repeat scroll,'
  + 'radial-gradient(farthest-side at 50% 100%,color-mix(in srgb,var(--hk-text) 18%,transparent),transparent) bottom/100% 10px no-repeat scroll';
/** Height for a scrolling list of rows: whole rows plus half of one, so a cut row always shows there is more below. */
export const listHeight = (row: number, rows = 7) => `${row * rows + Math.round(row / 2)}px`;

// ---- floating panels -----------------------------------------------------
export const POP = `.pop{position:fixed;inset:auto;margin:0;padding:6px;overflow:auto;scrollbar-width:var(--hk-scroll,thin);color:var(--hk-text);background:${CUE},var(--hk-surface);border:1px solid var(--hk-line);border-radius:var(--hk-radius);box-shadow:var(--hk-sh-2);font-weight:400;text-align:start}
.pop:not(:popover-open){display:none!important}.pop:popover-open{animation:pop var(--hk-duration) ease-out}@keyframes pop{from{opacity:0;transform:translateY(-5px)}}`;
export type Side = 'bottom' | 'top' | 'left' | 'right';

/** Animations any element can use with `animation="…"`, customize() or `play()`. The last three draw attention rather than show something. */
export const ANIMATIONS: Record<string, Keyframe[]> = {
  fade: [{ opacity: 0 }, { opacity: 1 }],
  'slide-up': [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
  'slide-down': [{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }],
  'slide-start': [{ opacity: 0, transform: 'translateX(calc(-18px * var(--hk-dir, 1)))' }, { opacity: 1, transform: 'none' }],
  'slide-end': [{ opacity: 0, transform: 'translateX(calc(18px * var(--hk-dir, 1)))' }, { opacity: 1, transform: 'none' }],
  zoom: [{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }],
  pop: [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.04)', offset: 0.7 }, { transform: 'none' }],
  flip: [{ opacity: 0, transform: 'perspective(600px) rotateX(-70deg)' }, { opacity: 1, transform: 'none' }],
  bounce: [{ transform: 'none' }, { transform: 'translateY(-10px)', offset: 0.3 }, { transform: 'none', offset: 0.55 }, { transform: 'translateY(-4px)', offset: 0.75 }, { transform: 'none' }],
  shake: [{ transform: 'none' }, { transform: 'translateX(-6px)', offset: 0.2 }, { transform: 'translateX(6px)', offset: 0.4 }, { transform: 'translateX(-4px)', offset: 0.6 }, { transform: 'translateX(4px)', offset: 0.8 }, { transform: 'none' }],
  pulse: [{ transform: 'none' }, { transform: 'scale(1.06)', offset: 0.5 }, { transform: 'none' }],
};
const LONG: Record<string, number> = { bounce: 2.6, shake: 2.4, pulse: 2, pop: 1.8, flip: 1.8 };
export interface AnimateOptions { /** Play even when the device asks for less motion or the theme turned animation off. Use it only when the person asked for the animation, such as a Play button. */ force?: boolean; /** Milliseconds; by default it follows the theme's `duration`. */ duration?: number; easing?: string; /** Times to play; `Infinity` loops. */ iterations?: number; delay?: number }
/** True when the device asks for less motion (on Windows: Settings > Accessibility > Visual effects > Animation effects off). */
export const reducedMotion = () => !isServer && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Play a named animation on any element. Skipped when the person asked for less motion or the theme turned animation off, unless `force` is set. */
export function animate(el: Element, name?: string, o: AnimateOptions = {}): Animation | undefined {
  const frames = name ? ANIMATIONS[name] : undefined;
  if (!frames || isServer || !el.animate || (!o.force && reducedMotion())) return;
  const raw = getComputedStyle(el).getPropertyValue('--hk-duration').trim(), d = raw.endsWith('ms') ? parseFloat(raw) : raw.endsWith('s') ? parseFloat(raw) * 1000 : 160;
  if (!d && !o.force) return;
  for (const a of el.getAnimations?.() ?? []) if ((a as any).id === 'hk-play') a.cancel();
  const a = el.animate(frames, { duration: o.duration ?? Math.max(180, (d || 160) * 1.5) * (LONG[name!] ?? 1.3), easing: o.easing ?? 'cubic-bezier(.2,.8,.2,1)', iterations: o.iterations ?? 1, delay: o.delay ?? 0 });
  a.id = 'hk-play'; return a;
}
/** Show `pop` in the browser's top layer beside `anchor`, kept inside the window, until the returned function runs. */
export function float(anchor: Element, pop: HTMLElement, o: { side?: Side; align?: 'start' | 'center' | 'end'; gap?: number; match?: boolean; animation?: string; onAway?(): void } = {}): () => void {
  const { side = 'bottom', align = 'start', gap = 6 } = o;
  pop.popover = 'manual'; const opening = !pop.matches(':popover-open'); if (opening) pop.showPopover();
  const owner = (pop.getRootNode() as ShadowRoot).host as Hk | undefined, motion = o.animation ?? owner?.motion;
  if (opening && motion && motion !== 'none') { pop.style.animation = 'none'; requestAnimationFrame(() => animate(pop, motion)); }
  const place = () => {
    const a = anchor.getBoundingClientRect(), W = document.documentElement.clientWidth, H = innerHeight;
    if (o.match) pop.style.minWidth = `${a.width}px`;
    pop.style.maxHeight = `${Math.max(120, side === 'top' || side === 'bottom' ? Math.max(H - a.bottom, a.top) - gap - 8 : H - 16)}px`; pop.style.maxWidth = `${W - 16}px`;
    const w = pop.offsetWidth, t = pop.offsetHeight, rtl = getComputedStyle(anchor).direction === 'rtl';
    let s = side;
    if (s === 'bottom' && a.bottom + gap + t > H - 8 && a.top > H - a.bottom) s = 'top'; else if (s === 'top' && a.top - gap - t < 8 && H - a.bottom > a.top) s = 'bottom';
    else if (s === 'right' && a.right + gap + w > W - 8) s = 'left'; else if (s === 'left' && a.left - gap - w < 8) s = 'right';
    const flat = s === 'top' || s === 'bottom', along = (lo: number, hi: number, len: number) => (align === 'center' ? (lo + hi - len) / 2 : (align === 'end') !== (flat && rtl) ? hi - len : lo);
    const x = flat ? along(a.left, a.right, w) : s === 'right' ? a.right + gap : a.left - gap - w, y = flat ? (s === 'bottom' ? a.bottom + gap : a.top - gap - t) : along(a.top, a.bottom, t);
    pop.style.left = `${Math.max(8, Math.min(x, W - w - 8))}px`; pop.style.top = `${Math.max(8, Math.min(y, H - t - 8))}px`;
  };
  place();
  const away = (e: Event) => { const p = e.composedPath(); if (!p.includes(pop) && !p.includes(anchor)) o.onAway?.(); }, ro = new ResizeObserver(place);
  ro.observe(pop); ro.observe(anchor); addEventListener('scroll', place, { capture: true, passive: true }); addEventListener('resize', place);
  if (o.onAway) document.addEventListener('pointerdown', away, true);
  return () => { ro.disconnect(); removeEventListener('scroll', place, true); removeEventListener('resize', place); document.removeEventListener('pointerdown', away, true); if (pop.isConnected && pop.matches(':popover-open')) pop.hidePopover(); };
}

/** Draws only the rows in view, so a list of 100,000 costs the same as a list of 10. Rows share one height.
 *  Browsers limit how tall an element can be, so a very long list (over 8 million pixels) gets a shorter scroll area that is mapped to the real one. */
export class VirtualRows {
  private first = -1; private last = -1; private body = h('div', { style: 'position:relative', role: 'presentation' }); private real = 0; private seen = 0;
  count = 0;
  constructor(private box: HTMLElement, public rowH: number, private draw: (i: number) => HTMLElement) {
    box.append(this.body); box.addEventListener('scroll', () => this.paint(), { passive: true }); new ResizeObserver(() => this.paint()).observe(box);
  }
  private get full() { return this.count * this.rowH; }
  private get tall() { return this.full > VirtualRows.MAX; }
  static MAX = 8e6;
  set(count: number) { this.count = count; this.body.style.height = `${Math.min(this.full, VirtualRows.MAX)}px`; this.first = -1; if (this.tall) { this.real = Math.min(this.real, this.full - this.box.clientHeight); this.seen = this.box.scrollTop; } this.paint(); }
  /** Pixels scrolled in the full-height list. */
  private offset() {
    const top = this.box.scrollTop; if (!this.tall) return this.real = this.seen = top;
    const view = this.box.clientHeight, end = VirtualRows.MAX - view, far = this.full - view, by = top - this.seen; this.seen = top;
    // Small moves (wheel, arrow keys) scroll by that many pixels; a dragged scrollbar jumps in proportion.
    if (by) this.real = top <= 0 ? 0 : top >= end - 1 ? far : Math.abs(by) <= view * 1.5 ? this.real + by : (top / end) * far;
    return this.real = Math.max(0, Math.min(far, this.real));
  }
  paint() {
    const y = this.offset(), a = Math.max(0, Math.floor(y / this.rowH) - 3), b = Math.min(this.count - 1, Math.ceil((y + this.box.clientHeight) / this.rowH) + 3), shift = this.tall ? this.box.scrollTop - y : 0;
    if (a === this.first && b === this.last && !this.tall) return;
    this.first = a; this.last = b; const rows: HTMLElement[] = [];
    for (let i = a; i <= b; i++) { const r = this.draw(i); r.style.cssText += `;position:absolute;inset-inline:0;top:${i * this.rowH + shift}px;height:${this.rowH}px`; rows.push(r); }
    this.body.replaceChildren(...rows);
  }
  private to(y: number) { if (this.tall) { const view = this.box.clientHeight, far = this.full - view; this.real = Math.max(0, Math.min(far, y)); this.box.scrollTop = (this.real / far) * (VirtualRows.MAX - view); this.seen = this.box.scrollTop; } else this.box.scrollTop = y; }
  show(i: number) { const y = i * this.rowH, b = this.box, at = this.offset(); if (y < at) this.to(y); else if (y + this.rowH > at + b.clientHeight) this.to(y + this.rowH - b.clientHeight); this.paint(); }
}

// ---- form fields ---------------------------------------------------------
export const FIELD = `:host{display:block;min-width:0}.label{display:block;margin-bottom:6px;font-weight:600}.label:empty{display:none}:host([required]) .label::after{content:" *";color:var(--hk-danger)}
.msg{margin-top:6px;font-size:.93em;color:var(--hk-muted)}.msg:empty{display:none}.msg.err{color:var(--hk-danger);animation:errin calc(var(--hk-duration) * 1.8) cubic-bezier(.2,.8,.2,1)}@keyframes errin{from{opacity:0;transform:translateY(-4px)}}
.box{display:flex;align-items:center;gap:8px;min-height:var(--h);padding:0 11px;background:var(--hk-surface);border:1px solid var(--hk-edge);border-radius:var(--hk-control-radius);transition:border-color var(--hk-duration),box-shadow var(--hk-duration);color:var(--hk-muted)}
.box:hover{border-color:var(--hk-text)}.box:focus-within{border-color:var(--hk-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--hk-accent) 22%,transparent)}.bad .box{border-color:var(--hk-danger)}.bad .box:focus-within{box-shadow:0 0 0 3px color-mix(in srgb,var(--hk-danger) 22%,transparent)}
.box input,.box textarea{flex:1;min-width:0;width:100%;border:0;padding:0;background:none;outline:0;color:var(--hk-text)}::placeholder{color:var(--hk-muted);opacity:1}
.mini{display:grid;place-items:center;flex:none;width:24px;height:24px;margin-inline-end:-5px;border-radius:calc(var(--hk-control-radius) - 2px);color:var(--hk-muted)}.mini:hover{color:var(--hk-text);background:color-mix(in srgb,var(--hk-text) 8%,transparent)}
:host([disabled]){opacity:.55}:host([disabled]) *{cursor:not-allowed}`;
export const FIELD_PROPS: Props = { label: ['s'], hint: ['s'], error: ['s'], name: ['s'], placeholder: ['s'], size: ['s', 'md'], disabled: ['b'], required: ['b'], value: ['v', ''] };

/** Shared label, help text, validation and native <form> support. */
export abstract class Field extends Hk {
  static formAssociated = true;
  static delegates = true;
  declare label: string; declare hint: string; declare error: string; declare name: string; declare placeholder: string; declare size: 'sm' | 'md' | 'lg'; declare disabled: boolean; declare required: boolean; declare value: any;
  protected internals!: ElementInternals; private touched = false; private initial: any;
  constructor() {
    super(); this.internals = this.attachInternals();
    this.addEventListener('invalid', () => { this.touched = true; this.refresh(); });
    this.addEventListener('focusout', () => { if (!this.matches(':focus-within')) { this.touched = true; this.refresh(); } });
  }
  protected mounted() { if (this.initial === undefined) this.initial = this.value; }
  protected frame(control: string, forId = 'c') { this.root.innerHTML = `<div class="wrap"><label class="label" id="l"${forId ? ` for="${forId}"` : ''}></label>${control}<div class="msg" id="m"></div></div>`; }
  protected empty() { const v = this.value; return Array.isArray(v) ? !v.length : v === '' || v === null || v === undefined || v === false; }
  /** A message when the value is wrong, for checks beyond `required`. */
  protected check(): string { return ''; }
  protected formValue(): FormData | string | null { const v = this.value; if (Array.isArray(v)) { const f = new FormData(); for (const x of v) f.append(this.name, String(x)); return f; } return this.empty() ? null : String(v); }
  protected abstract control(): HTMLElement;
  protected sync() {
    const c = this.control(), problem = this.error || (this.required && this.empty() ? t('This field is required') : this.check()), shown = this.error || (this.touched ? problem : '');
    this.internals.setFormValue(this.formValue());
    if (problem) this.internals.setValidity(this.required && this.empty() ? { valueMissing: true } : { customError: true }, problem, c); else this.internals.setValidity({});
    const m = this.$('#m'), l = this.$('#l'); if (l) l.textContent = this.label;
    m.textContent = shown || this.hint; m.className = `msg${shown ? ' err' : ''}`; this.$('.wrap').classList.toggle('bad', !!shown);
    c.setAttribute('aria-describedby', 'm'); c.setAttribute('aria-invalid', String(!!shown)); if (this.required) c.setAttribute('aria-required', 'true');
    if (!this.label) c.setAttribute('aria-label', this.getAttribute('aria-label') || this.placeholder || this.name || ''); else c.removeAttribute('aria-label');
    if ('disabled' in c) (c as HTMLInputElement).disabled = this.disabled;
  }
  /** Store a value the user chose and tell the host page. */
  protected commit(value: any, type: 'input' | 'change' | 'both' = 'both') { this.p.value = value; if (type !== 'input') this.touched = true; this.sync(); if (type !== 'change') this.emit('input', value); if (type !== 'input') this.emit('change', value); this.refresh(); }
  get validationMessage() { return this.internals.validationMessage; }
  get validity() { return this.internals.validity; }
  /** Show the error now, as if the user had left the field. Returns true when the value is valid. */
  showValidity() { this.touched = true; this.refresh(); return this.internals.checkValidity(); }
  formResetCallback() { this.touched = false; this.value = this.initial; }
  formDisabledCallback(d: boolean) { this.disabled = d; }
  checkValidity() { return this.internals.checkValidity(); }
  reportValidity() { this.touched = true; this.refresh(); return this.internals.reportValidity(); }
}
export const stop = (e: Event) => e.stopPropagation();
export { THEME_PRESETS, THEME_SPEC } from '../react/theme';
export type { GridTheme as Theme } from '../react/theme';
