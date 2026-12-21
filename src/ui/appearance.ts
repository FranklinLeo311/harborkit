import { contrast, sanitizeTheme, themeVars } from '../react/theme';
import { Hk, THEME_PRESETS, THEME_SPEC, define, h, setTheme, t, type Theme } from './base';
import './choices'; import './inputs'; import './select'; import './display'; import './navigation';

/** Presets that only set colours, so they keep the chosen light, dark or auto mode. */
const isPalette = (p: Theme) => Object.keys(p).every(k => k === 'dark' || (THEME_SPEC as any)[k]?.kind === 'color');
/** The theme without its mode, keys sorted, to tell which preset is in use. */
const same = (v: any): string => (v && typeof v === 'object' ? `{${Object.keys(v).filter(k => k !== 'mode').sort().map(k => `${k}:${same(v[k])}`).join(',')}}` : JSON.stringify(v));
const words = (k: string) => t(k.replace(/[A-Z]/g, c => ` ${c.toLowerCase()}`).replace(/^./, c => c.toUpperCase()));
/** Ready-made settings screen for the theme. Changes apply to the page at once; save what `change` gives you. */
export class HkAppearance extends Hk {
  static props = { value: ['j'], manual: ['b'] } as any;
  static css = `:host{display:block}.p{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}.cap{flex-basis:100%;margin:2px 0 0;font-size:.86em;font-weight:600;color:var(--hk-muted)}.sw{display:inline-block;flex:none;width:14px;height:14px;margin-inline-end:2px;border-radius:50%;vertical-align:-2px;background:linear-gradient(135deg,var(--l) 50%,var(--d) 50%);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--hk-text) 20%,transparent)}.f{display:flex;flex-direction:column;gap:14px}.f hk-alert{margin:0}.end{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}`;
  declare value: Theme | undefined; /** Only report changes; do not apply them. */ declare manual: boolean;
  private shape = '';
  private get dark() { const m = this.cur.mode ?? 'auto'; return m === 'dark' || (m === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches); }
  private get cur(): Theme { return this.value ?? {}; }
  private set(next: Theme) { this.value = sanitizeTheme(next); if (!this.manual) setTheme(this.value); this.emit('change', this.value); }
  private put(k: string, v: any) { const c: any = { ...this.cur }; if ((THEME_SPEC as any)[k].kind === 'color' && this.dark) c.dark = { ...c.dark, [k]: v }; else c[k] = v; this.set(c); }
  private read(k: string): any { const f = (THEME_SPEC as any)[k], c: any = this.cur; return f.kind === 'color' && this.dark ? c.dark?.[k] ?? f.dark ?? f.value : c[k] ?? f.value; }
  private control(k: string, f: any) {
    const label = words(k), on = (tag: string, a: any, get = (e: any) => e.detail) => h(tag, { 'data-k': k, label, size: 'sm', ...a, onchange: (e: Event) => { e.stopPropagation(); this.put(k, get(e)); } });
    if (f.kind === 'color') return on('hk-color', {}, e => (/^#[0-9a-f]{6}$/i.test(e.detail) ? e.detail : undefined)); if (f.kind === 'number') return on('hk-slider', { min: f.min, max: f.max, unit: f.unit });
    if (f.kind === 'switch') return on('hk-switch', {}); if (f.kind === 'choice') return on('hk-segmented', { options: JSON.stringify(f.options.map((value: string) => ({ value, label: words(value) }))) }); return on(f.long ? 'hk-textarea' : 'hk-input', {});
  }
  protected build() {
    const groups = new Map<string, HTMLElement[]>(); for (const [k, f] of Object.entries(THEME_SPEC)) groups.set(f.group, [...(groups.get(f.group) ?? []), this.control(k, f)]);
    const file = h('input', { type: 'file', accept: '.json', hidden: true, onchange: async () => { const i = file as HTMLInputElement, f = i.files?.[0]; i.value = ''; if (!f) return; try { this.set(JSON.parse(await f.text())); } catch { this.$('#w').textContent = t('That file is not a theme'); this.$('#w').hidden = false; } } });
    const save = () => { const a = h('a', { download: 'theme.json', href: URL.createObjectURL(new Blob([JSON.stringify(this.cur, null, 2)], { type: 'application/json' })) }); a.click(); setTimeout(() => URL.revokeObjectURL((a as HTMLAnchorElement).href), 1000); };
    const b = (text: string, run: () => void) => h('hk-button', { variant: 'outline', size: 'sm', onclick: run }, t(text));
    // Colour palettes keep the chosen mode; complete looks replace the whole theme.
    const preset = ([n, p]: [string, Theme]) => { const v = (d: boolean) => themeVars(p, d)['--hk-accent'], pal = isPalette(p); return h('hk-button', { variant: 'outline', size: 'sm', 'data-p': n, pressed: 'false', onclick: () => this.set(pal && this.cur.mode ? { ...p, mode: this.cur.mode } : p) }, h('span', { class: 'sw', 'aria-hidden': 'true', style: `--l:${v(false)};--d:${v(true)}` }), n); };
    const all = Object.entries(THEME_PRESETS), pals = all.filter(([, p]) => isPalette(p)), looks = all.filter(([, p]) => !isPalette(p));
    this.root.append(h('div', { class: 'p', role: 'group', 'aria-label': t('Presets') }, h('p', { class: 'cap', 'aria-hidden': 'true' }, t('Palettes')), ...pals.map(preset), ...(looks.length ? [h('p', { class: 'cap', 'aria-hidden': 'true' }, t('Complete looks')), ...looks.map(preset)] : [])), h('hk-alert', { id: 'w', tone: 'warn', hidden: true }), ...[...groups].map(([g, list], i) => h('hk-details', { summary: t(g), open: i < 2 }, h('div', { class: 'f' }, ...list))), h('div', { class: 'end' }, b('Reset', () => this.set({})), b('Export', save), b('Import', () => file.click()), file));
  }
  protected update() {
    const now = same(this.cur); this.root.querySelectorAll<HTMLElement>('[data-p]').forEach(b => b.setAttribute('pressed', String(same(THEME_PRESETS[b.dataset.p!]) === now)));
    this.root.querySelectorAll<any>('[data-k]').forEach(e => { const k = e.dataset.k, v = this.read(k); if ((THEME_SPEC as any)[k].kind === 'switch') e.checked = v; else if (JSON.stringify(e.value) !== JSON.stringify(v)) e.value = v; });
    const weak = ([['text', 'surface', 4.5], ['muted', 'surface', 4.5], ['accent', 'surface', 4.5], ['onAccent', 'accent', 4.5], ['edge', 'surface', 3]] as const).filter(([a, b, min]) => (contrast(this.read(a), this.read(b)) ?? 21) < min).map(([a, b]) => `${words(a)} / ${words(b)}`);
    const w = this.$('#w'), text = weak.length ? t('Hard to read: {0}', weak.join(', ')) : ''; if (text !== this.shape) { this.shape = text; w.textContent = text; } w.hidden = !text;
  }
}
define('hk-appearance', HkAppearance);
