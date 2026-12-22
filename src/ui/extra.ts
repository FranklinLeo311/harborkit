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
/** A line through the points: straight, stepped, or smooth without overshooting (monotone cubic). */
function curve(p: [number, number][], mode: 'linear' | 'smooth' | 'step'): string {
  if (!p.length) return '';
  if (mode === 'step') { let out = `M${r1(p[0][0])},${r1(p[0][1])}`; for (let i = 1; i < p.length; i++) { const mx = (p[i - 1][0] + p[i][0]) / 2; out += `H${r1(mx)}V${r1(p[i][1])}H${r1(p[i][0])}`; } return out; }
  if (mode !== 'smooth' || p.length < 3) return p.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)},${r1(y)}`).join('');
  const n = p.length, d: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) d[i] = (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0] || 1);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (!d[i]) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b; if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; } }
  let out = `M${r1(p[0][0])},${r1(p[0][1])}`;
  for (let i = 0; i < n - 1; i++) { const [x0, y0] = p[i], [x1, y1] = p[i + 1], dx = (x1 - x0) / 3; out += `C${r1(x0 + dx)},${r1(y0 + m[i] * dx)},${r1(x1 - dx)},${r1(y1 - m[i + 1] * dx)},${r1(x1)},${r1(y1)}`; }
  return out;
}
const num = (v: any): number | null => (v === null || v === undefined || v === '' || typeof v === 'boolean' || !Number.isFinite(+v) ? null : +v);
const isNum = (v: any): v is number => typeof v === 'number' && Number.isFinite(v);
const minmax = (v: number[]): [number, number] => { let a = Infinity, b = -Infinity; for (const x of v) { if (x < a) a = x; if (x > b) b = x; } return v.length ? [a, b] : [0, 1]; };

/** How numbers are written on axes, in tooltips, data labels and the table. */
export interface ChartFormat {
  /** `number` (default), `currency`, `percent` (the value 25 shows as 25%) or `compact` (12K, 3.4M). */ style?: 'number' | 'currency' | 'percent' | 'compact';
  /** Exact number of decimals. */ decimals?: number;
  /** Text before the number, such as `~`. */ prefix?: string;
  /** Text after the number, such as ` kg`. */ suffix?: string;
  /** ISO currency code for `currency`, such as USD, EUR or INR. Defaults to USD. */ currency?: string;
  /** Locale such as `en-IN` or `de-DE`; defaults to the browser's. */ locale?: string;
}
const NF = new Map<string, Intl.NumberFormat>();
/** Write a number the way a chart does: plain, currency, percent (25 shows as 25%) or compact (12K), with decimals, prefix and suffix. `short` is for axis ticks: big plain numbers become compact. Missing values show as a dash. */
export function formatNumber(v: number | null | undefined, f?: ChartFormat | ChartFormat['style'], short = false): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '–';
  const o: ChartFormat = typeof f === 'string' ? { style: f } : f ?? {}, style = o.style ?? 'number', compact = style === 'compact' || (short && Math.abs(v) >= 10000 && o.decimals === undefined);
  const nf: Intl.NumberFormatOptions = {};
  if (style === 'currency') { nf.style = 'currency'; nf.currency = o.currency || 'USD'; }
  if (style === 'percent') { nf.style = 'percent'; v /= 100; }
  if (compact) { nf.notation = 'compact'; nf.maximumFractionDigits = o.decimals ?? 1; }
  else if (o.decimals !== undefined) nf.minimumFractionDigits = nf.maximumFractionDigits = clamp(Math.round(o.decimals), 0, 20);
  else if (short || style !== 'currency') { nf.minimumFractionDigits = 0; nf.maximumFractionDigits = 2; }
  const key = (o.locale ?? '') + JSON.stringify(nf); let fm = NF.get(key);
  if (!fm) { try { fm = new Intl.NumberFormat(o.locale || undefined, nf); } catch { fm = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }); } NF.set(key, fm); }
  return (o.prefix ?? '') + fm.format(v) + (o.suffix ?? '');
}

export interface HistogramBin { x0: number; x1: number; count: number }
/** Split numbers into about `count` bins with round edges (Sturges' rule when no count is given), or into the bins between the given `edges`. Each finite value lands in exactly one bin; the last bin includes its upper edge. */
export function histogramBins(values: (number | null | undefined)[], count?: number, edges?: number[]): HistogramBin[] {
  const v = values.filter(isNum);
  if (!edges) {
    if (!v.length) return [];
    const [lo, hi] = minmax(v), want = count && count >= 1 ? Math.round(count) : Math.ceil(Math.log2(v.length)) + 1;
    edges = lo === hi ? [lo - 0.5, lo + 0.5] : niceTicks(lo, hi, want + 1);
  }
  const e = edges, bins = e.slice(0, -1).map((x0, k) => ({ x0, x1: e[k + 1], count: 0 }));
  if (!bins.length) return bins;
  for (const x of v) {
    if (x < e[0] || x > e[e.length - 1]) continue;
    let a = 0, b = bins.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (e[m] <= x) a = m; else b = m - 1; }
    bins[a].count++;
  }
  return bins;
}

export interface BoxStats { min: number; q1: number; median: number; q3: number; max: number; mean?: number; outliers: number[]; n?: number }
/** Box-plot numbers from raw values: quartiles by linear interpolation (as Excel's QUARTILE.INC), whiskers to the furthest values within 1.5 × IQR of the box, and the values beyond them as outliers. Null when there are no numbers. */
export function quartiles(values: (number | null | undefined)[]): BoxStats | null {
  const s = values.filter(isNum).sort((a, b) => a - b), n = s.length; if (!n) return null;
  const q = (p: number) => { const h = (n - 1) * p, lo = Math.floor(h); return lo + 1 < n ? s[lo] + (h - lo) * (s[lo + 1] - s[lo]) : s[lo]; };
  const q1 = q(0.25), median = q(0.5), q3 = q(0.75), iqr = q3 - q1, lf = q1 - 1.5 * iqr, hf = q3 + 1.5 * iqr, inside = s.filter(x => x >= lf && x <= hf);
  return { min: inside[0], max: inside[inside.length - 1], q1, median, q3, mean: s.reduce((a, b) => a + b, 0) / n, outliers: s.filter(x => x < lf || x > hf), n };
}

export interface WaterfallStep { value: number; start: number; end: number; kind: 'up' | 'down' | 'total' }
/** Running totals for a waterfall: each change floats from the total so far; the indexes in `totals` are bars from zero showing the total reached at that point. */
export function waterfallSteps(values: (number | null | undefined)[], totals: number[] = []): WaterfallStep[] {
  let run = 0;
  return values.map((v, i) => {
    if (totals.includes(i)) return { value: run, start: 0, end: run, kind: 'total' as const };
    const x = isNum(v) ? v : 0, start = run; run = +(run + x).toPrecision(15);
    return { value: x, start, end: run, kind: x < 0 ? 'down' as const : 'up' as const };
  });
}

/** A node of hierarchical data for a sunburst. A node's size is its `value`, or the sum of its children when that is larger. */
export interface ChartNode { name: string; value?: number; color?: string; children?: ChartNode[] }
export interface SunburstArc { node: ChartNode; path: number[]; depth: number; a0: number; a1: number; value: number }
/** Size of a tree node: its own value, or the sum of its children when larger. */
export function nodeValue(n: ChartNode): number {
  const kids = (n.children ?? []).reduce((a, c) => a + nodeValue(c), 0), own = num(n.value);
  return Math.max(own !== null && own > 0 ? own : 0, kids);
}
/** Lay out a tree as rings from angle `a0` to `a1` (radians). Each node gets its share of its parent's angle; depth 1 is the inner ring; `skip` leaves out top-level nodes by index. */
export function sunburstLayout(nodes: ChartNode[], a0 = 0, a1 = Math.PI * 2, maxDepth = Infinity, skip?: Set<number>): SunburstArc[] {
  const out: SunburstArc[] = [];
  const walk = (list: ChartNode[], from: number, to: number, denom: number | null, depth: number, path: number[]) => {
    const vals = list.map((n, k) => (depth === 1 && skip?.has(k) ? 0 : nodeValue(n))), total = vals.reduce((a, b) => a + b, 0), base = Math.max(total, denom ?? 0);
    if (!total) return;
    let at = from;
    list.forEach((n, k) => {
      const v = vals[k]; if (!v) return;
      const span = ((to - from) * v) / base, p = [...path, k];
      out.push({ node: n, path: p, depth, a0: at, a1: at + span, value: v });
      if (n.children?.length && depth < maxDepth) walk(n.children, at, at + span, v, depth + 1, p);
      at += span;
    });
  };
  walk(nodes, a0, a1, null, 1, []);
  return out;
}

const DAY = 864e5;
export type TimeUnit = 'second' | 'minute' | 'hour' | 'day' | 'month' | 'year';
const STEPS: [TimeUnit, number, number][] = [['second', 1, 1e3], ['second', 5, 5e3], ['second', 15, 15e3], ['second', 30, 3e4], ['minute', 1, 6e4], ['minute', 5, 3e5], ['minute', 15, 9e5], ['minute', 30, 18e5], ['hour', 1, 36e5], ['hour', 3, 108e5], ['hour', 6, 216e5], ['hour', 12, 432e5], ['day', 1, DAY], ['day', 2, 2 * DAY], ['day', 7, 7 * DAY], ['day', 14, 14 * DAY], ['month', 1, 30.44 * DAY], ['month', 3, 91.3 * DAY], ['month', 6, 182.6 * DAY], ['year', 1, 365.25 * DAY], ['year', 2, 730.5 * DAY], ['year', 5, 1826 * DAY], ['year', 10, 3652 * DAY], ['year', 25, 9131 * DAY], ['year', 50, 18262 * DAY], ['year', 100, 36525 * DAY]];
/** Ticks for a time axis between two times (ms, UTC): whole seconds, minutes, hours, days, Monday-started weeks, months or years, at most about `count` of them. */
export function timeTicks(t0: number, t1: number, count = 6): { ticks: number[]; unit: TimeUnit; step: number } {
  if (!(t1 > t0)) return { ticks: Number.isFinite(t0) ? [t0] : [], unit: 'day', step: 1 };
  const st = STEPS.find(s => (t1 - t0) / s[2] <= Math.max(1, count)) ?? STEPS[STEPS.length - 1], [unit, n, ms] = st, ticks: number[] = [];
  if (unit === 'month' || unit === 'year') {
    const d = new Date(t0); let y = d.getUTCFullYear(), m = unit === 'year' ? 0 : d.getUTCMonth();
    if (unit === 'year') y = Math.floor(y / n) * n; else m = Math.floor(m / n) * n;
    for (let k = 0; k < 2000; k++) { const t = Date.UTC(y, m, 1); if (t > t1) break; if (t >= t0) ticks.push(t); if (unit === 'year') y += n; else m += n; }
  } else if (unit === 'day' && n >= 7) {
    const day = Math.floor(t0 / DAY) * DAY, monday = day - ((new Date(day).getUTCDay() + 6) % 7) * DAY;
    for (let t = monday; t <= t1; t += n * DAY) if (t >= t0) ticks.push(t);
  } else for (let t = Math.ceil(t0 / ms) * ms; t <= t1; t += ms) ticks.push(t);
  return { ticks, unit, step: n };
}
const DF = new Map<string, Intl.DateTimeFormat>();
function dfmt(t: number, o: Intl.DateTimeFormatOptions) { const k = JSON.stringify(o); let f = DF.get(k); if (!f) DF.set(k, f = new Intl.DateTimeFormat(undefined, { ...o, timeZone: 'UTC' })); return f.format(t); }
function timeLabel(t: number, unit: TimeUnit, first: boolean): string {
  const d = new Date(t);
  if (unit === 'year') return dfmt(t, { year: 'numeric' });
  if (unit === 'month') return d.getUTCMonth() === 0 || first ? dfmt(t, { month: 'short', year: 'numeric' }) : dfmt(t, { month: 'short' });
  if (unit === 'day') return dfmt(t, { day: 'numeric', month: 'short' });
  if (d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0) return dfmt(t, { day: 'numeric', month: 'short' });
  return dfmt(t, unit === 'second' ? { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' } : { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
}
/** Milliseconds from a date string, a number (ms) or a Date. */
function parseTime(x: any): number { if (x instanceof Date) return x.getTime(); if (typeof x === 'number') return x; const s = String(x ?? '').trim(); return /^-?\d+$/.test(s) ? +s : Date.parse(s); }

export interface ChartPoint { x: number | string; y: number; size?: number; label?: string; color?: string }
export interface ChartSeries {
  name: string;
  /** One value per label. Box plots take raw numbers (an array) or `{ min, q1, median, q3, max }` per label; histograms take the raw numbers. */ values: any[];
  color?: string;
  /** A colour per value (per bar or point). */ colors?: string[];
  /** In a `combo` chart: `bar`, `line` or `area`. */ type?: 'bar' | 'line' | 'area';
  /** In a `combo` chart: `right` puts the series on a second value axis. */ axis?: 'left' | 'right';
  /** Scatter, bubble and time series: `{ x, y, size, label, color }` or `[x, y, size]`. */ points?: (ChartPoint | [number | string, number, number?])[];
  /** Draw this line dashed. */ dashed?: boolean;
  /** Line width of this series in pixels. */ width?: number;
  /** Write this series' values on the chart (overrides `options.labels`). */ labels?: boolean;
  /** Number format for this series' values, such as a percent line beside currency bars. */ format?: ChartFormat | ChartFormat['style'];
}
/** A series as you pass it in: `values` may be left out when `points` is given (scatter, bubble, time series). */
export type ChartSeriesInput = Omit<ChartSeries, 'values'> & { values?: any[] };
/** Chart data after it has been read and checked: every series has `values`. */
type ChartFrame = Omit<ChartData, 'series'> & { series: ChartSeries[] };
export interface ChartData { labels?: string[]; series: ChartSeriesInput[]; /** Waterfall: indexes of bars that show the running total instead of a change. */ totals?: number[] }
export type ChartType = 'line' | 'area' | 'bar' | 'pie' | 'donut' | 'sparkline' | 'scatter' | 'bubble' | 'heatmap' | 'boxplot' | 'histogram' | 'waterfall' | 'combo' | 'sunburst' | 'timeseries' | 'radar' | 'funnel';
/** One axis. `x` is the category (or horizontal) axis, `y` the value axis (it runs along the bottom when bars are horizontal), `y2` the right-hand axis of a combo chart. */
export interface ChartAxis {
  /** Axis title. */ title?: string;
  /** Format of the tick labels; defaults to the chart's `format`. */ format?: ChartFormat | ChartFormat['style'];
  /** Lowest value shown. */ min?: number;
  /** Highest value shown. */ max?: number;
  /** About how many ticks. */ ticks?: number;
  /** Grid lines for this axis (value axes have them by default, the x axis not). */ grid?: boolean;
  /** Hide the tick labels. */ hidden?: boolean;
}
export interface ChartReference {
  /** Where the line goes: a number on the value axis, or a label (or x value) for `axis: 'x'`. */ value: number | string;
  /** Text written beside the line. */ label?: string;
  /** `y` (default), `y2` or `x`. */ axis?: 'x' | 'y' | 'y2';
  /** Line colour; defaults to the danger colour. */ color?: string;
  /** Dashed line (default true). */ dashed?: boolean;
  /** Where the label sits along the line: `end` (default) or `start`. */ position?: 'start' | 'end';
}
export interface ChartAnnotation { /** Label or x value. */ x: number | string; /** Value. */ y: number; /** The note. */ text: string; color?: string; axis?: 'y' | 'y2' }
/** Everything that can be changed on a chart. Each key is optional; the matching attribute (such as `legend` or `smooth`) is used when a key is left out. */
export interface ChartOptions {
  x?: ChartAxis; y?: ChartAxis; y2?: ChartAxis;
  /** Format of the values in tooltips, data labels and the table. */ format?: ChartFormat | ChartFormat['style'];
  /** Where the legend goes: `top`, `bottom`, `left`, `right` or `none`. */ legend?: 'top' | 'bottom' | 'left' | 'right' | 'none';
  /** Write each value on the chart. */ labels?: boolean;
  /** Grid lines (false removes them all). */ grid?: boolean;
  /** Tooltips on hover and focus (default true). */ tooltip?: boolean;
  /** Line width in pixels. */ lineWidth?: number;
  /** Radius of the points on lines and scatter charts. */ pointSize?: number;
  /** Show the points on lines (they always show on hover). */ points?: boolean;
  /** `linear`, `smooth` or `step`. */ curve?: 'linear' | 'smooth' | 'step';
  /** Corner radius of bars. */ barRadius?: number;
  /** Space between bar groups, 0 to 0.95 of the band. */ barGap?: number;
  /** Bars run left to right. */ horizontal?: boolean;
  /** Stack bars and areas. */ stacked?: boolean;
  /** Lines across the chart at a value (targets, limits, averages). */ references?: ChartReference[];
  /** Notes pinned to a point. */ annotations?: ChartAnnotation[];
  /** Draw-in animation (default true; always off when the system asks for less motion). */ animation?: boolean;
  /** Colours for the series (or slices) in order. */ colors?: string[];
  /** Heatmap colour stops from low to high: two or three CSS colours. */ heat?: string[];
  /** Hole in a donut or sunburst as a share of the radius (0 to 0.9). */ innerRadius?: number;
  /** Histogram: about how many bins. */ bins?: number;
  /** Bubble: radius of the largest bubble in pixels. */ maxSize?: number;
  /** Sunburst: how many rings to show at once (default 3). */ depth?: number;
  /** Time series: show the range slider under the chart (default true). */ brush?: boolean;
  /** Names used in scatter and bubble tooltips. */ names?: { x?: string; y?: string; size?: string };
}
/** What a `formatTooltip` function receives. */
export interface ChartTooltipContext { type: ChartType; index: number; label: string; series?: string; seriesIndex?: number; value?: number | null; values: { name: string; value: string; color: string }[]; point?: Record<string, any> }
type Tip = { title: string; rows: [string, string, string, boolean?][] };
type Pt = { el: SVGElement; s: number; i: number; x: number; y: number; tip?: Tip; ctx?: ChartTooltipContext };
type Frame = { C: (i: number) => number; X: (v: number) => number; V: (v: number) => number; V2: (v: number) => number; z: number; z2: number; band: number; left: number; right: number; top: number; bottom: number; hz: boolean; at: (c: number, p: number) => [number, number] };
type Geo = { mode: 'index' | 'point'; xs?: number[]; hz?: boolean; band: number; left: number; right: number; top: number; bottom: number; hl: 'bar' | 'line' | 'none'; dim?: boolean; linear?: boolean };
type TimeModel = { t: number[]; series: { name: string; values: (number | null)[]; color?: string; type?: string; dashed?: boolean; width?: number }[] };

/** Charts drawn as SVG with no other package: line, area, bar, combo (bar and line, two axes), pie, donut, sparkline, scatter, bubble, heatmap, box plot, histogram, waterfall, sunburst, time series (with a range slider), radar and funnel. Every part can be changed with `options`, CSS custom properties (`--hk-chart-1` to `--hk-chart-8`, `--hk-chart-grid`, `--hk-chart-axis`, `--hk-chart-font-size`, `--hk-chart-line-width`, `--hk-chart-area-opacity`, `--hk-chart-up`, `--hk-chart-down`, `--hk-chart-total`, `--hk-chart-heat-low`, `--hk-chart-heat-high`, `--hk-chart-table-height`) and `::part()`. Points can be reached with the keyboard, and the numbers are always in a table for screen readers (or on screen with `table`). */
export class HkChart extends Hk {
  static props = { type: ['s', 'line'], data: ['j'], colors: ['j'], stacked: ['b'], smooth: ['b'], height: ['n'], label: ['s'], unit: ['s'], legend: ['s', 'bottom'], min: ['n'], max: ['n'], options: ['j'], table: ['s'], bins: ['n'], horizontal: ['b'], zoom: ['j'], fill: ['b'] } as any;
  static css = SR + `:host([fill]){height:100%;min-height:var(--hk-chart-min-height,160px)}:host([fill]) :is(.w,.body,.main){flex:1 1 auto;min-height:0}:host([fill]) .w{height:100%}:host([fill]) .plot{flex:1 1 auto;height:auto;min-height:var(--hk-chart-min-height,160px)}
:host{display:block;--c0:var(--hk-chart-1,var(--hk-accent));--c1:var(--hk-chart-2,var(--hk-info));--c2:var(--hk-chart-3,var(--hk-warn));--c3:var(--hk-chart-4,light-dark(#7a4fb5,#c3a5ee));--c4:var(--hk-chart-5,var(--hk-danger));--c5:var(--hk-chart-6,light-dark(#1f7a8c,#86cfdf));--c6:var(--hk-chart-7,light-dark(#a8467a,#f0a0c8));--c7:var(--hk-chart-8,var(--hk-muted))}
:host([type=sparkline]){display:inline-block;width:120px;vertical-align:middle}:host([type=sparkline]) .cap{display:none}.w{display:flex;flex-direction:column;gap:10px}.cap{font-weight:600}.cap:empty{display:none}
.body{display:flex;flex-direction:column;gap:10px;min-width:0}.l-top{flex-direction:column-reverse}.l-right,.l-left{flex-direction:row;align-items:center}.l-left{flex-direction:row-reverse}.l-none>.lg{display:none}.l-right>.lg,.l-left>.lg{flex-direction:column;align-items:flex-start;flex-wrap:nowrap;flex:none;max-width:40%}
.main{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}.plot{position:relative;min-width:0;height:var(--ch,240px)}svg{display:block;width:100%;height:100%;overflow:visible;touch-action:pan-y;font-size:var(--hk-chart-font-size,12px)}
.ax{fill:var(--hk-chart-axis,var(--hk-muted));font-variant-numeric:tabular-nums}.at{fill:var(--hk-chart-axis,var(--hk-muted));font-weight:600}.cl{fill:var(--hk-text)}.gl{stroke:var(--hk-chart-grid,var(--hk-line))}.zl{stroke:var(--hk-edge)}
.ln{fill:none;stroke-width:var(--lw,var(--hk-chart-line-width,2.25px));stroke-linejoin:round;stroke-linecap:round}.ar{stroke:none;opacity:var(--hk-chart-area-opacity,.16)}.stk .ar{opacity:.5}.sp .ln{stroke-width:1.75px}.sp .ar{opacity:.14}
.pt{cursor:pointer;outline:none}circle.lp{fill:var(--hk-surface);stroke-width:2}.dense circle.lp:not(.on):not(:focus),circle.np:not(.on):not(:focus){opacity:0}.pt{transition:opacity var(--hk-duration)}.dim .pt:not(.on):not(.lp):not(.cell){opacity:.5}
.pt:focus-visible{stroke:var(--hk-text);stroke-width:3}path.sl,path.arc{stroke:var(--hk-surface);stroke-width:1.5;transition:transform var(--hk-duration),opacity var(--hk-duration)}path.sl{stroke-width:2}.gd{stroke:var(--hk-edge);stroke-dasharray:3 3;pointer-events:none}.bd{fill:color-mix(in srgb,var(--hk-text) 6%,transparent);pointer-events:none}
.cell.on,.cell:focus-visible{stroke:var(--hk-text);stroke-width:2}.dot{stroke:var(--hk-surface);stroke-width:1}.bub{fill-opacity:.6;stroke-width:1.5}.bx{stroke-width:1.5}.wk{stroke-width:1.5}.md{stroke-width:2.5}.ol{fill:none;stroke-width:1.25}.cn{stroke:var(--hk-edge);stroke-dasharray:3 3}.fc{opacity:.16}
.dl{fill:var(--hk-text);font-weight:600;font-variant-numeric:tabular-nums;pointer-events:none}.halo{paint-order:stroke;stroke:var(--hk-surface);stroke-width:3px;stroke-linejoin:round}.ref{stroke-width:1.5;pointer-events:none}.rl{fill:var(--hk-text);font-weight:600}.an{fill:var(--hk-text);font-weight:600}
.ctr{fill:var(--hk-surface)}.ctr.zo{cursor:pointer;stroke:var(--hk-edge)}.ctr.zo:focus-visible{stroke:var(--hk-accent);stroke-width:2}
.tot{font-size:22px;font-weight:650;fill:var(--hk-text)}.tl{font-size:12px;fill:var(--hk-muted)}
.anim .ln{stroke-dasharray:1;animation:draw calc(var(--hk-duration) * 6) ease-out both}.anim .ln.dsh{stroke-dasharray:6 4;animation-name:fade}.anim .ar,.anim circle.pt,.anim .fx,.anim .dl{animation:fade calc(var(--hk-duration) * 6) ease-out both}.anim rect.pt{transform-box:fill-box;transform-origin:50% 100%;animation:grow calc(var(--hk-duration) * 4) cubic-bezier(.2,.8,.2,1) both}.anim rect.pt.neg{transform-origin:50% 0}.anim .hz rect.pt{transform-origin:0 50%;animation-name:growx}.anim .hz rect.pt.neg{transform-origin:100% 50%}.anim rect.fx{animation-name:fade}.anim .pie{animation:spin calc(var(--hk-duration) * 5) cubic-bezier(.2,.8,.2,1) both;transform-box:fill-box;transform-origin:50% 50%}
@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@keyframes fade{from{opacity:0}}@keyframes grow{from{transform:scaleY(0)}}@keyframes growx{from{transform:scaleX(0)}}@keyframes spin{from{opacity:0;transform:rotate(-40deg) scale(.85)}}
.tip{position:absolute;z-index:2;top:0;left:0;min-width:120px;padding:8px 10px;pointer-events:none;font-size:.9em;white-space:nowrap;background:var(--hk-surface);border:1px solid var(--hk-line);border-radius:var(--hk-radius);box-shadow:var(--hk-sh-2)}.tip.cust{white-space:pre-line}.tip b{display:block;margin-bottom:4px}.tip div{display:flex;align-items:center;gap:8px}.tip div span{margin-inline-start:auto;padding-inline-start:14px;font-weight:600;font-variant-numeric:tabular-nums}
.sw{display:inline-block;flex:none;width:10px;height:10px;border-radius:3px}.lg{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 14px}.lg:empty{display:none}
.lg button,.lg .st{display:inline-flex;align-items:center;gap:7px;padding:2px 6px;border-radius:4px;font-size:.93em;text-align:start}.lg button:hover{background:color-mix(in srgb,var(--hk-text) 7%,transparent)}.lg button[aria-pressed=false]{color:color-mix(in srgb,var(--hk-text) 55%,var(--hk-muted));text-decoration:line-through}.lg button[aria-pressed=false] .sw{opacity:.3}
.scale{display:flex;align-items:center;gap:8px;font-size:.93em;color:var(--hk-muted);font-variant-numeric:tabular-nums}.scale i{display:block;width:min(200px,30vw);height:10px;border-radius:5px}
.tbar{display:flex;justify-content:flex-end}.tt{display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:0 12px;border:1px solid var(--hk-edge);border-radius:var(--hk-control-radius);font-size:.93em}.tt:hover{background:color-mix(in srgb,var(--hk-text) 7%,transparent)}
.tbl{max-height:var(--hk-chart-table-height,300px);overflow:auto;border:1px solid var(--hk-line);border-radius:var(--hk-radius)}.tbl table{width:100%;border-collapse:collapse;font-size:.93em;font-variant-numeric:tabular-nums}.tbl th,.tbl td{padding:6px 12px;text-align:end;border-top:1px solid var(--hk-line);white-space:nowrap}
.tbl thead th,.tbl thead td{position:sticky;top:0;background:var(--hk-header,var(--hk-surface));border-top:0}.tbl th[scope=row],.tbl thead th:first-child{text-align:start}.tbl th[scope=row]{font-weight:500}
.brush{position:relative;height:46px}.brush svg{touch-action:none;cursor:crosshair}.ov{fill:none;stroke-width:1.25}.ova{stroke:none;opacity:.12}.sh{fill:color-mix(in srgb,var(--hk-text) 10%,transparent);pointer-events:none}.bfr{fill:none;stroke:var(--hk-line)}.win{fill:transparent;stroke:var(--hk-accent);stroke-width:1.5;cursor:grab}.hd{fill:var(--hk-surface);stroke:var(--hk-accent);stroke-width:1.5;cursor:ew-resize;outline:none}.hd:focus-visible{fill:var(--hk-accent);stroke-width:2.5}`;
  /** `line`, `area`, `bar`, `combo` (bars and lines, two axes), `pie`, `donut`, `sparkline`, `scatter`, `bubble`, `heatmap`, `boxplot`, `histogram`, `waterfall`, `sunburst`, `timeseries`, `radar` or `funnel`. */ declare type: ChartType;
  /** `{ labels, series: [{ name, values, color, colors, type, axis, points }] }`. A plain list of numbers also works (one series). Heatmap: each series is a row, each label a column. Scatter and bubble: `points` per series. Time series: dates as labels, or `points: [[date, value], …]`. Sunburst: a tree `{ name, children: [{ name, value }] }` or a list of nodes. Waterfall: `totals` lists the indexes of total bars. */ declare data: ChartData | number[] | ChartNode | ChartNode[] | undefined;
  /** CSS colours for the series (or slices) in order; the default palette follows the theme. Set `--hk-chart-1` to `--hk-chart-8` to change it everywhere. */ declare colors: string[] | undefined;
  /** Bars and areas: stack the series instead of placing them side by side. */ declare stacked: boolean;
  /** Lines and areas: smooth curves that never overshoot the data (same as `options.curve: 'smooth'`). */ declare smooth: boolean;
  /** Height in pixels. Defaults to 240 (300 for sunburst and radar, 36 for a sparkline). A time series adds its range slider below. */ declare height: number | undefined;
  /** Take the height of the box the chart is in (a panel stretched by its row, a flex/grid cell) instead of a fixed height;
   *  the plot redraws when that box is resized. Never shorter than `--hk-chart-min-height` (160px). `height` is ignored. */ declare fill: boolean;
  /** Title above the chart, also its accessible name. */ declare label: string;
  /** Written after every value in tooltips, labels and the table, such as ` kg` or `%`. */ declare unit: string;
  /** Where the legend sits: `bottom`, `top`, `left`, `right` or `none`. Click an entry to hide that series. */ declare legend: 'bottom' | 'top' | 'left' | 'right' | 'none';
  /** Lowest value on the axis; defaults to fit the data (and 0 for bars and areas). */ declare min: number | undefined;
  /** Highest value on the axis. */ declare max: number | undefined;
  /** Everything else, as one object: axis titles and formats, number format, grid, legend, data labels, line width, point size, curve, bar radius and gap, horizontal bars, reference lines, annotations, animation, colours, heat colours and more (see ChartOptions). */ declare options: ChartOptions | undefined;
  /** Show the numbers as a table: `toggle` (or just `table`) adds a "Show table" button, `open` starts with it shown, `always` shows it with no button. Without it the table is still there for screen readers. */ declare table: '' | 'toggle' | 'open' | 'always' | 'none';
  /** Histogram: about how many bins (Sturges' rule when not set). */ declare bins: number | undefined;
  /** Bars (and other category charts) run left to right. */ declare horizontal: boolean;
  /** Time series: the range shown, `[from, to]` as dates or milliseconds. The range slider changes it and fires `zoom` with `{ from, to }`. */ declare zoom: [string | number, string | number] | null | undefined;
  /** Write the tooltip yourself: return text, an element, or nothing for the default. */ declare formatTooltip?: (ctx: ChartTooltipContext) => string | Node | null | undefined;
  /** Write numbers yourself: `where` is `value` (tooltips, labels, table) or the axis (`x`, `y`, `y2`). Return nothing for the default. */ declare formatValue?: (value: number, where: 'value' | 'x' | 'y' | 'y2') => string | null | undefined;
  private off = new Set<number>(); private pts: Pt[] = []; private cur = 0; private key = ''; private ro?: ResizeObserver; private w = 0;
  private geo: Geo | null = null; private o: ChartOptions = {}; private fs = 12; private font = ''; private mctx?: CanvasRenderingContext2D | null;
  private tipIndex: ((i: number, s?: number) => [Tip, ChartTooltipContext]) | null = null;
  private fpath: number[] = []; private zr: [number, number] | null = null; private zkey = 'null'; private tm: TimeModel | null = null; private tblOpen = false; private tmode = '';
  private drag: { mode: 'a' | 'b' | 'move' | 'new'; x: number; z: [number, number]; t: number } | null = null; private raf = 0; private bx = { l: 0, r: 1, t0: 0, t1: 1 };
  protected build() {
    this.root.innerHTML = '<div class="w" part="base"><div class="cap" part="label"></div><div class="body"><div class="main"><div class="plot" part="plot"></div><div class="brush" part="brush" hidden></div></div><div class="lg" role="group" part="legend"></div></div><div class="tbar" hidden><button type="button" class="tt" part="table-toggle" aria-expanded="false" aria-controls="tbl"></button></div><div class="tbl" id="tbl" part="table" role="region" tabindex="0" hidden></div><div class="sr"></div></div>';
    const plot = this.$('.plot');
    plot.addEventListener('pointermove', e => this.hover(e)); plot.addEventListener('pointerleave', () => { if (!this.root.activeElement) this.hide(); });
    plot.addEventListener('focusin', e => { const i = this.pts.findIndex(p => p.el === e.target); if (i >= 0) { this.cur = i; this.rove(); const p = this.pts[i]; this.show(p.i, p.s, p); } });
    plot.addEventListener('focusout', () => queueMicrotask(() => { if (!this.root.activeElement) this.hide(); }));
    plot.addEventListener('keydown', e => this.key2(e));
    plot.addEventListener('click', e => this.plotClick(e));
    this.$('.lg').addEventListener('click', e => { const b = (e.target as Element).closest<HTMLElement>('button[data-i]'); if (b) this.toggle(+b.dataset.i!); });
    this.$('.tt').addEventListener('click', () => { this.tblOpen = !this.tblOpen; this.tableDraw(this.norm()); });
    const b = this.$('.brush');
    b.addEventListener('pointerdown', e => this.bDown(e)); b.addEventListener('pointermove', e => this.bMove(e));
    for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, () => { if (this.drag) { this.drag = null; this.emitZoom(); } });
    b.addEventListener('dblclick', () => { this.zr = null; this.bSet(); this.paint(false); this.emitZoom(); });
    b.addEventListener('keydown', e => this.bKey(e));
  }
  protected mounted() { this.ro ??= new ResizeObserver(() => { const p = this.$('.plot'), w = p.clientWidth, h = this.fill ? p.clientHeight : 0; if (w !== this.w || h !== this.fh) { this.w = w; this.fh = h; this.draw(false); } }); this.ro.observe(this); }
  private fh = 0;
  protected unmounted() { this.ro?.disconnect(); cancelAnimationFrame(this.raf); }
  private get pie() { return this.type === 'pie' || this.type === 'donut'; }
  private norm(): ChartData & { series: ChartSeries[] } {
    const d = this.data as any, ty = this.type, box = ty === 'boxplot';
    if (Array.isArray(d)) {
      if (box) return { labels: [this.label || '1'], series: [{ name: this.label, values: [d] }] };
      return d.every(x => x === null || typeof x !== 'object') ? { labels: d.map((_, i) => String(i + 1)), series: [{ name: this.label, values: d.map(num) }] } : { labels: [], series: [] };
    }
    if (d && Array.isArray(d.values)) return { labels: d.values.map((_: any, i: number) => String(d.labels?.[i] ?? i + 1)), series: [{ name: this.label, values: d.values.map((v: any) => (box && v && typeof v === 'object' ? v : num(v))) }] };
    const pts = ty === 'scatter' || ty === 'bubble';
    const series: ChartSeries[] = Array.isArray(d?.series) ? d.series.map((s: any, i: number) => ({
      name: String(s?.name ?? `${t('Series')} ${i + 1}`), color: s?.color, colors: Array.isArray(s?.colors) ? s.colors : undefined, type: s?.type, axis: s?.axis, dashed: !!s?.dashed, format: s?.format, labels: typeof s?.labels === 'boolean' ? s.labels : undefined, width: num(s?.width) ?? undefined,
      values: Array.isArray(s?.values) ? s.values.map((v: any) => ((box || pts) && v && typeof v === 'object' ? v : num(v))) : [],
      points: Array.isArray(s?.points) ? s.points : pts && Array.isArray(s?.values) ? s.values : undefined,
    })) : [];
    const n = Math.max(0, ...series.map(s => (pts ? 0 : s.values.length)), Array.isArray(d?.labels) && !pts ? d.labels.length : 0);
    return { labels: Array.from({ length: n }, (_, i) => String(d?.labels?.[i] ?? i + 1)), series, totals: Array.isArray(d?.totals) ? d.totals.map(Number) : undefined };
  }
  private tree(): { roots: ChartNode[]; name: string } {
    const d = this.data as any;
    if (Array.isArray(d)) return { roots: d.filter(n => n && typeof n === 'object'), name: this.label || t('Total') };
    if (d && Array.isArray(d.children)) return { roots: d.children, name: String(d.name ?? (this.label || t('Total'))) };
    return { roots: [], name: '' };
  }
  private color(i: number, s?: { color?: string }) { return s?.color || this.o.colors?.[i] || this.colors?.[i] || `var(--c${i % 8})`; }
  private fv(v: number | null | undefined, ser?: { format?: ChartSeries['format'] }) { if (!isNum(v)) return '–'; const c = this.formatValue?.(v, 'value'); return c ?? (ser?.format ? formatNumber(v, ser.format) : formatNumber(v, this.o.format) + this.unit); }
  private fa(v: number, ax: 'x' | 'y' | 'y2') { const c = this.formatValue?.(v, ax); return c ?? formatNumber(v, this.o[ax]?.format ?? this.o.format, true); }
  private tw(s: string) {
    if (this.mctx === undefined) { try { this.mctx = document.createElement('canvas').getContext('2d'); } catch { this.mctx = null; } }
    const c = this.mctx; if (!c) return s.length * this.fs * 0.6;
    c.font = `${this.fs}px ${this.font || 'sans-serif'}`; return c.measureText(s).width;
  }
  /** The label if it fits in `room`, else a compact version, else nothing. */
  private fit(s: string, v: number, room: number, ser?: ChartSeries, prefix = '') {
    if (this.formatValue || this.tw(s) <= room) return s;
    const f = ser?.format ?? this.o.format, o: ChartFormat = typeof f === 'string' ? { style: f } : { ...f }, c = prefix + formatNumber(v, { ...o, decimals: undefined }, true) + (ser?.format ? '' : this.unit);
    return this.tw(c) <= room ? c : '';
  }
  private clip(s: string, max: number) { if (this.tw(s) <= max) return s; let a = s; while (a.length > 1 && this.tw(a + '…') > max) a = a.slice(0, -1); return a + '…'; }
  private hgt() { if (this.fill) { const h = this.$('.plot')?.clientHeight; if (h) return h; } return this.height || (this.type === 'sparkline' ? 36 : this.type === 'sunburst' || this.type === 'radar' ? 300 : 240); }
  private curveMode(): 'linear' | 'smooth' | 'step' { return this.o.curve ?? (this.smooth ? 'smooth' : 'linear'); }
  /** Show or hide one series (one slice in a pie or funnel, one top-level branch in a sunburst), as clicking its legend entry does. */
  toggle(index: number, show?: boolean) {
    const on = show ?? this.off.has(index); if (on) this.off.delete(index); else this.off.add(index);
    const d = this.norm(), name = this.pie || this.type === 'funnel' ? d.labels?.[index] : this.type === 'sunburst' ? this.tree().roots[index]?.name : d.series[index]?.name;
    this.emit('toggle', { index, name, visible: on }); this.draw(false);
  }
  protected update() {
    const k = JSON.stringify([this.type, this.data, this.stacked]); const anim = k !== this.key; if (anim) { this.key = k; this.off.clear(); this.cur = 0; this.fpath = []; }
    const zk = JSON.stringify(this.zoom ?? null); if (zk !== this.zkey) { this.zkey = zk; const z = this.zoom; const a = Array.isArray(z) ? parseTime(z[0]) : NaN, b = Array.isArray(z) ? parseTime(z[1]) : NaN; this.zr = Number.isFinite(a) && Number.isFinite(b) && b > a ? [a, b] : null; }
    const tm = this.tableMode(); if (tm !== this.tmode) { this.tmode = tm; this.tblOpen = tm === 'open' || tm === 'always'; }
    this.$('.cap').textContent = this.label; if (this.fill) this.$('.plot').style.removeProperty('--ch'); else this.$('.plot').style.setProperty('--ch', `${this.hgt()}px`);
    this.w = this.$('.plot').clientWidth; this.o = this.opts(); this.draw(anim && !reduced() && this.o.animation !== false);
  }
  private opts(): ChartOptions { const o = this.options as any; return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
  private tableMode() { const v = this.p.table; return v === undefined || v === null || v === 'none' || v === 'false' || v === false ? 'none' : v === 'open' || v === 'always' ? v : 'toggle'; }
  private draw(anim: boolean) {
    if (!this.isConnected) return;
    this.o = this.opts(); const d = this.norm(), cs = getComputedStyle(this);
    this.fs = parseFloat(cs.getPropertyValue('--hk-chart-font-size')) || 12; this.font = cs.fontFamily;
    this.tm = this.type === 'timeseries' ? this.timeModel(d) : null;
    const lp = this.type === 'sparkline' ? 'none' : this.o.legend ?? this.legend ?? 'bottom';
    this.$('.body').className = `body l-${['top', 'bottom', 'left', 'right', 'none'].includes(lp) ? lp : 'bottom'}`;
    this.legendDraw(d); this.tableDraw(d);
    this.paint(anim); this.brushDraw();
  }
  private paint(anim: boolean) {
    const d = this.norm(), plot = this.$('.plot'), W = plot.clientWidth, H = this.hgt(), spark = this.type === 'sparkline', ty = this.type;
    this.hide(); this.pts = []; this.geo = null; this.tipIndex = null;
    if (!W) { plot.replaceChildren(); return; }
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: `${anim ? 'anim ' : ''}${spark ? 'sp' : ''}`, role: spark ? 'img' : 'group', 'aria-label': this.label || t('Chart'), style: this.o.lineWidth ? `--lw:${+this.o.lineWidth}px` : undefined });
    const g = sv('g'); svg.append(g);
    if (this.pie) this.drawPie(g, d, W, H);
    else if (ty === 'scatter' || ty === 'bubble') this.drawScatter(g, d, W, H, ty === 'bubble');
    else if (ty === 'heatmap') this.drawHeat(g, d, W, H);
    else if (ty === 'boxplot') this.drawBox(g, d, W, H);
    else if (ty === 'histogram') this.drawHist(g, d, W, H);
    else if (ty === 'waterfall') this.drawFall(g, d, W, H);
    else if (ty === 'sunburst') this.drawSun(g, W, H);
    else if (ty === 'timeseries') this.drawTime(g, W, H);
    else if (ty === 'radar') this.drawRadar(g, d, W, H);
    else if (ty === 'funnel') this.drawFunnel(g, d, W, H);
    else this.drawCat(g, d, W, H);
    const tip = h('div', { class: 'tip', part: 'tooltip', 'aria-hidden': 'true', hidden: true });
    plot.replaceChildren(svg, tip); this.cur = clamp(this.cur, 0, Math.max(0, this.pts.length - 1)); this.rove();
  }
  private addPt(el: SVGElement, s: number, i: number, x: number, y: number, tip?: Tip, ctx?: Partial<ChartTooltipContext>, host: SVGElement = el) {
    host.setAttribute('data-p', String(this.pts.length));
    this.pts.push({ el, s, i, x, y, tip, ctx: tip ? { type: this.type, index: i, label: tip.title, seriesIndex: s, values: tip.rows.map(r => ({ color: r[0], name: r[1], value: r[2] })), ...ctx } : undefined });
  }
  private txt(cls: string, x: number, y: number, s: string, a: Record<string, any> = {}) { return sv('text', { class: cls, x: r1(x), y: r1(y), ...a }, s); }

  // -- axes -------------------------------------------------------------------------
  private frame(g: SVGElement, W: number, H: number, sp: { cat?: { labels: string[]; point?: boolean; edges?: string[] }; lin?: { lo: number; hi: number; ticks: number[]; fmt: (v: number, k: number) => string }; y: [number, number]; y2?: [number, number]; hz?: boolean; bare?: boolean }): Frame {
    const o = this.o, fs = this.fs, hz = !!sp.hz && !!sp.cat, ya = o.y ?? {}, y2a = o.y2 ?? {}, xa = o.x ?? {};
    const lim = (a: ChartAxis, r: [number, number], props: boolean): [number, number] => {
      let [lo, hi] = r; const mn = num(a.min ?? (props ? this.min : undefined)), mx = num(a.max ?? (props ? this.max : undefined));
      if (mn !== null) lo = mn; if (mx !== null) hi = mx; return [lo, hi];
    };
    const [a, b] = lim(ya, sp.y, true), vlen = hz ? W : H;
    const yt = sp.bare ? [a, b === a ? a + 1 : b] : niceTicks(a, b, ya.ticks ?? (vlen < 180 ? 4 : 5));
    const y2t = sp.y2 && !sp.bare ? niceTicks(...lim(y2a, sp.y2, false), y2a.ticks ?? (H < 180 ? 4 : 5)) : null;
    const showV = !sp.bare && !ya.hidden, showC = !sp.bare && !xa.hidden, show2 = !!y2t && !y2a.hidden;
    const ytl = showV ? yt.map(v => this.fa(v, 'y')) : [], y2tl = show2 ? y2t!.map(v => this.fa(v, 'y2')) : [];
    const TB = fs + 8, mw = (l: string[]) => l.reduce((m, s) => Math.max(m, this.tw(s)), 0), cat = sp.cat, n = cat ? cat.labels.length : 0;
    const cl = hz && cat ? cat.labels.map(s => this.clip(s, W * 0.35)) : [];
    let padL = 3, padR = 3, padT = 3, padB = 3, wrap = false;
    if (!sp.bare) {
      padT = 10;
      if (!hz) {
        padL = (showV ? mw(ytl) + 10 : 6) + (ya.title ? TB : 0);
        padR = y2t ? (show2 ? mw(y2tl) + 10 : 6) + (y2a.title ? TB : 0) : 14;
        padB = (showC ? fs + 12 : 4) + (xa.title ? TB : 0);
        if (showC && cat && !cat.edges && n) { const gp = (W - padL - padR) / Math.max(1, cat.point ? n - 1 : n), full = mw(cat.labels) + 10 > gp; wrap = full && cat.labels.every(s => this.split2(s).every(q => q.length >= 3 && this.tw(q) + 10 <= gp)); if (wrap) padB += fs + 2; }
      } else {
        padL = (showC ? mw(cl) + 12 : 6) + (xa.title ? TB : 0);
        padR = showV ? Math.max(14, this.tw(ytl[ytl.length - 1] ?? '') / 2 + 4) : 14;
        padB = (showV ? fs + 12 : 4) + (ya.title ? TB : 0);
      }
    }
    const left = padL, right = Math.max(left + 1, W - padR), top = padT, bottom = Math.max(top + 1, H - padB), pw = right - left, ph = bottom - top;
    const L = hz ? ph : pw, start = hz ? top : left, point = !!cat?.point;
    const band = point ? (n < 2 ? L : L / (n - 1)) : L / Math.max(1, n);
    const C = (i: number) => (point ? (n < 2 ? start + L / 2 : start + (i * L) / (n - 1)) : start + (i + 0.5) * (L / Math.max(1, n)));
    const y0 = yt[0], y1 = yt[yt.length - 1];
    const V = (v: number) => (hz ? left + ((v - y0) / (y1 - y0 || 1)) * pw : top + ph - ((v - y0) / (y1 - y0 || 1)) * ph);
    const V2 = y2t ? (v: number) => top + ph - ((v - y2t[0]) / (y2t[y2t.length - 1] - y2t[0] || 1)) * ph : V;
    const lin = sp.lin, X = lin ? (v: number) => left + ((v - lin.lo) / (lin.hi - lin.lo || 1)) * pw : C;
    const at = (c: number, p: number): [number, number] => (hz ? [p, c] : [c, p]);
    if (!sp.bare) {
      const ax = sv('g', { class: 'axes', 'aria-hidden': 'true' }); g.append(ax);
      const grid = o.grid !== false, gl = (v: number) => sv('line', { class: v === 0 ? 'zl' : 'gl', part: 'grid' });
      yt.forEach((v, k) => {
        const p = r1(V(v));
        if (grid && ya.grid !== false) { const l = gl(v); for (const [kk, vv] of Object.entries(hz ? { x1: p, x2: p, y1: top, y2: bottom } : { x1: left, x2: right, y1: p, y2: p })) l.setAttribute(kk, String(vv)); ax.append(l); }
        if (showV) ax.append(hz ? this.txt('ax', clamp(p, left, W - this.tw(ytl[k]) / 2), bottom + fs + 5, ytl[k], { part: 'tick', 'text-anchor': 'middle' }) : this.txt('ax', left - 8, p, ytl[k], { part: 'tick', 'text-anchor': 'end', 'dominant-baseline': 'middle' }));
      });
      if (show2) y2t!.forEach((v, k) => ax.append(this.txt('ax', right + 8, V2(v), y2tl[k], { part: 'tick', 'dominant-baseline': 'middle' })));
      if (cat && xa.grid && grid) for (let i = 0; i <= (point ? n - 1 : n); i++) { const p = r1(point ? C(i) : start + (i * L) / Math.max(1, n)); ax.append(sv('line', { class: 'gl', part: 'grid', ...(hz ? { x1: left, x2: right, y1: p, y2: p } : { x1: p, x2: p, y1: top, y2: bottom }) })); }
      if (lin && grid && xa.grid !== false) for (const v of lin.ticks) { const p = r1(X(v)); ax.append(sv('line', { class: 'gl', part: 'grid', x1: p, x2: p, y1: top, y2: bottom })); }
      if (cat && showC) {
        if (hz) { const every = Math.max(1, Math.ceil((fs + 3) / Math.max(1, band))); cl.forEach((s, i) => { if (i % every === 0) ax.append(this.txt('ax', left - 8, C(i), s, { part: 'tick', 'text-anchor': 'end', 'dominant-baseline': 'middle' })); }); }
        else if (cat.edges) this.xLabels(ax, cat.edges.map((_, k) => start + (k * L) / Math.max(1, n)), cat.edges, bottom + fs + 5, W);
        else this.xLabels(ax, cat.labels.map((_, i) => C(i)), cat.labels, bottom + fs + 5, W, wrap);
      }
      if (lin && showC) this.xLabels(ax, lin.ticks.map(X), lin.ticks.map(lin.fmt), bottom + fs + 5, W);
      const title = (s: string, x: number, y: number, rot = 0) => ax.append(this.txt('at', 0, 0, s, { part: 'axis-title', 'text-anchor': 'middle', transform: `translate(${r1(x)},${r1(y)})${rot ? ` rotate(${rot})` : ''}` }));
      const vt = ya.title, ct = xa.title;
      if (!hz) { if (vt) title(vt, fs - 2, top + ph / 2, -90); if (ct) title(ct, left + pw / 2, H - 3); if (y2t && y2a.title) title(y2a.title, W - fs + 2, top + ph / 2, 90); }
      else { if (ct) title(ct, fs - 2, top + ph / 2, -90); if (vt) title(vt, left + pw / 2, H - 3); }
    }
    return { C, X, V, V2, z: V(clamp(0, y0, y1)), z2: y2t ? V2(clamp(0, y2t[0], y2t[y2t.length - 1])) : V(clamp(0, y0, y1)), band, left, right, top, bottom, hz, at };
  }
  /** Labels along the bottom: every k-th so none overlap, kept inside the chart. */
  private split2(s: string): string[] { const sp = [...s.matchAll(/ /g)].map(m => m.index!); if (!sp.length) return [s]; const at = sp.reduce((b, i) => (Math.abs(i - s.length / 2) < Math.abs(b - s.length / 2) ? i : b)); return [s.slice(0, at), s.slice(at + 1)]; }
  private xLabels(ax: SVGElement, pos: number[], labels: string[], y: number, W: number, wrap = false) {
    if (!pos.length) return;
    const parts = labels.map(s => (wrap ? this.split2(s) : [s])), ws = parts.map(p => Math.max(...p.map(s => this.tw(s)))), gap = pos.length > 1 ? Math.abs(pos[1] - pos[0]) : Infinity, every = Math.max(1, Math.ceil((Math.max(...ws) + 10) / (gap || 1)));
    let last = -Infinity;
    pos.forEach((x, k) => {
      if (k % every || !labels[k]) return;
      const w = ws[k], cx = clamp(x, w / 2, W - w / 2); if (cx - w / 2 < last + 6) return; last = cx + w / 2;
      const tx = this.txt('ax', cx, y, parts[k].length > 1 ? '' : labels[k], { part: 'tick', 'text-anchor': 'middle' });
      if (parts[k].length > 1) parts[k].forEach((s, q) => tx.append(sv('tspan', { x: r1(cx), dy: q ? this.fs + 2 : 0 }, s)));
      ax.append(tx);
    });
  }
  /** Reference lines and annotations. */
  private extras(g: SVGElement, F: Frame, xAt: (v: any) => number | undefined) {
    const o = this.o, fs = this.fs, W = F.right;
    for (const r of Array.isArray(o.references) ? o.references : []) {
      if (!r) continue; const c = r.color || 'var(--hk-danger)', dash = r.dashed === false ? undefined : '6 4', ax = r.axis ?? 'y';
      let p: number | undefined, along: boolean;
      if (ax === 'x') { p = xAt(r.value); along = F.hz; } else { const v = num(r.value); if (v === null) continue; p = (ax === 'y2' ? F.V2 : F.V)(v); along = !F.hz; }
      if (p === undefined || !Number.isFinite(p)) continue;
      const line = along ? { x1: F.left, x2: F.right, y1: r1(p), y2: r1(p) } : { x1: r1(p), x2: r1(p), y1: F.top, y2: F.bottom };
      g.append(sv('line', { class: 'ref', part: 'reference', stroke: c, 'stroke-dasharray': dash, ...line }));
      if (r.label) g.append(along ? (r.position === 'start' ? this.txt('rl halo', F.left + 4, p - 5, r.label, { part: 'reference-label' }) : this.txt('rl halo', W - 4, p - 5, r.label, { part: 'reference-label', 'text-anchor': 'end' })) : this.txt('rl halo', Math.min(p + 5, W - this.tw(r.label)), F.top + fs, r.label, { part: 'reference-label' }));
    }
    for (const a of Array.isArray(o.annotations) ? o.annotations : []) {
      if (!a) continue; const c = xAt(a.x), v = num(a.y); if (c === undefined || v === null) continue;
      const [x, y] = F.at(c, (a.axis === 'y2' ? F.V2 : F.V)(v)), w = this.tw(a.text ?? '');
      g.append(sv('circle', { class: 'an', part: 'annotation', cx: r1(x), cy: r1(y), r: 4.5, fill: a.color || 'var(--hk-text)', stroke: 'var(--hk-surface)', 'stroke-width': 2 }));
      const above = y - 12 > F.top + fs * 0.5, tx = clamp(x, F.left + w / 2, F.right - w / 2);
      g.append(this.txt('an halo', tx, above ? y - 11 : y + fs + 9, a.text ?? '', { part: 'annotation', 'text-anchor': 'middle' }));
    }
  }
  private catAt(labels: string[]) { return (v: any) => { let i = labels.indexOf(String(v)); if (i < 0 && Number.isInteger(+v) && +v >= 0 && +v < labels.length) i = +v; return i < 0 ? undefined : i; }; }

  // -- category charts: line, area, bar, combo, histogram, sparkline -------------------
  private drawCat(g: SVGElement, d: ChartFrame, W: number, H: number, opt: { edges?: string[]; counts?: boolean; edgeVals?: number[] } = {}) {
    const o = this.o, ty = this.type, spark = ty === 'sparkline', combo = ty === 'combo', fs = this.fs;
    const hz = !spark && !!(this.horizontal || o.horizontal), n = d.labels!.length, vis = d.series.map((_, i) => i).filter(i => !this.off.has(i));
    const kinds = d.series.map((s, k) => (combo ? (s.type === 'line' || s.type === 'area' || s.type === 'bar' ? s.type : k === 0 ? 'bar' : 'line') : ty === 'bar' || ty === 'histogram' ? 'bar' : ty === 'area' || spark ? 'area' : 'line'));
    const right = (s: number) => combo && !hz && d.series[s].axis === 'right', stack = this.stacked || !!o.stacked;
    const lo: number[][] = [], hi: number[][] = [];
    if (stack) {
      const acc = new Map<string, { pos: number[]; neg: number[] }>();
      for (const s of vis) {
        const kd = kinds[s]; if (kd === 'line') continue; const key = kd + right(s); let a = acc.get(key); if (!a) acc.set(key, (a = { pos: new Array(n).fill(0), neg: new Array(n).fill(0) }));
        lo[s] = []; hi[s] = [];
        for (let i = 0; i < n; i++) { const v = num(d.series[s].values[i]) ?? 0; if (v >= 0 || kd === 'area') { lo[s][i] = a.pos[i]; a.pos[i] += v; hi[s][i] = a.pos[i]; } else { hi[s][i] = a.neg[i]; a.neg[i] += v; lo[s][i] = a.neg[i]; } }
      }
    }
    const stk = (s: number) => !!lo[s];
    const range = (r: boolean): [number, number] => {
      const all: number[] = []; let base = false;
      for (const s of vis) { if (right(s) !== r) continue; if (kinds[s] !== 'line') base = true; if (stk(s)) all.push(...lo[s], ...hi[s]); else for (const v of d.series[s].values) if (isNum(v)) all.push(v); }
      let [a, b] = all.length ? minmax(all) : [0, 1]; if (base) { a = Math.min(a, 0); b = Math.max(b, 0); } return [a, b];
    };
    const bars = vis.filter(s => kinds[s] === 'bar'), hasR = vis.some(right);
    const F = this.frame(g, W, H, { cat: { labels: d.labels!, point: !bars.length && !opt.edges, edges: opt.edges }, y: range(false), y2: hasR ? range(true) : undefined, hz, bare: spark });
    const m = sv('g', { class: `${stack ? 'stk ' : ''}${hz ? 'hz' : ''}` }); g.append(m);
    const V = (s: number) => (right(s) ? F.V2 : F.V), Z = (s: number) => (right(s) ? F.z2 : F.z), labels = !!o.labels && !spark;
    const slots = stack ? 1 : Math.max(1, bars.length), gap = clamp(num(o.barGap) ?? (opt.edges ? 0.04 : slots > 1 ? 0.22 : 0.38), 0, 0.95), inner = F.band * (1 - gap), bw = inner / slots;
    const fmt = (v: number | null, s?: number) => (opt.counts ? (isNum(v) ? formatNumber(v) : '–') : this.fv(v, d.series[s ?? -1]));
    bars.forEach((s, j) => {
      const ser = d.series[s], c = this.color(s, ser), Vs = V(s);
      for (let i = 0; i < n; i++) {
        const v = ser.values[i]; if (!isNum(v)) continue;
        const [va, vb] = stk(s) ? [lo[s][i], hi[s][i]] : [0, v], pa = stk(s) ? Vs(va) : Z(s), pb = Vs(vb);
        const c0 = F.C(i) - inner / 2 + (stack ? 0 : j * bw) + (slots > 1 ? 1 : 0), cw = Math.max(1, bw - (slots > 1 ? 2 : 0)), len = Math.max(v ? 1 : 0, Math.abs(pb - pa)), p0 = Math.min(pa, pb);
        const rx = clamp(num(o.barRadius) ?? Math.min(3, cw / 4), 0, Math.min(cw, len) / 2);
        const el = sv('rect', { class: `pt${v < 0 ? ' neg' : ''}`, part: 'bar', ...(hz ? { x: r1(p0), y: r1(c0), width: r1(len), height: r1(cw) } : { x: r1(c0), y: r1(p0), width: r1(cw), height: r1(len) }), rx: r1(rx), fill: ser.colors?.[i] || c, tabindex: -1, role: 'img', 'aria-label': `${ser.name}, ${d.labels![i]}: ${fmt(v, s)}` });
        m.append(el);
        const mid = c0 + cw / 2, end = v < 0 ? Math.max(pa, pb) : Math.min(pa, pb);
        this.pts.push({ el, s, i, x: hz ? Math.max(pa, pb) : mid, y: hz ? mid : Math.min(pa, pb) });
        if (ser.labels ?? labels) {
          const s2 = fmt(v, s);
          if (stk(s)) { if (len > fs + 2 && cw > this.tw(s2) + 4) m.append(this.txt('dl halo', ...F.at(mid, (pa + pb) / 2), s2, { part: 'value-label', 'text-anchor': 'middle', 'dominant-baseline': 'middle' })); }
          else if (hz) m.append(this.txt('dl halo', (v < 0 ? Math.min(pa, pb) - 5 : Math.max(pa, pb) + 5), mid, s2, { part: 'value-label', 'text-anchor': v < 0 ? 'end' : 'start', 'dominant-baseline': 'middle' }));
          else { const s3 = opt.counts ? s2 : this.fit(s2, v, slots > 1 ? bw + 2 : F.band - 4, ser); if (s3) m.append(this.txt('dl halo', mid, v < 0 ? Math.max(pa, pb) + fs + 3 : end - 5, s3, { part: 'value-label', 'text-anchor': 'middle' })); }
        }
      }
    });
    const dense = n > 40 || spark, mode = hz ? 'linear' : this.curveMode(), ps = num(o.pointSize) ?? (spark ? 2.5 : 3.5);
    if (dense) m.classList.add('dense');
    for (const s of vis) {
      const kd = kinds[s]; if (kd === 'bar') continue;
      const ser = d.series[s], c = this.color(s, ser), Vs = V(s), z = Z(s), top: [number, number][][] = [[]], bottom: [number, number][][] = [[]];
      for (let i = 0; i < n; i++) {
        const v = ser.values[i];
        if (!isNum(v) && !stk(s)) { if (top[top.length - 1].length) { top.push([]); bottom.push([]); } continue; }
        top[top.length - 1].push(F.at(F.C(i), stk(s) ? Vs(hi[s][i]) : Vs(v as number))); bottom[bottom.length - 1].push(F.at(F.C(i), stk(s) ? Vs(lo[s][i]) : z));
      }
      top.forEach((seg, k) => {
        if (!seg.length) return;
        if (kd === 'area') { const base = bottom[k].slice().reverse(), back = stk(s) ? curve(base, mode).replace(/^M/, 'L') : hz ? `L${r1(z)},${r1(seg[seg.length - 1][1])}L${r1(z)},${r1(seg[0][1])}` : `L${r1(seg[seg.length - 1][0])},${r1(z)}L${r1(seg[0][0])},${r1(z)}`; m.append(sv('path', { class: 'ar', part: 'area', d: curve(seg, mode) + back + 'Z', fill: c, 'aria-hidden': 'true' })); }
        m.append(sv('path', { class: `ln${ser.dashed ? ' dsh' : ''}`, part: 'line', d: seg.length === 1 ? `M${r1(seg[0][0])},${r1(seg[0][1])}h.1` : curve(seg, mode), stroke: c, pathLength: ser.dashed ? undefined : 1, 'stroke-dasharray': ser.dashed ? '6 4' : undefined, style: ser.width ? `stroke-width:${ser.width}px` : undefined, 'aria-hidden': 'true' }));
      });
      for (let i = 0; i < n; i++) {
        const v = ser.values[i]; if (!isNum(v)) continue;
        const [x, y] = F.at(F.C(i), stk(s) ? Vs(hi[s][i]) : Vs(v));
        const el = sv('circle', { class: `pt lp${o.points === false ? ' np' : ''}`, part: 'point', cx: r1(x), cy: r1(y), r: ps, 'data-r': ps, stroke: ser.colors?.[i] || c, tabindex: spark ? undefined : -1, role: spark ? undefined : 'img', 'aria-label': spark ? undefined : `${ser.name}, ${d.labels![i]}: ${fmt(v, s)}` });
        m.append(el); this.pts.push({ el, s, i, x, y });
        if (ser.labels ?? labels) m.append(this.txt('dl halo', x, y - ps - 5, fmt(v, s), { part: 'value-label', 'text-anchor': 'middle' }));
      }
    }
    if (spark && this.pts.length) this.pts[this.pts.length - 1].el.classList.add('on');
    const ev = opt.edgeVals;
    if (!spark) this.extras(g, F, v => { if (ev) { const x = num(v); return x === null ? undefined : F.C(0) - F.band / 2 + ((x - ev[0]) / (ev[ev.length - 1] - ev[0] || 1)) * F.band * n; } const i = this.catAt(d.labels!)(v); return i === undefined ? undefined : F.C(i); });
    this.geo = { mode: 'index', xs: d.labels!.map((_, i) => F.C(i)), hz, band: F.band, left: F.left, right: F.right, top: F.top, bottom: F.bottom, hl: bars.length ? 'bar' : 'line' };
    this.tipIndex = (i, s) => {
      const rows = d.series.map((ser, k) => (this.off.has(k) ? null : [this.color(k, ser), ser.name, fmt(num(ser.values[i]), k), s === k] as [string, string, string, boolean])).filter(Boolean) as Tip['rows'];
      return [{ title: d.labels![i], rows }, { type: ty, index: i, label: d.labels![i], seriesIndex: s, series: s === undefined ? undefined : d.series[s]?.name, value: s === undefined ? undefined : num(d.series[s]?.values[i]), values: rows.map(r => ({ color: r[0], name: r[1], value: r[2] })) }];
    };
  }
  private drawHist(g: SVGElement, d: ChartFrame, W: number, H: number) {
    const vals = d.series.map(s => s.values.filter(isNum)), pooled = vals.filter((_, k) => !this.off.has(k)).flat();
    const bins = histogramBins(pooled.length ? pooled : vals.flat(), num(this.bins) ?? num(this.o.bins) ?? undefined); if (!bins.length) { this.geo = null; return; }
    const edges = [bins[0].x0, ...bins.map(b => b.x1)], ef = edges.map(e => this.fa(e, 'x'));
    const hd: ChartFrame = { labels: bins.map((_, k) => `${ef[k]} – ${ef[k + 1]}`), series: d.series.map((s, k) => ({ ...s, values: histogramBins(vals[k], 0, edges).map(b => b.count) })) };
    this.drawCat(g, hd, W, H, { edges: ef, counts: true, edgeVals: edges });
  }
  private drawFall(g: SVGElement, d: ChartFrame, W: number, H: number) {
    const o = this.o, fs = this.fs, ser = d.series[0] ?? { name: '', values: [] }, steps = waterfallSteps(ser.values.map(num), d.totals ?? []), n = steps.length, hz = !!(this.horizontal || o.horizontal);
    const all = steps.flatMap(s => [s.start, s.end]), [a, b] = all.length ? minmax(all) : [0, 1];
    const F = this.frame(g, W, H, { cat: { labels: d.labels!.slice(0, n) }, y: [Math.min(a, 0), Math.max(b, 0)], hz });
    const m = sv('g', { class: hz ? 'hz' : '' }); g.append(m);
    const col = { up: 'var(--hk-chart-up,var(--hk-good))', down: 'var(--hk-chart-down,var(--hk-danger))', total: 'var(--hk-chart-total,var(--hk-info))' }, names = { up: t('Increase'), down: t('Decrease'), total: t('Total') };
    const inner = F.band * (1 - clamp(num(o.barGap) ?? 0.3, 0, 0.95)), labels = o.labels !== false;
    const sign = (s: { kind: string; value: number }) => (s.kind === 'up' && s.value > 0 ? '+' : '') + this.fv(s.value);
    steps.forEach((st, i) => {
      const pa = F.V(st.start), pb = F.V(st.end), p0 = Math.min(pa, pb), len = Math.max(1, Math.abs(pb - pa)), c0 = F.C(i) - inner / 2;
      const rx = clamp(num(o.barRadius) ?? Math.min(3, inner / 4), 0, Math.min(inner, len) / 2);
      const el = sv('rect', { class: `pt${st.end < st.start ? ' neg' : ''}`, part: 'bar', ...(hz ? { x: r1(p0), y: r1(c0), width: r1(len), height: r1(inner) } : { x: r1(c0), y: r1(p0), width: r1(inner), height: r1(len) }), rx: r1(rx), fill: ser.colors?.[i] || col[st.kind], tabindex: -1, role: 'img', 'aria-label': `${d.labels![i]}: ${st.kind === 'total' ? t('Total') : names[st.kind]} ${sign(st)}, ${t('Running total')} ${this.fv(st.end)}` });
      m.append(el); this.pts.push({ el, s: 0, i, x: hz ? Math.max(pa, pb) : F.C(i), y: hz ? F.C(i) : p0 });
      if (i < n - 1) { const lv = F.V(st.end), c1 = F.C(i) + inner / 2, c2 = F.C(i + 1) - inner / 2; const [x1, y1] = F.at(c1, lv), [x2, y2] = F.at(c2, lv); m.append(sv('line', { class: 'cn', part: 'connector', x1: r1(x1), y1: r1(y1), x2: r1(x2), y2: r1(y2), 'aria-hidden': 'true' })); }
      if (labels) { const up = st.kind !== 'down', s2 = hz ? (st.kind === 'total' ? this.fv(st.value) : sign(st)) : this.fit(st.kind === 'total' ? this.fv(st.value) : sign(st), st.value, F.band - 4, undefined, st.kind === 'up' && st.value > 0 ? '+' : ''); if (s2) m.append(hz ? this.txt('dl halo', up ? Math.max(pa, pb) + 5 : Math.min(pa, pb) - 5, F.C(i), s2, { part: 'value-label', 'text-anchor': up ? 'start' : 'end', 'dominant-baseline': 'middle' }) : this.txt('dl halo', F.C(i), up ? p0 - 5 : p0 + len + fs + 3, s2, { part: 'value-label', 'text-anchor': 'middle' })); }
    });
    this.extras(g, F, v => { const i = this.catAt(d.labels!)(v); return i === undefined ? undefined : F.C(i); });
    this.geo = { mode: 'index', xs: steps.map((_, i) => F.C(i)), hz, band: F.band, left: F.left, right: F.right, top: F.top, bottom: F.bottom, hl: 'bar' };
    this.tipIndex = i => {
      const st = steps[i], rows: Tip['rows'] = [[ser.colors?.[i] || col[st.kind], st.kind === 'total' ? t('Total') : names[st.kind], st.kind === 'total' ? this.fv(st.value) : sign(st), true]];
      if (st.kind !== 'total') rows.push(['', t('Running total'), this.fv(st.end)]);
      return [{ title: d.labels![i], rows }, { type: this.type, index: i, label: d.labels![i], value: st.value, values: rows.map(r => ({ color: r[0], name: r[1], value: r[2] })), point: { ...st } }];
    };
  }
  private drawBox(g: SVGElement, d: ChartFrame, W: number, H: number) {
    const o = this.o, n = d.labels!.length, vis = d.series.map((_, i) => i).filter(i => !this.off.has(i)), hz = !!(this.horizontal || o.horizontal);
    const stat = (v: any): BoxStats | null => {
      if (Array.isArray(v)) return quartiles(v.map(num));
      if (v && typeof v === 'object') { const q = ['min', 'q1', 'median', 'q3', 'max'].map(k => num(v[k])); if (q.every(isNum)) return { min: q[0]!, q1: q[1]!, median: q[2]!, q3: q[3]!, max: q[4]!, mean: num(v.mean) ?? undefined, outliers: Array.isArray(v.outliers) ? v.outliers.filter(isNum) : [] }; }
      return null;
    };
    const stats = d.series.map(s => d.labels!.map((_, i) => stat(s.values[i]))), all: number[] = [];
    for (const s of vis) for (const st of stats[s]) if (st) all.push(st.min, st.max, ...st.outliers);
    const [a, b] = all.length ? minmax(all) : [0, 1], pad = (b - a) * 0.04;
    const F = this.frame(g, W, H, { cat: { labels: d.labels! }, y: [a - pad, b + pad], hz });
    const slots = Math.max(1, vis.length), inner = F.band * (1 - clamp(num(o.barGap) ?? 0.3, 0, 0.95)), bw = inner / slots, half = Math.min(bw * 0.4, 36), L = (c1: number, p1: number, c2: number, p2: number, a2: Record<string, any>) => { const [x1, y1] = F.at(c1, p1), [x2, y2] = F.at(c2, p2); return sv('line', { x1: r1(x1), y1: r1(y1), x2: r1(x2), y2: r1(y2), ...a2 }); };
    const m = sv('g'); g.append(m);
    vis.forEach((s, j) => {
      const ser = d.series[s], c = this.color(s, ser);
      for (let i = 0; i < n; i++) {
        const st = stats[s][i]; if (!st) continue;
        const cc = F.C(i) - inner / 2 + (j + 0.5) * bw, col = ser.colors?.[i] || c, grp = sv('g', {}), V = F.V;
        grp.append(L(cc, V(st.min), cc, V(st.q1), { class: 'wk', stroke: col, 'aria-hidden': 'true' }), L(cc, V(st.q3), cc, V(st.max), { class: 'wk', stroke: col, 'aria-hidden': 'true' }), L(cc - half / 2, V(st.min), cc + half / 2, V(st.min), { class: 'wk', stroke: col, 'aria-hidden': 'true' }), L(cc - half / 2, V(st.max), cc + half / 2, V(st.max), { class: 'wk', stroke: col, 'aria-hidden': 'true' }));
        const pa = V(st.q1), pb = V(st.q3), p0 = Math.min(pa, pb), len = Math.max(1, Math.abs(pb - pa)), name = vis.length > 1 || d.series.length > 1 ? `${ser.name}, ${d.labels![i]}` : d.labels![i];
        const tip: Tip = { title: name, rows: [[col, t('Max'), this.fv(st.max)], ['', t('Upper quartile'), this.fv(st.q3)], ['', t('Median'), this.fv(st.median), true], ['', t('Lower quartile'), this.fv(st.q1)], ['', t('Min'), this.fv(st.min)]] };
        if (st.mean !== undefined) tip.rows.push(['', t('Mean'), this.fv(st.mean)]); if (st.outliers.length) tip.rows.push(['', t('Outliers'), String(st.outliers.length)]);
        const el = sv('rect', { class: 'pt bx', part: 'box', ...(hz ? { x: r1(p0), y: r1(cc - half), width: r1(len), height: r1(half * 2) } : { x: r1(cc - half), y: r1(p0), width: r1(half * 2), height: r1(len) }), rx: 2, fill: `color-mix(in srgb,${col} 24%,var(--hk-surface))`, stroke: col, tabindex: -1, role: 'img', 'aria-label': `${name}: ${t('Median')} ${this.fv(st.median)}, ${t('Lower quartile')} ${this.fv(st.q1)}, ${t('Upper quartile')} ${this.fv(st.q3)}, ${t('Min')} ${this.fv(st.min)}, ${t('Max')} ${this.fv(st.max)}` });
        grp.append(el, L(cc - half, V(st.median), cc + half, V(st.median), { class: 'md', stroke: col, 'aria-hidden': 'true' }));
        for (const ov of st.outliers) { const [x, y] = F.at(cc, V(ov)); grp.append(sv('circle', { class: 'ol', cx: r1(x), cy: r1(y), r: 3, stroke: col, 'aria-hidden': 'true' })); }
        m.append(grp);
        const [x, y] = F.at(cc, V(st.max)); this.addPt(el, s, i, x, y, tip, { series: ser.name, value: st.median, point: { ...st } }, grp);
      }
    });
    this.extras(g, F, v => { const i = this.catAt(d.labels!)(v); return i === undefined ? undefined : F.C(i); });
    this.geo = { mode: 'point', band: F.band, left: F.left, right: F.right, top: F.top, bottom: F.bottom, hl: 'none', dim: true };
  }

  // -- scatter, bubble -------------------------------------------------------------
  private pointsOf(s: ChartSeries) {
    return (s.points ?? []).map((p: any) => (Array.isArray(p) ? { x: num(p[0]) ?? parseTime(p[0]), y: num(p[1]), size: num(p[2]), label: undefined as string | undefined, color: undefined as string | undefined } : p && typeof p === 'object' ? { x: num(p.x) ?? parseTime(p.x), y: num(p.y), size: num(p.size), label: p.label == null ? undefined : String(p.label), color: p.color } : null)).filter((p): p is { x: number; y: number; size: number | null; label: string | undefined; color: string | undefined } => !!p && Number.isFinite(p.x) && isNum(p.y));
  }
  private drawScatter(g: SVGElement, d: ChartFrame, W: number, H: number, bubble: boolean) {
    const o = this.o, vis = d.series.map((_, i) => i).filter(i => !this.off.has(i)), P = d.series.map(s => this.pointsOf(s));
    const xs = vis.flatMap(s => P[s].map(p => p.x)), ys = vis.flatMap(s => P[s].map(p => p.y)), sizes = vis.flatMap(s => P[s].map(p => Math.max(0, p.size ?? 0)));
    let [xa, xb] = minmax(xs), [ya, yb] = minmax(ys); const padX = bubble ? (xb - xa || 1) * 0.08 : 0, padY = bubble ? (yb - ya || 1) * 0.1 : 0; xa -= padX; xb += padX; ya -= padY; yb += padY;
    const xmn = num(o.x?.min), xmx = num(o.x?.max); if (xmn !== null) xa = xmn; if (xmx !== null) xb = xmx;
    const xt = niceTicks(xa, xb, o.x?.ticks ?? clamp(Math.round(W / 110), 3, 8));
    const F = this.frame(g, W, H, { lin: { lo: xt[0], hi: xt[xt.length - 1], ticks: xt, fmt: v => this.fa(v, 'x') }, y: [ya, yb] });
    const maxS = Math.max(0, ...sizes) || 1, maxR = num(o.maxSize) ?? clamp(Math.min(F.right - F.left, F.bottom - F.top) / 9, 10, 40), ps = num(o.pointSize) ?? 4.5;
    const nm = { x: o.names?.x ?? o.x?.title ?? 'x', y: o.names?.y ?? o.y?.title ?? 'y', size: o.names?.size ?? t('Size') };
    const items: { s: number; k: number; r: number }[] = [];
    for (const s of vis) P[s].forEach((p, k) => items.push({ s, k, r: bubble ? Math.max(3, Math.sqrt(Math.max(0, p.size ?? 0) / maxS) * maxR) : ps }));
    if (bubble) items.sort((a, b) => b.r - a.r);
    const m = sv('g'); g.append(m);
    for (const { s, k, r } of items) {
      const ser = d.series[s], p = P[s][k], c = p.color || ser.colors?.[k] || this.color(s, ser), x = F.X(p.x), y = F.V(p.y);
      const xv = this.fa(p.x, 'x'), yv = this.fv(p.y), sz = p.size !== null ? formatNumber(p.size) : '';
      const lab = `${p.label ? p.label + ', ' : ''}${ser.name}: ${nm.x} ${xv}, ${nm.y} ${yv}${bubble ? `, ${nm.size} ${sz}` : ''}`;
      const el = sv('circle', { class: `pt fx ${bubble ? 'bub' : 'dot'}`, part: bubble ? 'bubble' : 'point', cx: r1(x), cy: r1(y), r: r1(r), 'data-r': r1(r), style: `fill:${c}`, stroke: bubble ? c : undefined, tabindex: -1, role: 'img', 'aria-label': lab });
      m.append(el);
      const rows: Tip['rows'] = [[c, nm.x, xv], ['', nm.y, yv]]; if (bubble) rows.push(['', nm.size, sz]);
      this.addPt(el, s, k, x, y - r, { title: p.label ? `${p.label} · ${ser.name}` : ser.name, rows }, { series: ser.name, value: p.y, point: { ...p } });
      if (o.labels && p.label) m.append(this.txt('dl halo', x + r + 4, y, p.label, { part: 'value-label', 'dominant-baseline': 'middle' }));
    }
    this.extras(g, F, v => { const x = num(v); return x === null ? undefined : F.X(x); });
    this.geo = { mode: 'point', band: 0, left: F.left, right: F.right, top: F.top, bottom: F.bottom, hl: 'none', dim: true };
  }

  // -- heatmap ----------------------------------------------------------------------
  private heatStops() { const h2 = this.o.heat; return Array.isArray(h2) && h2.length >= 2 ? h2.map(String) : ['var(--hk-chart-heat-low,color-mix(in srgb,var(--c0) 7%,var(--hk-surface)))', 'var(--hk-chart-heat-high,var(--c0))']; }
  private heatColor(tv: number) { const st = this.heatStops(), k = st.length - 1, x = clamp(tv, 0, 1) * k, seg = Math.min(k - 1, Math.floor(x)), f = Math.round((x - seg) * 100); return `color-mix(in oklab,${st[seg + 1]} ${f}%,${st[seg]})`; }
  private heatRange(d: ChartFrame): [number, number] { const v = d.series.flatMap(s => s.values.filter(isNum)); let [a, b] = minmax(v); const mn = num(this.o.y?.min ?? this.min), mx = num(this.o.y?.max ?? this.max); if (mn !== null) a = mn; if (mx !== null) b = mx; return [a, b]; }
  private drawHeat(g: SVGElement, d: ChartFrame, W: number, H: number) {
    const o = this.o, fs = this.fs, rows = d.series, cols = d.labels!, nr = rows.length, nc = cols.length; if (!nr || !nc) return;
    const [a, b] = this.heatRange(d), rl = rows.map(r => this.clip(r.name, W * 0.3)), xt = o.x?.title, yt = o.y?.title, TB = fs + 8;
    const left = rl.reduce((m, s) => Math.max(m, this.tw(s)), 0) + 10 + (yt ? TB : 0), top = 4, bottom = H - (fs + 12) - (xt ? TB : 0), right = W - 4;
    const cw = (right - left) / nc, ch = (bottom - top) / nr, gap = Math.min(2, cw / 6, ch / 6), ax = sv('g', { 'aria-hidden': 'true' }), m = sv('g');
    g.append(ax, m);
    rl.forEach((s, r) => { if (ch >= fs || r % Math.ceil(fs / ch) === 0) ax.append(this.txt('ax', left - 8, top + (r + 0.5) * ch, s, { part: 'tick', 'text-anchor': 'end', 'dominant-baseline': 'middle' })); });
    this.xLabels(ax, cols.map((_, c) => left + (c + 0.5) * cw), cols, bottom + fs + 5, W);
    if (xt) ax.append(this.txt('at', left + (right - left) / 2, H - 3, xt, { part: 'axis-title', 'text-anchor': 'middle' }));
    if (yt) ax.append(this.txt('at', 0, 0, yt, { part: 'axis-title', 'text-anchor': 'middle', transform: `translate(${fs - 2},${r1(top + (bottom - top) / 2)}) rotate(-90)` }));
    rows.forEach((row, r) => cols.forEach((col, c) => {
      const v = num(row.values[c]), x = left + c * cw, y = top + r * ch, tv = v === null ? 0 : (v - a) / (b - a || 1), fill = v === null ? 'color-mix(in srgb,var(--hk-text) 4%,var(--hk-surface))' : row.colors?.[c] || this.heatColor(tv);
      const el = sv('rect', { class: 'pt cell fx', part: 'cell', x: r1(x + gap / 2), y: r1(y + gap / 2), width: r1(Math.max(1, cw - gap)), height: r1(Math.max(1, ch - gap)), rx: Math.min(3, cw / 6), style: `fill:${fill}`, tabindex: -1, role: 'img', 'aria-label': `${row.name}, ${col}: ${this.fv(v)}` });
      m.append(el); this.addPt(el, r, c, x + cw / 2, y, { title: `${row.name} · ${col}`, rows: [[fill, t('Value'), this.fv(v)]] }, { series: row.name, value: v });
      if (v !== null && o.labels !== false) { const s = this.fv(v); if (cw - gap >= this.tw(s) + 6 && ch - gap >= fs + 3) m.append(this.txt('dl halo', x + cw / 2, y + ch / 2, s, { part: 'value-label', 'text-anchor': 'middle', 'dominant-baseline': 'central' })); }
    }));
    this.geo = { mode: 'point', band: 0, left, right, top, bottom, hl: 'none' };
  }

  // -- radar ------------------------------------------------------------------------
  private drawRadar(g: SVGElement, d: ChartFrame, W: number, H: number) {
    const o = this.o, fs = this.fs, n = d.labels!.length, vis = d.series.map((_, i) => i).filter(i => !this.off.has(i)); if (n < 3) return this.drawCat(g, d, W, H);
    const vals = vis.flatMap(s => d.series[s].values.filter(isNum)), lo = num(o.y?.min ?? this.min) ?? Math.min(0, ...vals), hi = num(o.y?.max ?? this.max) ?? Math.max(lo + 1, ...vals);
    const ticks = niceTicks(lo, hi, o.y?.ticks ?? 5), t0 = ticks[0], t1 = ticks[ticks.length - 1];
    const R = Math.max(20, d.labels!.reduce((m, l, i) => { const a = -Math.PI / 2 + (i * Math.PI * 2) / n, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return Math.min(m, c > 0.3 ? (W / 2 - this.tw(l) - 6) / c - 8 : (W / 2 - this.tw(l) / 2 - 6) / Math.max(c, 0.01) - 8, s > 0.3 ? (H / 2 - fs - 6) / s - 8 : Infinity); }, Math.min(H, W) / 2 - 8)), cx = W / 2, cy = H / 2, ang = (i: number) => -Math.PI / 2 + (i * Math.PI * 2) / n, P = (i: number, v: number): [number, number] => { const r = ((v - t0) / (t1 - t0 || 1)) * R; return [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))]; };
    const ax = sv('g', { 'aria-hidden': 'true' }), m = sv('g'); g.append(ax, m);
    if (o.grid !== false) ticks.slice(1).forEach(v => ax.append(sv('path', { class: 'gl', part: 'grid', fill: 'none', d: d.labels!.map((_, i) => `${i ? 'L' : 'M'}${P(i, v).map(r1).join(',')}`).join('') + 'Z' })));
    d.labels!.forEach((l, i) => {
      const [x, y] = P(i, t1), c = Math.cos(ang(i)), s = Math.sin(ang(i));
      if (o.grid !== false) ax.append(sv('line', { class: 'gl', part: 'grid', x1: cx, y1: cy, x2: r1(x), y2: r1(y) }));
      ax.append(this.txt('ax', cx + (R + 8) * c, cy + (R + 8) * s + (s > 0.3 ? fs * 0.7 : s < -0.3 ? -2 : fs * 0.35), l, { part: 'tick', 'text-anchor': c > 0.3 ? 'start' : c < -0.3 ? 'end' : 'middle' }));
    });
    if (!o.y?.hidden) ticks.slice(1).forEach(v => ax.append(this.txt('ax', cx + 4, P(0, v)[1] + fs - 1, this.fa(v, 'y'), { part: 'tick' })));
    const ps = num(o.pointSize) ?? 3.5;
    for (const s of vis) {
      const ser = d.series[s], c = this.color(s, ser), pp = d.labels!.map((_, i) => P(i, num(ser.values[i]) ?? t0));
      const path = pp.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)},${r1(y)}`).join('') + 'Z';
      m.append(sv('path', { class: 'ar', part: 'area', d: path, fill: c, 'aria-hidden': 'true' }), sv('path', { class: `ln${ser.dashed ? ' dsh' : ''}`, part: 'line', d: path, stroke: c, pathLength: ser.dashed ? undefined : 1, 'stroke-dasharray': ser.dashed ? '6 4' : undefined, 'aria-hidden': 'true' }));
      pp.forEach(([x, y], i) => { const v = num(ser.values[i]); if (v === null) return; const el = sv('circle', { class: `pt lp${o.points === false ? ' np' : ''}`, part: 'point', cx: r1(x), cy: r1(y), r: ps, 'data-r': ps, stroke: c, tabindex: -1, role: 'img', 'aria-label': `${ser.name}, ${d.labels![i]}: ${this.fv(v)}` }); m.append(el); this.addPt(el, s, i, x, y); if (o.labels) m.append(this.txt('dl halo', x, y - ps - 5, this.fv(v), { part: 'value-label', 'text-anchor': 'middle' })); });
    }
    this.geo = { mode: 'index', band: 0, left: 0, right: W, top: 0, bottom: H, hl: 'none' };
    this.tipIndex = (i, s) => { const rows = d.series.map((ser, k) => (this.off.has(k) ? null : [this.color(k, ser), ser.name, this.fv(num(ser.values[i])), s === k])).filter(Boolean) as Tip['rows']; return [{ title: d.labels![i], rows }, { type: this.type, index: i, label: d.labels![i], seriesIndex: s, values: rows.map(r => ({ color: r[0], name: r[1], value: r[2] })) }]; };
  }

  // -- funnel -----------------------------------------------------------------------
  private drawFunnel(g: SVGElement, d: ChartFrame, W: number, H: number) {
    const o = this.o, ser = d.series[0] ?? { name: '', values: [] }, idx = d.labels!.map((_, i) => i).filter(i => !this.off.has(i) && isNum(ser.values[i])); if (!idx.length) return;
    const vals = idx.map(i => ser.values[i] as number), max = Math.max(...vals.map(Math.abs)) || 1, first = vals[0] || 1;
    const txt = (k: number) => `${this.fv(vals[k])} · ${formatNumber((vals[k] / first) * 100, { decimals: vals[k] / first < 0.1 ? 1 : 0 })}%`;
    const left = Math.min(W * 0.38, idx.reduce((m, i) => Math.max(m, this.tw(d.labels![i])), 0)) + 12, rightW = vals.reduce((m, _, k) => Math.max(m, this.tw(txt(k))), 0) + 12, bw = Math.max(20, W - left - rightW), rowH = H / idx.length, barH = Math.max(4, rowH * 0.72);
    const m = sv('g', { class: 'hz' }); g.append(m);
    idx.forEach((i, k) => {
      const v = vals[k], w = Math.max(2, (bw * Math.abs(v)) / max), x = left + (bw - w) / 2, y = k * rowH + (rowH - barH) / 2, c = ser.colors?.[i] || this.color(i);
      if (k < idx.length - 1) { const w2 = Math.max(2, (bw * Math.abs(vals[k + 1])) / max), x2 = left + (bw - w2) / 2, y2 = (k + 1) * rowH + (rowH - barH) / 2; m.append(sv('path', { class: 'fc fx', fill: c, d: `M${r1(x)},${r1(y + barH)}L${r1(x + w)},${r1(y + barH)}L${r1(x2 + w2)},${r1(y2)}L${r1(x2)},${r1(y2)}Z`, 'aria-hidden': 'true' })); }
      const el = sv('rect', { class: 'pt', part: 'bar', x: r1(x), y: r1(y), width: r1(w), height: r1(barH), rx: clamp(num(o.barRadius) ?? 3, 0, barH / 2), fill: c, tabindex: -1, role: 'img', 'aria-label': `${d.labels![i]}: ${txt(k)}` });
      m.append(el, this.txt('cl', left - 10, y + barH / 2, this.clip(d.labels![i], left - 14), { part: 'tick', 'text-anchor': 'end', 'dominant-baseline': 'middle' }), this.txt('dl halo', left + bw + 10, y + barH / 2, txt(k), { part: 'value-label', 'dominant-baseline': 'middle' }));
      const rows: Tip['rows'] = [[c, ser.name || t('Value'), this.fv(v)], ['', t('Of first'), `${formatNumber((v / first) * 100, { decimals: 1 })}%`]];
      if (k) rows.push(['', t('Of previous'), `${formatNumber((v / (vals[k - 1] || 1)) * 100, { decimals: 1 })}%`]);
      this.addPt(el, 0, i, x + w / 2, y, { title: d.labels![i], rows }, { value: v });
    });
    this.geo = { mode: 'point', band: 0, left: 0, right: W, top: 0, bottom: H, hl: 'none', dim: true, linear: true };
  }

  // -- pie, donut, sunburst ---------------------------------------------------------
  private arc(cx: number, cy: number, r0: number, r1x: number, a0: number, a1: number) {
    const P = (r: number, a: number) => `${r1(cx + r * Math.cos(a))},${r1(cy + r * Math.sin(a))}`, sweep = a1 - a0, e = a0 + Math.min(sweep, Math.PI * 2 - 1e-4), big = sweep > Math.PI ? 1 : 0;
    return `M${P(r1x, a0)}A${r1(r1x)},${r1(r1x)} 0 ${big} 1 ${P(r1x, e)}` + (r0 > 0 ? `L${P(r0, e)}A${r1(r0)},${r1(r0)} 0 ${big} 0 ${P(r0, a0)}Z` : `L${r1(cx)},${r1(cy)}Z`);
  }
  private drawPie(g: SVGElement, d: ChartFrame, W: number, H: number) {
    const o = this.o, ser = d.series[0], vals = (ser?.values ?? []).map(v => Math.max(0, num(v) ?? 0)), total = vals.reduce((a, v, i) => a + (this.off.has(i) ? 0 : v), 0);
    const R = Math.max(10, Math.min(W, H) / 2 - 6), cx = W / 2, cy = H / 2, ir = num(o.innerRadius), ri = this.type === 'donut' ? R * clamp(ir ?? 0.6, 0.1, 0.9) : ir ? R * clamp(ir, 0, 0.9) : 0, pg = sv('g', { class: 'pie' });
    let at = -Math.PI / 2;
    vals.forEach((v, i) => {
      if (this.off.has(i) || !v || !total) return;
      const sweep = (v / total) * Math.PI * 2, mid = at + sweep / 2, c = ser?.colors?.[i] || this.color(i), pct = Math.round((v / total) * 100);
      const el = sv('path', { class: 'pt sl', part: 'slice', d: this.arc(cx, cy, ri, R, at, at + sweep), fill: c, tabindex: -1, role: 'img', 'aria-label': `${d.labels![i]}: ${this.fv(v)} (${pct}%)`, 'data-mid': mid });
      pg.append(el); this.addPt(el, 0, i, cx + R * 0.7 * Math.cos(mid), cy + R * 0.7 * Math.sin(mid), { title: `${pct}%`, rows: [[c, d.labels![i], this.fv(v)]] }, { value: v, series: d.labels![i] });
      if (o.labels) { const rm = ri ? (ri + R) / 2 : R * 0.62, s = `${pct}%`; if (sweep * rm > this.tw(s) + 8 && R - ri > this.fs + 6) pg.append(this.txt('dl halo', cx + rm * Math.cos(mid), cy + rm * Math.sin(mid), s, { part: 'value-label', 'text-anchor': 'middle', 'dominant-baseline': 'central' })); }
      at += sweep;
    });
    if (!total) pg.append(sv('circle', { cx, cy, r: R, fill: 'none', class: 'gl' }));
    g.append(pg);
    if (ri) g.append(this.txt('tot', cx, cy - 4, this.fv(total), { 'text-anchor': 'middle', 'aria-hidden': 'true' }), this.txt('tl', cx, cy + 16, t('Total'), { 'text-anchor': 'middle', 'aria-hidden': 'true' }));
    this.geo = { mode: 'point', band: 0, left: 0, right: W, top: 0, bottom: H, hl: 'none', dim: true, linear: true };
  }
  private drawSun(g: SVGElement, W: number, H: number) {
    const o = this.o, fs = this.fs, { roots, name } = this.tree();
    let list = roots, fnode: ChartNode | null = null; const names: string[] = [];
    for (const k of this.fpath) { const nx = list[k]; if (!nx?.children?.length) { this.fpath = []; list = roots; fnode = null; names.length = 0; break; } fnode = nx; names.push(nx.name); list = nx.children; }
    const depthOf = (l: ChartNode[]): number => l.reduce((m, n2) => Math.max(m, 1 + (n2.children?.length ? depthOf(n2.children) : 0)), 0);
    const levels = Math.max(1, Math.min(num(o.depth) ?? 3, depthOf(list))), arcs = sunburstLayout(list, -Math.PI / 2, Math.PI * 1.5, levels, this.fpath.length ? undefined : this.off);
    const R = Math.max(20, Math.min(W, H) / 2 - 4), cx = W / 2, cy = H / 2, r0 = R * clamp(num(o.innerRadius) ?? 0.3, 0.12, 0.8), ring = (R - r0) / levels, total = fnode ? nodeValue(fnode) : arcs.filter(a => a.depth === 1).reduce((s, a) => s + a.value, 0);
    const m = sv('g', { class: 'pie' }); g.append(m);
    for (const a of arcs) {
      if (a.a1 - a.a0 < 0.0015) continue;
      const abs = [...this.fpath, ...a.path], top = abs[0], base = roots[top]?.color || this.color(top), deep = abs.length, rin = r0 + (a.depth - 1) * ring, rout = rin + ring;
      const fill = a.node.color || (deep === 1 ? base : `color-mix(in srgb,${base} ${Math.max(35, 100 - 18 * (deep - 1))}%,var(--hk-surface))`);
      const parent = a.depth === 1 ? total : arcs.find(p => p.depth === a.depth - 1 && p.path.join() === a.path.slice(0, -1).join())?.value ?? total;
      const full = [...names, ...a.path.map((_, k) => { let l = list, nn: ChartNode | undefined; for (const q of a.path.slice(0, k + 1)) { nn = l[q]; l = nn?.children ?? []; } return nn?.name ?? ''; })].join(' / ');
      const pct = (x: number, y: number) => `${formatNumber((x / (y || 1)) * 100, { decimals: 1 })}%`, kids = !!a.node.children?.length;
      const el = sv('path', { class: 'pt arc fx', part: 'arc', d: this.arc(cx, cy, rin, rout, a.a0, a.a1), style: `fill:${fill}`, tabindex: -1, role: 'img', 'aria-label': `${full}: ${this.fv(a.value)} (${pct(a.value, total)})${kids ? `, ${t('press Enter to zoom in')}` : ''}`, 'data-path': JSON.stringify(abs) });
      m.append(el);
      const mid = (a.a0 + a.a1) / 2, rm = (rin + rout) / 2;
      this.addPt(el, a.depth - 1, this.pts.length, cx + rm * Math.cos(mid), cy + rm * Math.sin(mid) - 4, { title: full, rows: [[fill, t('Value'), this.fv(a.value)], ['', t('Of parent'), pct(a.value, parent)], ['', t('Of total'), pct(a.value, total)]] }, { series: a.node.name, value: a.value, point: { path: abs, name: a.node.name, value: a.value } });
      if (o.labels !== false) { const s = a.node.name, w = this.tw(s) + 4, hh = fs + 2, px = rm * Math.cos(mid), py = rm * Math.sin(mid), norm = (x: number) => { let q = x; while (q < a.a0) q += Math.PI * 2; while (q > a.a0 + Math.PI * 2) q -= Math.PI * 2; return q; }; const fits = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1]].every(([sx, sy]) => { const x = px + (sx * w) / 2, y = py + (sy * hh) / 2, r = Math.hypot(x, y), an = norm(Math.atan2(y, x)); return r >= rin + 1 && r <= rout - 1 && an >= a.a0 && an <= a.a1; }); if (fits) m.append(this.txt('dl halo', cx + rm * Math.cos(mid), cy + rm * Math.sin(mid), s, { part: 'value-label', 'text-anchor': 'middle', 'dominant-baseline': 'central' })); }
    }
    const zo = this.fpath.length > 0, c = sv('circle', { class: `ctr${zo ? ' zo' : ''}`, part: 'center', cx, cy, r: r1(r0 - 2), tabindex: zo ? 0 : undefined, role: zo ? 'button' : undefined, 'aria-label': zo ? t('Zoom out') : undefined });
    g.append(c, this.txt('tl', cx, cy - 8, this.clip(fnode?.name ?? name, r0 * 1.7), { 'text-anchor': 'middle', 'aria-hidden': 'true' }), this.txt('cl', cx, cy + 10, this.fv(total), { 'text-anchor': 'middle', 'aria-hidden': 'true', style: 'font-weight:650' }));
    if (zo) g.append(this.txt('tl', cx, cy + 26, `← ${t('Back')}`, { 'text-anchor': 'middle', 'aria-hidden': 'true', style: 'pointer-events:none' }));
    this.geo = { mode: 'point', band: 0, left: 0, right: W, top: 0, bottom: H, hl: 'none', dim: true, linear: true };
  }
  private zoomTo(path: number[]) {
    this.fpath = path; this.cur = 0;
    const { roots } = this.tree(), names: string[] = []; let l = roots; for (const k of path) { names.push(l[k]?.name ?? ''); l = l[k]?.children ?? []; }
    this.emit('zoom', { path: names }); this.paint(!reduced() && this.o.animation !== false);
    (this.pts[0]?.el as SVGElement & HTMLOrSVGElement | undefined)?.focus();
  }
  private plotClick(e: MouseEvent) {
    if (this.type !== 'sunburst') return;
    const tg = e.target as Element;
    if (tg.closest('.ctr.zo')) { this.zoomTo(this.fpath.slice(0, -1)); return; }
    const el = tg.closest('[data-path]'); if (!el) return; const path = JSON.parse(el.getAttribute('data-path')!) as number[];
    let l = this.tree().roots, nd: ChartNode | undefined; for (const k of path) { nd = l[k]; l = nd?.children ?? []; }
    if (nd?.children?.length) this.zoomTo(path);
  }

  // -- time series ------------------------------------------------------------------
  private timeModel(d: ChartFrame): TimeModel {
    if (d.series.some(s => s.points?.length)) {
      const maps = d.series.map(s => { const mp = new Map<number, number | null>(); for (const p of s.points ?? []) { const x = Array.isArray(p) ? p[0] : (p as any)?.x, y = Array.isArray(p) ? p[1] : (p as any)?.y, tt = parseTime(x); if (Number.isFinite(tt)) mp.set(tt, num(y)); } return mp; });
      const tt = [...new Set(maps.flatMap(mp => [...mp.keys()]))].sort((a, b) => a - b);
      return { t: tt, series: d.series.map((s, k) => ({ ...s, values: tt.map(x => maps[k].get(x) ?? null) })) };
    }
    const tt = d.labels!.map(parseTime), order = tt.map((_, i) => i).filter(i => Number.isFinite(tt[i])).sort((a, b) => tt[a] - tt[b]);
    return { t: order.map(i => tt[i]), series: d.series.map(s => ({ ...s, values: order.map(i => num(s.values[i])) })) };
  }
  private zoomRange(): [number, number] { const tm = this.tm!, T0 = tm.t[0], T1 = tm.t[tm.t.length - 1]; if (!this.zr) return [T0, T1]; const a = clamp(this.zr[0], T0, T1), b = clamp(this.zr[1], T0, T1); return b > a ? [a, b] : [T0, T1]; }
  private tfmt(x: number) { const tm = this.tm!, span = tm.t.length > 1 ? tm.t[tm.t.length - 1] - tm.t[0] : 0, step = tm.t.length > 1 ? span / (tm.t.length - 1) : DAY, hasTime = tm.t.some(v => v % DAY !== 0); return dfmt(x, hasTime && step < DAY ? { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : { day: 'numeric', month: 'short', year: 'numeric' }); }
  private drawTime(g: SVGElement, W: number, H: number) {
    const o = this.o, tm = this.tm; if (!tm || !tm.t.length) return;
    const [z0, z1] = this.zoomRange(), idx = tm.t.map((_, i) => i).filter(i => tm.t[i] >= z0 && tm.t[i] <= z1), vis = tm.series.map((_, i) => i).filter(i => !this.off.has(i));
    const area = (s: number) => tm.series[s].type === 'area' || false, vals = vis.flatMap(s => idx.map(i => tm.series[s].values[i]).filter(isNum));
    let [a, b] = vals.length ? minmax(vals) : [0, 1]; if (vis.some(area)) { a = Math.min(a, 0); b = Math.max(b, 0); }
    const tt = timeTicks(z0, z1, o.x?.ticks ?? clamp(Math.round(W / 110), 2, 10));
    const F = this.frame(g, W, H, { lin: { lo: z0, hi: z1 > z0 ? z1 : z0 + 1, ticks: tt.ticks, fmt: (v, k) => (o.x?.format ? this.fa(v, 'x') : timeLabel(v, tt.unit, k === 0)) }, y: [a, b] });
    this.bx = { l: F.left, r: F.right, t0: tm.t[0], t1: tm.t[tm.t.length - 1] };
    const m = sv('g'); g.append(m);
    const mode = this.curveMode(), ps = num(o.pointSize) ?? 3.5, dense = idx.length > 40; if (dense) m.classList.add('dense');
    for (const s of vis) {
      const ser = tm.series[s], c = this.color(s, ser), segs: [number, number][][] = [[]];
      for (const i of idx) { const v = ser.values[i]; if (!isNum(v)) { if (segs[segs.length - 1].length) segs.push([]); continue; } segs[segs.length - 1].push([F.X(tm.t[i]), F.V(v)]); }
      for (const seg of segs) {
        if (!seg.length) continue;
        if (area(s)) m.append(sv('path', { class: 'ar', part: 'area', fill: c, 'aria-hidden': 'true', d: curve(seg, mode) + `L${r1(seg[seg.length - 1][0])},${r1(F.z)}L${r1(seg[0][0])},${r1(F.z)}Z` }));
        m.append(sv('path', { class: `ln${ser.dashed ? ' dsh' : ''}`, part: 'line', d: seg.length === 1 ? `M${r1(seg[0][0])},${r1(seg[0][1])}h.1` : curve(seg, mode), stroke: c, pathLength: ser.dashed ? undefined : 1, 'stroke-dasharray': ser.dashed ? '6 4' : undefined, style: ser.width ? `stroke-width:${ser.width}px` : undefined, 'aria-hidden': 'true' }));
      }
      for (const i of idx) {
        const v = ser.values[i]; if (!isNum(v)) continue; const x = F.X(tm.t[i]), y = F.V(v);
        const el = sv('circle', { class: `pt lp${o.points === false ? ' np' : ''}`, part: 'point', cx: r1(x), cy: r1(y), r: ps, 'data-r': ps, stroke: c, tabindex: -1, role: 'img', 'aria-label': `${ser.name}, ${this.tfmt(tm.t[i])}: ${this.fv(v)}` });
        m.append(el); this.pts.push({ el, s, i, x, y });
      }
    }
    this.extras(g, F, v => { const x = parseTime(v); return Number.isFinite(x) ? F.X(x) : undefined; });
    const xs: number[] = []; for (const i of idx) xs[i] = F.X(tm.t[i]);
    this.geo = { mode: 'index', xs, band: 0, left: F.left, right: F.right, top: F.top, bottom: F.bottom, hl: 'line' };
    this.tipIndex = (i, s) => { const rows = tm.series.map((ser, k) => (this.off.has(k) ? null : [this.color(k, ser), ser.name, this.fv(ser.values[i]), s === k])).filter(Boolean) as Tip['rows'], label = this.tfmt(tm.t[i]); return [{ title: label, rows }, { type: this.type, index: i, label, seriesIndex: s, values: rows.map(r => ({ color: r[0], name: r[1], value: r[2] })), point: { time: tm.t[i] } }]; };
  }
  private brushDraw() {
    const b = this.$('.brush'), tm = this.tm;
    if (this.type !== 'timeseries' || !tm || tm.t.length < 2 || this.o.brush === false || !this.w) { b.hidden = true; b.replaceChildren(); return; }
    b.hidden = false; const W = this.$('.plot').clientWidth, BH = 46, { l, r, t0, t1 } = this.bx, X = (x: number) => l + ((x - t0) / (t1 - t0 || 1)) * (r - l);
    const vis = tm.series.map((_, i) => i).filter(i => !this.off.has(i)), all = vis.flatMap(s => tm.series[s].values.filter(isNum)), [a, c] = all.length ? minmax(all) : [0, 1], Y = (v: number) => BH - 5 - ((v - a) / (c - a || 1)) * (BH - 10);
    const svg = sv('svg', { viewBox: `0 0 ${W} ${BH}`, 'aria-label': t('Range'), role: 'group' });
    svg.append(sv('rect', { class: 'bfr', x: r1(l), y: 0.5, width: r1(r - l), height: BH - 1, rx: 4 }));
    vis.forEach((s, k) => {
      const pts: [number, number][] = []; tm.t.forEach((x, i) => { const v = tm.series[s].values[i]; if (isNum(v)) pts.push([X(x), Y(v)]); }); if (!pts.length) return;
      const d = curve(pts, 'linear'), c2 = this.color(s, tm.series[s]);
      if (!k) svg.append(sv('path', { class: 'ova', fill: c2, d: d + `L${r1(pts[pts.length - 1][0])},${BH - 1}L${r1(pts[0][0])},${BH - 1}Z`, 'aria-hidden': 'true' }));
      svg.append(sv('path', { class: 'ov', stroke: c2, d, 'aria-hidden': 'true' }));
    });
    svg.append(sv('rect', { class: 'sh sa', y: 0, height: BH }), sv('rect', { class: 'sh sb', y: 0, height: BH }), sv('rect', { class: 'win', part: 'brush-window', y: 1, height: BH - 2, rx: 3 }),
      sv('rect', { class: 'hd ha', part: 'brush-handle', y: 8, width: 9, height: BH - 16, rx: 3, tabindex: 0, role: 'slider', 'aria-label': t('Start of range') }),
      sv('rect', { class: 'hd hb', part: 'brush-handle', y: 8, width: 9, height: BH - 16, rx: 3, tabindex: 0, role: 'slider', 'aria-label': t('End of range') }));
    b.replaceChildren(svg); this.bSet();
  }
  private bSet() {
    const b = this.$('.brush'), svg = b.querySelector('svg'), tm = this.tm; if (!svg || !tm) return;
    const { l, r, t0, t1 } = this.bx, X = (x: number) => l + ((x - t0) / (t1 - t0 || 1)) * (r - l), [z0, z1] = this.zoomRange(), xa = X(z0), xb = X(z1);
    const set = (q: string, a: Record<string, any>) => { const e = svg.querySelector(q)!; for (const k in a) e.setAttribute(k, String(a[k])); };
    set('.sa', { x: r1(l), width: r1(Math.max(0, xa - l)) }); set('.sb', { x: r1(xb), width: r1(Math.max(0, r - xb)) }); set('.win', { x: r1(xa), width: r1(Math.max(1, xb - xa)) });
    set('.ha', { x: r1(xa - 4.5), 'aria-valuemin': t0, 'aria-valuemax': z1, 'aria-valuenow': Math.round(z0), 'aria-valuetext': this.tfmt(z0) });
    set('.hb', { x: r1(xb - 4.5), 'aria-valuemin': z0, 'aria-valuemax': t1, 'aria-valuenow': Math.round(z1), 'aria-valuetext': this.tfmt(z1) });
  }
  private minSpan() { const tm = this.tm!, n = tm.t.length, span = tm.t[n - 1] - tm.t[0]; return Math.max(span / 200, (span / Math.max(1, n - 1)) * 2); }
  private setZoom(a: number, b: number) {
    const { t0, t1 } = this.bx, ms = Math.min(this.minSpan(), t1 - t0);
    if (b - a < ms) { if (this.drag?.mode === 'a') a = b - ms; else b = a + ms; }
    a = clamp(a, t0, t1 - ms); b = clamp(b, a + ms, t1);
    this.zr = a <= t0 && b >= t1 ? null : [a, b]; this.bSet();
    cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(() => this.paint(false));
  }
  private emitZoom() { const [a, b] = this.zoomRange(); this.emit('zoom', { from: new Date(a).toISOString(), to: new Date(b).toISOString() }); }
  private bAt(x: number) { const svg = this.$('.brush').querySelector('svg')!, rc = svg.getBoundingClientRect(), { l, r, t0, t1 } = this.bx, k = rc.width / (svg.viewBox.baseVal.width || rc.width || 1); return t0 + clamp((x - rc.left) / (k || 1) - l, 0, r - l) / (r - l || 1) * (t1 - t0); }
  private bDown(e: PointerEvent) {
    if (!this.tm || e.button) return; const tg = e.target as Element, z = this.zoomRange();
    const mode = tg.classList.contains('ha') ? 'a' : tg.classList.contains('hb') ? 'b' : tg.classList.contains('win') ? 'move' : 'new';
    this.drag = { mode, x: e.clientX, z, t: this.bAt(e.clientX) }; this.$('.brush').setPointerCapture(e.pointerId);
    if (mode !== 'a' && mode !== 'b') e.preventDefault();
  }
  private bMove(e: PointerEvent) {
    const dg = this.drag; if (!dg) return; const tt = this.bAt(e.clientX), dt = tt - dg.t, [a, b] = dg.z;
    if (dg.mode === 'a') this.setZoom(a + dt, b); else if (dg.mode === 'b') this.setZoom(a, b + dt);
    else if (dg.mode === 'move') { const { t0, t1 } = this.bx, sh = clamp(dt, t0 - a, t1 - b); this.setZoom(a + sh, b + sh); }
    else if (Math.abs(e.clientX - dg.x) > 3) this.setZoom(Math.min(dg.t, tt), Math.max(dg.t, tt));
  }
  private bKey(e: KeyboardEvent) {
    const tg = e.target as Element; if (!tg.classList?.contains('hd') || !this.tm) return;
    const { t0, t1 } = this.bx, st = ((t1 - t0) / 50) * (e.shiftKey || e.key.startsWith('Page') ? 5 : 1), [a, b] = this.zoomRange(), first = tg.classList.contains('ha');
    const dx = e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'PageUp' ? st : e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'PageDown' ? -st : e.key === 'Home' ? -Infinity : e.key === 'End' ? Infinity : 0;
    if (!dx) return; e.preventDefault();
    this.drag = { mode: first ? 'a' : 'b', x: 0, z: [a, b], t: 0 };
    if (first) this.setZoom(Math.max(t0, a + dx), b); else this.setZoom(a, Math.min(t1, b + dx));
    this.drag = null; this.emitZoom();
  }

  // -- legend, table ----------------------------------------------------------------
  private legendDraw(d: ChartFrame) {
    const lg = this.$('.lg'), ty = this.type; lg.setAttribute('aria-label', t('Legend'));
    const btn = (nm: string, i: number, c: string) => h('button', { type: 'button', part: 'legend-item', 'data-i': i, 'aria-pressed': String(!this.off.has(i)) }, h('span', { class: 'sw', style: `background:${c}` }), nm);
    const stat = (nm: string, c: string) => h('span', { class: 'st', part: 'legend-item' }, h('span', { class: 'sw', style: `background:${c}` }), nm);
    let items: HTMLElement[] = [];
    if (ty === 'sparkline' || ty === 'funnel') items = [];
    else if (ty === 'heatmap') { const [a, b] = this.heatRange(d), st = this.heatStops(); items = d.series.length ? [h('div', { class: 'scale', role: 'img', 'aria-label': `${t('Colour scale')} ${this.fv(a)} – ${this.fv(b)}` }, h('span', {}, this.fv(a)), h('i', { style: `background:linear-gradient(to right,${st.join(',')})` }), h('span', {}, this.fv(b)))] : []; }
    else if (ty === 'waterfall') { const steps = waterfallSteps((d.series[0]?.values ?? []).map(num), d.totals ?? []), kinds = new Set(steps.map(s => s.kind)); items = ([['up', t('Increase'), 'var(--hk-chart-up,var(--hk-good))'], ['down', t('Decrease'), 'var(--hk-chart-down,var(--hk-danger))'], ['total', t('Total'), 'var(--hk-chart-total,var(--hk-info))']] as const).filter(k => kinds.has(k[0])).map(k => stat(k[1], k[2])); }
    else if (this.pie) items = d.labels!.map((nm, i) => btn(nm, i, d.series[0]?.colors?.[i] || this.color(i)));
    else if (ty === 'sunburst') { const r = this.tree().roots; items = r.length > 1 ? r.map((n, i) => btn(n.name, i, n.color || this.color(i))) : []; }
    else if (d.series.length > 1) items = d.series.map((s, i) => btn(s.name, i, this.color(i, s)));
    lg.replaceChildren(...items);
  }
  /** The numbers as rows: first cell is the row heading. */
  private tableData(d: ChartFrame): { cols: string[]; rows: string[][] } {
    const ty = this.type, L = d.labels!;
    if (this.pie || ty === 'funnel') return { cols: ['', d.series[0]?.name || t('Value')], rows: L.map((l, i) => [l, this.fv(num(d.series[0]?.values[i]))]) };
    if (ty === 'sunburst') { const rows: string[][] = []; const walk = (l: ChartNode[], p: string[]) => l.forEach(n => { const q = [...p, n.name]; rows.push([q.join(' / '), this.fv(nodeValue(n))]); if (n.children) walk(n.children, q); }); walk(this.tree().roots, []); return { cols: [t('Item'), t('Value')], rows }; }
    if (ty === 'scatter' || ty === 'bubble') { const o = this.o, nm = { x: o.names?.x ?? o.x?.title ?? 'x', y: o.names?.y ?? o.y?.title ?? 'y', size: o.names?.size ?? t('Size') }; return { cols: [t('Point'), nm.x, nm.y, ...(ty === 'bubble' ? [nm.size] : [])], rows: d.series.flatMap(s => this.pointsOf(s).map(p => [p.label ? `${p.label} (${s.name})` : s.name, this.fa(p.x, 'x'), this.fv(p.y), ...(ty === 'bubble' ? [p.size === null ? '–' : formatNumber(p.size)] : [])])) }; }
    if (ty === 'boxplot') { const rows: string[][] = []; d.series.forEach(s => L.forEach((l, i) => { const v = s.values[i], st = Array.isArray(v) ? quartiles(v.map(num)) : v && typeof v === 'object' ? (v as BoxStats) : null; if (st) rows.push([d.series.length > 1 ? `${l} · ${s.name}` : l, ...[st.min, st.q1, st.median, st.q3, st.max].map(x => this.fv(num(x))), String(st.outliers?.length ?? 0)]); })); return { cols: ['', t('Min'), t('Lower quartile'), t('Median'), t('Upper quartile'), t('Max'), t('Outliers')], rows }; }
    if (ty === 'histogram') { const vals = d.series.map(s => s.values.filter(isNum)), bins = histogramBins(vals.flat(), num(this.bins) ?? num(this.o.bins) ?? undefined); if (!bins.length) return { cols: [], rows: [] }; const edges = [bins[0].x0, ...bins.map(b => b.x1)], counts = vals.map(v => histogramBins(v, 0, edges)); return { cols: [t('Range'), ...d.series.map(s => s.name || t('Count'))], rows: bins.map((b, k) => [`${this.fa(b.x0, 'x')} – ${this.fa(b.x1, 'x')}`, ...counts.map(c => String(c[k].count))]) }; }
    if (ty === 'waterfall') { const st = waterfallSteps((d.series[0]?.values ?? []).map(num), d.totals ?? []); return { cols: ['', t('Change'), t('Running total')], rows: st.map((s, i) => [L[i], s.kind === 'total' ? t('Total') : this.fv(s.value), this.fv(s.end)]) }; }
    if (ty === 'timeseries' && this.tm) { const tm = this.tm; return { cols: [t('Date'), ...tm.series.map(s => s.name)], rows: tm.t.map((x, i) => [this.tfmt(x), ...tm.series.map(s => this.fv(s.values[i]))]) }; }
    return { cols: ['', ...L], rows: d.series.map(s => [s.name, ...L.map((_, i) => this.fv(num(s.values[i]), s))]) };
  }
  private tableDraw(d: ChartFrame) {
    const mode = this.tableMode(), open = mode !== 'none' && this.tblOpen, bar = this.$('.tbar'), box = this.$('.tbl'), sr = this.$('.sr'), btn = this.$('.tt');
    bar.hidden = mode === 'none' || mode === 'always'; btn.textContent = open ? t('Hide table') : t('Show table'); btn.setAttribute('aria-expanded', String(open));
    const { cols, rows } = this.tableData(d), tb = h('table', {}, h('caption', { class: 'sr' }, this.label || t('Chart')));
    if (cols.length) tb.append(h('thead', {}, h('tr', {}, ...cols.map((c, k) => (k || c ? h('th', { scope: 'col' }, c) : h('td', {}))))));
    tb.append(h('tbody', {}, ...rows.map(r => h('tr', {}, h('th', { scope: 'row' }, r[0]), ...r.slice(1).map(c => h('td', {}, c))))));
    box.hidden = !open; box.setAttribute('aria-label', `${this.label || t('Chart')}: ${t('data table')}`);
    if (open) { sr.replaceChildren(); box.replaceChildren(tb); } else { box.replaceChildren(); sr.replaceChildren(tb); }
  }

  // -- tooltips and keys ------------------------------------------------------------
  private rove() { const sp = this.type === 'sparkline', at = Math.min(this.cur, this.pts.length - 1); this.pts.forEach((p, k) => { if (sp) p.el.removeAttribute('tabindex'); else p.el.setAttribute('tabindex', k === at ? '0' : '-1'); }); }
  private hover(e: PointerEvent) {
    const g = this.geo; if (!g || !this.pts.length) return;
    const tg = (e.target as Element).closest?.('[data-p]'), p = tg ? this.pts[+tg.getAttribute('data-p')!] : (e.target as Element).closest?.('.pt') ? this.pts.find(q => q.el === e.target) : undefined;
    if (g.mode === 'point' || !g.xs) { if (p) this.show(p.i, p.s, p); else this.hide(); return; }
    const r = this.$('.plot').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, pos = g.hz ? y : x;
    if (g.hz ? x < g.left - 4 || x > g.right + 4 || y < g.top - 4 || y > g.bottom + 4 : x < g.left - 4 || x > g.right + 4) { this.hide(); return; }
    let best = -1, bd = Infinity; g.xs.forEach((v, i) => { if (v === undefined) return; const dd = Math.abs(v - pos); if (dd < bd) { bd = dd; best = i; } });
    if (best < 0) { this.hide(); return; }
    this.show(best, p?.s);
  }
  private show(i: number, s?: number, p?: Pt) {
    const g = this.geo, plot = this.$('.plot'), tip = this.$('.tip'), svg = plot.querySelector('svg'); if (!g || !svg || !tip) return;
    svg.querySelectorAll('.gd,.bd').forEach(x => x.remove());
    const point = g.mode === 'point', at = point ? (p ? [p] : []) : this.pts.filter(q => q.i === i);
    this.pts.forEach(q => { const on = at.includes(q); q.el.classList.toggle('on', on); const r0 = q.el.getAttribute('data-r'); if (r0 && q.el.localName === 'circle') q.el.setAttribute('r', String(on ? +r0 + 1.5 : +r0)); const mid = q.el.getAttribute('data-mid'); if (mid !== null) { const mm = +mid; q.el.setAttribute('transform', on ? `translate(${r1(Math.cos(mm) * 6)},${r1(Math.sin(mm) * 6)})` : ''); } });
    svg.classList.toggle('dim', point ? !!g.dim : g.hl === 'bar');
    if (!at.length) { this.hide(); return; }
    const pos = g.xs?.[i];
    if (!point && pos !== undefined) svg.querySelector('g')!.prepend(g.hl === 'bar' ? sv('rect', g.hz ? { class: 'bd', y: r1(pos - g.band / 2), x: g.left, height: r1(g.band), width: r1(g.right - g.left) } : { class: 'bd', x: r1(pos - g.band / 2), y: g.top, width: r1(g.band), height: r1(g.bottom - g.top) }) : sv('line', { class: 'gd', x1: r1(pos), x2: r1(pos), y1: g.top, y2: g.bottom }));
    if (this.o.tooltip === false) { tip.hidden = true; return; }
    let content: Tip | undefined, ctx: ChartTooltipContext | undefined;
    if (point) { content = p!.tip; ctx = p!.ctx; } else if (this.tipIndex) [content, ctx] = this.tipIndex(i, s);
    if (!content) { tip.hidden = true; return; }
    const custom = ctx && this.formatTooltip ? this.formatTooltip(ctx) : undefined;
    tip.classList.toggle('cust', typeof custom === 'string');
    if (custom instanceof Node) tip.replaceChildren(custom);
    else if (typeof custom === 'string') tip.textContent = custom;
    else { const sw = content.rows.some(r => r[0]); tip.replaceChildren(h('b', {}, content.title), ...content.rows.map(r => h('div', { style: r[3] ? 'font-weight:600' : '' }, sw ? h('i', { class: 'sw', style: r[0] ? `background:${r[0]}` : 'visibility:hidden' }) : null, r[1], h('span', {}, r[2])))); }
    tip.hidden = false;
    const px = point ? p!.x : g.hz ? Math.max(...at.map(q => q.x)) : pos ?? at[0].x, py = point ? p!.y : g.hz ? pos ?? at[0].y : Math.min(...at.map(q => q.y)), W = plot.clientWidth, tw = tip.offsetWidth, th2 = tip.offsetHeight;
    let left = g.hz && !point ? px + 12 : px - tw / 2, top = g.hz && !point ? py - th2 / 2 : py - th2 - 12;
    if (g.hz && !point && left + tw > W + 4) left = px - tw - 12;
    left = clamp(left, -4, Math.max(-4, W - tw + 4)); if (top < -th2 / 2) top = py + 14;
    tip.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`;
  }
  private hide() {
    const tip = this.root.querySelector<HTMLElement>('.tip'); if (tip) tip.hidden = true;
    const svg = this.root.querySelector('.plot svg'); svg?.querySelectorAll('.gd,.bd').forEach(x => x.remove()); svg?.classList.remove('dim');
    this.pts.forEach(p => { p.el.classList.remove('on'); const r0 = p.el.getAttribute('data-r'); if (r0 && p.el.localName === 'circle') p.el.setAttribute('r', r0); if (p.el.hasAttribute('data-mid')) p.el.setAttribute('transform', ''); });
    if (this.type === 'sparkline' && this.pts.length) this.pts[this.pts.length - 1].el.classList.add('on');
  }
  private key2(e: KeyboardEvent) {
    const k = e.key;
    if (this.type === 'sunburst') {
      if ((k === 'Enter' || k === ' ') && (e.target as Element).closest?.('.ctr.zo')) { e.preventDefault(); this.zoomTo(this.fpath.slice(0, -1)); return; }
      const p0 = this.pts[this.cur];
      if ((k === 'Enter' || k === ' ') && p0) { e.preventDefault(); const path = JSON.parse(p0.el.getAttribute('data-path') ?? '[]') as number[]; let l = this.tree().roots, nd: ChartNode | undefined; for (const q of path) { nd = l[q]; l = nd?.children ?? []; } if (nd?.children?.length) this.zoomTo(path); return; }
      if ((k === 'Backspace' || k === 'Escape') && this.fpath.length) { e.preventDefault(); this.zoomTo(this.fpath.slice(0, -1)); return; }
    }
    const p = this.pts[this.cur]; if (!p) return;
    let next = -1;
    if (this.geo?.linear) { if (k === 'ArrowRight' || k === 'ArrowDown') next = (this.cur + 1) % this.pts.length; else if (k === 'ArrowLeft' || k === 'ArrowUp') next = (this.cur - 1 + this.pts.length) % this.pts.length; else if (k === 'Home') next = 0; else if (k === 'End') next = this.pts.length - 1; }
    else {
      const same = this.pts.map((q, n) => ({ q, n })).filter(x => x.q.s === p.s), col = this.pts.map((q, n) => ({ q, n })).filter(x => x.q.i === p.i), si = same.findIndex(x => x.n === this.cur), ci = col.findIndex(x => x.n === this.cur);
      if (k === 'ArrowRight') next = same[Math.min(same.length - 1, si + 1)].n; else if (k === 'ArrowLeft') next = same[Math.max(0, si - 1)].n;
      else if (k === 'ArrowUp' || k === 'ArrowDown') { const dn = (k === 'ArrowDown') !== (this.type === 'heatmap'); next = col[(ci + (dn ? -1 : 1) + col.length) % col.length].n; }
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
