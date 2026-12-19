// Contrast audit of every theme preset, light and dark. Text needs 4.5:1, control edges and focus marks 3:1.
import { build } from 'esbuild';
const r = await build({ entryPoints: ['src/react/theme.ts'], bundle: true, format: 'esm', write: false });
const { THEME_PRESETS, themeVars, contrast } = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
const mix = (a, b, p) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * p + parseInt(b.slice(i, i + 2), 16) * (1 - p)).toString(16).padStart(2, '0')).join('');
const TONES = ['info', 'good', 'warn', 'danger'];
let bad = 0;
for (const [name, t] of Object.entries(THEME_PRESETS)) for (const dark of t.mode === 'dark' ? [true] : t.mode === 'light' ? [false] : [false, true]) {
  const v = themeVars(t, dark), g = k => v['--hk-' + k].toLowerCase(), sel = mix(g('accent'), g('surface'), 0.14);
  const pairs = [['text/surface', g('text'), g('surface'), 4.5], ['text/selected', g('text'), sel, 4.5], ['muted/surface', g('muted'), g('surface'), 4.5], ['muted/header', g('muted'), g('header'), 4.5], ['muted/selected', g('muted'), sel, 4.5], ['accent/surface', g('accent'), g('surface'), 4.5], ['accent/selected', g('accent'), sel, 4.5], ['onAccent/accent', g('on-accent'), g('accent'), 4.5], ['danger/surface', g('danger'), g('surface'), 4.5], ['text/match', g('text'), g('match'), 4.5], ['control edge/surface', g('edge'), g('surface'), 3]];
  pairs.push(['control edge/header', g('edge'), g('header'), 3]);
  for (const tone of TONES) pairs.push([`badge ${tone}`, g('text'), mix(g(tone), g('surface'), 0.15), 4.5], [`${tone} text`, g(tone), g('surface'), 4.5], [`alert ${tone}`, g('text'), mix(g(tone), g('surface'), 0.08), 4.5]);
  pairs.push(['soft button', g('accent'), mix(g('accent'), g('surface'), 0.15), 4.5], ['danger button', g('surface'), g('danger'), 4.5], ['tooltip', g('surface'), g('text'), 4.5], ['segmented', g('muted'), mix(g('text'), g('surface'), 0.08), 4.5]);
  for (const c of ['#fbf1dc', '#e8b06a', '#ffffff', '#f08060']) pairs.push([`tint ${c}`, g('text'), mix(c, g('surface'), dark ? 0.32 : 0.62), 4.5]);
  for (const [n, a, b, min] of pairs) { const c = contrast(a, b), ok = c >= min; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${dark ? 'dark ' : 'light'} ${n.padEnd(22)} ${c?.toFixed(2)} (needs ${min})`); }
}
console.log(bad ? `${bad} failures` : 'all pass'); process.exitCode = bad ? 1 : 0;
