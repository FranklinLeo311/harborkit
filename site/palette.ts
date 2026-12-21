// Colour palettes for the docs site: the header switcher and the cards on the Theming page.
// The site theme lives in localStorage 'hk-site-theme' (also edited by the Theming page); a change fires 'site-theme' on document.
import { THEME_PRESETS, THEME_SPEC, float } from '../src/ui/base';
import { themeFromAccent, type Theme } from '../src/ui';
import { themeVars } from '../src/react/theme';
import { h } from './util';

const KEY = 'hk-site-theme', ACCENT = 'hk-site-accent';
/** Presets that only set colours (light and dark), so they combine with any mode. */
export const isPalette = (t: Theme) => Object.keys(t).every(k => k === 'dark' || (THEME_SPEC as any)[k]?.kind === 'color');
export const PALETTES = Object.keys(THEME_PRESETS).filter(n => isPalette(THEME_PRESETS[n]));
export const NOTES: Record<string, string> = { Pine: 'The default Harbor green', Ocean: 'Clear blue', Indigo: 'Deep blue-violet', Violet: 'Soft purple', Rose: 'Warm red-pink', Amber: 'Golden brown', Teal: 'Blue-green', Slate: 'Graphite, almost neutral', Contrast: 'High contrast, black and white' };

export const stored = (): Theme => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; } };
const canon = (v: any): string => (v && typeof v === 'object' ? `{${Object.keys(v).sort().map(k => `${k}:${canon(v[k])}`).join(',')}}` : JSON.stringify(v));
const colours = (t: Theme) => { const { mode: _m, ...rest } = t as any; return canon(rest); };
export const ownAccent = () => localStorage.getItem(ACCENT) ?? '';
/** Name of the palette in use, 'custom' for one made from the reader's own colour, or '' when the theme was edited by hand. */
export function current(): string {
  const now = colours(stored());
  return PALETTES.find(n => colours(THEME_PRESETS[n]) === now) ?? (ownAccent() && colours(themeFromAccent(ownAccent())) === now ? 'custom' : '');
}
/** Save a theme for the site and tell the page (main.ts applies it). */
export function save(t: Theme) { localStorage.setItem(KEY, JSON.stringify(t)); document.dispatchEvent(new CustomEvent('site-theme', { detail: t })); }
/** Switch to a palette, or to a theme made from one colour, keeping the light/dark/auto choice. */
export function choose(name: string, accent?: string) {
  const mode = stored().mode, t = name === 'custom' && accent ? themeFromAccent(accent) : THEME_PRESETS[name] ?? {};
  if (name === 'custom' && accent) localStorage.setItem(ACCENT, accent);
  save(mode ? { ...t, mode } : { ...t });
}
/** CSS variables for a small preview of a palette, light or dark. */
export const previewVars = (t: Theme, dark: boolean) => { const v = themeVars(t, dark); return ['surface', 'header', 'text', 'muted', 'accent', 'on-accent', 'line'].map(k => `--p-${k}:${v[`--hk-${k}`]}`).join(';'); };
const accents = (t: Theme) => [themeVars(t, false)['--hk-accent'], themeVars(t, true)['--hk-accent']];
const dot = (t: Theme) => h('span', { class: 'pdot', 'aria-hidden': 'true', style: `--l:${accents(t)[0]};--d:${accents(t)[1]}` });
const mark = (root: ParentNode) => { const c = current(); root.querySelectorAll<HTMLElement>('[data-p]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === c))); };

const MODES = JSON.stringify([{ value: 'light', label: 'Light', icon: 'sun' }, { value: 'dark', label: 'Dark', icon: 'moon' }, { value: 'auto', label: 'Auto' }]);
/** The header button: a swatch that opens the palettes, light/dark/auto and the reader's own colour. */
export function paletteSwitcher(btn: HTMLElement) {
  const own = h('hk-color', { id: 'pal-own', label: 'Your own colour', size: 'sm', recent: true, value: ownAccent() || '#7a3cff', hint: 'A full light and dark theme from one colour' }) as any;
  const mode = h('hk-segmented', { id: 'pal-mode', label: 'Mode', size: 'sm', options: MODES }) as any;
  const grid = h('div', { class: 'pgrid', role: 'group', 'aria-label': 'Palettes' }, ...PALETTES.map(n => h('button', { type: 'button', class: 'pchip', 'data-p': n, title: NOTES[n] ?? n }, dot(THEME_PRESETS[n]), h('span', {}, n))));
  const pop = h('div', { id: 'site-pal', class: 'palp', role: 'dialog', 'aria-label': 'Site colours' }, h('p', { class: 'palp-h' }, 'Colours'), grid, mode, own, h('a', { class: 'palp-more', href: '#/docs/theming' }, 'All theme settings'));
  document.body.append(pop);
  let close: (() => void) | undefined;
  const draw = () => { mark(pop); mode.value = stored().mode ?? 'auto'; };
  const hide = (back = true) => { if (!close) return; close(); close = undefined; btn.setAttribute('aria-expanded', 'false'); if (back) btn.focus(); };
  const show = () => { draw(); close = float(btn, pop, { side: 'bottom', align: 'end', gap: 8, onAway: () => hide(false) }); btn.setAttribute('aria-expanded', 'true'); requestAnimationFrame(() => (pop.querySelector<HTMLElement>('[aria-pressed=true]') ?? pop.querySelector<HTMLElement>('.pchip'))?.focus()); };
  btn.addEventListener('click', () => (close ? hide() : show()));
  grid.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-p]'); if (b) choose(b.dataset.p!); });
  mode.addEventListener('change', (e: CustomEvent) => { e.stopPropagation(); save({ ...stored(), mode: e.detail }); });
  own.addEventListener('change', (e: CustomEvent) => { e.stopPropagation(); if (own.validity.valid && e.detail) choose('custom', e.detail); });
  pop.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); hide(); } });
  pop.querySelector('.palp-more')!.addEventListener('click', () => hide(false));
  document.addEventListener('site-theme', () => { if (close) draw(); });
}

/** Palette cards with light and dark previews, for the Theming page. */
export function paletteCards(): HTMLElement {
  const card = (n: string) => {
    const t = THEME_PRESETS[n], half = (dark: boolean) => h('span', { class: `ppv-half${dark ? ' dk' : ''}`, style: previewVars(t, dark) }, h('i', { class: 'ppv-top' }), h('i', { class: 'ppv-t' }), h('i', { class: 'ppv-m' }), h('i', { class: 'ppv-m short' }), h('i', { class: 'ppv-btn' }));
    return h('button', { type: 'button', class: 'pcard', 'data-p': n }, h('span', { class: 'ppv', 'aria-hidden': 'true' }, half(false), half(true)), h('span', { class: 'pcard-n' }, dot(t), h('b', {}, n)), h('small', {}, NOTES[n] ?? ''));
  };
  const box = h('div', { class: 'pcards', role: 'group', 'aria-label': 'Palettes' }, ...PALETTES.map(card));
  box.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-p]'); if (b) choose(b.dataset.p!); });
  const own = h('hk-color', { label: 'Or start from your brand colour', recent: true, value: ownAccent() || '#7a3cff', hint: 'themeFromAccent() makes a balanced light and dark theme from it, with readable text.' }) as any;
  own.addEventListener('change', (e: CustomEvent) => { e.stopPropagation(); if (own.validity.valid && e.detail) choose('custom', e.detail); });
  const wrap = h('div', { class: 'pal-wrap' }, box, h('div', { class: 'pown' }, own));
  const sync = () => { if (!wrap.isConnected) { document.removeEventListener('site-theme', sync); return; } mark(box); };
  document.addEventListener('site-theme', sync); queueMicrotask(() => mark(box));
  return wrap;
}
