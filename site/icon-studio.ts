// Icons page tools: the icon inspector (colour, size, stroke, turn, tile, export) and the Icon Studio (draw your own icon).
import { cleanSvg, iconDef, iconSvg, loadIcon, registerIcons } from '../src/ui/base';
import { toast } from '../src/ui/overlays';
import { copy, h, html } from './util';

const MINE = 'hk-my-icons';
type Saved = Record<string, { body: string; width: number; height: number }>;
export const myIcons = (): Saved => { try { return JSON.parse(localStorage.getItem(MINE) ?? '{}'); } catch { return {}; } };
const saveMine = (m: Saved) => { try { localStorage.setItem(MINE, JSON.stringify(m)); } catch { /* storage off */ } };
/** Make the icons saved in this browser usable everywhere on the site. */
export function loadMyIcons() { const m = myIcons(); if (Object.keys(m).length) registerIcons(m); }

const download = (name: string, blob: Blob) => { const a = h('a', { href: URL.createObjectURL(blob), download: name }) as HTMLAnchorElement; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
const safe = (n: string) => n.replace(/[^a-z0-9-]+/gi, '-');
export function downloadSvg(name: string, svg: string) { download(`${safe(name)}.svg`, new Blob([svg], { type: 'image/svg+xml' })); }
export async function downloadPng(name: string, svg: string, size = 512) {
  const img = new Image(), url = URL.createObjectURL(new Blob([svg.replace(/width="\d+" height="\d+"/, `width="${size}" height="${size}"`)], { type: 'image/svg+xml' }));
  await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
  const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d')!.drawImage(img, 0, 0, size, size); URL.revokeObjectURL(url);
  c.toBlob(b => b && download(`${safe(name)}.png`, b), 'image/png');
}

/** Big preview of one icon with every setting, the code for it, and downloads. */
export function iconInspector(onStudio: (name: string) => void) {
  const st = { name: 'tabler:rocket', color: '', size: 64, stroke: 0, rotate: 0, flip: '', background: '', shape: 'rounded' };
  const box = h('div', { class: 'insp', id: 'icon-inspector' }), prev = h('div', { class: 'insp-prev' }), title = h('code', { class: 'insp-name' });
  const color = h('hk-color', { label: 'Colour', size: 'sm', value: '#1d6b57', swatches: JSON.stringify(['#1d6b57', '#2a62b0', '#c2410c', '#b42318', '#7c3aed', '#0f766e', '#1f2937']) }) as any;
  const useColor = h('hk-switch', { label: 'Use this colour (off: text colour)' }) as any;
  const size = h('hk-slider', { label: 'Size', min: 12, max: 128, step: 4, value: 64, unit: 'px', size: 'sm' }) as any;
  const stroke = h('hk-slider', { label: 'Line width (0 = as drawn)', min: 0, max: 3, step: 0.25, value: 0, size: 'sm' }) as any;
  const rotate = h('hk-segmented', { label: 'Turn', size: 'sm', value: '0', options: JSON.stringify(['0', '90', '180', '270'].map(v => ({ value: v, label: v + '°' }))) }) as any;
  const flip = h('hk-segmented', { label: 'Mirror', size: 'sm', value: '', options: JSON.stringify([{ value: '', label: 'None' }, { value: 'h', label: 'Across' }, { value: 'v', label: 'Down' }, { value: 'hv', label: 'Both' }]) }) as any;
  const bg = h('hk-color', { label: 'Tile colour', size: 'sm', value: '#e6f2ee', swatches: JSON.stringify(['#e6f2ee', '#e8eefb', '#fdeee3', '#fde8e8', '#f1eafe', '#1f2937']) }) as any;
  const useBg = h('hk-switch', { label: 'Show a tile behind the icon' }) as any;
  const shape = h('hk-segmented', { label: 'Tile shape', size: 'sm', value: 'rounded', options: JSON.stringify(['rounded', 'circle', 'square']) }) as any;
  const snippet = h('hk-code', { language: 'html' }) as any, react = h('hk-code', { language: 'tsx' }) as any;
  const codeTabs = h('hk-tabs', { class: 'codes' }); codeTabs.append(h('hk-tab', { label: 'HTML', name: 'html' }, snippet), h('hk-tab', { label: 'React', name: 'react' }, react));
  const svgNow = () => iconSvg(st.name, { size: st.size, color: st.color || '#1f2937', stroke: st.stroke || undefined, background: st.background || undefined, radius: st.shape === 'circle' ? 50 : st.shape === 'square' ? 0 : 22, padding: st.background ? (iconDef(st.name)?.width ?? 24) * 0.25 : 0 });
  const acts = h('hk-stack', { row: true, wrap: true, gap: '8' },
    h('hk-button', { size: 'sm', icon: 'copy', id: 'insp-copy', onclick: () => copy(snippet.code, 'Copied the markup') }, 'Copy HTML'),
    h('hk-button', { size: 'sm', variant: 'outline', icon: 'download', id: 'insp-svg', onclick: () => downloadSvg(st.name, svgNow()) }, 'SVG'),
    h('hk-button', { size: 'sm', variant: 'outline', icon: 'image', id: 'insp-png', onclick: () => downloadPng(st.name, svgNow()) }, 'PNG'),
    h('hk-button', { size: 'sm', variant: 'soft', icon: 'edit', id: 'insp-studio', onclick: () => onStudio(st.name) }, 'Edit in Icon Studio'));
  const draw = () => {
    const attrs: [string, string | number][] = [['name', st.name], ...(st.size !== 16 ? [['size', st.size]] as any : []), ...(st.color ? [['color', st.color]] : []), ...(st.stroke ? [['stroke', st.stroke]] : []), ...(st.rotate ? [['rotate', st.rotate]] : []), ...(st.flip ? [['flip', st.flip]] : []), ...(st.background ? [['background', st.background], ['shape', st.shape]] : [])];
    const el = h('hk-icon', Object.fromEntries(attrs.map(([k, v]) => [k, String(v)]))); prev.replaceChildren(el); title.textContent = st.name;
    snippet.code = `<hk-icon ${attrs.map(([k, v]) => `${k}="${v}"`).join(' ')}></hk-icon>`;
    react.code = `import { Icon } from 'harborkit/react';\n\n<Icon ${attrs.map(([k, v]) => typeof v === 'number' ? `${k}={${v}}` : `${k}="${v}"`).join(' ')} />`;
  };
  const read = () => { st.color = useColor.checked ? color.value : ''; st.size = Number(size.value); st.stroke = Number(stroke.value); st.rotate = Number(rotate.value); st.flip = flip.value; st.background = useBg.checked ? bg.value : ''; st.shape = shape.value; draw(); };
  for (const c of [color, useColor, size, stroke, rotate, flip, bg, useBg, shape]) c.addEventListener('change', read);
  for (const c of [color, size, stroke]) c.addEventListener('input', read);
  for (const [c, on] of [[color, useColor], [bg, useBg]] as const) for (const ev of ['input', 'change']) c.addEventListener(ev, () => { on.checked = true; read(); });
  box.append(h('div', { class: 'insp-left' }, prev, title, acts), h('div', { class: 'insp-set' }, color, useColor, size, stroke, rotate, flip, bg, useBg, shape), h('div', { class: 'insp-code' }, codeTabs));
  draw();
  return { el: box, show(name: string) { st.name = name; loadIcon(name).then(draw); } };
}

type Tool = 'line' | 'poly' | 'rect' | 'ellipse' | 'free' | 'erase';
const TOOLS: [Tool, string, string][] = [['line', 'tabler:line', 'Line'], ['poly', 'tabler:vector-spline', 'Path (click points, double-click to end)'], ['rect', 'tabler:square', 'Rectangle'], ['ellipse', 'tabler:circle', 'Circle'], ['free', 'tabler:scribble', 'Freehand'], ['erase', 'tabler:eraser', 'Erase a shape']];

/** Draw an icon on a grid, or start from any icon, then save it to use on this site, or export it. */
export function iconStudio() {
  const S = { grid: 24, tool: 'line' as Tool, stroke: 2, fill: false, snap: 1, parts: [] as string[], undo: [] as string[][], redo: [] as string[][], color: '#1d6b57' };
  const PX = 384, root = h('div', { class: 'studio', id: 'icon-studio' });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'st-board'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Drawing board');
  const toolbar = h('div', { class: 'st-tools', role: 'toolbar', 'aria-label': 'Drawing tools' });
  const src = h('textarea', { class: 'st-src', rows: 6, spellcheck: 'false', 'aria-label': 'SVG markup of the icon' }) as HTMLTextAreaElement;
  const name = h('hk-input', { label: 'Name', size: 'sm', value: 'my-icon', hint: 'Saved as my-<name> in this browser' }) as any;
  const previews = h('div', { class: 'st-prev', role: 'group', 'aria-label': 'Preview at 16, 24, 32 and 48 pixels' });
  const mine = h('div', { class: 'st-mine' });
  const body = () => S.parts.join('\n');
  const push = () => { S.undo.push([...S.parts]); if (S.undo.length > 100) S.undo.shift(); S.redo = []; };
  const pt = (e: PointerEvent): [number, number] => { const r = svg.getBoundingClientRect(), k = S.grid / r.width, sn = S.snap || 0.01; const x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k; const q = (v: number) => Math.max(0, Math.min(S.grid, Math.round(v / sn) * sn)); return [+q(x).toFixed(2), +q(y).toFixed(2)]; };
  const paint = (extra = '') => {
    const g = S.grid, lines: string[] = []; for (let i = 0; i <= g; i++) lines.push(`M${i} 0V${g}M0 ${i}H${g}`);
    svg.setAttribute('viewBox', `0 0 ${g} ${g}`);
    svg.innerHTML = `<rect width="${g}" height="${g}" class="st-bg"/><path d="${lines.join('')}" class="st-grid"/><rect x="${g * .083}" y="${g * .083}" width="${g * .833}" height="${g * .833}" class="st-safe"/><g class="st-art" style="color:${S.color}">${S.parts.map((p, i) => `<g data-i="${i}">${cleanSvg(p)}</g>`).join('')}${extra}</g>`;
    if (document.activeElement !== src) src.value = body();
    const def = { body: body(), width: g, height: g }; registerIcons({ '_studio': def });
    previews.replaceChildren(...[16, 24, 32, 48].flatMap(s => [h('span', { class: 'st-tile' }, h('hk-icon', { name: '_studio', size: String(s), color: S.color })), h('span', { class: 'st-tile dark' }, h('hk-icon', { name: '_studio', size: String(s), color: '#e8f0ec' }))]));
    (toolbar.querySelector('#st-undo') as any).disabled = !S.undo.length; (toolbar.querySelector('#st-redo') as any).disabled = !S.redo.length;
  };
  const look = () => S.fill ? `fill="currentColor" stroke="none"` : `fill="none" stroke="currentColor" stroke-width="${S.stroke}" stroke-linecap="round" stroke-linejoin="round"`;
  const shape = (a: [number, number], b: [number, number], pts: [number, number][] = []): string => {
    const [x1, y1] = a, [x2, y2] = b, x = Math.min(x1, x2), y = Math.min(y1, y2), w = Math.abs(x2 - x1), hh = Math.abs(y2 - y1);
    if (S.tool === 'line') return `<path d="M${x1} ${y1}L${x2} ${y2}" ${look()}/>`;
    if (S.tool === 'rect') return `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${S.fill ? 0 : Math.min(2, w / 4, hh / 4).toFixed(2)}" ${look()}/>`;
    if (S.tool === 'ellipse') return `<ellipse cx="${(x1 + x2) / 2}" cy="${(y1 + y2) / 2}" rx="${w / 2}" ry="${hh / 2}" ${look()}/>`;
    return `<path d="M${pts.map(p => p.join(' ')).join('L')}" ${look()}/>`;
  };
  let lastTap = 0, start: [number, number] | null = null, free: [number, number][] = [], poly: [number, number][] = [];
  svg.addEventListener('pointerdown', e => {
    if (e.button) return; const p = pt(e);
    if (S.tool === 'erase') { const g = (e.target as Element).closest('[data-i]') as SVGGElement | null; if (g) { push(); S.parts.splice(+g.dataset.i!, 1); paint(); } return; }
    if (S.tool === 'poly') { const now = performance.now(), l = poly[poly.length - 1]; if (l && now - lastTap < 450 && l[0] === p[0] && l[1] === p[1]) { endPoly(); return; } lastTap = now; poly.push(p); paint(shape(poly[0], p, [...poly])); return; }
    svg.setPointerCapture(e.pointerId); start = p; free = [p];
  });
  svg.addEventListener('pointermove', e => {
    const p = pt(e);
    if (S.tool === 'poly' && poly.length) { paint(shape(poly[0], p, [...poly, p])); return; }
    if (!start) return; if (S.tool === 'free') { const l = free[free.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) >= Math.max(.25, S.snap)) free.push(p); paint(shape(start, p, free)); } else paint(shape(start, p));
  });
  svg.addEventListener('pointerup', e => { if (!start) return; const p = pt(e), a = start; start = null; if (S.tool !== 'free' && a[0] === p[0] && a[1] === p[1]) { paint(); return; } push(); S.parts.push(S.tool === 'free' ? shape(a, p, free) : shape(a, p)); paint(); });
  const endPoly = () => { if (poly.length > 1) { push(); S.parts.push(shape(poly[0], poly[poly.length - 1], poly)); } poly = []; paint(); };
  root.addEventListener('keydown', e => { if (e.target === src) return; if (S.tool === 'poly' && (e.key === 'Enter' || e.key === 'Escape')) { if (e.key === 'Escape') poly = []; endPoly(); } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); (e.shiftKey ? redo : undo)(); } });
  const undo = () => { if (!S.undo.length) return; S.redo.push([...S.parts]); S.parts = S.undo.pop()!; paint(); };
  const redo = () => { if (!S.redo.length) return; S.undo.push([...S.parts]); S.parts = S.redo.pop()!; paint(); };
  const toolBtns = TOOLS.map(([t, ic, label]) => h('hk-button', { size: 'sm', variant: 'outline', shape: 'square', icon: ic, label, title: label, 'data-tool': t, pressed: String(t === S.tool), onclick: () => { S.tool = t; poly = []; toolBtns.forEach(b => b.setAttribute('pressed', String(b.dataset.tool === t))); paint(); } }));
  toolbar.append(...toolBtns,
    h('hk-button', { size: 'sm', variant: 'outline', shape: 'square', icon: 'tabler:arrow-back-up', label: 'Undo', title: 'Undo (Ctrl+Z)', id: 'st-undo', onclick: undo }),
    h('hk-button', { size: 'sm', variant: 'outline', shape: 'square', icon: 'tabler:arrow-forward-up', label: 'Redo', title: 'Redo (Ctrl+Shift+Z)', id: 'st-redo', onclick: redo }),
    h('hk-button', { size: 'sm', variant: 'plain', tone: 'danger', icon: 'close', id: 'st-clear', onclick: () => { if (!S.parts.length) return; push(); S.parts = []; paint(); } }, 'Clear'));
  const opt = (el: any, ev: string, f: (v: any) => void) => { el.addEventListener(ev, (e: CustomEvent) => { f(e.detail); paint(); }); return el; };
  const settings = h('div', { class: 'st-set' },
    opt(h('hk-segmented', { label: 'Grid', size: 'sm', value: '24', options: JSON.stringify(['16', '24', '32']) }), 'change', v => { S.grid = +v; }),
    opt(h('hk-segmented', { label: 'Snap', size: 'sm', value: '1', options: JSON.stringify([{ value: '1', label: '1' }, { value: '0.5', label: '½' }, { value: '0', label: 'Off' }]) }), 'change', v => { S.snap = +v; }),
    opt(h('hk-slider', { label: 'Line width', size: 'sm', min: 0.5, max: 4, step: 0.25, value: 2 }), 'change', v => { S.stroke = +v; }),
    opt(h('hk-switch', { label: 'Filled shapes' }), 'change', v => { S.fill = !!v; }),
    opt(h('hk-color', { label: 'Colour', size: 'sm', value: S.color }), 'change', v => { S.color = v; }));
  src.addEventListener('input', () => { S.parts = src.value.trim() ? [src.value] : []; paint(); });
  src.addEventListener('change', () => { push(); S.parts = src.value.trim() ? [src.value] : []; paint(); });
  const drawMine = () => { const m = myIcons(); mine.replaceChildren(...(Object.keys(m).length ? Object.keys(m).sort().map(n => h('span', { class: 'st-chip' }, h('hk-icon', { name: n, size: '20' }), h('code', {}, n),
    h('hk-button', { size: 'sm', variant: 'plain', shape: 'square', icon: 'edit', label: `Edit ${n}`, onclick: () => api.open(n) }),
    h('hk-button', { size: 'sm', variant: 'plain', shape: 'square', icon: 'trash', tone: 'danger', label: `Delete ${n}`, onclick: () => { const all = myIcons(); delete all[n]; saveMine(all); drawMine(); } }))) : [h('span', { class: 'st-none' }, 'Icons you save appear here and work in every component on this site, for example <hk-button icon="my-icon">.')])); };
  const svgOut = () => `<svg xmlns="http://www.w3.org/2000/svg" width="${S.grid}" height="${S.grid}" viewBox="0 0 ${S.grid} ${S.grid}" color="${S.color}">${cleanSvg(body())}</svg>`;
  const nm = () => 'my-' + String(name.value || 'icon').toLowerCase().replace(/^my-/, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
  const draft = () => ({ body: body(), width: S.grid, height: S.grid });
  const codeOut = () => `import { registerIcons } from 'harborkit';\n\nregisterIcons({\n  '${nm()}': ${JSON.stringify({ width: S.grid, height: S.grid, body: body() })},\n});`;
  const actions = h('hk-stack', { row: true, wrap: true, gap: '8' },
    h('hk-button', { size: 'sm', icon: 'check', id: 'st-save', onclick: () => { if (!S.parts.length) return; const n = nm(), all = myIcons(); all[n] = draft(); saveMine(all); registerIcons({ [n]: all[n] }); drawMine(); toast(`Saved as ${n}`, { tone: 'good' }); } }, 'Save to my icons'),
    h('hk-button', { size: 'sm', variant: 'outline', icon: 'download', id: 'st-svg', onclick: () => downloadSvg(nm(), svgOut()) }, 'SVG'),
    h('hk-button', { size: 'sm', variant: 'outline', icon: 'image', id: 'st-png', onclick: () => downloadPng(nm(), svgOut()) }, 'PNG'),
    h('hk-button', { size: 'sm', variant: 'outline', icon: 'code', id: 'st-code', onclick: () => copy(codeOut(), 'Copied the registerIcons code') }, 'Copy code'));
  root.append(html(`<p class="st-help">Pick a tool and draw on the grid. Lines snap to the grid; the dashed square is the safe area. Start from any icon with <b>Edit in Icon Studio</b> above, or type SVG markup below. Use <code>currentColor</code> so the icon follows the colour it is given.</p>`),
    h('div', { class: 'st-main' }, h('div', { class: 'st-left' }, toolbar, h('div', { class: 'st-wrap', style: `max-width:${PX}px`, tabindex: '0', 'aria-label': 'Drawing board. Enter ends a path, Ctrl+Z undoes.' }, svg)), h('div', { class: 'st-right' }, settings, h('div', { class: 'st-sub' }, 'Preview'), previews, name, actions, h('div', { class: 'st-sub' }, 'My icons'), mine)),
    h('details', { class: 'st-adv' }, h('summary', {}, 'SVG markup'), src));
  const api = {
    el: root,
    /** Load an icon into the board as the starting drawing. */
    async open(n: string) {
      await loadIcon(n); const d = iconDef(n); if (!d) return; push();
      const w = d.width ?? 24, k = S.grid / w; S.parts = [k === 1 ? d.body : `<g transform="scale(${+k.toFixed(4)})">${d.body}</g>`];
      if (n.startsWith('my-')) name.value = n.slice(3); paint(); root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
  };
  paint(); drawMine();
  return api;
}
