// The HarborKit theme as plain values for React Native (or any non-DOM renderer).
// No DOM, no dependencies: the same theme object that styles the web components gives native styles.
import { THEME_SPEC, sanitizeTheme, themeValue, type GridTheme } from '../react/theme';

export type { GridTheme };
export interface NativeTheme {
  /** Every colour setting, already resolved for the chosen mode. */
  colors: Record<'accent' | 'onAccent' | 'surface' | 'header' | 'text' | 'muted' | 'line' | 'edge' | 'stripe' | 'danger' | 'info' | 'good' | 'warn' | 'match', string>;
  fontFamily: string; fontSize: number; headerWeight: number;
  radius: number; controlRadius: number; controlHeight: number; cellPadding: number;
  /** React Native shadow props for the theme's `shadow` setting (iOS shadow* and Android elevation). */
  shadow: { shadowColor: string; shadowOpacity: number; shadowRadius: number; shadowOffset: { width: number; height: number }; elevation: number };
  /** Animation length in ms; 0 when the theme turns animation off. */
  duration: number;
  /** Spacing on a 4-point scale: space(4) = 16. */
  space(n: number): number;
  mode: 'light' | 'dark';
}

/** Resolve a theme for one mode. `mode` 'auto' needs the device scheme: pass `useColorScheme()` from react-native. */
export function nativeTheme(theme: GridTheme = {}, scheme: 'light' | 'dark' | null | undefined = 'light'): NativeTheme {
  const t = sanitizeTheme(theme), m = t.mode && t.mode !== 'auto' ? t.mode : scheme === 'dark' ? 'dark' : 'light', dark = m === 'dark';
  const colors: any = {};
  for (const [k, f] of Object.entries(THEME_SPEC) as [string, any][]) if (f.kind === 'color') colors[k] = dark ? (t.dark as any)?.[k] ?? f.dark ?? (t as any)[k] ?? f.value : (t as any)[k] ?? f.value;
  const sh = themeValue(t, 'shadow');
  const shadow = sh === 'none' ? { shadowColor: '#000', shadowOpacity: 0, shadowRadius: 0, shadowOffset: { width: 0, height: 0 }, elevation: 0 }
    : sh === 'strong' ? { shadowColor: '#000', shadowOpacity: dark ? 0.5 : 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 }
    : { shadowColor: '#000', shadowOpacity: dark ? 0.4 : 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 };
  // React Native takes one family name; keep the first one of a CSS stack.
  const family = String(themeValue(t, 'font')).split(',')[0].trim().replace(/^["']|["']$/g, '');
  return {
    colors, fontFamily: family === 'system-ui' ? 'System' : family, fontSize: themeValue(t, 'fontSize'), headerWeight: themeValue(t, 'headerWeight'),
    radius: themeValue(t, 'radius'), controlRadius: themeValue(t, 'controlRadius'), controlHeight: themeValue(t, 'controlHeight'), cellPadding: themeValue(t, 'cellPadding'),
    shadow, duration: themeValue(t, 'animate') ? themeValue(t, 'duration') : 0, space: n => n * 4, mode: m,
  };
}
