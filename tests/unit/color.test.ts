import { describe, expect, it } from 'vitest';
import { colorName, contrastRatio, convertColor, formatColor, hslToRgb, hsvToRgb, isColor, mixColors, parseColor, rgbToHsl, rgbToHsv, toHex } from '../../src/react/color';
import { THEME_PRESETS, sanitizeTheme, themeFromAccent, themeVars } from '../../src/react/theme';

describe('parseColor', () => {
  it('reads hex in every length, with or without #', () => {
    expect(parseColor('#1d6b57')).toEqual({ r: 29, g: 107, b: 87, a: 1 });
    expect(parseColor('1D6B57')).toEqual({ r: 29, g: 107, b: 87, a: 1 });
    expect(parseColor('#abc')).toEqual({ r: 170, g: 187, b: 204, a: 1 });
    expect(parseColor('#abc8')).toEqual({ r: 170, g: 187, b: 204, a: 0.533 });
    expect(parseColor('#1d6b5780')).toEqual({ r: 29, g: 107, b: 87, a: 0.502 });
  });
  it('reads rgb() and rgba() in comma and space syntax, with percentages', () => {
    expect(parseColor('rgb(42, 98, 176)')).toEqual({ r: 42, g: 98, b: 176, a: 1 });
    expect(parseColor('rgba(42,98,176,.5)')).toEqual({ r: 42, g: 98, b: 176, a: 0.5 });
    expect(parseColor('rgb(42 98 176 / 25%)')).toEqual({ r: 42, g: 98, b: 176, a: 0.25 });
    expect(parseColor('rgb(100%, 0%, 50%)')).toEqual({ r: 255, g: 0, b: 128, a: 1 });
    expect(parseColor('rgb(300, -5, 20)')).toEqual({ r: 255, g: 0, b: 20, a: 1 });
  });
  it('reads hsl() and hsla(), with angle units', () => {
    expect(parseColor('hsl(120, 100%, 25%)')).toEqual({ r: 0, g: 128, b: 0, a: 1 });
    expect(parseColor('hsla(0 100% 50% / .5)')).toEqual({ r: 255, g: 0, b: 0, a: 0.5 });
    expect(parseColor('hsl(0.5turn 100% 50%)')).toEqual({ r: 0, g: 255, b: 255, a: 1 });
    expect(parseColor('hsl(-120deg, 100%, 50%)')).toEqual({ r: 0, g: 0, b: 255, a: 1 });
  });
  it('refuses what is not a colour', () => {
    for (const bad of ['', '   ', '#12', '#12345', '#ggg', 'rgb(1,2)', 'rgb(1,2,3,4,5)', 'rgb(a,b,c)', 'hsl(10, 20%)', 'url(x)', 'red;}', null, undefined]) expect(parseColor(bad as any)).toBeNull();
    expect(isColor('#fff')).toBe(true); expect(isColor('nope')).toBe(false);
  });
});

describe('conversions', () => {
  it('rgb <-> hsv round-trips', () => {
    for (const hex of ['#000000', '#ffffff', '#1d6b57', '#ff0000', '#00ff00', '#0000ff', '#808080', '#a8482a', '#6b3fc0']) {
      const c = parseColor(hex)!;
      expect(toHex(hsvToRgb(rgbToHsv(c)))).toBe(hex);
      expect(toHex(hslToRgb(rgbToHsl(c)))).toBe(hex);
    }
  });
  it('gives the expected hsv and hsl numbers', () => {
    expect(rgbToHsv({ r: 255, g: 0, b: 0, a: 1 })).toEqual({ h: 0, s: 100, v: 100, a: 1 });
    expect(rgbToHsv({ r: 0, g: 0, b: 0, a: 1 })).toEqual({ h: 0, s: 0, v: 0, a: 1 });
    const hsl = rgbToHsl({ r: 42, g: 98, b: 176, a: 1 });
    expect([Math.round(hsl.h), Math.round(hsl.s), Math.round(hsl.l)]).toEqual([215, 61, 43]);
    expect(hsvToRgb({ h: 360, s: 100, v: 100, a: 1 })).toEqual({ r: 255, g: 0, b: 0, a: 1 });
  });
  it('formats as hex, rgb and hsl, with alpha only when see-through and allowed', () => {
    const c = { r: 42, g: 98, b: 176, a: 1 }, half = { ...c, a: 0.5 };
    expect(formatColor(c)).toBe('#2a62b0');
    expect(formatColor(half)).toBe('#2a62b080');
    expect(formatColor(half, 'hex', false)).toBe('#2a62b0');
    expect(formatColor(c, 'rgb')).toBe('rgb(42, 98, 176)');
    expect(formatColor(half, 'rgb')).toBe('rgba(42, 98, 176, 0.5)');
    expect(formatColor(c, 'hsl')).toBe('hsl(215, 61%, 43%)');
    expect(formatColor(half, 'hsl')).toBe('hsla(215, 61%, 43%, 0.5)');
    expect(convertColor('rgb(255 0 0)')).toBe('#ff0000');
    expect(convertColor('#f00', 'hsl')).toBe('hsl(0, 100%, 50%)');
    expect(convertColor('nope')).toBeNull(); expect(convertColor('bad')).toBe('#bbaadd');
  });
  it('contrast, mixing and names', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#1d6b57', '#ffffff')!).toBeGreaterThan(6);
    expect(contrastRatio('#fff', 'nope')).toBeNull();
    expect(mixColors('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(colorName(parseColor('#2a62b0')!)).toBe('blue');
    expect(colorName(parseColor('#2b2b2b')!)).toBe('dark grey');
    expect(colorName(parseColor('#ffffff')!)).toBe('white');
    expect(colorName(parseColor('#ffd0d0')!)).toBe('light red');
  });
});

describe('themeFromAccent', () => {
  const check = (t: ReturnType<typeof themeFromAccent>) => {
    for (const dark of [false, true]) {
      const v = themeVars(t, dark), g = (k: string) => v[`--hk-${k}`];
      expect(contrastRatio(g('text'), g('surface'))!).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(g('muted'), g('surface'))!).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(g('muted'), g('header'))!).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(g('accent'), g('surface'))!).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(g('on-accent'), g('accent'))!).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(g('edge'), g('surface'))!).toBeGreaterThanOrEqual(3);
    }
  };
  it('builds a full light and dark theme that passes contrast', () => {
    const t = themeFromAccent('#7a3cff');
    for (const k of ['accent', 'onAccent', 'surface', 'header', 'stripe', 'text', 'muted', 'line', 'edge'] as const) { expect(t[k]).toMatch(/^#[0-9a-f]{6}$/); expect(t.dark?.[k]).toMatch(/^#[0-9a-f]{6}$/); }
    check(t);
    expect(sanitizeTheme(t)).toEqual(t);
  });
  it('keeps a dark enough brand colour as it is, and fixes ones that are too light', () => {
    expect(themeFromAccent('#1d5fbf').accent).toBe('#1d5fbf');
    const y = themeFromAccent('#ffe600');
    expect(y.accent).not.toBe('#ffe600'); check(y);
    for (const c of ['#000000', '#ffffff', '#808080', '#00ff00', '#ff00ff', 'rgb(0, 200, 255)', 'hsl(30, 100%, 50%)']) check(themeFromAccent(c));
  });
  it('takes a dark accent and a tint amount, and returns {} for a bad colour', () => {
    expect(themeFromAccent('#1d5fbf', { dark: '#7ab3f2' }).dark?.accent).toBe('#7ab3f2');
    const grey = themeFromAccent('#2a62b0', { tint: 0 });
    expect(rgbToHsl(parseColor(grey.header!)!).s).toBe(0);
    expect(themeFromAccent('not a colour')).toEqual({});
  });
  it('every preset is a valid theme', () => {
    expect(Object.keys(THEME_PRESETS)).toEqual(expect.arrayContaining(['Pine', 'Ocean', 'Indigo', 'Violet', 'Rose', 'Amber', 'Teal', 'Slate', 'Contrast', 'Night', 'Clay']));
    for (const t of Object.values(THEME_PRESETS)) expect(sanitizeTheme(t)).toEqual(t);
  });
});
