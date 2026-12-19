import { useState, type CSSProperties } from 'react';
import { usePrefersDark } from './ui';
import { THEME_PRESETS, THEME_SPEC, contrast, sanitizeTheme, themeVars, type GridTheme, type ThemeKey } from './theme';

const words = (k: string) => k.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase());

/** Appearance editor generated from the theme spec. Store the value it returns and pass it to `theme`. */
export function ThemeEditor({ value, onChange }: { value: GridTheme; onChange(theme: GridTheme): void }) {
  const [chosen, setSide] = useState<'light' | 'dark' | null>(null), side = chosen ?? (value.mode === 'dark' ? 'dark' : 'light'), [json, setJson] = useState<string | null>(null), [error, setError] = useState('');
  const groups = [...new Set(Object.values(THEME_SPEC).map(f => f.group))], vars = themeVars(sanitizeTheme(value), side === 'dark');
  const put = (k: string, v: any) => onChange({ ...value, [k]: v }), color = (k: string) => vars[`--hk-${k.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}`];
  const reset = (g: string) => { const n: any = { ...value, dark: { ...value.dark } }; for (const [k, f] of Object.entries(THEME_SPEC)) if (f.group === g) { delete n[k]; delete n.dark[k]; } onChange(n); };
  const prefersDark = usePrefersDark(), dark = value.mode === 'dark' || (value.mode !== 'light' && prefersDark);
  const low = contrast(color('text'), color('surface')), btn = contrast(color('onAccent'), color('accent'));
  return (
    <div className="hk-theme" data-mode={dark ? 'dark' : 'light'} style={{ ...themeVars(sanitizeTheme(value), dark), colorScheme: dark ? 'dark' : 'light' } as CSSProperties}>
      <div className="hk-presets">{Object.entries(THEME_PRESETS).map(([n, t]) => { const c = themeVars(t, t.mode === 'dark'); return <button key={n} type="button" onClick={() => onChange(t)}><i style={{ background: `linear-gradient(90deg, ${c['--hk-accent']} 50%, ${c['--hk-header']} 50%)` }} />{n}</button>; })}</div>
      {groups.map(g => (
        <details key={g} open={g === 'Mode' || g === 'Colours'}><summary>{g}</summary>
          {g === 'Colours' && <div className="hk-seg">{(['light', 'dark'] as const).map(s => <button key={s} type="button" aria-pressed={side === s} onClick={() => setSide(s)}>{words(s)}</button>)}</div>}
          {(Object.entries(THEME_SPEC) as [ThemeKey, any][]).filter(([, f]) => f.group === g).map(([k, f]) => {
            const v: any = value[k] ?? f.value;
            return <label key={k}><span>{words(k)}</span>
              {f.kind === 'color' && <input type="color" value={/^#[0-9a-f]{6}$/i.test(color(k)) ? color(k) : '#000000'} onChange={e => (side === 'light' ? put(k, e.target.value) : onChange({ ...value, dark: { ...value.dark, [k]: e.target.value } }))} />}
              {f.kind === 'number' && <><input type="range" min={f.min} max={f.max} step={f.max - f.min > 100 ? 10 : 0.5} value={v} onChange={e => put(k, +e.target.value)} /><output>{v}{f.unit}</output></>}
              {f.kind === 'choice' && <select value={v} onChange={e => put(k, e.target.value)}>{f.options.map((o: string) => <option key={o}>{o}</option>)}</select>}
              {f.kind === 'switch' && <input type="checkbox" checked={v} onChange={e => put(k, e.target.checked)} />}
              {f.kind === 'text' && (f.long ? <textarea rows={4} value={v} placeholder=".hk-hcell { text-transform: uppercase }" onChange={e => put(k, e.target.value)} /> : <input type="text" value={v} onChange={e => put(k, e.target.value)} />)}
            </label>;
          })}
          {g === 'Colours' && ((low !== null && low < 4.5) || (btn !== null && btn < 4.5)) && <p role="status">Low contrast: text should reach 4.5:1 against its background.</p>}
          <button type="button" onClick={() => reset(g)}>Reset section</button>
        </details>
      ))}
      <footer><button type="button" onClick={() => onChange({})}>Reset all</button><button type="button" onClick={() => { setError(''); setJson(json === null ? JSON.stringify(value, null, 2) : null); }}>JSON</button></footer>
      {json !== null && <><textarea rows={8} aria-label="Theme JSON" value={json} onChange={e => setJson(e.target.value)} /><button type="button" onClick={() => { try { onChange(sanitizeTheme(JSON.parse(json))); setJson(null); } catch { setError('This is not valid JSON.'); } }}>Apply JSON</button>{error && <p role="alert">{error}</p>}</>}
    </div>
  );
}
