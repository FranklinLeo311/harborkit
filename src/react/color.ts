/** Colour maths with no DOM: read, convert and write colours. Used by hk-color and themeFromAccent(). */

/** Red, green and blue 0 to 255; alpha 0 to 1. */
export interface Rgba { r: number; g: number; b: number; a: number }
/** Hue 0 to 360; saturation and value (brightness) 0 to 100; alpha 0 to 1. */
export interface Hsva { h: number; s: number; v: number; a: number }
/** Hue 0 to 360; saturation and lightness 0 to 100; alpha 0 to 1. */
export interface Hsla { h: number; s: number; l: number; a: number }
/** How a colour is written: `#rrggbb`, `rgb(…)` or `hsl(…)`. */
export type ColorFormat = 'hex' | 'rgb' | 'hsl';

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const round = (n: number, d = 0) => { const f = 10 ** d; return Math.round(n * f) / f; };
const NUM = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?(%|deg|rad|grad|turn)?$/;
const part = (s: string, full: number) => (s.endsWith('%') ? (parseFloat(s) / 100) * full : parseFloat(s));
const angle = (s: string) => { const n = parseFloat(s); return s.endsWith('turn') ? n * 360 : s.endsWith('grad') ? n * 0.9 : s.endsWith('rad') ? (n * 180) / Math.PI : n; };

/** Read `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa` (the # is optional), `rgb()`/`rgba()` and `hsl()`/`hsla()` in comma or space syntax. Null when it is not a colour. */
export function parseColor(input: string | null | undefined): Rgba | null {
  const s = String(input ?? '').trim().toLowerCase();
  if (!s) return null;
  const hex = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(s);
  if (hex) {
    let x = hex[1]; if (x.length <= 4) x = [...x].map(c => c + c).join('');
    const n = (i: number) => parseInt(x.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: x.length === 8 ? round(n(6) / 255, 3) : 1 };
  }
  const fn = /^(rgba?|hsla?)\(\s*([^()]*)\)$/.exec(s);
  if (!fn) return null;
  const p = fn[2].split(/\s*[,/]\s*|\s+/).filter(Boolean);
  if (p.length < 3 || p.length > 4 || p.some(x => !NUM.test(x))) return null;
  const a = p[3] === undefined ? 1 : round(clamp(part(p[3], 1), 0, 1), 3);
  if (fn[1].startsWith('rgb')) {
    const [r, g, b] = p.slice(0, 3).map(x => Math.round(clamp(part(x, 255), 0, 255)));
    return { r, g, b, a };
  }
  const h = ((angle(p[0]) % 360) + 360) % 360, sat = clamp(parseFloat(p[1]), 0, 100), l = clamp(parseFloat(p[2]), 0, 100);
  return hslToRgb({ h, s: sat, l, a });
}
/** True when the text is a colour parseColor() can read. */
export const isColor = (s: string | null | undefined) => parseColor(s) !== null;

export function rgbToHsv({ r, g, b, a }: Rgba): Hsva {
  const R = r / 255, G = g / 255, B = b / 255, max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min;
  let h = 0;
  if (d) h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return { h: (h * 60 + 360) % 360, s: max ? (d / max) * 100 : 0, v: max * 100, a };
}
export function hsvToRgb({ h, s, v, a }: Hsva): Rgba {
  const S = clamp(s, 0, 100) / 100, V = clamp(v, 0, 100) / 100, f = (n: number) => { const k = (n + h / 60) % 6; return Math.round((V - V * S * Math.max(0, Math.min(k, 4 - k, 1))) * 255); };
  return { r: f(5), g: f(3), b: f(1), a };
}
export function rgbToHsl({ r, g, b, a }: Rgba): Hsla {
  const R = r / 255, G = g / 255, B = b / 255, max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min, l = (max + min) / 2;
  let h = 0;
  if (d) h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return { h: (h * 60 + 360) % 360, s: d ? (d / (1 - Math.abs(2 * l - 1))) * 100 : 0, l: l * 100, a };
}
export function hslToRgb({ h, s, l, a }: Hsla): Rgba {
  const S = clamp(s, 0, 100) / 100, L = clamp(l, 0, 100) / 100, k = S * Math.min(L, 1 - L), f = (n: number) => { const x = (n + h / 30) % 12; return Math.round((L - k * Math.max(-1, Math.min(x - 3, 9 - x, 1))) * 255); };
  return { r: f(0), g: f(8), b: f(4), a };
}

const two = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');
/** `#rrggbb`, or `#rrggbbaa` when `alpha` is on and the colour is see-through. */
export function toHex(c: Rgba, alpha = true): string { return `#${two(c.r)}${two(c.g)}${two(c.b)}${alpha && c.a < 1 ? two(c.a * 255) : ''}`; }
/** Write a colour as `hex`, `rgb` or `hsl`. Alpha is written only when `alpha` is on and the colour is see-through. */
export function formatColor(c: Rgba, format: ColorFormat = 'hex', alpha = true): string {
  const see = alpha && c.a < 1, a = round(c.a, 2);
  if (format === 'rgb') return see ? `rgba(${c.r}, ${c.g}, ${c.b}, ${a})` : `rgb(${c.r}, ${c.g}, ${c.b})`;
  if (format === 'hsl') { const x = rgbToHsl(c), h = Math.round(x.h) % 360, s = Math.round(x.s), l = Math.round(x.l); return see ? `hsla(${h}, ${s}%, ${l}%, ${a})` : `hsl(${h}, ${s}%, ${l}%)`; }
  return toHex(c, alpha);
}
/** Normalise any colour text to `format`; null when it is not a colour. */
export function convertColor(text: string, format: ColorFormat = 'hex', alpha = true): string | null { const c = parseColor(text); return c ? formatColor(c, format, alpha) : null; }

/** Relative luminance (WCAG), 0 for black to 1 for white. */
export function luminance(c: Rgba): number {
  const ch = (x: number) => { const v = x / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * ch(c.r) + 0.7152 * ch(c.g) + 0.0722 * ch(c.b);
}
/** WCAG contrast ratio of two colours (1 to 21), or null when either is not a colour. Alpha is ignored. */
export function contrastRatio(a: string | Rgba, b: string | Rgba): number | null {
  const x = typeof a === 'string' ? parseColor(a) : a, y = typeof b === 'string' ? parseColor(b) : b;
  if (!x || !y) return null;
  const p = luminance(x), q = luminance(y);
  return (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05);
}
/** `p` of colour `a` over `1 - p` of colour `b`, like `color-mix(in srgb, a p, b)`. */
export function mixColors(a: string, b: string, p: number): string {
  const x = parseColor(a), y = parseColor(b); if (!x || !y) return a;
  return toHex({ r: x.r * p + y.r * (1 - p), g: x.g * p + y.g * (1 - p), b: x.b * p + y.b * (1 - p), a: 1 }, false);
}
const HUES: [number, string][] = [[15, 'red'], [40, 'orange'], [65, 'yellow'], [160, 'green'], [195, 'cyan'], [255, 'blue'], [290, 'purple'], [335, 'pink'], [360, 'red']];
/** A rough English name for a colour, for screen readers: "dark blue", "light grey". */
export function colorName(c: Rgba): string {
  const { h, s, l } = rgbToHsl(c);
  if (l < 8) return 'black'; if (l > 95) return 'white';
  const tone = l < 30 ? 'dark ' : l > 75 ? 'light ' : '';
  if (s < 12) return `${tone}grey`;
  return tone + (HUES.find(([to]) => h < to) ?? HUES[0])[1];
}
