import { FIELD, FIELD_PROPS, Field, Hk, define, h, icon, isServer, stop, t, th } from './base';

const reduced = () => !isServer && matchMedia('(prefers-reduced-motion: reduce)').matches;
const SVGNS = 'http://www.w3.org/2000/svg';
/** Build an SVG element. Text is set as text. */
function sv(tag: string, a: Record<string, any> = {}, ...kids: (Node | string | null | false | undefined)[]): SVGElement {
  const e = document.createElementNS(SVGNS, tag) as SVGElement;
  for (const k in a) if (a[k] !== undefined && a[k] !== null && a[k] !== false) e.setAttribute(k, String(a[k]));
  for (const c of kids) if (c || c === '') e.append(c);
  return e;
}
/** A 16px stroke icon from path data, for glyphs this file needs that are not in the shared set. */
function glyph(d: string, size = 16) { const s = sv('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, sv('path', { d })); return s; }
const SR = `.sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}`;
const r1 = (v: number) => Math.round(v * 10) / 10;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Live region for screen readers; repeated text is still read. */
function say(el: HTMLElement, text: string) { el.textContent = text + (el.textContent?.endsWith(' ') ? '' : ' '); }
/** Slide elements from where they were to where `move` puts them. */
function flip(els: Element[], move: () => void, ms = 180) {
  const before = new Map(els.map(e => [e, e.getBoundingClientRect()]));
  move();
  if (reduced()) return;
  for (const [e, r] of before) {
    e.getAnimations().forEach(a => a.cancel()); const n = e.getBoundingClientRect(), dx = r.left - n.left, dy = r.top - n.top;
    if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
}

// ---- Chart -------------------------------------------------------------------------
function nice(x: number, round: boolean) {
  const e = Math.floor(Math.log10(x)), f = x / 10 ** e;
  const n = round ? (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) : f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return n * 10 ** e;
}
/** Round axis steps (1, 2 or 5 times a power of ten) that cover `lo` to `hi` in about `count` ticks. */
export function niceTicks(lo: number, hi: number, count = 5): number[] {
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
  if (lo > hi) [lo, hi] = [hi, lo];
  if (lo === hi) { if (lo > 0) lo = 0; else if (hi < 0) hi = 0; else hi = 1; }
  const step = nice(nice(hi - lo, false) / Math.max(1, count - 1), true), dec = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  const out: number[] = [];
  for (let v = Math.floor(lo / step + 1e-9) * step; v <= Math.ceil(hi / step - 1e-9) * step + step / 2; v += step) out.push(+v.toFixed(dec) || 0);
  return out;
}
/** A line through the points: straight, or smooth without overshooting (monotone cubic). */
function curve(p: [number, number][], smooth: boolean): string {
  if (!p.length) return '';
  if (!smooth || p.length < 3) return p.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)},${r1(y)}`).join('');
  const n = p.length, d: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) d[i] = (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0] || 1);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (!d[i]) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b; if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; } }
  let out = `M${r1(p[0][0])},${r1(p[0][1])}`;
  for (let i = 0; i < n - 1; i++) { const [x0, y0] = p[i], [x1, y1] = p[i + 1], dx = (x1 - x0) / 3; out += `C${r1(x0 + dx)},${r1(y0 + m[i] * dx)},${r1(x1 - dx)},${r1(y1 - m[i + 1] * dx)},${r1(x1)},${r1(y1)}`; }
  return out;
}
export interface ChartSeries { name: string; values: (number | null)[]; color?: string }
export interface ChartData { labels?: string[]; series: ChartSeries[] }
export type ChartType = 'line' | 'area' | 'bar' | 'pie' | 'donut' | 'sparkline';
type Pt = { el: SVGElement; s: number; i: number; x: number; y: number };

/** Line, area, bar, pie, donut and sparkline charts drawn as SVG, with a legend, tooltips, keyboard access and a table for screen readers. */
export class HkChart extends Hk {
  static props = { type: ['s', 'line'], data: ['j'], colors: ['j'], stacked: ['b'], smooth: ['b'], height: ['n'], label: ['s'], unit: ['s'], legend: ['s', 'bottom'], min: ['n'], max: ['n'] } as any;
  static css = SR + `:host{display:block;--c0:var(--hk-chart-1,var(--hk-accent));--c1:var(--hk-chart-2,var(--hk-info));--c2:var(--hk-chart-3,var(--hk-warn));--c3:var(--hk-chart-4,light-dark(#7a4fb5,#c3a5ee));--c4:var(--hk-chart-5,var(--hk-danger));--c5:var(--hk-chart-6,light-dark(#1f7a8c,#86cfdf));--c6:var(--hk-chart-7,light-dark(#a8467a,#f0a0c8));--c7:var(--hk-chart-8,var(--hk-muted))}
:host([type=sparkline]){display:inline-block;width:120px;vertical-align:middle}:host([type=sparkline]) .cap{display:none}.w{display:flex;flex-direction:column}.cap{margin-bottom:8px;font-weight:600}.cap:empty{display:none}
.plot{position:relative;min-width:0;height:var(--ch,240px)}svg{display:block;width:100%;height:100%;overflow:visible;touch-action:pan-y}.ax{font-size:12px;fill:var(--hk-muted);font-variant-numeric:tabular-nums}.gl{stroke:var(--hk-line)}.zl{stroke:var(--hk-edge)}
.ln{fill:none;stroke-width:2.25;stroke-linejoin:round;stroke-linecap:round}.ar{stroke:none;opacity:.16}.stk .ar{opacity:.5}.sp .ln{stroke-width:1.75}.sp .ar{opacity:.14}
.pt{cursor:pointer;outline:none}circle.pt{fill:var(--hk-surface);stroke-width:2}.dense circle.pt:not(.on):not(:focus){opacity:0}rect.pt{transition:opacity var(--hk-duration)}.dim rect.pt:not(.on),.dim path.sl:not(.on){opacity:.55}
.pt:focus-visible{stroke:var(--hk-text);stroke-width:3}path.sl{stroke:var(--hk-surface);stroke-width:2;transition:transform var(--hk-duration)}.gd{stroke:var(--hk-edge);stroke-dasharray:3 3;pointer-events:none}.bd{fill:color-mix(in srgb,var(--hk-text) 6%,transparent);pointer-events:none}
.tot{font-size:22px;font-weight:650;fill:var(--hk-text)}.tl{font-size:12px;fill:var(--hk-muted)}
.anim .ln{stroke-dasharray:1;animation:draw calc(var(--hk-duration) * 6) ease-out both}.anim .ar,.anim circle.pt{animation:fade calc(var(--hk-duration) * 6) ease-out both}.anim rect.pt{transform-box:fill-box;transform-origin:50% 100%;animation:grow calc(var(--hk-duration) * 4) cubic-bezier(.2,.8,.2,1) both}.anim rect.pt.neg{transform-origin:50% 0}.anim .pie{animation:spin calc(var(--hk-duration) * 5) cubic-bezier(.2,.8,.2,1) both;transform-box:fill-box;transform-origin:50% 50%}
@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@keyframes fade{from{opacity:0}}@keyframes grow{from{transform:scaleY(0)}}@keyframes spin{from{opacity:0;transform:rotate(-40deg) scale(.85)}}
.tip{position:absolute;z-index:2;top:0;left:0;min-width:120px;padding:8px 10px;pointer-events:none;font-size:.9em;white-space:nowrap;background:var(--hk-surface);border:1px solid var(--hk-line);border-radius:var(--hk-radius);box-shadow:var(--hk-sh-2)}.tip b{display:block;margin-bottom:4px}.tip div{display:flex;align-items:center;gap:8px}.tip div span{margin-inline-start:auto;padding-inline-start:14px;font-weight:600;font-variant-numeric:tabular-nums}
.sw{display:inline-block;flex:none;width:10px;height:10px;border-radius:3px}.lg{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 14px;margin-top:10px}.lg:empty{display:none}:host([legend=top]) .lg{order:-1;margin:0 0 10px}:host([legend=none]) .lg{display:none}
.lg button{display:inline-flex;align-items:center;gap:7px;padding:2px 6px;border-radius:4px;font-size:.93em}.lg button:hover{background:color-mix(in srgb,var(--hk-text) 7%,transparent)}.lg button[aria-pressed=false]{color:color-mix(in srgb,var(--hk-text) 55%,var(--hk-muted));text-decoration:line-through}.lg button[aria-pressed=false] .sw{opacity:.3}`;
  /** `line`, `area`, `bar`, `pie`, `donut` or `sparkline`. */ declare type: ChartType;
  /** `{ labels, series: [{ name, values, color }] }`. A plain list of numbers also works (one series). */ declare data: ChartData | number[] | undefined;
  /** CSS colours for the series (or slices) in order; the default palette follows the theme. Set `--hk-chart-1` to `--hk-chart-8` to change it everywhere. */ declare colors: string[] | undefined;
  /** Bars and areas: stack the series instead of placing them side by side. */ declare stacked: boolean;
  /** Lines and areas: smooth curves that never overshoot the data. */ declare smooth: boolean;
  /** Height in pixels. Defaults to 240 (36 for a sparkline). */ declare height: number | undefined;
  /** Title above the chart, also its accessible name. */ declare label: string;
  /** Written after every value, such as ` kg` or `%`. */ declare unit: string;
  /** Where the legend sits: `bottom`, `top` or `none`. Click an entry to hide that series. */ declare legend: 'bottom' | 'top' | 'none';
  /** Lowest value on the axis; defaults to fit the data (and 0 for bars and areas). */ declare min: number | undefined;
  /** Highest value on the axis. */ declare max: number | undefined;
  private off = new Set<number>(); private pts: Pt[] = []; private cur = 0; private key = ''; private ro?: ResizeObserver; private w = 0;
  private geo: { kind: 'xy' | 'pie'; n: number; x: (i: number) => number; band: number; left: number; right: number; top: number; bottom: number } | null = null;
  protected build() {
    this.root.innerHTML = '<div class="w"><div class="cap" part="label"></div><div class="plot" part="plot"></div><div class="lg" role="group"></div></div><div class="sr"><table></table></div>';
    const plot = this.$('.plot');
    plot.addEventListener('pointermove', e => this.hover(e)); plot.addEventListener('pointerleave', () => { if (!this.root.activeElement) this.hide(); });
    plot.addEventListener('focusin', e => { const i = this.pts.findIndex(p => p.el === e.target); if (i >= 0) { this.cur = i; this.rove(); this.show(this.pts[i].i, this.pts[i].s); } });
    plot.addEventListener('focusout', () => queueMicrotask(() => { if (!this.root.activeElement) this.hide(); }));
    plot.addEventListener('keydown', e => this.key2(e));
    this.$('.lg').addEventListener('click', e => { const b = (e.target as Element).closest<HTMLElement>('[data-i]'); if (b) this.toggle(+b.dataset.i!); });
  }
  protected mounted() { this.ro ??= new ResizeObserver(() => { const w = this.$('.plot').clientWidth; if (w !== this.w) { this.w = w; this.draw(false); } }); this.ro.observe(this); }
  protected unmounted() { this.ro?.disconnect(); }
  private norm(): ChartData {
    const d = this.data as any;
    if (Array.isArray(d)) return { labels: d.map((_, i) => String(i + 1)), series: [{ name: this.label, values: d }] };
    if (d && Array.isArray(d.values)) return { labels: d.labels, series: [{ name: this.label, values: d.values }] };
    const series = Array.isArray(d?.series) ? d.series.map((s: any, i: number) => ({ name: String(s?.name ?? `${t('Series')} ${i + 1}`), values: Array.isArray(s?.values) ? s.values.map((v: any) => (v === null || v === undefined || v === '' || !Number.isFinite(+v) ? null : +v)) : [], color: s?.color })) : [];
    const n = Math.max(0, ...series.map((s: ChartSeries) => s.values.length));
    return { labels: Array.from({ length: n }, (_, i) => String(d?.labels?.[i] ?? i + 1)), series };
  }
  private get pie() { return this.type === 'pie' || this.type === 'donut'; }
  private color(i: number, s?: ChartSeries) { return s?.color || this.colors?.[i] || `var(--c${i % 8})`; }
  private static nf = new Map<string, Intl.NumberFormat>();
  private fmt(v: number | null, short = false) { if (v === null) return '–'; const c = short && Math.abs(v) >= 10000 ? 'c' : 'n', m = HkChart.nf; if (!m.has(c)) m.set(c, new Intl.NumberFormat(undefined, c === 'c' ? { notation: 'compact', maximumFractionDigits: 1 } : { maximumFractionDigits: 2 })); return m.get(c)!.format(v) + (short ? '' : this.unit); }
  /** Show or hide one series (one slice in a pie), as clicking its legend entry does. */
  toggle(index: number, show?: boolean) {
    const on = show ?? this.off.has(index); if (on) this.off.delete(index); else this.off.add(index);
    const d = this.norm(), name = this.pie ? d.labels?.[index] : d.series[index]?.name;
    this.emit('toggle', { index, name, visible: on }); this.draw(false);
  }
  protected update() {
    const k = JSON.stringify([this.type, this.data, this.stacked]); const anim = k !== this.key; if (k !== this.key) { this.key = k; this.off.clear(); this.cur = 0; }
    this.$('.cap').textContent = this.label; this.$('.plot').style.setProperty('--ch', `${this.height || (this.type === 'sparkline' ? 36 : 240)}px`);
    this.w = this.$('.plot').clientWidth; this.draw(anim && !reduced());
  }
  private draw(anim: boolean) {
    if (!this.isConnected) return;
    const d = this.norm(), plot = this.$('.plot'), W = plot.clientWidth, H = this.height || (this.type === 'sparkline' ? 36 : 240), spark = this.type === 'sparkline';
    this.table(d); this.legendDraw(d); this.hide(); this.pts = [];
    if (!W) { plot.replaceChildren(); return; }
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: `${anim ? 'anim ' : ''}${spark ? 'sp' : ''}`, role: spark ? 'img' : 'group', 'aria-label': this.label || t('Chart') });
    if (this.pie) this.drawPie(svg, d, W, H); else this.drawXY(svg, d, W, H, spark);
    const tip = h('div', { class: 'tip', 'aria-hidden': 'true', hidden: true });
    plot.replaceChildren(svg, tip); this.rove();
  }
  private drawXY(svg: SVGElement, d: ChartData, W: number, H: number, spark: boolean) {
    const n = d.labels!.length, vis = d.series.map((_, i) => i).filter(i => !this.off.has(i)), bar = this.type === 'bar', area = this.type === 'area', stack = this.stacked && (bar || area);
    // stacked totals per category: the top and bottom of each piece
    const lo: number[][] = [], hi: number[][] = [];
    if (stack) { const pos = new Array(n).fill(0), neg = new Array(n).fill(0); for (const s of vis) { lo[s] = []; hi[s] = []; for (let i = 0; i < n; i++) { const v = d.series[s].values[i] ?? 0; if (v >= 0 || area) { lo[s][i] = pos[i]; pos[i] += v; hi[s][i] = pos[i]; } else { hi[s][i] = neg[i]; neg[i] += v; lo[s][i] = neg[i]; } } } }
    const all = stack ? vis.flatMap(s => [...lo[s], ...hi[s]]) : vis.flatMap(s => d.series[s].values.filter((v): v is number => v !== null));
    let a = all.length ? Math.min(...all) : 0, b = all.length ? Math.max(...all) : 1;
    if (bar || area) { a = Math.min(a, 0); b = Math.max(b, 0); }
    if (this.min !== undefined && !Number.isNaN(this.min)) a = this.min; if (this.max !== undefined && !Number.isNaN(this.max)) b = this.max;
    const ticks = spark ? [a, b === a ? a + 1 : b] : niceTicks(a, b, H < 180 ? 4 : 5), y0 = ticks[0], y1 = ticks[ticks.length - 1];
    const tl = spark ? [] : ticks.map(v => this.fmt(v, true)), padL = spark ? 3 : Math.max(...tl.map(s => s.length)) * 7 + 14, padR = spark ? 3 : 14, padT = spark ? 3 : 10, padB = spark ? 3 : 26;
    const pw = Math.max(1, W - padL - padR), ph = Math.max(1, H - padT - padB), band = pw / Math.max(1, n);
    const X = (i: number) => (bar ? padL + (i + 0.5) * band : n < 2 ? padL + pw / 2 : padL + (i * pw) / (n - 1)), Y = (v: number) => padT + ph - ((v - y0) / (y1 - y0 || 1)) * ph;
    this.geo = { kind: 'xy', n, x: X, band: bar ? band : n < 2 ? pw : pw / (n - 1), left: padL, right: W - padR, top: padT, bottom: H - padB };
    const g = sv('g', { class: stack ? 'stk' : '' }); svg.append(g);
    if (!spark) {
      const grid = sv('g', { 'aria-hidden': 'true' });
      ticks.forEach((v, k) => { const y = r1(Y(v)); grid.append(sv('line', { class: v === 0 ? 'zl' : 'gl', x1: padL, x2: W - padR, y1: y, y2: y }), sv('text', { class: 'ax', x: padL - 8, y, 'text-anchor': 'end', 'dominant-baseline': 'middle' }, tl[k])); });
      const longest = Math.max(1, ...d.labels!.map(l => l.length)), every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(pw / (longest * 7 + 14)))));
      d.labels!.forEach((l, i) => { if (i % every === 0) grid.append(sv('text', { class: 'ax', x: r1(X(i)), y: H - padB + 17, 'text-anchor': !bar && n > 1 && i === 0 ? 'start' : !bar && n > 1 && i === n - 1 ? 'end' : 'middle' }, l)); });
      g.append(grid);
    }
    const zero = Y(clamp(0, y0, y1));
    if (bar) {
      const inner = band * (vis.length > 1 && !stack ? 0.78 : 0.62), bw = stack ? inner : inner / Math.max(1, vis.length);
      vis.forEach((s, j) => { const ser = d.series[s], c = this.color(s, ser); for (let i = 0; i < n; i++) {
        const v = ser.values[i]; if (v === null || v === undefined) continue;
        const top = stack ? Y(hi[s][i]) : Math.min(Y(v), zero), bot = stack ? Y(lo[s][i]) : Math.max(Y(v), zero), x = padL + i * band + (band - inner) / 2 + (stack ? 0 : j * bw);
        const el = sv('rect', { class: `pt${v < 0 ? ' neg' : ''}`, x: r1(x + (stack ? 0 : 1)), y: r1(top), width: r1(Math.max(1, bw - (stack ? 0 : 2))), height: r1(Math.max(v ? 1 : 0, bot - top)), rx: Math.min(3, bw / 4), fill: c, tabindex: -1, role: 'img', 'aria-label': `${ser.name}, ${d.labels![i]}: ${this.fmt(v)}` });
        g.append(el); this.pts.push({ el, s, i, x: x + bw / 2, y: top });
      } });
    } else {
      const dense = n > 40 || spark;
      if (dense) g.classList.add('dense');
      for (const s of vis) {
        const ser = d.series[s], c = this.color(s, ser), top: [number, number][][] = [[]], bottom: [number, number][][] = [[]];
        for (let i = 0; i < n; i++) { const v = ser.values[i]; if ((v === null || v === undefined) && !stack) { if (top[top.length - 1].length) { top.push([]); bottom.push([]); } continue; } top[top.length - 1].push([X(i), stack ? Y(hi[s][i]) : Y(v!)]); bottom[bottom.length - 1].push([X(i), stack ? Y(lo[s][i]) : zero]); }
        top.forEach((seg, k) => {
          if (!seg.length) return;
          if (area || spark) { const base = bottom[k].slice().reverse(), back = stack ? curve(base, this.smooth).replace(/^M/, 'L') : `L${r1(seg[seg.length - 1][0])},${r1(zero)}L${r1(seg[0][0])},${r1(zero)}`; g.append(sv('path', { class: 'ar', d: curve(seg, this.smooth) + back + 'Z', fill: c, 'aria-hidden': 'true' })); }
          g.append(sv('path', { class: 'ln', d: seg.length === 1 ? `M${r1(seg[0][0])},${r1(seg[0][1])}h.1` : curve(seg, this.smooth), stroke: c, pathLength: 1, 'aria-hidden': 'true' }));
        });
        for (let i = 0; i < n; i++) { const v = ser.values[i]; if (v === null || v === undefined) continue; const y = stack ? Y(hi[s][i]) : Y(v), el = sv('circle', { class: 'pt', cx: r1(X(i)), cy: r1(y), r: spark ? 2.5 : 3.5, stroke: c, tabindex: spark ? undefined : -1, role: spark ? undefined : 'img', 'aria-label': spark ? undefined : `${ser.name}, ${d.labels![i]}: ${this.fmt(v)}` }); g.append(el); this.pts.push({ el, s, i, x: X(i), y }); }
      }
      if (spark && this.pts.length) this.pts[this.pts.length - 1].el.classList.add('on');
    }
  }
  private drawPie(svg: SVGElement, d: ChartData, W: number, H: number) {
    const vals = (d.series[0]?.values ?? []).map(v => Math.max(0, v ?? 0)), total = vals.reduce((a, v, i) => a + (this.off.has(i) ? 0 : v), 0);
    const R = Math.max(10, Math.min(W, H) / 2 - 6), cx = W / 2, cy = H / 2, ri = this.type === 'donut' ? R * 0.6 : 0, g = sv('g', { class: 'pie' });
    this.geo = { kind: 'pie', n: vals.length, x: () => cx, band: 0, left: 0, right: W, top: 0, bottom: H };
    let at = -Math.PI / 2; const P = (r: number, a: number) => `${r1(cx + r * Math.cos(a))},${r1(cy + r * Math.sin(a))}`;
    vals.forEach((v, i) => {
      if (this.off.has(i) || !v || !total) return;
      const sweep = (v / total) * Math.PI * 2, a2 = at + Math.min(sweep, Math.PI * 2 - 1e-4), big = sweep > Math.PI ? 1 : 0, mid = at + sweep / 2;
      const path = `M${P(R, at)}A${r1(R)},${r1(R)} 0 ${big} 1 ${P(R, a2)}` + (ri ? `L${P(ri, a2)}A${r1(ri)},${r1(ri)} 0 ${big} 0 ${P(ri, at)}Z` : `L${r1(cx)},${r1(cy)}Z`);
      const el = sv('path', { class: 'pt sl', d: path, fill: this.color(i), tabindex: -1, role: 'img', 'aria-label': `${d.labels![i]}: ${this.fmt(v)} (${Math.round((v / total) * 100)}%)`, 'data-mid': mid });
      g.append(el); this.pts.push({ el, s: 0, i, x: cx + R * 0.7 * Math.cos(mid), y: cy + R * 0.7 * Math.sin(mid) }); at += sweep;
    });
    if (!total) g.append(sv('circle', { cx, cy, r: R, fill: 'none', class: 'gl' }));
    svg.append(g);
    if (ri) svg.append(sv('text', { class: 'tot', x: cx, y: cy - 4, 'text-anchor': 'middle', 'aria-hidden': 'true' }, this.fmt(total)), sv('text', { class: 'tl', x: cx, y: cy + 16, 'text-anchor': 'middle', 'aria-hidden': 'true' }, t('Total')));
  }
  private legendDraw(d: ChartData) {
    const lg = this.$('.lg'), names = this.pie ? d.labels! : d.series.map(s => s.name), show = this.type !== 'sparkline' && (this.pie || d.series.length > 1);
    lg.setAttribute('aria-label', t('Legend'));
    lg.replaceChildren(...(show ? names.map((nm, i) => h('button', { type: 'button', 'data-i': i, 'aria-pressed': String(!this.off.has(i)) }, h('span', { class: 'sw', style: `background:${this.color(i, this.pie ? undefined : d.series[i])}` }), nm)) : []));
  }
  private table(d: ChartData) {
    const tb = this.$('table'), cap = h('caption', {}, this.label || t('Chart'));
    if (this.pie) { tb.replaceChildren(cap, h('tbody', {}, ...d.labels!.map((l, i) => h('tr', {}, h('th', { scope: 'row' }, l), h('td', {}, this.fmt(d.series[0]?.values[i] ?? null)))))); return; }
    tb.replaceChildren(cap, h('thead', {}, h('tr', {}, h('td', {}), ...d.labels!.map(l => h('th', { scope: 'col' }, l)))), h('tbody', {}, ...d.series.map(s => h('tr', {}, h('th', { scope: 'row' }, s.name), ...d.labels!.map((_, i) => h('td', {}, this.fmt(s.values[i] ?? null)))))));
  }
  private rove() { const sp = this.type === 'sparkline', at = Math.min(this.cur, this.pts.length - 1); this.pts.forEach((p, k) => { if (sp) p.el.removeAttribute('tabindex'); else p.el.setAttribute('tabindex', k === at ? '0' : '-1'); }); }
  private hover(e: PointerEvent) {
    const g = this.geo; if (!g || !this.pts.length) return;
    if (g.kind === 'pie') { const p = this.pts.find(q => q.el === e.target); if (p) this.show(p.i, 0); else this.hide(); return; }
    const r = this.$('.plot').getBoundingClientRect(), x = e.clientX - r.left;
    if (x < g.left - 4 || x > g.right + 4) { this.hide(); return; }
    const i = clamp(this.type === 'bar' ? Math.floor((x - g.left) / g.band) : Math.round((x - g.left) / (g.band || 1)), 0, g.n - 1);
    const s = (e.target as Element).closest?.('.pt') ? this.pts.find(q => q.el === e.target)?.s : undefined; this.show(i, s);
  }
  private show(i: number, s?: number) {
    const d = this.norm(), g = this.geo, plot = this.$('.plot'), tip = this.$('.tip'), svg = plot.querySelector('svg'); if (!g || !svg || !tip) return;
    svg.querySelectorAll('.gd,.bd').forEach(x => x.remove());
    const at = this.pts.filter(p => p.i === i && (g.kind !== 'pie' || p.s === 0));
    this.pts.forEach(p => { const on = at.includes(p); p.el.classList.toggle('on', on); if (p.el.localName === 'circle') p.el.setAttribute('r', on ? (this.type === 'sparkline' ? '3.5' : '5') : this.type === 'sparkline' ? '2.5' : '3.5'); if (g.kind === 'pie') { const m = +(p.el.dataset.mid ?? 0); p.el.setAttribute('transform', on ? `translate(${r1(Math.cos(m) * 6)},${r1(Math.sin(m) * 6)})` : ''); } });
    svg.classList.toggle('dim', g.kind === 'pie' || this.type === 'bar');
    if (!at.length) { this.hide(); return; }
    if (g.kind === 'xy') { const x = g.x(i); svg.querySelector('g')!.prepend(this.type === 'bar' ? sv('rect', { class: 'bd', x: r1(x - g.band / 2), y: g.top, width: r1(g.band), height: r1(g.bottom - g.top) }) : sv('line', { class: 'gd', x1: r1(x), x2: r1(x), y1: g.top, y2: g.bottom })); }
    const rows = g.kind === 'pie' ? [h('div', {}, h('i', { class: 'sw', style: `background:${this.color(i)}` }), d.labels![i], h('span', {}, this.fmt(d.series[0].values[i])))]
      : d.series.map((ser, k) => (this.off.has(k) ? null : h('div', { style: s === k ? 'font-weight:600' : '' }, h('i', { class: 'sw', style: `background:${this.color(k, ser)}` }), ser.name, h('span', {}, this.fmt(ser.values[i] ?? null))))).filter(Boolean) as HTMLElement[];
    const total = g.kind === 'pie' ? (d.series[0]?.values ?? []).reduce<number>((a, v, k) => a + (this.off.has(k) ? 0 : Math.max(0, v ?? 0)), 0) : 0;
    tip.replaceChildren(h('b', {}, g.kind === 'pie' ? `${Math.round(((d.series[0].values[i] ?? 0) / (total || 1)) * 100)}%` : d.labels![i]), ...rows); tip.hidden = false;
    const px = g.kind === 'pie' ? at[0].x : g.x(i), py = Math.min(...at.map(p => p.y)), W = plot.clientWidth, tw = tip.offsetWidth, th2 = tip.offsetHeight;
    let left = px - tw / 2, top = py - th2 - 12; left = clamp(left, -4, Math.max(-4, W - tw + 4)); if (top < -th2 / 2) top = py + 14;
    tip.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`;
  }
  private hide() { const tip = this.root.querySelector<HTMLElement>('.tip'); if (tip) tip.hidden = true; const svg = this.root.querySelector('svg'); svg?.querySelectorAll('.gd,.bd').forEach(x => x.remove()); svg?.classList.remove('dim'); this.pts.forEach(p => { p.el.classList.remove('on'); if (p.el.localName === 'circle') p.el.setAttribute('r', this.type === 'sparkline' ? '2.5' : '3.5'); if (p.el.localName === 'path') p.el.setAttribute('transform', ''); }); if (this.type === 'sparkline' && this.pts.length) this.pts[this.pts.length - 1].el.classList.add('on'); }
  private key2(e: KeyboardEvent) {
    const k = e.key, p = this.pts[this.cur]; if (!p) return;
    let next = -1;
    if (this.pie) { if (k === 'ArrowRight' || k === 'ArrowDown') next = (this.cur + 1) % this.pts.length; else if (k === 'ArrowLeft' || k === 'ArrowUp') next = (this.cur - 1 + this.pts.length) % this.pts.length; }
    else {
      const same = this.pts.map((q, n) => ({ q, n })).filter(x => x.q.s === p.s), col = this.pts.map((q, n) => ({ q, n })).filter(x => x.q.i === p.i), si = same.findIndex(x => x.n === this.cur), ci = col.findIndex(x => x.n === this.cur);
      if (k === 'ArrowRight') next = same[Math.min(same.length - 1, si + 1)].n; else if (k === 'ArrowLeft') next = same[Math.max(0, si - 1)].n;
      else if (k === 'ArrowUp') next = col[(ci + 1) % col.length].n; else if (k === 'ArrowDown') next = col[(ci - 1 + col.length) % col.length].n;
      else if (k === 'Home') next = same[0].n; else if (k === 'End') next = same[same.length - 1].n;
    }
    if (k === 'Escape') { this.hide(); return; }
    if (next < 0) return; e.preventDefault(); this.cur = next; this.rove(); (this.pts[next].el as SVGElement & HTMLOrSVGElement).focus();
  }
}

// ---- Sortable ----------------------------------------------------------------------
const NO_DRAG = 'input,textarea,select,button,a[href],[contenteditable=""],[contenteditable=true],hk-input,hk-select';
export interface SortChange { order: string[]; from: number; to: number; item: HTMLElement }
/** A list whose children can be put in a new order by dragging (mouse, pen or touch) or with the keyboard. */
export class HkSortable extends Hk {
  static props = { handle: ['s'], direction: ['s', 'vertical'], gap: ['n', 8], disabled: ['b'], label: ['s'] } as any;
  static css = SR + `:host{display:block;position:relative}.l{display:flex;flex-direction:column}:host([direction=horizontal]) .l{flex-flow:row wrap}::slotted(*){-webkit-user-select:none;user-select:none}:host(:not([disabled])) ::slotted(:not([data-hk-fixed])){cursor:grab}
::slotted([data-hk-drag]){position:relative;z-index:5;cursor:grabbing!important;box-shadow:var(--hk-sh-2);opacity:.96}::slotted([data-hk-lifted]){outline:2px solid var(--hk-accent)!important;outline-offset:2px;box-shadow:var(--hk-sh-2)}`;
  /** CSS selector for the part of each item that starts a drag, such as `.grip`. Without it the whole item drags. */ declare handle: string;
  /** `vertical` (a column) or `horizontal` (a row that wraps). */ declare direction: 'vertical' | 'horizontal';
  /** Space between items in pixels. */ declare gap: number;
  declare disabled: boolean;
  /** Accessible name for the list. */ declare label: string;
  private drag: { item: HTMLElement; sx: number; sy: number; gx: number; gy: number; from: number; on: boolean; id: number } | null = null;
  private lifted: { item: HTMLElement; from: number } | null = null; private moving = false; private mo?: MutationObserver;
  /** The items' keys in their current order: each item's `data-id`, else its `id`, else its text. */
  get order(): string[] { return this.items().map(e => e.dataset.id || e.id || (e.textContent ?? '').trim()); }
  protected build() {
    this.root.innerHTML = '<div class="l" role="list" part="list"><slot></slot></div><div class="sr" role="status" aria-live="assertive"></div>';
    this.addEventListener('pointerdown', this.down); this.addEventListener('keydown', this.key);
    this.addEventListener('focusout', () => { if (this.lifted && !this.moving) queueMicrotask(() => { if (this.lifted && !this.moving && !this.contains(document.activeElement)) this.drop(); }); });
  }
  protected mounted() { this.mo ??= new MutationObserver(() => this.prep()); this.mo.observe(this, { childList: true }); this.prep(); }
  protected unmounted() { this.mo?.disconnect(); this.end(); }
  protected update() { const l = this.$('.l'); l.style.gap = `${this.gap}px`; this.prep(); if (this.label) l.setAttribute('aria-label', this.label); else l.removeAttribute('aria-label'); }
  private items() { return [...this.children].filter(e => e.localName !== 'template') as HTMLElement[]; }
  private name(e: HTMLElement) { return e.getAttribute('aria-label') || (e.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 60); }
  private grip(e: HTMLElement) { return (this.handle && e.querySelector<HTMLElement>(this.handle)) || e; }
  private prep() {
    for (const e of this.items()) {
      if (!e.hasAttribute('role')) e.setAttribute('role', 'listitem');
      const g = this.grip(e); if (e.hasAttribute('data-hk-fixed')) continue;
      if (!g.hasAttribute('tabindex')) g.tabIndex = this.disabled ? -1 : 0;
      if (g !== e) { g.style.cursor = this.disabled ? '' : 'grab'; g.style.touchAction = 'none'; if (!g.hasAttribute('role')) g.setAttribute('role', 'button'); if (!g.hasAttribute('aria-label')) g.setAttribute('aria-label', t('Move {0}', this.name(e))); }
      else e.style.touchAction = this.disabled ? '' : 'none';
      g.setAttribute('aria-description', t('Press Space to pick up, arrows to move, Space to drop'));
    }
  }
  private itemOf(n: EventTarget | null) { let e = n as Element | null; while (e && e.parentElement !== this) e = e.parentElement; return e as HTMLElement | null; }
  private live(s: string) { say(this.$('[role=status]'), s); }
  private down = (e: PointerEvent) => {
    if (this.disabled || e.button !== 0 || this.lifted || this.drag) return;
    const tg = e.target as Element, item = this.itemOf(tg); if (!item || item.hasAttribute('data-hk-fixed')) return;
    if (this.handle) { if (!tg.closest(this.handle)) return; } else { const c = tg.closest(NO_DRAG); if (c && c !== item && item.contains(c)) return; }
    this.drag = { item, sx: e.clientX, sy: e.clientY, gx: 0, gy: 0, from: this.items().indexOf(item), on: false, id: e.pointerId };
    addEventListener('pointermove', this.move); addEventListener('pointerup', this.up); addEventListener('pointercancel', this.up);
  };
  private move = (e: PointerEvent) => {
    const d = this.drag; if (!d || e.pointerId !== d.id) return;
    if (!d.on) { if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return; d.on = true; const r = d.item.getBoundingClientRect(); d.gx = d.sx - r.left; d.gy = d.sy - r.top; d.item.setAttribute('data-hk-drag', ''); }
    e.preventDefault();
    const it = d.item; it.style.transform = ''; const r = it.getBoundingClientRect();
    // pointer in the items' own layout space (offsetLeft/Top ignore the slide animations)
    const px = e.clientX - d.gx + r.width / 2 - (r.left - it.offsetLeft), py = e.clientY - d.gy + r.height / 2 - (r.top - it.offsetTop), vert = this.direction !== 'horizontal';
    let best: HTMLElement | null = null, dist = Infinity;
    for (const s of this.items()) { if (s === it) continue; const cx = s.offsetLeft + s.offsetWidth / 2, cy = s.offsetTop + s.offsetHeight / 2, q = vert ? Math.abs(py - cy) : Math.hypot((px - cx) / 2, py - cy); if (q < dist) { dist = q; best = s; } }
    if (best) {
      const cx = best.offsetLeft + best.offsetWidth / 2, cy = best.offsetTop + best.offsetHeight / 2, rowSame = Math.abs(py - cy) < best.offsetHeight / 2;
      const after = vert ? py > cy : rowSame ? px > cx : py > cy, list = this.items(), bi = list.indexOf(best), ii = list.indexOf(it);
      const ref = after ? best.nextElementSibling : best;
      const inside = vert ? py > best.offsetTop && py < best.offsetTop + best.offsetHeight : rowSame && px > best.offsetLeft && px < best.offsetLeft + best.offsetWidth;
      if (inside && ref !== it && !(after && bi + 1 === ii) && !(!after && bi - 1 === ii) && !best.hasAttribute('data-hk-fixed')) flip(list.filter(x => x !== it), () => this.insertBefore(it, ref));
    }
    const n = it.getBoundingClientRect(); it.style.transform = `translate(${e.clientX - d.gx - n.left}px,${e.clientY - d.gy - n.top}px)`;
  };
  private up = () => {
    const d = this.drag; this.end(); if (!d?.on) return;
    const it = d.item, was = it.style.transform; it.style.transform = ''; it.removeAttribute('data-hk-drag');
    if (was && !reduced()) it.animate([{ transform: was }, { transform: 'none' }], { duration: 160, easing: 'cubic-bezier(.2,.8,.2,1)' });
    // the click that ends a drag is not a click on the item
    const eat = (e: Event) => { e.stopPropagation(); e.preventDefault(); }; addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => removeEventListener('click', eat, true), 0);
    this.done(it, d.from);
  };
  private end() { removeEventListener('pointermove', this.move); removeEventListener('pointerup', this.up); removeEventListener('pointercancel', this.up); if (this.drag?.on) { this.drag.item.style.transform = ''; this.drag.item.removeAttribute('data-hk-drag'); } this.drag = null; }
  private done(it: HTMLElement, from: number) { const to = this.items().indexOf(it); if (to !== from) this.emit('change', { order: this.order, from, to, item: it } satisfies SortChange); }
  private key = (e: KeyboardEvent) => {
    if (this.disabled) return;
    const it = this.itemOf(e.target); if (!it || it.hasAttribute('data-hk-fixed') || e.target !== this.grip(it)) return;
    const list = this.items(), i = list.indexOf(it), n = list.length, k = e.key;
    if (k === ' ' || (k === 'Enter' && this.lifted)) { e.preventDefault(); if (this.lifted) this.drop(); else { this.lifted = { item: it, from: i }; it.setAttribute('data-hk-lifted', ''); it.setAttribute('aria-grabbed', 'true'); this.live(t('{0} picked up. Position', this.name(it)) + ` ${i + 1} ${t('of')} ${n}. ` + t('Use the arrows to move, Space to drop, Escape to cancel.')); } return; }
    if (!this.lifted) return;
    if (k === 'Escape') { e.preventDefault(); const { item, from } = this.lifted; this.place(item, from); this.lifted = null; item.removeAttribute('data-hk-lifted'); item.removeAttribute('aria-grabbed'); this.live(t('Cancelled. {0} is back at position', this.name(item)) + ` ${from + 1} ${t('of')} ${n}.`); return; }
    const back = k === 'ArrowUp' || k === 'ArrowLeft', fwd = k === 'ArrowDown' || k === 'ArrowRight', to = k === 'Home' ? 0 : k === 'End' ? n - 1 : back ? i - 1 : fwd ? i + 1 : -2;
    if (to === -2) return; e.preventDefault(); if (to < 0 || to >= n || to === i) return;
    this.place(it, to); this.live(t('Moved to position {0}', to + 1) + ` ${t('of')} ${n}.`);
  };
  private place(it: HTMLElement, to: number) {
    const list = this.items().filter(x => x !== it), g = this.grip(it); this.moving = true;
    flip(this.items(), () => this.insertBefore(it, list[to] ?? null)); g.focus(); this.moving = false;
  }
  private drop() { const l = this.lifted; if (!l) return; this.lifted = null; l.item.removeAttribute('data-hk-lifted'); l.item.removeAttribute('aria-grabbed'); const n = this.items().length, to = this.items().indexOf(l.item); this.live(t('{0} dropped at position', this.name(l.item)) + ` ${to + 1} ${t('of')} ${n}.`); this.done(l.item, l.from); }
}

// ---- Kanban ------------------------------------------------------------------------
export interface KanbanCard { id: string; title: string; text?: string; tag?: string; tone?: 'accent' | 'good' | 'warn' | 'bad' | 'info' }
export interface KanbanColumn { id: string; title: string; limit?: number; cards: KanbanCard[] }
export interface KanbanMove { card: KanbanCard; from: string; to: string; fromIndex: number; index: number }
const TONE: Record<string, string> = { accent: 'var(--hk-accent)', good: 'var(--hk-good)', warn: 'var(--hk-warn)', bad: 'var(--hk-danger)', info: 'var(--hk-info)' };
/** A board of columns with cards that move between and within columns by dragging or with the keyboard. */
export class HkKanban extends Hk {
  static props = { columns: ['j'], disabled: ['b'], label: ['s'], columnWidth: ['n', 272] } as any;
  static css = SR + `:host{display:block}.board{display:flex;align-items:flex-start;gap:12px;overflow-x:auto;padding:2px 2px 14px;scrollbar-width:var(--hk-scroll,thin);overscroll-behavior-x:contain}
.col{flex:none;display:flex;flex-direction:column;width:var(--cw,272px);max-width:calc(100vw - 48px);padding:10px;border-radius:var(--hk-radius);background:color-mix(in srgb,var(--hk-text) 5%,var(--hk-surface));border:1px solid var(--hk-line);transition:border-color var(--hk-duration),background-color var(--hk-duration)}
.col.over{border-color:var(--hk-accent);background:color-mix(in srgb,var(--hk-accent) 7%,var(--hk-surface))}.col.full{border-color:var(--hk-danger)}
header{display:flex;align-items:center;gap:8px;padding:2px 4px 10px}h3{flex:1;margin:0;font-size:1em;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.n{padding:0 8px;border-radius:999px;font-size:.86em;font-variant-numeric:tabular-nums;color:var(--hk-muted);background:color-mix(in srgb,var(--hk-text) 8%,transparent)}.n.at{color:var(--hk-warn)}.n.past{color:var(--hk-danger);font-weight:650}
.list{position:relative;display:flex;flex-direction:column;gap:8px;min-height:56px}.empty{display:grid;place-items:center;min-height:56px;color:var(--hk-muted);font-size:.9em;border:1.5px dashed var(--hk-line);border-radius:calc(var(--hk-radius) - 2px)}
.card{position:relative;padding:10px 12px;background:var(--hk-surface);border:1px solid var(--hk-line);border-radius:calc(var(--hk-radius) - 2px);box-shadow:var(--hk-sh-1);cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none;outline-offset:2px}:host([disabled]) .card{cursor:default;touch-action:auto}
.card.drag{z-index:10;cursor:grabbing;box-shadow:var(--hk-sh-2);opacity:.97}.card.lift{outline:2px solid var(--hk-accent);box-shadow:var(--hk-sh-2)}.t{font-weight:600;overflow-wrap:anywhere}.card p{margin:4px 0 0;color:var(--hk-muted);font-size:.93em;overflow-wrap:anywhere}
.tag{display:inline-block;margin-top:8px;padding:1px 8px;border-radius:999px;font-size:.8em;font-weight:600;color:var(--hk-text);background:color-mix(in srgb,var(--tc,var(--hk-accent)) 16%,var(--hk-surface))}`;
  /** `[{ id, title, limit, cards: [{ id, title, text, tag, tone }] }]`. `limit` caps a column's cards; the header shows count/limit. */ declare columns: KanbanColumn[] | undefined;
  declare disabled: boolean;
  /** Accessible name for the board. */ declare label: string;
  /** Width of each column in pixels. */ declare columnWidth: number;
  private key = ''; private cols: KanbanColumn[] = []; private ro = false;
  private drag: { card: HTMLElement; sx: number; sy: number; gx: number; gy: number; on: boolean; id: number; from: string; fromIndex: number } | null = null;
  private lifted: { card: HTMLElement; from: string; fromIndex: number } | null = null; private moving = false;
  protected build() {
    this.root.innerHTML = '<div class="board" part="board" role="group"></div><div class="sr" role="status" aria-live="assertive"></div>';
    const b = this.$('.board');
    b.addEventListener('pointerdown', this.down); b.addEventListener('keydown', this.onKey);
    b.addEventListener('click', e => { const c = (e.target as Element).closest<HTMLElement>('.card'); if (c && !this.lifted && !this.ro) this.emit('open', this.find(c.dataset.id!)); });
    b.addEventListener('focusout', () => queueMicrotask(() => { if (this.lifted && !this.moving && !this.root.activeElement) this.dropKey(); }));
  }
  private find(id: string) { for (const c of this.cols) { const k = c.cards.find(x => x.id === id); if (k) return { card: k, column: c.id }; } return null; }
  protected update() {
    this.style.setProperty('--cw', `${this.columnWidth}px`); this.$('.board').setAttribute('aria-label', this.label || t('Board'));
    const k = JSON.stringify(this.columns ?? []); if (k === this.key || this.drag?.on || this.lifted) return; this.key = k;
    this.cols = JSON.parse(k).map((c: any) => ({ ...c, id: String(c.id), cards: (c.cards ?? []).map((x: any) => ({ ...x, id: String(x.id) })) })); this.render();
  }
  private render(focus?: string) {
    const b = this.$('.board'), sl = b.scrollLeft;
    b.replaceChildren(...this.cols.map(c => {
      const list = h('div', { class: 'list', role: 'list', 'aria-labelledby': `h-${c.id}` }, ...c.cards.map(x => this.card(x)));
      if (!c.cards.length) list.append(h('div', { class: 'empty', 'aria-hidden': 'true' }, t('No cards')));
      return h('section', { class: 'col', 'data-col': c.id, part: 'column' }, h('header', {}, h('h3', { id: `h-${c.id}` }, c.title), h('span', { class: 'n' })), list);
    }));
    b.scrollLeft = sl; this.counts();
    if (focus) this.root.querySelector<HTMLElement>(`.card[data-id="${CSS.escape(focus)}"]`)?.focus();
  }
  private card(x: KanbanCard) {
    const el = h('div', { class: 'card', role: 'listitem', tabindex: this.disabled ? -1 : 0, 'data-id': x.id, part: 'card', 'aria-description': this.disabled ? undefined : t('Press Space to pick up, arrows to move, Space to drop') }, h('div', { class: 't' }, x.title), x.text ? h('p', {}, x.text) : null, x.tag ? h('span', { class: 'tag', style: x.tone && TONE[x.tone] ? `--tc:${TONE[x.tone]}` : undefined }, x.tag) : null);
    return el;
  }
  /** Count shown in each header, live while dragging. */
  private counts() {
    for (const col of this.root.querySelectorAll<HTMLElement>('.col')) {
      const c = this.cols.find(x => x.id === col.dataset.col)!, n = col.querySelectorAll('.card').length, el = col.querySelector<HTMLElement>('.n')!;
      el.textContent = c.limit ? `${n}/${c.limit}` : String(n); el.className = `n${c.limit && n > c.limit ? ' past' : c.limit && n === c.limit ? ' at' : ''}`;
      el.setAttribute('aria-label', c.limit ? t('{0} cards, limit', n) + ` ${c.limit}` : t('{0} cards', n));
      const e = col.querySelector('.empty'); if (e) (e as HTMLElement).hidden = n > 0;
    }
  }
  private colOf(card: HTMLElement) { return card.closest<HTMLElement>('.col')!; }
  private room(col: HTMLElement, card: HTMLElement) { const c = this.cols.find(x => x.id === col.dataset.col)!; if (!c.limit || card.closest('.col') === col) return true; return col.querySelectorAll('.card').length < c.limit; }
  private live(s: string) { say(this.$('[role=status]'), s); }
  private cardTitle(id: string) { return this.find(id)?.card.title ?? ''; }
  private down = (e: PointerEvent) => {
    if (this.disabled || e.button !== 0 || this.lifted || this.drag) return;
    const card = (e.target as Element).closest<HTMLElement>('.card'); if (!card) return;
    const from = this.colOf(card).dataset.col!; this.ro = false;
    this.drag = { card, sx: e.clientX, sy: e.clientY, gx: 0, gy: 0, on: false, id: e.pointerId, from, fromIndex: [...card.parentElement!.querySelectorAll('.card')].indexOf(card) };
    addEventListener('pointermove', this.move); addEventListener('pointerup', this.up); addEventListener('pointercancel', this.up);
  };
  private move = (e: PointerEvent) => {
    const d = this.drag; if (!d || e.pointerId !== d.id) return;
    if (!d.on) { if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return; d.on = true; this.ro = true; const r = d.card.getBoundingClientRect(); d.gx = d.sx - r.left; d.gy = d.sy - r.top; d.card.classList.add('drag'); }
    e.preventDefault();
    const c = d.card, b = this.$('.board'), br = b.getBoundingClientRect();
    if (e.clientX < br.left + 40) b.scrollLeft -= 14; else if (e.clientX > br.right - 40) b.scrollLeft += 14;
    c.style.transform = ''; const r0 = c.getBoundingClientRect(), mx = e.clientX - d.gx + r0.width / 2, my = e.clientY - d.gy + r0.height / 2;
    const cols = [...this.root.querySelectorAll<HTMLElement>('.col')];
    let col = cols[0], best = Infinity; for (const k of cols) { const r = k.getBoundingClientRect(), q = mx < r.left ? r.left - mx : mx > r.right ? mx - r.right : 0; if (q < best) { best = q; col = k; } }
    cols.forEach(k => { k.classList.toggle('over', k === col && k !== this.colOf(c)); k.classList.toggle('full', k === col && !this.room(k, c)); });
    if (this.room(col, c)) {
      const list = col.querySelector<HTMLElement>('.list')!, ly = my - list.getBoundingClientRect().top, others = [...list.querySelectorAll<HTMLElement>('.card')].filter(x => x !== c);
      const ref = others.find(x => ly < x.offsetTop + x.offsetHeight / 2) ?? null;
      let cur: Element | null | undefined; if (c.parentElement === list) { cur = c.nextElementSibling; while (cur && !cur.classList.contains('card')) cur = cur.nextElementSibling; }
      if (cur !== ref) { const all = [...this.root.querySelectorAll<HTMLElement>('.card')].filter(x => x !== c); flip(all, () => { list.insertBefore(c, ref); this.counts(); }); }
    }
    const n = c.getBoundingClientRect(); c.style.transform = `translate(${e.clientX - d.gx - n.left}px,${e.clientY - d.gy - n.top}px)`;
  };
  private up = () => {
    const d = this.drag; removeEventListener('pointermove', this.move); removeEventListener('pointerup', this.up); removeEventListener('pointercancel', this.up); this.drag = null;
    this.root.querySelectorAll('.col').forEach(k => k.classList.remove('over', 'full'));
    if (!d?.on) return;
    const c = d.card, was = c.style.transform; c.style.transform = ''; c.classList.remove('drag');
    if (was && !reduced()) c.animate([{ transform: was }, { transform: 'none' }], { duration: 160, easing: 'cubic-bezier(.2,.8,.2,1)' });
    setTimeout(() => { this.ro = false; }, 0);
    this.commitMove(c, d.from, d.fromIndex, false);
  };
  /** Applies the card's new place to the data, unless a `move` listener calls preventDefault(). */
  private commitMove(c: HTMLElement, from: string, fromIndex: number, focus: boolean) {
    const to = this.colOf(c).dataset.col!, index = [...c.parentElement!.querySelectorAll('.card')].indexOf(c);
    if (to === from && index === fromIndex) { this.render(focus ? c.dataset.id : undefined); return; }
    const cols: KanbanColumn[] = JSON.parse(JSON.stringify(this.cols)), a = cols.find(x => x.id === from)!, [card] = a.cards.splice(fromIndex, 1);
    cols.find(x => x.id === to)!.cards.splice(index, 0, card);
    const ok = this.emit('move', { card, from, to, fromIndex, index } satisfies KanbanMove, true);
    if (ok) { this.cols = cols; this.p.columns = cols; this.key = JSON.stringify(cols); }
    this.render(focus ? c.dataset.id : undefined);
    if (ok) this.emit('change', cols);
  }
  private onKey = (e: KeyboardEvent) => {
    const c = (e.target as Element).closest<HTMLElement>('.card'); if (!c || e.target !== c || this.disabled) return;
    const k = e.key, col = this.colOf(c), cols = [...this.root.querySelectorAll<HTMLElement>('.col')], ci = cols.indexOf(col), list = col.querySelector<HTMLElement>('.list')!, cards = [...list.querySelectorAll<HTMLElement>('.card')], i = cards.indexOf(c);
    if (k === ' ' || (k === 'Enter' && this.lifted)) {
      e.preventDefault();
      if (this.lifted) { this.dropKey(); return; }
      this.lifted = { card: c, from: col.dataset.col!, fromIndex: i }; c.classList.add('lift'); c.setAttribute('aria-grabbed', 'true');
      this.live(t('{0} picked up in', this.cardTitle(c.dataset.id!)) + ` ${this.colTitle(col)}, ${t('position')} ${i + 1} ${t('of')} ${cards.length}. ` + t('Up and Down move it in the column, Left and Right to another column, Space drops, Escape cancels.')); return;
    }
    if (k === 'Enter') { this.emit('open', this.find(c.dataset.id!)); return; }
    const dir = k === 'ArrowUp' ? 'u' : k === 'ArrowDown' ? 'd' : k === 'ArrowLeft' ? 'l' : k === 'ArrowRight' ? 'r' : k === 'Escape' ? 'x' : ''; if (!dir) return;
    e.preventDefault(); const rtl = getComputedStyle(this).direction === 'rtl', side = dir === 'l' ? (rtl ? 1 : -1) : dir === 'r' ? (rtl ? -1 : 1) : 0;
    if (!this.lifted) {
      if (dir === 'x') return;
      const go = side ? cols[ci + side]?.querySelectorAll<HTMLElement>('.card')[Math.max(0, Math.min(i, (cols[ci + side]?.querySelectorAll('.card').length ?? 1) - 1))] : cards[i + (dir === 'u' ? -1 : 1)];
      go?.focus(); return;
    }
    if (dir === 'x') { const l = this.lifted; this.lifted = null; this.render(l.card.dataset.id); this.live(t('Cancelled. {0} is back where it was.', this.cardTitle(l.card.dataset.id!))); return; }
    this.moving = true;
    if (!side) { const to = i + (dir === 'u' ? -1 : 1); if (to >= 0 && to < cards.length) { flip(cards, () => list.insertBefore(c, dir === 'u' ? cards[to] : cards[to].nextSibling)); this.live(`${t('position')} ${to + 1} ${t('of')} ${cards.length}`); } }
    else {
      const next = cols[ci + side];
      if (next && !this.room(next, c)) this.live(t('{0} is full.', this.colTitle(next)));
      else if (next) { const nl = next.querySelector<HTMLElement>('.list')!, nc = [...nl.querySelectorAll<HTMLElement>('.card')], at = Math.min(i, nc.length); flip([...this.root.querySelectorAll('.card')].filter(x => x !== c), () => { nl.insertBefore(c, nc[at] ?? null); this.counts(); }); next.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); this.live(`${this.colTitle(next)}, ${t('position')} ${at + 1} ${t('of')} ${nc.length + 1}`); }
    }
    c.focus(); this.moving = false;
  };
  private colTitle(col: HTMLElement) { return this.cols.find(x => x.id === col.dataset.col)?.title ?? ''; }
  private dropKey() {
    const l = this.lifted; if (!l) return; this.lifted = null; l.card.classList.remove('lift'); l.card.removeAttribute('aria-grabbed');
    const col = this.colOf(l.card), i = [...col.querySelectorAll('.card')].indexOf(l.card);
    this.live(t('{0} dropped in', this.cardTitle(l.card.dataset.id!)) + ` ${this.colTitle(col)}, ${t('position')} ${i + 1}.`);
    this.commitMove(l.card, l.from, l.fromIndex, this.root.activeElement === l.card);
  }
}

// ---- Signature ---------------------------------------------------------------------
type Dot = { x: number; y: number; w: number };
/** A pad to sign with a finger, pen or mouse. The value is a PNG data URL, empty until someone signs. */
export class HkSignature extends Field {
  static props = { ...FIELD_PROPS, color: ['s'], penWidth: ['n', 2.5], height: ['n', 180], background: ['s'] } as any;
  static css = FIELD + `.pad{position:relative;height:var(--sh,180px);background:var(--hk-surface);border:1px solid var(--hk-edge);border-radius:var(--hk-radius);overflow:hidden;transition:border-color var(--hk-duration),box-shadow var(--hk-duration)}.pad:focus-within{border-color:var(--hk-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--hk-accent) 22%,transparent)}.bad .pad{border-color:var(--hk-danger)}
canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:crosshair;outline:0}.line{position:absolute;inset-inline:20px;bottom:38px;border-top:1px dashed var(--hk-edge);pointer-events:none}.ph{position:absolute;inset-inline-start:22px;bottom:12px;color:var(--hk-muted);font-size:.93em;pointer-events:none}.has .ph{visibility:hidden}
.tools{position:absolute;top:6px;inset-inline-end:6px;display:flex;gap:2px}.tools button{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 9px;border-radius:calc(var(--hk-control-radius) - 2px);font-size:.88em;color:var(--hk-muted);background:color-mix(in srgb,var(--hk-surface) 85%,transparent)}.tools button:hover:not(:disabled){color:var(--hk-text);background:color-mix(in srgb,var(--hk-text) 8%,var(--hk-surface))}.tools button:disabled{opacity:.4;cursor:default}:host([disabled]) canvas{cursor:not-allowed}`;
  /** Ink colour; defaults to the text colour. */ declare color: string;
  /** Pen width in pixels; strokes get thinner when drawn fast and follow pen pressure. */ declare penWidth: number;
  /** Height of the pad in pixels. */ declare height: number;
  /** Fill behind the ink in the PNG, such as `white`. Transparent when empty. */ declare background: string;
  private strokes: Dot[][] = []; private now: Dot[] | null = null; private pic0: HTMLImageElement | null = null; private made = ''; private ro?: ResizeObserver; private last = { t: 0, x: 0, y: 0 };
  protected build() {
    this.frame(`<div class="pad" part="pad"><div class="line"></div><div class="ph" aria-hidden="true"></div><canvas id="c" tabindex="0" role="img"></canvas><div class="tools"><button type="button" id="u"></button><button type="button" id="x"></button></div></div>`, '');
    const u = this.$('#u'), x = this.$('#x'); u.append(glyph('M5.5 3.5 2.5 6.5l3 3M2.5 6.5h7a3.5 3.5 0 0 1 0 7H7', 14), t('Undo')); x.append(icon('trash', 14), t('Clear'));
    u.addEventListener('click', () => this.undo()); x.addEventListener('click', () => this.clear());
    const c = this.control();
    c.addEventListener('pointerdown', e => this.start(e)); c.addEventListener('pointermove', e => this.add(e)); c.addEventListener('pointerup', () => this.finish()); c.addEventListener('pointercancel', () => this.finish());
    c.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); this.undo(); } });
  }
  protected control() { return this.$<HTMLCanvasElement>('#c'); }
  protected sync() { super.sync(); const c = this.control(); c.removeAttribute('aria-required'); c.removeAttribute('aria-invalid'); }
  protected mounted() { super.mounted(); this.ro ??= new ResizeObserver(() => this.fitCanvas()); this.ro.observe(this.$('.pad')); }
  protected unmounted() { this.ro?.disconnect(); }
  private fitCanvas() { const c = this.control(), r = c.getBoundingClientRect(), k = devicePixelRatio || 1, w = Math.round(r.width * k), hh = Math.round(r.height * k); if (!w || !hh) return; if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; this.paint(); } }
  private ink() { return this.color || getComputedStyle(this.control()).color || '#000'; }
  private ctx() { const c = this.control(), x = c.getContext('2d')!, k = devicePixelRatio || 1; x.setTransform(k, 0, 0, k, 0, 0); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = this.ink(); return x; }
  /** One piece of a stroke: a curve through point `i`, from the middle of the last piece to the middle of the next. */
  private seg(x: CanvasRenderingContext2D, s: Dot[], i: number) {
    const a = s[i - 1], b = s[i], c = s[i + 1];
    if (!a) { x.beginPath(); x.arc(b.x, b.y, b.w / 2, 0, Math.PI * 2); x.fill(); return; }
    const m1 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, m2 = c ? { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 } : b;
    x.beginPath(); x.lineWidth = b.w; x.moveTo(i === 1 ? a.x : m1.x, i === 1 ? a.y : m1.y); x.quadraticCurveTo(b.x, b.y, m2.x, m2.y); x.stroke();
  }
  private paint() {
    const c = this.control(), x = this.ctx(), r = c.getBoundingClientRect(); x.clearRect(0, 0, r.width, r.height);
    if (this.pic0) x.drawImage(this.pic0, 0, 0, r.width, r.height);
    for (const s of [...this.strokes, ...(this.now ? [this.now] : [])]) for (let i = 0; i < s.length; i++) this.seg(x, s, i);
    this.$('.pad').classList.toggle('has', !!(this.strokes.length || this.pic0 || this.now)); this.tools();
  }
  private tools() { const any = !!(this.strokes.length || this.pic0); this.$<HTMLButtonElement>('#u').disabled = this.disabled || !this.strokes.length; this.$<HTMLButtonElement>('#x').disabled = this.disabled || !any; }
  private dot(e: PointerEvent): Dot {
    const r = this.control().getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, w0 = this.penWidth || 2.5, now = e.timeStamp;
    let f: number;
    if (e.pointerType === 'pen' && e.pressure > 0) f = 0.35 + e.pressure * 1.3;
    else { const v = Math.hypot(x - this.last.x, y - this.last.y) / Math.max(1, now - this.last.t); f = clamp(1.3 - v * 0.45, 0.5, 1.3); }
    const prev = this.now?.[this.now.length - 1], w = prev ? prev.w * 0.7 + w0 * f * 0.3 : w0 * f;
    this.last = { t: now, x, y }; return { x: r1(x), y: r1(y), w: Math.round(w * 100) / 100 };
  }
  private start(e: PointerEvent) {
    if (this.disabled || e.button !== 0) return; e.preventDefault(); this.control().focus(); this.control().setPointerCapture(e.pointerId);
    this.last = { t: e.timeStamp, x: 0, y: 0 }; const r = this.control().getBoundingClientRect(); this.last.x = e.clientX - r.left; this.last.y = e.clientY - r.top;
    this.now = [this.dot(e)]; this.seg(this.ctx(), this.now, 0); this.$('.pad').classList.add('has');
  }
  private add(e: PointerEvent) {
    if (!this.now) return; const x = this.ctx();
    const evs = e.getCoalescedEvents?.() ?? [];
    for (const ev of evs.length ? evs : [e]) { const d = this.dot(ev), p = this.now[this.now.length - 1]; if (Math.hypot(d.x - p.x, d.y - p.y) < 1) continue; this.now.push(d); if (this.now.length > 2) this.seg(x, this.now, this.now.length - 2); }
  }
  private finish() { const s = this.now; if (!s) return; this.now = null; this.strokes.push(s); this.paint(); this.save(); }
  private save() { const v = this.strokes.length || this.pic0 ? this.png() : ''; this.made = v; this.commit(v); }
  private png() { const c = this.control(); if (!this.background) return c.toDataURL('image/png'); const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const x = o.getContext('2d')!; x.fillStyle = this.background; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, 0, 0); return o.toDataURL('image/png'); }
  /** Remove the last stroke. */
  undo() { if (!this.strokes.length || this.disabled) return; this.strokes.pop(); this.paint(); this.save(); }
  /** Remove everything. */
  clear() { if (this.disabled) return; this.strokes = []; this.pic0 = null; this.paint(); this.save(); }
  /** The strokes as an SVG document (a picture set through `value` is not included). */
  toSVG(): string {
    const r = this.control().getBoundingClientRect(), ink = this.ink(), parts: string[] = [];
    for (const s of this.strokes) s.forEach((b, i) => {
      const a = s[i - 1], c = s[i + 1];
      if (!a) { parts.push(`<circle cx="${b.x}" cy="${b.y}" r="${r1(b.w / 2)}" fill="${ink}" stroke="none"/>`); return; }
      const m1 = i === 1 ? a : { x: r1((a.x + b.x) / 2), y: r1((a.y + b.y) / 2) }, m2 = c ? { x: r1((b.x + c.x) / 2), y: r1((b.y + c.y) / 2) } : b;
      parts.push(`<path d="M${m1.x} ${m1.y}Q${b.x} ${b.y} ${m2.x} ${m2.y}" stroke-width="${b.w}"/>`);
    });
    const bg = this.background ? `<rect width="100%" height="100%" fill="${this.background.replace(/[<>"&]/g, '')}"/>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(r.width)}" height="${Math.round(r.height)}" viewBox="0 0 ${Math.round(r.width)} ${Math.round(r.height)}">${bg}<g fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">${parts.join('')}</g></svg>`;
  }
  protected update() {
    this.$('.pad').style.setProperty('--sh', `${this.height}px`); this.$('.ph').textContent = this.placeholder || t('Sign here');
    const v = String(this.value ?? '');
    if (v !== this.made) { this.made = v; this.strokes = []; this.pic0 = null; if (v.startsWith('data:image/')) { const img = new Image(); img.onload = () => { if (this.made === v) { this.pic0 = img; this.paint(); } }; img.src = v; } this.paint(); }
    const c = this.control(); if (this.label) c.setAttribute('aria-labelledby', 'l'); else c.removeAttribute('aria-labelledby');
    c.setAttribute('aria-roledescription', t('signature pad')); c.tabIndex = this.disabled ? -1 : 0; this.fitCanvas(); this.tools(); this.sync();
  }
}

// ---- Editor ------------------------------------------------------------------------
const KEEP = new Set(['p', 'br', 'strong', 'em', 'u', 's', 'h2', 'h3', 'ul', 'ol', 'li', 'blockquote', 'code', 'pre', 'a']);
const DROP = new Set(['script', 'style', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'template', 'noscript', 'noembed', 'svg', 'math', 'form', 'input', 'button', 'textarea', 'select', 'option', 'link', 'meta', 'base', 'title', 'head', 'img', 'picture', 'video', 'audio', 'source', 'track', 'canvas', 'map', 'xmp', 'plaintext']);
const BLOCKS = new Set(['p', 'h2', 'h3', 'ul', 'ol', 'blockquote', 'pre']);
const RENAME: Record<string, string> = { b: 'strong', i: 'em', strike: 's', del: 's', div: 'p', h1: 'h2', h4: 'h3', h5: 'h3', h6: 'h3' };
/** The link if it is safe to follow: http, https, mailto, tel or a relative address. Anything else (`javascript:`, `data:`…) gives ''. */
export function safeUrl(url: string): string {
  const u = String(url ?? '').trim(); if (!u) return '';
  const probe = u.replace(/[\u0000- \u007f-\u009f]/g, '').toLowerCase(), m = /^([a-z][a-z0-9+.-]*):/.exec(probe);
  return m && !['http', 'https', 'mailto', 'tel'].includes(m[1]) ? '' : u;
}
/** HTML cut down to simple formatting: paragraphs, headings, lists, quotes, code, bold/italic/underline/strike and safe links. Scripts, styles, event handlers, images and unsafe links are removed. */
export function sanitizeHtml(html: string): string {
  if (isServer) return String(html ?? '').replace(/<[^>]*>/g, '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  // An inert document: nothing in it loads or runs.
  const doc = new DOMParser().parseFromString(`<!doctype html><html><body>${String(html ?? '')}</body></html>`, 'text/html'), out = doc.createElement('div');
  const walk = (from: Node, to: Node, depth: number) => {
    if (depth > 40) return;
    for (const n of [...from.childNodes]) {
      if (n.nodeType === 3) { to.appendChild(doc.createTextNode(n.textContent ?? '')); continue; }
      if (n.nodeType !== 1) continue;
      const el = n as Element, name = el.localName.toLowerCase();
      if (DROP.has(name) || el.namespaceURI !== 'http://www.w3.org/1999/xhtml') continue;
      const tag = RENAME[name] ?? name;
      if (!KEEP.has(tag) || (tag === 'a' && !safeUrl(el.getAttribute('href') ?? ''))) { walk(el, to, depth + 1); continue; }
      const o = doc.createElement(tag);
      if (tag === 'a') { o.setAttribute('href', safeUrl(el.getAttribute('href') ?? '')); o.setAttribute('rel', 'noopener noreferrer'); const ti = el.getAttribute('title'); if (ti) o.setAttribute('title', ti); }
      walk(el, o, depth + 1); to.appendChild(o);
    }
  };
  walk(doc.body, out, 0);
  // Loose text and inline marks at the top level go in paragraphs.
  let run: Node[] = [];
  const close = (before: Node | null) => { if (run.some(n => (n.nodeType === 3 ? n.textContent!.trim() : (n as Element).localName !== 'br'))) { const p = doc.createElement('p'); out.insertBefore(p, before); p.append(...run); } else run.forEach(n => (n as ChildNode).remove()); run = []; };
  for (const n of [...out.childNodes]) { if (n.nodeType === 1 && BLOCKS.has((n as Element).localName)) close(n); else run.push(n); }
  close(null);
  return out.innerHTML;
}
type Tool = { label: string; glyph: () => Node; run: (ed: HkEditor) => void; on?: (ed: HkEditor) => boolean };
const cmd = (c: string, v?: string) => () => { document.execCommand(c, false, v); };
const txt = (s: string, style: string) => () => h('span', { class: 'gl', style }, s);
const ICO: Record<string, string> = { ul: 'M6 4.5h7.5M6 8h7.5M6 11.5h7.5M2.8 4.5h.1M2.8 8h.1M2.8 11.5h.1', ol: 'M6.5 4.5h7M6.5 8h7M6.5 11.5h7M2.3 3.6l1-.6v3M2.2 9.4c.2-.7 2-.8 2 .2 0 .8-2 1.4-2 2.4h2.1', quote: 'M3 4.5h3.5V8L5 11.5H3.6L4.5 8H3zM9.5 4.5H13V8l-1.5 3.5h-1.4L11 8H9.5z', clear: 'M3.5 3.5h8M7.5 3.5l-2 9M4 12.5h3.5M10 9.5l3.5 3.5M13.5 9.5 10 13', undo: 'M5.5 3.5 2.5 6.5l3 3M2.5 6.5h7a3.5 3.5 0 0 1 0 7H7', redo: 'M10.5 3.5l3 3-3 3M13.5 6.5h-7a3.5 3.5 0 0 0 0 7H9' };
const TOOLS: Record<string, Tool> = {
  bold: { label: 'Bold', glyph: txt('B', 'font-weight:800'), run: cmd('bold'), on: () => document.queryCommandState('bold') },
  italic: { label: 'Italic', glyph: txt('I', 'font-style:italic;font-family:Georgia,serif;font-weight:600'), run: cmd('italic'), on: () => document.queryCommandState('italic') },
  underline: { label: 'Underline', glyph: txt('U', 'text-decoration:underline'), run: cmd('underline'), on: () => document.queryCommandState('underline') },
  strike: { label: 'Strikethrough', glyph: txt('S', 'text-decoration:line-through'), run: cmd('strikeThrough'), on: () => document.queryCommandState('strikeThrough') },
  h2: { label: 'Heading', glyph: txt('H2', 'font-weight:700;font-size:.9em'), run: ed => ed.block('h2'), on: ed => ed.inBlock() === 'h2' },
  h3: { label: 'Subheading', glyph: txt('H3', 'font-weight:700;font-size:.85em'), run: ed => ed.block('h3'), on: ed => ed.inBlock() === 'h3' },
  ul: { label: 'Bulleted list', glyph: () => glyph(ICO.ul), run: cmd('insertUnorderedList'), on: () => document.queryCommandState('insertUnorderedList') },
  ol: { label: 'Numbered list', glyph: () => glyph(ICO.ol), run: cmd('insertOrderedList'), on: () => document.queryCommandState('insertOrderedList') },
  quote: { label: 'Quote', glyph: () => glyph(ICO.quote), run: ed => ed.block('blockquote'), on: ed => ed.inBlock() === 'blockquote' },
  code: { label: 'Code', glyph: () => icon('code'), run: ed => ed.code(), on: ed => !!ed.near('code') },
  link: { label: 'Link', glyph: () => icon('link'), run: ed => ed.linkBar(), on: ed => !!ed.near('a') },
  clear: { label: 'Clear formatting', glyph: () => glyph(ICO.clear), run: ed => ed.plain() },
  undo: { label: 'Undo', glyph: () => glyph(ICO.undo), run: cmd('undo') },
  redo: { label: 'Redo', glyph: () => glyph(ICO.redo), run: cmd('redo') },
};
/** Every toolbar button name, in the default order. `|` draws a divider. */
export const EDITOR_TOOLS = 'bold italic underline strike | h2 h3 | ul ol quote code | link clear | undo redo';
/** A small rich-text editor. The value is clean HTML: only simple formatting and safe links are kept. */
export class HkEditor extends Field {
  static props = { ...FIELD_PROPS, toolbar: ['s', 'bold italic underline strike | h2 h3 | ul ol quote code | link clear | undo redo'], rows: ['n', 6] } as any;
  static css = FIELD + `.ed{background:var(--hk-surface);border:1px solid var(--hk-edge);border-radius:var(--hk-control-radius);transition:border-color var(--hk-duration),box-shadow var(--hk-duration)}.ed:hover{border-color:var(--hk-text)}.ed:focus-within{border-color:var(--hk-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--hk-accent) 22%,transparent)}.bad .ed{border-color:var(--hk-danger)}
.bar{display:flex;flex-wrap:wrap;align-items:center;gap:2px;padding:4px;border-bottom:1px solid var(--hk-line);background:var(--hk-header);border-radius:var(--hk-control-radius) var(--hk-control-radius) 0 0}.bar button{display:grid;place-items:center;min-width:30px;height:30px;padding:0 6px;border-radius:calc(var(--hk-control-radius) - 2px);color:var(--hk-muted)}.bar button:hover{color:var(--hk-text);background:color-mix(in srgb,var(--hk-text) 8%,transparent)}.bar button[aria-pressed=true]{color:var(--hk-accent);background:color-mix(in srgb,var(--hk-accent) 14%,transparent)}.bar .sep{width:1px;height:20px;margin:0 4px;background:var(--hk-line)}.gl{font-size:15px;line-height:1}
.lk{display:flex;gap:6px;align-items:center;padding:6px;border-bottom:1px solid var(--hk-line)}.lk input{flex:1;min-width:0;height:30px;padding:0 8px;border:1px solid var(--hk-edge);border-radius:calc(var(--hk-control-radius) - 2px);background:var(--hk-surface);outline:0}.lk input:focus{border-color:var(--hk-accent)}.lk button{height:30px;padding:0 10px;border-radius:calc(var(--hk-control-radius) - 2px);font-weight:600;color:var(--hk-accent)}.lk button:hover{background:color-mix(in srgb,var(--hk-accent) 10%,transparent)}.lk button.rm{color:var(--hk-muted)}
.area{position:relative;min-height:calc(var(--rows,6) * 1.6em + 20px);max-height:var(--max,60vh);overflow:auto;padding:10px 12px;outline:0;overflow-wrap:anywhere;scrollbar-width:var(--hk-scroll,thin)}.blank .area::before{content:attr(data-ph);position:absolute;color:var(--hk-muted);pointer-events:none}
.area>:first-child{margin-top:0}.area>:last-child{margin-bottom:0}.area p{margin:0 0 .6em}.area h2{margin:.8em 0 .4em;font-size:1.3em;line-height:1.3}.area h3{margin:.8em 0 .4em;font-size:1.12em;line-height:1.3}.area ul,.area ol{margin:0 0 .6em;padding-inline-start:1.5em}.area blockquote{margin:0 0 .6em;padding:2px 0 2px 12px;border-inline-start:3px solid var(--hk-line);color:var(--hk-muted)}
.area code{padding:1px 5px;font:.9em ui-monospace,Consolas,monospace;background:color-mix(in srgb,var(--hk-text) 8%,transparent);border-radius:4px}.area pre{margin:0 0 .6em;padding:10px;overflow:auto;background:color-mix(in srgb,var(--hk-text) 6%,transparent);border-radius:6px}.area pre code{padding:0;background:none}.area a{color:var(--hk-accent)}
:host([disabled]) .bar{pointer-events:none;opacity:.6}`;
  /** Buttons to show, by name, separated by spaces; `|` adds a divider. Names: bold italic underline strike h2 h3 ul ol quote code link clear undo redo. */ declare toolbar: string;
  /** Height of the writing area, in lines. It grows with the text up to 60% of the window. */ declare rows: number;
  private mine = ''; private dirty = false; private saved: Range | null = null; private drawn = '';
  protected build() {
    this.frame(`<div class="ed" part="editor"><div class="bar" role="toolbar" part="toolbar"></div><div class="lk" hidden><input type="url" placeholder="https://" aria-label="${th('Link address')}"><button type="button" class="ok">${th('Apply')}</button><button type="button" class="rm">${th('Remove link')}</button></div><div class="area" id="c" part="area" contenteditable="true" role="textbox" aria-multiline="true" spellcheck="true"></div></div>`, '');
    const a = this.control(), bar = this.$('.bar'), lk = this.$('.lk'), li = lk.querySelector('input')!;
    a.addEventListener('focus', () => { document.execCommand('defaultParagraphSeparator', false, 'p'); });
    a.addEventListener('input', e => { stop(e); this.read(); });
    a.addEventListener('blur', () => { if (this.dirty) { this.dirty = false; this.commit(this.value, 'change'); } });
    a.addEventListener('paste', e => { e.preventDefault(); const d = e.clipboardData; if (!d || this.disabled) return; const html = d.getData('text/html'); if (html) document.execCommand('insertHTML', false, sanitizeHtml(html)); else document.execCommand('insertText', false, d.getData('text/plain')); });
    a.addEventListener('drop', e => { if (e.dataTransfer?.types.some(x => x !== 'text/plain')) { e.preventDefault(); const tx = e.dataTransfer.getData('text/plain'); if (tx) document.execCommand('insertText', false, tx); } });
    a.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); this.linkBar(); } });
    for (const ev of ['keyup', 'pointerup']) a.addEventListener(ev, () => this.states());
    bar.addEventListener('pointerdown', e => { if ((e.target as Element).closest('button')) e.preventDefault(); });
    bar.addEventListener('click', e => { const b = (e.target as Element).closest<HTMLElement>('button[data-t]'); if (!b || this.disabled) return; if (b.dataset.t !== 'link') a.focus(); TOOLS[b.dataset.t!].run(this); if (b.dataset.t !== 'link') { this.read(); this.states(); } });
    bar.addEventListener('keydown', e => { const bs = [...bar.querySelectorAll<HTMLElement>('button')], i = bs.indexOf(e.target as HTMLElement), rtl = getComputedStyle(this).direction === 'rtl'; let j = -1; if (e.key === 'ArrowRight') j = (i + (rtl ? -1 : 1) + bs.length) % bs.length; else if (e.key === 'ArrowLeft') j = (i - (rtl ? -1 : 1) + bs.length) % bs.length; else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = bs.length - 1; if (j < 0) return; e.preventDefault(); bs.forEach((b, k) => { b.tabIndex = k === j ? 0 : -1; }); bs[j].focus(); });
    lk.querySelector('.ok')!.addEventListener('click', () => this.link(li.value)); lk.querySelector('.rm')!.addEventListener('click', () => this.link(''));
    li.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); this.link(li.value); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); lk.hidden = true; this.back(); } });
    li.addEventListener('input', stop); li.addEventListener('change', stop);
  }
  private sel = () => { if (this.matches(':focus-within')) this.states(); };
  protected unmounted() { document.removeEventListener('selectionchange', this.sel); }
  protected mounted() { super.mounted(); document.addEventListener('selectionchange', this.sel); }
  protected control() { return this.$('#c'); }
  /** The selection inside the editor, if there is one. */
  private range(): Range | null {
    const s = document.getSelection(); if (!s) return null; const a = this.control();
    const rs = (this.root as any).getSelection?.(); if (rs?.rangeCount) { const r = rs.getRangeAt(0); return a.contains(r.startContainer) ? r : null; }
    if ((s as any).getComposedRanges) { try { const r = (s as any).getComposedRanges({ shadowRoots: [this.root] })[0]; if (r && a.contains(r.startContainer)) { const x = document.createRange(); x.setStart(r.startContainer, r.startOffset); x.setEnd(r.endContainer, r.endOffset); return x; } } catch { /* older form */ } }
    if (s.rangeCount) { const r = s.getRangeAt(0); if (a.contains(r.startContainer)) return r; }
    return null;
  }
  /** The nearest element named `tag` around the caret. */
  near(tag: string): HTMLElement | null { const r = this.range(); if (!r) return null; let n: Node | null = r.startContainer; const a = this.control(); while (n && n !== a) { if (n.nodeType === 1 && (n as Element).localName === tag) return n as HTMLElement; n = n.parentNode; } return null; }
  /** The block the caret is in: p, h2, h3, blockquote, li or pre. */
  inBlock(): string { for (const t2 of ['h2', 'h3', 'blockquote', 'pre', 'li']) if (this.near(t2)) return t2; return 'p'; }
  /** Make the current block a heading or quote, or back to a paragraph if it already is one. */
  block(tag: string) { document.execCommand('formatBlock', false, `<${this.inBlock() === tag ? 'p' : tag}>`); }
  /** Mark the selection as code, or take the code mark off. */
  code() {
    const c = this.near('code'), s = document.getSelection(); if (!s) return;
    if (c) { const r = document.createRange(); r.selectNodeContents(c); s.removeAllRanges(); s.addRange(r); const tx = c.textContent ?? ''; r.selectNode(c); s.removeAllRanges(); s.addRange(r); document.execCommand('insertText', false, tx); return; }
    const r = this.range(); if (!r || r.collapsed) return;
    document.execCommand('insertHTML', false, `<code>${r.toString().replace(/[&<>"]/g, ch => `&#${ch.charCodeAt(0)};`)}</code>`);
  }
  /** Remove bold, italic, links, headings and quotes from the selection. */
  plain() { document.execCommand('removeFormat'); document.execCommand('unlink'); if (this.inBlock() !== 'p' && this.inBlock() !== 'li') document.execCommand('formatBlock', false, '<p>'); }
  /** Opens the link box for the selection. */
  linkBar() { const lk = this.$('.lk'), i = lk.querySelector('input')!; this.saved = this.range()?.cloneRange() ?? null; i.value = this.near('a')?.getAttribute('href') ?? ''; lk.hidden = false; i.focus(); }
  private back() { const a = this.control(); a.focus(); const s = document.getSelection(); if (this.saved && s) { s.removeAllRanges(); s.addRange(this.saved); } }
  private link(url: string) {
    const lk = this.$('.lk'); lk.hidden = true; this.back(); const safe = safeUrl(url), r = this.range();
    if (!url.trim()) { const a = this.near('a'); if (a) { const s = document.getSelection()!, x = document.createRange(); x.selectNodeContents(a); s.removeAllRanges(); s.addRange(x); } document.execCommand('unlink'); }
    else if (safe) { if (!r || r.collapsed) document.execCommand('insertHTML', false, `<a href="${safe.replace(/[&<>"]/g, ch => `&#${ch.charCodeAt(0)};`)}">${safe.replace(/[&<>"]/g, ch => `&#${ch.charCodeAt(0)};`)}</a>`); else document.execCommand('createLink', false, safe); }
    this.read(); this.states();
  }
  private read() { const a = this.control(), v = a.textContent!.trim() || a.querySelector('li') ? sanitizeHtml(a.innerHTML) : ''; this.$('.ed').classList.toggle('blank', !a.textContent!.trim() && !a.querySelector('li')); if (v === this.mine) return; this.mine = v; this.dirty = true; this.commit(v, 'input'); }
  private states() { for (const b of this.root.querySelectorAll<HTMLElement>('.bar button[data-t]')) { const f = TOOLS[b.dataset.t!].on; if (f) { let on = false; try { on = !!this.range() && f(this); } catch { /* not supported */ } b.setAttribute('aria-pressed', String(on)); } } }
  protected update() {
    if (this.toolbar !== this.drawn) {
      this.drawn = this.toolbar; const names = (this.toolbar || EDITOR_TOOLS).split(/[\s,]+/).filter(n => n === '|' || TOOLS[n]);
      const kids = names.map(n => (n === '|' ? h('span', { class: 'sep', role: 'separator' }) : h('button', { type: 'button', 'data-t': n, 'aria-label': t(TOOLS[n].label), title: t(TOOLS[n].label), 'aria-pressed': TOOLS[n].on ? 'false' : undefined, tabindex: -1 }, TOOLS[n].glyph())));
      while (kids.length && kids[0].localName === 'span') kids.shift(); const bar = this.$('.bar'); bar.replaceChildren(...kids); bar.hidden = !kids.length; const f = bar.querySelector<HTMLElement>('button'); if (f) f.tabIndex = 0;
    }
    const a = this.control(), raw = String(this.value ?? ''), clean = raw ? sanitizeHtml(raw) : '';
    if (clean !== raw) this.p.value = clean;
    if (clean !== this.mine) { this.mine = clean; a.innerHTML = clean; }
    this.$('.ed').classList.toggle('blank', !a.textContent!.trim() && !a.querySelector('li'));
    a.dataset.ph = this.placeholder; a.style.setProperty('--rows', String(this.rows || 6)); a.contentEditable = this.disabled ? 'false' : 'true';
    this.$('.bar').setAttribute('aria-label', t('Formatting')); if (this.label) a.setAttribute('aria-labelledby', 'l'); else a.removeAttribute('aria-labelledby');
    this.sync();
  }
}

// ---- Cropper -----------------------------------------------------------------------
export interface CropBox { x: number; y: number; width: number; height: number; rotation: number }
type Rect = { x: number; y: number; w: number; h: number };
const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
/** Choose part of a picture: move and resize the box, zoom and turn the picture, then take the result with `crop()`. */
export class HkCropper extends Hk {
  static props = { src: ['s'], aspect: ['s', 'free'], zoom: ['n', 1], rotation: ['n', 0], height: ['n', 320], alt: ['s'], cors: ['b'], maxZoom: ['n', 4] } as any;
  static css = SR + `:host{display:block}.st{position:relative;height:var(--sh,320px);overflow:hidden;background:repeating-conic-gradient(color-mix(in srgb,var(--hk-text) 7%,var(--hk-surface)) 0 25%,var(--hk-surface) 0 50%) 0 0/20px 20px;border:1px solid var(--hk-line);border-radius:var(--hk-radius);touch-action:none;cursor:move;-webkit-user-select:none;user-select:none}
img{position:absolute;max-width:none;transform-origin:50% 50%;pointer-events:none}.none{position:absolute;inset:0;display:grid;place-items:center;color:var(--hk-muted)}
.box{position:absolute;box-shadow:0 0 0 9999px #0008;outline:1px solid #fffd;cursor:move;touch-action:none}.box:focus-visible{outline:2px solid var(--hk-accent);outline-offset:0}.box::before,.box::after{content:"";position:absolute;inset:33.33% 0;border-block:1px solid #fff6;pointer-events:none}.box::after{inset:0 33.33%;border-block:0;border-inline:1px solid #fff6}
.h{position:absolute;width:22px;height:22px;margin:-11px;display:grid;place-items:center;touch-action:none;outline:0}.h::before{content:"";width:12px;height:12px;background:#fff;border:1.5px solid var(--hk-accent);border-radius:3px;box-shadow:0 1px 3px #0006}.h:focus-visible::before{outline:2px solid var(--hk-accent);outline-offset:2px}
.h.n,.h.s{left:50%;cursor:ns-resize}.h.e,.h.w{top:50%;cursor:ew-resize}.h.n::before,.h.s::before{width:18px;height:8px}.h.e::before,.h.w::before{width:8px;height:18px}.h.nw,.h.n,.h.ne{top:0}.h.sw,.h.s,.h.se{top:100%}.h.nw,.h.w,.h.sw{left:0}.h.ne,.h.e,.h.se{left:100%}.h.nw,.h.se{cursor:nwse-resize}.h.ne,.h.sw{cursor:nesw-resize}
.tb{display:flex;align-items:center;gap:6px;margin-top:10px}.tb button{display:grid;place-items:center;flex:none;width:32px;height:32px;border-radius:var(--hk-control-radius);color:var(--hk-muted)}.tb button:hover{color:var(--hk-text);background:color-mix(in srgb,var(--hk-text) 8%,transparent)}.tb input{flex:1;min-width:60px;accent-color:var(--hk-accent)}.tb .rot{width:auto;padding:0 10px;display:flex;gap:6px;margin-inline-start:8px}`;
  /** Address of the picture. */ declare src: string;
  /** Width over height of the box: `1`, `16/9`, `4:3`, or `free`. */ declare aspect: string;
  /** 1 fits the picture in the frame; up to `maxZoom`. */ declare zoom: number;
  /** Turn in degrees: 0, 90, 180 or 270. */ declare rotation: number;
  /** Height of the frame in pixels. */ declare height: number;
  /** Describes the picture for screen readers. */ declare alt: string;
  /** Load the picture with CORS, so `crop()` works for pictures from another site that allow it. */ declare cors: boolean;
  /** Largest zoom the slider allows. */ declare maxZoom: number;
  private img!: HTMLImageElement; private ok = false; private b: Rect = { x: 0, y: 0, w: 0, h: 0 }; private pan = { x: 0, y: 0 }; private ro?: ResizeObserver; private shown = { src: '', rot: -1, aspect: '' }; private zoomWas = 1; private sw = 0; private sh = 0;
  private drag: { mode: string; sx: number; sy: number; b: Rect; pan: { x: number; y: number }; id: number } | null = null;
  protected build() {
    this.root.innerHTML = `<div class="st" part="stage"><img alt="" draggable="false"><div class="none" hidden></div><div class="box" tabindex="0" role="group" part="box">${HANDLES.map(d => `<div class="h ${d}" data-h="${d}"${d.length === 2 ? ' tabindex="0" role="button"' : ''}></div>`).join('')}</div></div><div class="tb" part="toolbar"><button type="button" class="zo"></button><input type="range" min="1" step="0.01"><button type="button" class="zi"></button><button type="button" class="rot"></button></div><div class="sr" role="status" aria-live="polite"></div>`;
    this.img = this.$('img'); this.$('.zo').append(icon('zoom-out')); this.$('.zi').append(icon('zoom-in')); this.$('.rot').append(icon('rotate-right'), h('span', {}, t('Rotate')));
    this.img.addEventListener('load', () => { this.ok = true; this.shown.rot = this.rot; this.shown.aspect = this.aspect; this.$('.none').hidden = true; this.reset(); this.emit('ready', this.box); });
    this.img.addEventListener('error', () => { this.ok = false; this.layout(); });
    const st = this.$('.st'), r = this.$<HTMLInputElement>('input');
    st.addEventListener('pointerdown', e => this.down(e)); st.addEventListener('pointermove', e => this.move(e)); st.addEventListener('pointerup', () => this.up()); st.addEventListener('pointercancel', () => this.up());
    st.addEventListener('wheel', e => { if (!this.ok || !e.ctrlKey) return; e.preventDefault(); this.zoomTo(this.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08), true); }, { passive: false });
    r.addEventListener('input', e => { stop(e); this.zoomTo(+r.value, false); }); r.addEventListener('change', e => { stop(e); this.changed(); });
    this.$('.zo').addEventListener('click', () => this.zoomTo(this.zoom - 0.25, true)); this.$('.zi').addEventListener('click', () => this.zoomTo(this.zoom + 0.25, true));
    this.$('.rot').addEventListener('click', () => this.rotate());
    this.$('.box').addEventListener('keydown', e => this.key(e));
  }
  protected mounted() { this.ro ??= new ResizeObserver(() => { const st = this.$('.st'); if (st.clientWidth !== this.sw || st.clientHeight !== this.sh) { const old = { w: this.sw, h: this.sh }; this.sw = st.clientWidth; this.sh = st.clientHeight; if (old.w && this.ok) { const k = this.sw / old.w; this.b = { x: this.b.x * k, y: this.b.y * k, w: this.b.w * k, h: this.b.h * k }; this.pan = { x: this.pan.x * k, y: this.pan.y * k }; this.fit(); } this.layout(); } }); this.ro.observe(this.$('.st')); }
  protected unmounted() { this.ro?.disconnect(); }
  /** Width over height, or 0 for free. */
  private get ratio() { const a = String(this.aspect ?? '').trim(); if (!a || a === 'free') return 0; const m = /^(\d*\.?\d+)\s*[/:]\s*(\d*\.?\d+)$/.exec(a); const v = m ? +m[1] / +m[2] : +a; return Number.isFinite(v) && v > 0 ? v : 0; }
  private get rot() { return (((Math.round((this.rotation || 0) / 90) * 90) % 360) + 360) % 360; }
  /** The picture's size once turned. */
  private dims() { const w = this.img.naturalWidth || 300, hh = this.img.naturalHeight || 150; return this.rot % 180 ? { W: hh, H: w, w, h: hh } : { W: w, H: hh, w, h: hh }; }
  private scale() { const { W, H } = this.dims(); return Math.min(this.sw / W, this.sh / H) * clamp(this.zoom || 1, 1, this.maxZoom || 4); }
  /** Where the turned picture sits in the frame. */
  private pic(): Rect { const { W, H } = this.dims(), s = this.scale(); return { x: this.sw / 2 + this.pan.x - (W * s) / 2, y: this.sh / 2 + this.pan.y - (H * s) / 2, w: W * s, h: H * s }; }
  private bounds(): Rect { const p = this.pic(), x = Math.max(0, p.x), y = Math.max(0, p.y); return { x, y, w: Math.min(this.sw, p.x + p.w) - x, h: Math.min(this.sh, p.y + p.h) - y }; }
  private clampPan() { const { W, H } = this.dims(), s = this.scale(), mx = Math.max(0, (W * s - this.sw) / 2), my = Math.max(0, (H * s - this.sh) / 2); this.pan = { x: clamp(this.pan.x, -mx, mx), y: clamp(this.pan.y, -my, my) }; }
  /** Keeps the box inside the picture and the frame, at the right shape. */
  private fit() {
    const B = this.bounds(), a = this.ratio; let { x, y, w, h: hh } = this.b;
    w = Math.min(w, B.w); hh = Math.min(hh, B.h); if (a) { if (w / hh > a) w = hh * a; else hh = w / a; }
    w = Math.max(Math.min(16, B.w), w); hh = Math.max(Math.min(16, B.h), hh); if (a) { if (w / hh > a) w = hh * a; else hh = w / a; }
    this.b = { x: clamp(x, B.x, B.x + B.w - w), y: clamp(y, B.y, B.y + B.h - hh), w, h: hh };
  }
  /** Put the box back to the middle, as large as fits, and the zoom back to 1. */
  reset() {
    const st = this.$('.st'); this.sw = st.clientWidth; this.sh = st.clientHeight; this.pan = { x: 0, y: 0 }; this.p.zoom = 1; this.removeAttribute('zoom'); this.zoomWas = 1;
    const B = this.bounds(), a = this.ratio; let w = B.w * 0.8, hh = B.h * 0.8; if (a) { if (w / hh > a) w = hh * a; else hh = w / a; }
    this.b = { x: B.x + (B.w - w) / 2, y: B.y + (B.h - hh) / 2, w, h: hh }; this.layout(); this.changed();
  }
  /** Turn the picture by 90 degrees (or any multiple). */
  rotate(by = 90) { this.rotation = this.rot + by; }
  private zoomTo(z: number, done: boolean) {
    if (!this.ok) return; z = clamp(z, 1, this.maxZoom || 4); const s0 = this.scale(), c = { x: this.b.x + this.b.w / 2, y: this.b.y + this.b.h / 2 }, mid = { x: this.sw / 2 + this.pan.x, y: this.sh / 2 + this.pan.y };
    this.p.zoom = z; this.zoomWas = z; const k = this.scale() / s0;
    // keep the point under the box centre where it is
    this.pan = { x: c.x - (c.x - mid.x) * k - this.sw / 2, y: c.y - (c.y - mid.y) * k - this.sh / 2 }; this.clampPan(); this.fit(); this.layout();
    if (done) this.changed(); else this.emit('input', this.box);
  }
  private layout() {
    const st = this.$('.st'), none = this.$('.none'), box = this.$('.box'), r = this.$<HTMLInputElement>('input');
    st.style.setProperty('--sh', `${this.height}px`); r.max = String(this.maxZoom || 4); r.value = String(this.zoom || 1);
    box.hidden = this.img.hidden = !this.ok; if (!this.ok) { none.hidden = false; none.textContent = this.src ? t('Loading') : t('No image'); return; }
    const { w, h: hh } = this.dims(), s = this.scale(), p = this.pic();
    Object.assign(this.img.style, { left: `${p.x + p.w / 2 - w / 2}px`, top: `${p.y + p.h / 2 - hh / 2}px`, width: `${w}px`, height: `${hh}px`, transform: `rotate(${this.rot}deg) scale(${s})` });
    Object.assign(box.style, { left: `${this.b.x}px`, top: `${this.b.y}px`, width: `${this.b.w}px`, height: `${this.b.h}px` });
    const c = this.box; box.setAttribute('aria-label', `${t('Crop area')}: ${c.width} × ${c.height}`); box.setAttribute('aria-description', t('Arrows move it; on a corner, arrows resize'));
    this.root.querySelectorAll<HTMLElement>('.h[tabindex]').forEach(e => e.setAttribute('aria-label', t('Resize from corner') + ` ${e.dataset.h}`));
    this.$('.zo').setAttribute('aria-label', t('Zoom out')); this.$('.zi').setAttribute('aria-label', t('Zoom in')); r.setAttribute('aria-label', t('Zoom'));
  }
  /** The chosen area in pixels of the (turned) picture. */
  get box(): CropBox {
    if (!this.ok) return { x: 0, y: 0, width: 0, height: 0, rotation: this.rot };
    const p = this.pic(), s = this.scale(); return { x: Math.round((this.b.x - p.x) / s), y: Math.round((this.b.y - p.y) / s), width: Math.round(this.b.w / s), height: Math.round(this.b.h / s), rotation: this.rot };
  }
  /** The chosen area as a canvas. Give `width` (and/or `height`) to scale it; by default it keeps the picture's own pixels. */
  crop(size: { width?: number; height?: number } = {}): HTMLCanvasElement {
    const c = document.createElement('canvas'); if (!this.ok) return c;
    const p = this.pic(), s = this.scale(), R = { x: (this.b.x - p.x) / s, y: (this.b.y - p.y) / s, w: this.b.w / s, h: this.b.h / s };
    const ow = Math.max(1, Math.round(size.width ?? (size.height ? (size.height * R.w) / R.h : R.w))), oh = Math.max(1, Math.round(size.height ?? (ow * R.h) / R.w));
    c.width = ow; c.height = oh; const x = c.getContext('2d')!, { W, H, w, h: hh } = this.dims();
    x.imageSmoothingQuality = 'high'; x.scale(ow / R.w, oh / R.h); x.translate(-R.x + W / 2, -R.y + H / 2); x.rotate((this.rot * Math.PI) / 180); x.drawImage(this.img, -w / 2, -hh / 2, w, hh);
    return c;
  }
  /** The chosen area as a data URL, such as `image/png` or `image/jpeg` with a quality from 0 to 1. */
  toDataURL(type = 'image/png', quality?: number, size: { width?: number; height?: number } = {}) { return this.crop(size).toDataURL(type, quality); }
  private changed() { const b = this.box; this.emit('change', b); }
  private down(e: PointerEvent) {
    if (!this.ok || e.button !== 0) return; const tg = e.target as HTMLElement, hd = tg.closest<HTMLElement>('.h')?.dataset.h, inBox = !!tg.closest('.box');
    e.preventDefault(); (tg.closest('.h,.box') as HTMLElement ?? this.$('.st')).focus?.({ preventScroll: true }); this.$('.st').setPointerCapture(e.pointerId);
    this.drag = { mode: hd ?? (inBox ? 'move' : 'pan'), sx: e.clientX, sy: e.clientY, b: { ...this.b }, pan: { ...this.pan }, id: e.pointerId };
  }
  private move(e: PointerEvent) {
    const d = this.drag; if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (d.mode === 'move') { this.b = { ...d.b, x: d.b.x + dx, y: d.b.y + dy }; this.fit(); }
    else if (d.mode === 'pan') { const p0 = this.pic(); this.pan = { x: d.pan.x + dx, y: d.pan.y + dy }; this.clampPan(); const p1 = this.pic(); this.b = { ...this.b, x: this.b.x + p1.x - p0.x, y: this.b.y + p1.y - p0.y }; this.fit(); }
    else this.resize(d.mode, d.b, dx, dy);
    this.layout(); this.emit('input', this.box);
  }
  private up() { if (!this.drag) return; this.drag = null; this.changed(); }
  /** Drag handle `m` of box `b0` by dx, dy, keeping the opposite side still and the shape when `aspect` is set. */
  private resize(m: string, b0: Rect, dx: number, dy: number) {
    const B = this.bounds(), a = this.ratio, min = 16, ex = m.includes('e') ? 1 : m.includes('w') ? -1 : 0, ey = m.includes('s') ? 1 : m.includes('n') ? -1 : 0;
    let L = b0.x, T = b0.y, Rr = b0.x + b0.w, Bt = b0.y + b0.h;
    if (ex > 0) Rr = clamp(Rr + dx, L + min, B.x + B.w); if (ex < 0) L = clamp(L + dx, B.x, Rr - min);
    if (ey > 0) Bt = clamp(Bt + dy, T + min, B.y + B.h); if (ey < 0) T = clamp(T + dy, B.y, Bt - min);
    let w = Rr - L, hh = Bt - T;
    if (a) {
      const ax = ex > 0 ? b0.x : ex < 0 ? b0.x + b0.w : b0.x + b0.w / 2, ay = ey > 0 ? b0.y : ey < 0 ? b0.y + b0.h : b0.y + b0.h / 2;
      const maxW = ex > 0 ? B.x + B.w - ax : ex < 0 ? ax - B.x : 2 * Math.min(ax - B.x, B.x + B.w - ax), maxH = ey > 0 ? B.y + B.h - ay : ey < 0 ? ay - B.y : 2 * Math.min(ay - B.y, B.y + B.h - ay);
      if (ex && ey) { if (Math.abs(dy) > Math.abs(dx)) w = hh * a; else if (!dx) w = Math.max(w, hh * a); } else if (!ex) w = hh * a;
      w = Math.max(min, Math.min(w, maxW, maxH * a)); hh = w / a;
      L = ex > 0 ? ax : ex < 0 ? ax - w : ax - w / 2; T = ey > 0 ? ay : ey < 0 ? ay - hh : ay - hh / 2;
    }
    this.b = { x: L, y: T, w, h: hh };
  }
  private key(e: KeyboardEvent) {
    const step = e.shiftKey ? 10 : 1, k = e.key, dx = k === 'ArrowLeft' ? -step : k === 'ArrowRight' ? step : 0, dy = k === 'ArrowUp' ? -step : k === 'ArrowDown' ? step : 0, hd = (e.target as HTMLElement).dataset.h;
    if (k === '+' || k === '=') { e.preventDefault(); this.zoomTo(this.zoom + 0.1, true); return; } if (k === '-') { e.preventDefault(); this.zoomTo(this.zoom - 0.1, true); return; }
    if (!dx && !dy) return; e.preventDefault();
    if (hd) this.resize(hd, { ...this.b }, dx, dy); else { this.b = { ...this.b, x: this.b.x + dx, y: this.b.y + dy }; this.fit(); }
    this.layout(); this.changed(); const c = this.box; say(this.$('[role=status]'), `${c.width} × ${c.height}, ${t('at')} ${c.x}, ${c.y}`);
  }
  protected update() {
    this.$('.st').style.setProperty('--sh', `${this.height}px`); this.img.alt = this.alt; this.img.crossOrigin = this.cors ? 'anonymous' : null;
    if (this.src !== this.shown.src) { this.shown.src = this.src; this.ok = false; if (this.src) this.img.src = this.src; else this.img.removeAttribute('src'); this.layout(); return; }
    if (this.ok && (this.rot !== this.shown.rot || this.aspect !== this.shown.aspect)) { this.shown.rot = this.rot; this.shown.aspect = this.aspect; this.reset(); return; }
    if (this.ok && this.zoom !== this.zoomWas) this.zoomTo(this.zoom, true);
    this.layout();
  }
}

for (const [tag, c] of Object.entries({ chart: HkChart, sortable: HkSortable, kanban: HkKanban, signature: HkSignature, editor: HkEditor, cropper: HkCropper })) define(`hk-${tag}`, c);
