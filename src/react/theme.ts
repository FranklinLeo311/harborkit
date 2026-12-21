import { contrastRatio, hslToRgb, mixColors, parseColor, rgbToHsl, toHex } from './color';
/** One spec drives the defaults, the CSS variables, the sanitiser and the Appearance editor. */
type Field =
  | { group: string; kind: 'color'; value: string; dark?: string }
  | { group: string; kind: 'number'; value: number; min: number; max: number; unit?: string }
  | { group: string; kind: 'choice'; value: string; options: readonly string[] }
  | { group: string; kind: 'switch'; value: boolean }
  | { group: string; kind: 'text'; value: string; long?: boolean };

export const THEME_SPEC = {
  mode: { group: 'Mode', kind: 'choice', value: 'auto', options: ['auto', 'light', 'dark'] },
  accent: { group: 'Colours', kind: 'color', value: '#1d6b57', dark: '#6fd0b2' },
  onAccent: { group: 'Colours', kind: 'color', value: '#ffffff', dark: '#0c211b' },
  surface: { group: 'Colours', kind: 'color', value: '#ffffff', dark: '#15191b' },
  header: { group: 'Colours', kind: 'color', value: '#f7f9f8', dark: '#1c2224' },
  text: { group: 'Colours', kind: 'color', value: '#1a2421', dark: '#e6ecea' },
  muted: { group: 'Colours', kind: 'color', value: '#52605b', dark: '#a5b4ae' },
  line: { group: 'Colours', kind: 'color', value: '#e3e9e6', dark: '#2b3436' },
  /** Borders of inputs and buttons. Keep at least 3:1 against the surface. */
  edge: { group: 'Colours', kind: 'color', value: '#84918b', dark: '#75847f' },
  stripe: { group: 'Colours', kind: 'color', value: '#fafbfa', dark: '#191e20' },
  danger: { group: 'Colours', kind: 'color', value: '#b3372b', dark: '#ff9587' },
  info: { group: 'Colours', kind: 'color', value: '#2a62b0', dark: '#8db8f2' },
  good: { group: 'Colours', kind: 'color', value: '#1b7052', dark: '#74d3ae' },
  warn: { group: 'Colours', kind: 'color', value: '#8a5200', dark: '#f0b860' },
  match: { group: 'Colours', kind: 'color', value: '#ffe08a', dark: '#7a5c00' },
  font: { group: 'Typography', kind: 'text', value: 'system-ui, "Segoe UI", sans-serif' },
  fontSize: { group: 'Typography', kind: 'number', value: 13.5, min: 10, max: 20, unit: 'px' },
  headerWeight: { group: 'Typography', kind: 'number', value: 600, min: 400, max: 800 },
  radius: { group: 'Shape', kind: 'number', value: 12, min: 0, max: 24, unit: 'px' },
  controlRadius: { group: 'Shape', kind: 'number', value: 8, min: 0, max: 16, unit: 'px' },
  /** Height of buttons and fields in the component set. */
  controlHeight: { group: 'Shape', kind: 'number', value: 36, min: 26, max: 56, unit: 'px' },
  cellPadding: { group: 'Shape', kind: 'number', value: 14, min: 4, max: 24, unit: 'px' },
  shadow: { group: 'Shape', kind: 'choice', value: 'soft', options: ['none', 'soft', 'strong'] },
  stripes: { group: 'Lines', kind: 'switch', value: false },
  rowLines: { group: 'Lines', kind: 'switch', value: true },
  columnLines: { group: 'Lines', kind: 'switch', value: false },
  animate: { group: 'Motion', kind: 'switch', value: true },
  duration: { group: 'Motion', kind: 'number', value: 140, min: 0, max: 600, unit: 'ms' },
  scrollbar: { group: 'Scrolling', kind: 'choice', value: 'thin', options: ['thin', 'default', 'hidden'] },
  customCss: { group: 'Custom CSS', kind: 'text', value: '', long: true },
} as const satisfies Record<string, Field>;

type Spec = typeof THEME_SPEC;
export type ThemeKey = keyof Spec;
type ValueOf<F> = F extends { kind: 'choice'; options: readonly (infer O)[] } ? O : F extends { kind: 'number' } ? number : F extends { kind: 'switch' } ? boolean : string;
/** Store only what was changed; anything missing falls back to the defaults. `dark` overrides colours in dark mode. */
export type GridTheme = { [K in ThemeKey]?: ValueOf<Spec[K]> } & { dark?: { [K in ThemeKey]?: string } };

const safeColor = (v: any) => typeof v === 'string' && /^(#[0-9a-f]{3,8}|(rgb|hsl|oklch|oklab)a?\([\d\s.,%/deg+-]+\)|[a-z]+)$/i.test(v.trim());
/** Drop imports, non-https urls and anything that could close the style element. */
export const cleanCss = (css: string) =>
  css.slice(0, 20000).replace(/<\/?style/gi, '').replace(/@import[^;]*(;|$)/gi, '').replace(/url\(\s*(['"]?)(?!https:|data:image\/)[^)]*\)/gi, 'none').replace(/expression\s*\(|javascript:/gi, '');

/** Clamp numbers and drop bad values, so a broken saved theme can never break the page. */
export function sanitizeTheme(t: GridTheme | undefined | null): GridTheme {
  const out: any = {};
  if (!t || typeof t !== 'object') return out;
  for (const [k, f] of Object.entries(THEME_SPEC) as [ThemeKey, Field][]) {
    const v = (t as any)[k];
    if (v === undefined) continue;
    if (f.kind === 'color' ? safeColor(v) : f.kind === 'choice' ? f.options.includes(v) : f.kind === 'switch' ? typeof v === 'boolean' : f.kind === 'text' && typeof v === 'string')
      out[k] = k === 'customCss' ? cleanCss(v) : k === 'font' ? v.replace(/[;{}<>]/g, '') : v;
    else if (f.kind === 'number' && Number.isFinite(Number(v)) && v !== '') out[k] = Math.min(f.max, Math.max(f.min, Number(v)));
  }
  if (t.dark) { out.dark = {}; for (const [k, v] of Object.entries(t.dark)) if ((THEME_SPEC as any)[k]?.kind === 'color' && safeColor(v)) out.dark[k] = v; }
  return out;
}
export const themeValue = <K extends ThemeKey>(t: GridTheme, k: K): any => t[k] ?? THEME_SPEC[k].value;

export function themeVars(theme: GridTheme, dark: boolean): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [k, f] of Object.entries(THEME_SPEC) as [ThemeKey, Field][]) {
    const name = `--hk-${k.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}`, v = themeValue(theme, k);
    if (f.kind === 'color') vars[name] = dark ? theme.dark?.[k] ?? f.dark ?? v : v;
    else if (f.kind === 'number') vars[name] = `${k === 'duration' && !themeValue(theme, 'animate') ? 0 : v}${f.unit ?? ''}`;
    else if (k === 'font') vars[name] = v;
  }
  return vars;
}

/** Options for themeFromAccent(). */
export interface AccentThemeOptions {
  /** The accent to start from in dark mode. Left out, a lighter shade of the brand colour is used. */ dark?: string;
  /** How much of the brand hue tints surfaces, lines and text, 0 (neutral grey) to 1. Default 1 (a quiet tint). */ tint?: number;
}
/**
 * A balanced theme, light and dark, from one brand colour: accent, text on the accent, surfaces, header, stripes,
 * text, muted text, lines and control edges. The accent is darkened (light mode) or lightened (dark mode) until it
 * reads at 4.5:1 or better on the surfaces, so any brand colour gives an accessible theme. Returns {} for a value that is not a colour.
 */
export function themeFromAccent(color: string, o: AccentThemeOptions = {}): GridTheme {
  const brand = parseColor(color); if (!brand) return {};
  const { h, s, l } = rgbToHsl(brand), k = Math.max(0, Math.min(1, o.tint ?? 1)), tint = (max: number) => Math.min(s, max) * k;
  const hsl = (S: number, L: number, H = h) => toHex(hslToRgb({ h: H, s: S, l: L, a: 1 }), false);
  const ok = (c: string, against: string[], min: number) => against.every(b => (contrastRatio(c, b) ?? 0) >= min);
  /** Step lightness from `L` in direction `dir` until `pass` holds. */
  const walk = (S: number, L: number, dir: 1 | -1, pass: (c: string) => boolean, H = h) => { let x = L; while (x >= 0 && x <= 100) { const c = hsl(S, x, H); if (pass(c)) return c; x += dir * 0.5; } return dir < 0 ? '#000000' : '#ffffff'; };
  const fit = (start: string, surface: string, dir: 1 | -1, also: string[] = []) => {
    const a = rgbToHsl(parseColor(start)!);
    return walk(a.s, a.l, dir, c => ok(c, [surface, mixColors(c, surface, 0.14), mixColors(c, surface, 0.15), ...also], 4.6), a.h);
  };
  // Light: white page, a whisper of the brand hue in headers and lines.
  const surface = '#ffffff', header = hsl(tint(24), 97.2), stripe = hsl(tint(24), 98.6), line = hsl(tint(18), 90.5);
  const accent = fit(toHex(brand, false), surface, -1), sel = mixColors(accent, surface, 0.14);
  const text = hsl(tint(28), 12), muted = walk(tint(12), 40, -1, c => ok(c, [surface, header, sel, mixColors(text, surface, 0.08)], 4.6));
  const edge = walk(tint(10), 58, -1, c => ok(c, [surface, header], 3.1));
  // Dark: deep tinted greys, a lighter accent with dark text on it.
  const dSurface = hsl(tint(16), 9), dHeader = hsl(tint(16), 12.5), dStripe = hsl(tint(16), 10.6), dLine = hsl(tint(14), 20);
  const dStart = o.dark && parseColor(o.dark) ? o.dark : hsl(Math.min(s, 72), Math.max(l, 66));
  const dAccent = fit(dStart, dSurface, 1), dSel = mixColors(dAccent, dSurface, 0.14);
  const dText = hsl(tint(16), 91.5), dMuted = walk(tint(10), 70, 1, c => ok(c, [dSurface, dHeader, dSel, mixColors(dText, dSurface, 0.08)], 4.6));
  const dEdge = walk(tint(10), 48, 1, c => ok(c, [dSurface, dHeader], 3.1));
  const dOn = walk(Math.min(s, 40), 10, -1, c => ok(c, [dAccent], 4.6));
  return {
    accent, onAccent: '#ffffff', surface, header, stripe, text, muted, line, edge,
    dark: { accent: dAccent, onAccent: dOn, surface: dSurface, header: dHeader, stripe: dStripe, text: dText, muted: dMuted, line: dLine, edge: dEdge },
  };
}

/**
 * Ready-made looks. The colour palettes (Pine to Contrast) set colours only and cover light and dark, so they work with any `mode`;
 * the last four are complete looks with their own fonts and shapes. Every text colour reads at 4.5:1 or better (scripts/contrast.mjs).
 */
export const THEME_PRESETS: Record<string, GridTheme> = {
  /** The default Harbor green. */
  Pine: {},
  Ocean: themeFromAccent('#1d5fbf', { dark: '#7ab3f2' }),
  Indigo: themeFromAccent('#4542c9', { dark: '#a9abf7' }),
  Violet: themeFromAccent('#6b3fc0', { dark: '#c6aaf4' }),
  Rose: themeFromAccent('#b42850', { dark: '#f49ab3' }),
  Amber: themeFromAccent('#9a5100', { dark: '#efb45c' }),
  Teal: themeFromAccent('#0b6f74', { dark: '#62cfcc' }),
  Slate: themeFromAccent('#384657', { dark: '#bccadb', tint: 0.6 }),
  Contrast: {
    accent: '#0038a8', onAccent: '#ffffff', surface: '#ffffff', header: '#f0f0f0', stripe: '#f6f6f6', text: '#000000', muted: '#333333', line: '#8c8c8c', edge: '#000000',
    danger: '#a10000', info: '#0038a8', good: '#00591d', warn: '#663800', match: '#ffe600',
    dark: { accent: '#ffd400', onAccent: '#000000', surface: '#000000', header: '#141414', stripe: '#0a0a0a', text: '#ffffff', muted: '#d9d9d9', line: '#737373', edge: '#ffffff', danger: '#ff8f85', info: '#8fbaff', good: '#7ce3a6', warn: '#ffc766', match: '#6b5600' },
  },
  Night: { mode: 'dark', dark: { accent: '#f0b35a', onAccent: '#241703', surface: '#12141c', header: '#191c27', stripe: '#161923', line: '#282d3d', edge: '#747c96', muted: '#a7aec4' } },
  Clay: { mode: 'light', accent: '#a8482a', surface: '#fffdfa', header: '#f8efe7', line: '#ecdfd3', stripe: '#fdf8f3', text: '#2e211b', muted: '#6b574c', edge: '#9a8373', radius: 14, controlRadius: 10 },
  Ledger: { mode: 'light', accent: '#27407a', font: 'Georgia, "Times New Roman", serif', fontSize: 14, columnLines: true, stripes: true, radius: 2, controlRadius: 2, shadow: 'none', header: '#eef0f5', stripe: '#f7f8fb', line: '#d5dae6', edge: '#7b86a1', muted: '#4f5a73' },
  Plain: { accent: '#333333', dark: { accent: '#dddddd', onAccent: '#111111' }, header: '#ffffff', muted: '#595959', edge: '#8a8a8a', radius: 0, controlRadius: 3, shadow: 'none', headerWeight: 500 },
};

/** WCAG contrast of two hex colours, or null when either is not hex. */
export function contrast(a: string, b: string): number | null {
  const lum = (h: string) => {
    const m = /^#([0-9a-f]{6})$/i.exec(h); if (!m) return null;
    const [r, g, bl] = [0, 2, 4].map(i => { const c = parseInt(m[1].slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const x = lum(a), y = lum(b);
  return x === null || y === null ? null : (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
