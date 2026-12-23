import { Hk, define, h, icon, stop, t, th } from './base';

/** Where a value is on its page: `[x, y, width, height]`, `{ x, y, width, height }`, `{ Left, Top, Width, Height }`, corner points `[{ x, y }, …]` or the 8 numbers of four corners. Numbers from 0 to 1 are parts of the page; larger ones use the units of the page size. */
export type ReviewBox = number[] | { x: number; y: number; width: number; height: number } | { Left: number; Top: number; Width: number; Height: number } | { x: number; y: number }[];
/** One value to check. `status` other than `match` asks for a check, and so does a `confidence` (0 to 1) below the threshold. */
export interface ReviewField { id: string; label?: string; value?: any; /** The right value, when it is known. */ expected?: any; status?: string; confidence?: number; /** Why it needs a look. */ note?: string; /** Page number, from 1. */ page?: number; box?: ReviewBox; group?: string; /** Values to pick from. */ options?: string[]; required?: boolean; readonly?: boolean }
/** A page: an image address, or a size with a `draw` function for anything a canvas can show. */
export type ReviewPage = string | { src?: string; width?: number; height?: number; draw?(canvas: HTMLCanvasElement, scale: number): void | Promise<void> };
/** A field after the review. `by` says who settled it: a person, or `auto` when it never needed a check. */
export interface ReviewResult { id: string; value: any; original: any; changed: boolean; checked: boolean; by: 'person' | 'auto' | 'nobody'; page?: number; box?: ReviewBox }
export interface ReviewArea { id: string; page: number; /** Parts of the page, 0 to 1. */ box: { x: number; y: number; width: number; height: number } }
interface Part { x: number; y: number; w: number; h: number }
interface Sheet { src?: string; w: number; h: number; draw?: (c: HTMLCanvasElement, scale: number) => any; el: HTMLElement; in: HTMLElement; seen: boolean; wide: number; job: number; top: number }
interface Line { f?: ReviewField; head?: string; top: number; h: number; key: string }

const str = (v: any) => (v === null || v === undefined ? '' : String(v)), GAP = 14, SETTLED = new Set(['match', 'matched', 'correct', 'ok', 'accepted', 'both-empty', 'empty', 'ignored']);
/** Changes text without replacing the node: a click is lost when what is under the pointer is swapped between press and release. */
const put = (e: Element, s: string) => { if (e.firstChild?.nodeType === 3) { if ((e.firstChild as Text).data !== s) (e.firstChild as Text).data = s; } else e.textContent = s; };
/** Any kind of box as parts (0 to 1) of a page with this size. Returns null when it is not a box. */
export function boxPart(b: any, width = 1, height = 1): Part | null {
  if (!b) return null; let n: number[];
  if (Array.isArray(b)) {
    if (typeof b[0] === 'object' && b[0]) b = b.flatMap((p: any) => [p.x ?? p.X, p.y ?? p.Y]); else if (b.length === 4) { n = b.map(Number); return part(n, width, height); }
    if (b.length < 6) return null; const xs = b.filter((_: any, i: number) => !(i % 2)).map(Number), ys = b.filter((_: any, i: number) => i % 2).map(Number), x = Math.min(...xs), y = Math.min(...ys); n = [x, y, Math.max(...xs) - x, Math.max(...ys) - y];
  } else n = [b.x ?? b.Left, b.y ?? b.Top, b.width ?? b.w ?? b.Width, b.height ?? b.h ?? b.Height].map(Number);
  return part(n, width, height);
}
function part([x, y, w, h]: number[], pw: number, ph: number): Part | null { if (![x, y, w, h].every(Number.isFinite)) return null; const own = Math.max(x + w, y + h) > 1.02; return own ? { x: x / pw, y: y / ph, w: w / pw, h: h / ph } : { x, y, w, h }; }

/** A document beside the values read from it. People see where each value came from, fix it, and go through only what needs a check. */
export class HkDocReview extends Hk {
  static props = { fields: ['j'], pages: ['j'], src: ['s'], pdfjs: ['v'], read: ['v'], threshold: ['n', 0.8], height: ['s', '640px'], label: ['s', 'Document'], show: ['s', 'all'], readonly: ['b'], nodraw: ['b'] } as any;
  static css = `:host{display:block;min-width:0;container-type:inline-size}
.w{display:grid;grid-template-columns:minmax(0,1fr) clamp(300px,38%,460px);height:var(--ht);overflow:hidden;background:var(--hk-surface);border:1px solid var(--hk-line);border-radius:var(--hk-radius)}.w.solo{grid-template-columns:minmax(0,1fr)}
.doc{position:relative}.doc,.side{display:flex;flex-direction:column;min-width:0;min-height:0}.side{border-inline-start:1px solid var(--hk-line)}.solo .side{border:0}
.bar{display:flex;align-items:center;gap:2px;min-height:46px;padding:5px 8px;border-bottom:1px solid var(--hk-line)}.sp{flex:1}.num{min-width:46px;text-align:center;font-variant-numeric:tabular-nums;color:var(--hk-muted);white-space:nowrap}
.ic{display:grid;place-items:center;flex:none;width:32px;height:32px;border-radius:var(--hk-control-radius);color:var(--hk-muted)}.ic:hover:not(:disabled){color:var(--hk-text);background:color-mix(in srgb,var(--hk-text) 8%,transparent)}.ic:disabled{opacity:.4;cursor:default}.ic[aria-pressed=true]{color:var(--hk-accent);background:color-mix(in srgb,var(--hk-accent) 14%,transparent)}
.tx{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 10px;border-radius:var(--hk-control-radius);color:var(--hk-accent);font-weight:600;white-space:nowrap}.tx:hover:not(:disabled),.tx[aria-pressed=true]{background:color-mix(in srgb,var(--hk-accent) 12%,transparent)}.tx:disabled{opacity:.4;cursor:default}
.pg{position:relative;flex:1;min-height:0;overflow:auto;direction:ltr;background:color-mix(in srgb,var(--hk-text) 7%,var(--hk-surface));scrollbar-width:var(--hk-scroll,thin);scrollbar-gutter:stable}.pg:focus-visible{outline-offset:-2px}.all{position:relative}
.p{position:absolute;overflow:hidden;background:#fff;box-shadow:0 1px 3px #0003,0 6px 18px -8px #0004}.in{position:absolute;left:50%;top:50%}.in>img,.in>canvas{display:block;width:100%;height:100%;user-select:none;-webkit-user-drag:none}.bad{display:grid;place-items:center;height:100%;padding:20px;text-align:center;color:#5a5a5a}
.b{position:absolute;min-width:8px;min-height:8px;margin:-2px;padding:2px;box-sizing:content-box;border-radius:3px;--c:#1b7052;border:1.5px solid color-mix(in srgb,var(--c) 45%,transparent);transition:background var(--hk-duration),box-shadow var(--hk-duration)}.b.todo{--c:#b25e00;background:#ffb02026}.b.edit{--c:#2a62b0}.b:hover{background:color-mix(in srgb,var(--c) 18%,transparent)}.b.on{border:2px solid var(--c);background:color-mix(in srgb,var(--c) 16%,transparent);box-shadow:0 0 0 4px color-mix(in srgb,var(--c) 28%,transparent);z-index:1}
.drawing,.drawing .b{cursor:crosshair}.drawing .p{touch-action:none}.rub{position:absolute;border:2px dashed #2a62b0;background:#2a62b022;pointer-events:none;z-index:2}.hint{position:absolute;inset-inline:12px;bottom:12px;z-index:3;margin-inline:auto;width:fit-content;max-width:calc(100% - 24px);padding:7px 14px;color:var(--hk-surface);background:var(--hk-text);border-radius:var(--hk-control-radius);box-shadow:var(--hk-sh-1);pointer-events:none}
.top{display:grid;gap:8px;padding:12px 12px 10px;border-bottom:1px solid var(--hk-line)}.pr{display:flex;justify-content:space-between;gap:8px;font-weight:600}.pr span+span{color:var(--hk-muted);font-weight:400}.track{height:6px;border-radius:6px;overflow:hidden;background:color-mix(in srgb,var(--hk-text) 10%,transparent)}.track i{display:block;height:100%;border-radius:6px;background:var(--hk-accent);transition:width var(--hk-duration)}
.tools{display:flex;flex-wrap:wrap;gap:6px}.seg{display:flex;flex:1 1 auto;padding:2px;border-radius:var(--hk-control-radius);background:color-mix(in srgb,var(--hk-text) 7%,transparent)}.seg button{flex:1;min-height:28px;padding:0 9px;border-radius:calc(var(--hk-control-radius) - 2px);color:var(--hk-muted);white-space:nowrap}.seg button:hover{color:var(--hk-text)}.seg [aria-pressed=true]{color:var(--hk-text);font-weight:600;background:var(--hk-surface);box-shadow:0 1px 2px #0002}
.find{display:flex;align-items:center;gap:6px;flex:1 1 130px;min-width:0;height:32px;padding:0 9px;border:1px solid var(--hk-edge);border-radius:var(--hk-control-radius);color:var(--hk-muted)}.find:focus-within{border-color:var(--hk-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--hk-accent) 22%,transparent)}.find input{flex:1;width:100%;min-width:0;border:0;padding:0;background:none;outline:0;color:var(--hk-text)}::placeholder{color:var(--hk-muted);opacity:1}
.ls{position:relative;flex:1;min-height:0;overflow:auto;scrollbar-width:var(--hk-scroll,thin)}.none{padding:32px 16px;text-align:center;color:var(--hk-muted)}
.g{position:absolute;inset-inline:0;display:flex;align-items:flex-end;padding:0 14px 6px;font-size:.88em;font-weight:600;color:var(--hk-muted)}
.r{position:absolute;inset-inline:0;display:grid;grid-template-rows:auto auto 1fr;gap:4px;padding:8px 12px 0 14px;border-bottom:1px solid var(--hk-line)}.r::before{content:"";position:absolute;inset-block:0;inset-inline-start:0;width:3px}.r.todo::before{background:var(--hk-warn)}.r.edit::before{background:var(--hk-info)}.r.miss::before{background:var(--hk-danger)}.r.on{background:color-mix(in srgb,var(--hk-accent) 8%,transparent)}
.h{display:flex;align-items:center;gap:6px;min-width:0;height:var(--l)}.h label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}.h em{flex:none;font-style:normal;font-size:.88em;font-variant-numeric:tabular-nums;color:var(--hk-muted)}.todo .h em{color:var(--hk-warn)}.pn{flex:none;font-size:.88em;color:var(--hk-muted)}.req{color:var(--hk-danger)}
.v{display:flex;gap:6px;min-width:0}.v>:first-child{flex:1;min-width:0;width:100%;height:var(--c);padding:0 10px;color:var(--hk-text);background:var(--hk-surface);border:1px solid var(--hk-edge);border-radius:var(--hk-control-radius);outline:0;font:inherit}.v>textarea:first-child{padding-block:6px;resize:none}.v>:first-child:focus{border-color:var(--hk-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--hk-accent) 22%,transparent)}.v>:first-child[readonly],.v>select:disabled{background:color-mix(in srgb,var(--hk-text) 5%,transparent);border-color:var(--hk-line);opacity:1}
.ok{display:grid;place-items:center;flex:none;width:var(--c);height:var(--c);border:1px solid var(--hk-edge);border-radius:var(--hk-control-radius);color:var(--hk-muted)}.ok:hover{color:var(--hk-accent);border-color:var(--hk-accent)}.ok[aria-pressed=true]{color:var(--hk-on-accent);background:var(--hk-accent);border-color:var(--hk-accent)}
.d{display:flex;align-items:center;gap:8px;min-width:0;height:var(--l);font-size:.93em;color:var(--hk-muted)}.d span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.d button{flex:none;max-width:70%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--hk-accent);font-weight:600}.d button:hover{text-decoration:underline}
.ft{display:flex;align-items:center;gap:8px;padding:10px 12px;border-top:1px solid var(--hk-line)}.go{flex:1;min-height:var(--h);padding:6px 14px;font-weight:600;color:var(--hk-on-accent);background:var(--hk-accent);border-radius:var(--hk-control-radius)}.go:hover{background:color-mix(in srgb,var(--hk-accent) 88%,var(--hk-text))}.go:disabled{opacity:.55;cursor:default}
.msg{margin:auto;padding:24px;max-width:46ch;text-align:center;color:var(--hk-muted);overflow-wrap:anywhere}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@container (max-width:719px){.w:not(.solo){grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,42%) minmax(0,1fr)}.side{border-inline-start:0;border-top:1px solid var(--hk-line)}.top{padding:8px 10px;gap:6px}.bar{min-height:42px;padding:4px}.tx span{display:none}}@container (max-width:379px){.bar .ic{width:27px}.num{min-width:38px}.tx{padding:0 6px}}`;
  /** The values to check. New contents start a new review; the same contents again keep people's work. */ declare fields: ReviewField[];
  /** The pages, or a document opened with pdf.js. */ declare pages: ReviewPage[] | any;
  /** Address of one image or PDF file. */ declare src: string;
  /** Your copy of pdf.js (`import * as pdfjs from 'pdfjs-dist'`), needed only to show PDF files. */ declare pdfjs: any;
  /** Reads the text in an area people mark, for example with your OCR service. The text becomes the value of the field. */ declare read: ((area: ReviewArea) => string | Promise<string>) | undefined;
  /** Confidence from which a value needs no check, 0 to 1. */ declare threshold: number;
  /** Height of the whole view, as a CSS size. */ declare height: string;
  /** Name of the document for screen readers. */ declare label: string;
  /** Which fields are listed: `all`, `check` or `changed`. */ declare show: 'all' | 'check' | 'changed';
  /** Look, but change nothing. */ declare readonly: boolean; /** Hide the button that marks an area on the page. */ declare nodraw: boolean;
  private list: ReviewField[] = []; private by = new Map<string, ReviewField>(); private vals = new Map<string, any>(); private done = new Set<string>(); private own = new Map<string, ReviewArea>(); private sig = ''; private cur = ''; private finished = false;
  private lines: Line[] = []; private els = new Map<string, HTMLElement>(); private body!: HTMLElement; private kept: string[] = []; private q = ''; private sizes = { l: 22, c: 36 };
  private sheets: Sheet[] = []; private zoom = 1; private turn = 0; private aim = ''; private pageAt = 1; private near?: IntersectionObserver; private ro?: ResizeObserver; private mine: any; private job = 0; private from: any[] = []; private note = ''; private drawing = false; private late = 0; private wide = 0;

  protected build() {
    const b = (id: string, ic: string, label: string) => `<button class="ic" type="button" id="${id}" title="${th(label)}" aria-label="${th(label)}" data-ic="${ic}"></button>`;
    this.root.innerHTML = `<div class="w"><section class="doc"><div class="bar" role="toolbar" aria-label="${th('Page tools')}">${b('pp', 'up', 'Previous page')}<span class="num" id="pn"></span>${b('np', 'down', 'Next page')}<span class="sp"></span>${b('zo', 'zoom-out', 'Zoom out')}<button class="num" type="button" id="zf" title="${th('Fit width')}"></button>${b('zi', 'zoom-in', 'Zoom in')}${b('ro', 'rotate-right', 'Turn the pages')}<button class="tx" type="button" id="dr" aria-pressed="false" title="${th('Mark where the value is on the page')}" aria-label="${th('Mark area')}" data-ic="edit"><span>${th('Mark area')}</span></button></div><div class="hint" hidden></div><div class="pg" tabindex="0" role="region"><div class="all"></div></div><div class="msg" id="dm" role="status" hidden></div></section>
<section class="side" aria-label="${th('Values')}"><div class="top"><div class="pr"><span id="pt"></span><span id="pc"></span></div><div class="track" aria-hidden="true"><i></i></div><div class="tools"><div class="seg" role="group" aria-label="${th('Show')}"><button type="button" data-s="all"></button><button type="button" data-s="check"></button><button type="button" data-s="changed"></button></div><div class="find" data-ic="search"><input type="search" autocomplete="off" placeholder="${th('Find a field')}" aria-label="${th('Find a field')}"></div></div></div><div class="ls" role="group" aria-label="${th('Values')}"><div></div></div><div class="ft"><button class="go" type="button"></button></div></section></div><span class="sr" role="status" id="live"></span>`;
    for (const e of this.root.querySelectorAll<HTMLElement>('[data-ic]')) e.prepend(icon(e.dataset.ic!, e.dataset.ic === 'search' ? 14 : 16));
    const on = (id: string, f: () => void) => this.$('#' + id).addEventListener('click', f), pg = this.$('.pg'), ls = this.$('.ls'), q = this.$<HTMLInputElement>('.find input'); this.body = ls.firstElementChild as HTMLElement;
    on('pp', () => this.toPage(this.pageAt - 1)); on('np', () => this.toPage(this.pageAt + 1)); on('zo', () => this.zoomTo(this.zoom / 1.25)); on('zi', () => this.zoomTo(this.zoom * 1.25)); on('zf', () => this.zoomTo(Math.abs(this.zoom - 1) < 0.01 ? this.whole() : 1)); on('ro', () => this.rotate()); on('dr', () => { if (!this.cur) { const f = this.order().find(f => !f.readonly && this.waits(f)) ?? this.order().find(f => !f.readonly); if (f) this.pick(f.id, false); } this.draw(!this.drawing); });
    pg.addEventListener('scroll', () => this.where(), { passive: true }); for (const k of ['wheel', 'pointerdown', 'keydown']) pg.addEventListener(k, () => { this.aim = ''; }, { passive: true });
    pg.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); this.zoomTo(this.zoom * Math.exp(-e.deltaY / 300)); } }, { passive: false }); pg.addEventListener('pointerdown', e => this.mark(e));
    pg.addEventListener('click', e => { const b = (e.target as Element).closest<HTMLElement>('.b'); if (b && !this.drawing) this.pick(b.dataset.id!, true, false); });
    this.root.querySelectorAll<HTMLElement>('[data-s]').forEach(b => b.addEventListener('click', () => { this.show = b.dataset.s as any; ls.scrollTop = 0; })); q.addEventListener('input', e => { stop(e); this.q = q.value.trim().toLowerCase(); this.kept = []; ls.scrollTop = 0; this.relist(); });
    ls.addEventListener('scroll', () => this.paint(), { passive: true }); this.$('.go').addEventListener('click', () => { if (this.next() || this.left()) return; this.finish(); });
    this.root.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape' && this.drawing) { e.stopPropagation(); this.draw(false); } });
  }
  protected mounted() {
    const pg = this.$('.pg'); this.near = new IntersectionObserver(es => { for (const e of es) { const s = this.sheets.find(x => x.el === e.target); if (s) { s.seen = e.isIntersecting; if (s.seen) this.fill(s); else this.clear(s); } } }, { root: pg, rootMargin: '500px 0px' });
    this.ro = new ResizeObserver(() => { if (pg.clientWidth !== this.wide) this.place(); this.measure(); this.paint(); }); this.ro.observe(pg); this.ro.observe(this.$('.ls')); for (const s of this.sheets) this.near.observe(s.el);
  }
  protected unmounted() { this.near?.disconnect(); this.ro?.disconnect(); clearTimeout(this.late); }

  // ---- values ----
  private val(f: ReviewField) { return this.vals.has(f.id) ? this.vals.get(f.id) : f.value; }
  private edited(f: ReviewField) { return this.vals.has(f.id); }
  private asks(f: ReviewField) { return f.status !== undefined && f.status !== null ? !SETTLED.has(f.status) || (f.confidence !== undefined && f.confidence < this.threshold) : !(f.confidence !== undefined && f.confidence >= this.threshold); }
  private lacks(f: ReviewField) { return !!f.required && str(this.val(f)).trim() === ''; }
  /** Still waiting for a person. */
  private waits(f: ReviewField) { return this.lacks(f) || (this.asks(f) && !this.done.has(f.id)); }
  private left() { let n = 0; for (const f of this.list) if (this.waits(f)) n++; return n; }
  /** Every value by field id, with people's changes. */
  get values(): Record<string, any> { return Object.fromEntries(this.list.map(f => [f.id, this.val(f)])); }
  /** What people changed. */
  get changes(): { id: string; from: any; to: any }[] { return this.list.filter(f => this.edited(f)).map(f => ({ id: f.id, from: f.value, to: this.val(f) })); }
  /** One entry per field: the final value, the original, and who settled it. */
  get result(): ReviewResult[] { return this.list.map(f => { const a = this.own.get(f.id), person = this.done.has(f.id) || this.edited(f); return { id: f.id, value: this.val(f), original: f.value ?? null, changed: this.edited(f), checked: !this.waits(f), by: person ? 'person' : this.waits(f) ? 'nobody' : 'auto', ...(a ? { page: a.page, box: a.box } : { ...(f.page && { page: f.page }), ...(f.box && { box: f.box }) }) }; }); }
  /** Number of fields that still need a check. */
  get remaining(): number { return this.left(); }
  /** Id of the chosen field, or an empty string. */
  get selected(): string { return this.cur; }

  private put(f: ReviewField, v: any) {
    const previous = this.val(f); if (str(v) === str(previous)) return; this.finished = false; if (str(v) === str(f.value)) { v = f.value; this.vals.delete(f.id); } else this.vals.set(f.id, v); this.emit('change', { id: f.id, value: v, previous, field: f });
  }
  /** Put a value in a field, as if a person typed it. */
  setValue(id: string, value: any) { const f = this.by.get(id); if (!f) return; this.put(f, value); this.touched(f); }
  /** Mark a field as checked (or not checked). Without an id, the chosen one. */
  accept(id = this.cur, checked = true): boolean { const f = this.by.get(id); if (!f || (checked && this.lacks(f))) return false; if (checked !== this.done.has(id)) { if (checked) this.done.add(id); else this.done.delete(id); this.finished = false; this.emit('accept', { id, checked }); } this.touched(f); return true; }
  /** Put back the value the field came with. */
  revert(id = this.cur) { const f = this.by.get(id); if (!f) return; this.put(f, f.value); this.done.delete(id); this.touched(f); }
  /** Forget every change and check. */
  reset() { this.vals.clear(); this.done.clear(); this.own.clear(); this.kept = []; this.finished = false; this.drop(); this.marks(); this.relist(); }
  /** Go to the next field that needs a check. Returns its id, or an empty string when none is left. */
  next(focus = true): string {
    const order = this.order(), at = order.findIndex(f => f.id === this.cur); for (let i = 1; i <= order.length; i++) { const f = order[(at + i + order.length) % order.length]; if (this.waits(f)) { if (!this.lines.some(l => l.f === f)) { this.q = this.$<HTMLInputElement>('.find input').value = ''; if (this.show === 'changed') this.show = 'all'; this.relist(); } this.pick(f.id, focus); return f.id; } } return '';
  }
  private finish() { if (this.finished) return; this.finished = true; this.head(); this.tell(t('Review finished')); this.emit('finish', this.result); }
  /** Choose a field: it scrolls into view and its place on the page is shown. */
  select(id: string, focus = false) { if (!this.sig) this.early = id; else this.pick(id, focus); }
  private pick(id: string, focus: boolean, scroll = true) {
    const f = this.by.get(id); if (!f) return; const was = this.cur; this.cur = id; if (!this.lines.some(l => l.f === f)) { this.q = this.$<HTMLInputElement>('.find input').value = ''; this.show = 'all'; this.relist(); }
    const l = this.lines.find(l => l.f === f)!, ls = this.$('.ls'); if (l.top < ls.scrollTop) ls.scrollTop = Math.max(0, l.top - 34); else if (l.top + l.h > ls.scrollTop + ls.clientHeight) ls.scrollTop = l.top + l.h - ls.clientHeight + 24;
    this.paint(); for (const x of [was, id]) this.dress(x); if (focus) { const c = this.els.get('f:' + id)?.querySelector<HTMLInputElement>('.c'); c?.focus({ preventScroll: true }); if (c && 'select' in c) c.select(); }
    this.marks(); if (scroll) { this.aim = id; this.reach(true); } this.tools(); if (was !== id) this.emit('select', f);
  }
  private order() { return this.groups().flatMap(([, fs]) => fs); }
  private groups(): [string, ReviewField[]][] { const m = new Map<string, ReviewField[]>(); for (const f of this.list) { const k = f.group ?? ''; let a = m.get(k); if (!a) m.set(k, a = []); a.push(f); } return [...m]; }

  // ---- list ----
  /** Whether a row has a third line. */
  private more(f: ReviewField) { return this.lacks(f) || !!f.note || (!this.readonly && !f.readonly && (this.edited(f) || (f.expected !== undefined && f.expected !== null && str(f.expected) !== str(this.val(f))))); }
  private third(f: ReviewField): HTMLElement[] {
    const v = str(this.val(f)), out: HTMLElement[] = [], b = (label: string, tip: string, go: () => void) => h('button', { type: 'button', title: tip, onclick: () => { go(); this.pick(f.id, true, false); } }, label);
    if (this.lacks(f)) out.push(h('span', { class: 'req' }, t('A value is needed'))); else if (f.note && (!this.edited(f) || this.readonly || f.readonly)) out.push(h('span', { title: f.note }, f.note));
    if (!this.readonly && !f.readonly) { if (f.expected !== undefined && f.expected !== null && str(f.expected) !== v) out.push(b(t('Use {0}', str(f.expected)), t('Use the expected value: {0}', str(f.expected)), () => { this.put(f, str(f.expected)); this.accept(f.id); })); if (this.edited(f)) { out.push(h('span', { title: str(f.value) }, str(f.value) ? t('Was {0}', str(f.value)) : t('Was empty'))); out.push(b(t('Undo'), t('Put back the first value'), () => this.revert(f.id))); } }
    return out;
  }
  private measure() { const cs = getComputedStyle(this), l = Math.round(parseFloat(cs.fontSize) * 1.65) || 22, c = parseFloat(cs.getPropertyValue('--hk-control-height')) || 36; if (l !== this.sizes.l || c !== this.sizes.c) { this.sizes = { l, c }; this.relist(); } }
  private relist() {
    const { l, c } = this.sizes, w = this.$('.ls'); w.style.setProperty('--l', l + 'px'); w.style.setProperty('--c', c + 'px'); this.lines = []; let top = 0;
    const keep = this.kept, hit = (f: ReviewField) => (!this.q || keep.includes(f.id) || `${f.label ?? ''} ${f.id} ${str(this.val(f))}`.toLowerCase().includes(this.q)) && (this.show === 'check' ? this.waits(f) || keep.includes(f.id) : this.show === 'changed' ? this.edited(f) || keep.includes(f.id) : true);
    for (const [g, fs] of this.groups()) { const sh = fs.filter(hit); if (!sh.length) continue; if (g) { this.lines.push({ head: g, key: 'g:' + g, top, h: l + 14 }); top += l + 14; } for (const f of sh) { const hh = 8 + l + 4 + c + 10 + (this.more(f) ? l + 2 : 0); this.lines.push({ f, key: 'f:' + f.id, top, h: hh }); top += hh; } }
    this.body.style.height = top + 'px'; this.paint(); this.head();
  }
  private paint() {
    const ls = this.$('.ls'), y = ls.scrollTop, end = y + ls.clientHeight, L = this.lines, act = this.root.activeElement; let a = 0, z = L.length; while (a < z) { const m = (a + z) >> 1; if (L[m].top + L[m].h < y - 200) a = m + 1; else z = m; }
    const want = new Set<string>(); let before: Element | null = this.body.firstElementChild;
    // Rows stay the same elements while they are in view, so typing is never cut short.
    for (let i = a; i < L.length && L[i].top < end + 200; i++) { const n = L[i]; want.add(n.key); let e = this.els.get(n.key); if (!e) { e = n.f ? this.row(n.f) : h('div', { class: 'g' }, n.head!); this.els.set(n.key, e); } e.style.top = n.top + 'px'; e.style.height = n.h + 'px'; if (e === before) before = e.nextElementSibling; else if (!(act && e.contains(act))) this.body.insertBefore(e, before); else before = e.nextElementSibling; }
    for (const [k, e] of this.els) if (!want.has(k)) { if (act && e.contains(act) && L.some(l => l.key === k)) { const l = L.find(l => l.key === k)!; e.style.top = l.top + 'px'; continue; } e.remove(); this.els.delete(k); }
    let none = this.$('.none'); if (!L.length && !none) ls.append(none = h('div', { class: 'none' })); if (none) { none.hidden = !!L.length; none.textContent = this.q ? t('No field matches') : !this.list.length ? t('No values') : this.show === 'check' ? t('Nothing left to check') : t('Nothing changed'); }
  }
  private drop() { for (const e of this.els.values()) e.remove(); this.els.clear(); }
  private row(f: ReviewField): HTMLElement {
    const id = 'i' + this.list.indexOf(f), off = this.readonly || !!f.readonly, name = f.label || f.id; let c: HTMLInputElement;
    if (f.options) { const v = str(this.val(f)), o = f.options.includes(v) ? f.options : [v, ...f.options]; c = h('select', { id, class: 'c', disabled: off }, ...o.map(x => h('option', { value: x }, x || t('Choose…')))) as any; } else { c = h(str(f.value).includes('\n') ? 'textarea' : 'input', { id, class: 'c', readonly: off, autocomplete: 'off', spellcheck: 'false' }) as any; }
    const e = h('div', { class: 'r', 'data-id': f.id }, h('div', { class: 'h' }, h('label', { for: id, title: name }, name, f.required && h('span', { class: 'req', 'aria-hidden': 'true' }, ' *')), h('span', { class: 'pn' }), h('em')), h('div', { class: 'v' }, c, !off && h('button', { class: 'ok', type: 'button', title: t('Mark as checked') }, icon('check'))), h('div', { class: 'd', id: id + 'd' }));
    c.addEventListener('focus', () => { if (this.cur !== f.id) this.pick(f.id, false); }); e.addEventListener('click', ev => { if (this.cur !== f.id && !(ev.target as Element).closest('button')) this.pick(f.id, false); });
    for (const k of ['input', 'change']) c.addEventListener(k, ev => { stop(ev); if (k === 'input' || f.options) { this.put(f, c.value); if (f.options) this.done.add(f.id); this.touched(f); } });
    c.addEventListener('blur', () => { if (this.edited(f) && !this.lacks(f) && !this.done.has(f.id)) { this.done.add(f.id); this.emit('accept', { id: f.id, checked: true }); this.touched(f); } });
    c.addEventListener('keydown', ev => {
      if (ev.isComposing) return; const sel = !!f.options;
      if (ev.key === 'Enter' && !(ev.shiftKey && c.localName === 'textarea')) { ev.preventDefault(); if (off) { this.next(); return; } if (this.accept(f.id) && !this.next()) this.$('.go').focus(); }
      else if (ev.key === 'Escape' && this.edited(f) && !this.drawing) { ev.preventDefault(); ev.stopPropagation(); this.revert(f.id); } else if (!sel && c.localName !== 'textarea' && !ev.altKey && !ev.ctrlKey && (ev.key === 'ArrowDown' || ev.key === 'ArrowUp')) { ev.preventDefault(); const fs = this.lines.filter(l => l.f), i = fs.findIndex(l => l.f === f) + (ev.key === 'ArrowDown' ? 1 : -1); if (fs[i]) this.pick(fs[i].f!.id, true); }
    });
    e.querySelector('.ok')?.addEventListener('click', () => { const was = this.settled(f); if (this.asks(f) || this.edited(f)) this.accept(f.id, !was); else this.accept(f.id, !this.done.has(f.id)); });
    this.els.set('f:' + f.id, e); this.dress(f.id); return e;
  }
  private settled(f: ReviewField) { return this.done.has(f.id) && !this.lacks(f); }
  private dress(id: string) {
    const f = this.by.get(id), e = this.els.get('f:' + id); if (!f || !e) return; const c = e.querySelector<HTMLInputElement>('.c')!, v = str(this.val(f)), a = this.own.get(id), page = a?.page ?? f.page, ok = e.querySelector('.ok'), on = this.settled(f), name = f.label || f.id, d = e.querySelector('.d')!;
    if (c.value !== v) c.value = v; e.className = `r${this.cur === id ? ' on' : ''}${this.lacks(f) ? ' miss' : this.waits(f) ? ' todo' : this.edited(f) ? ' edit' : ''}`; e.querySelector('.pn')!.textContent = page && this.sheets.length > 1 ? t('p. {0}', page) : '';
    const em = e.querySelector('em')!; em.textContent = f.confidence === undefined ? '' : `${Math.round(f.confidence * 100)}%`; em.title = f.confidence === undefined ? '' : t('Confidence'); if (ok) { ok.setAttribute('aria-pressed', String(on)); ok.setAttribute('aria-label', t('{0}: checked', name)); }
    const mark = `${v}|${this.edited(f)}|${this.lacks(f)}`; if ((d as HTMLElement).dataset.k !== mark) { const act = this.root.activeElement, had = act && d.contains(act); (d as HTMLElement).dataset.k = mark; d.replaceChildren(...this.third(f)); if (had) c.focus({ preventScroll: true }); } c.setAttribute('aria-describedby', d.id); if (this.lacks(f)) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid'); if (f.required) c.setAttribute('aria-required', 'true');
  }
  private touched(f: ReviewField) { if (!this.kept.includes(f.id)) this.kept.push(f.id); this.dress(f.id); this.relist(); this.head(); this.marks(); }
  private head() {
    const need = this.list.filter(f => this.asks(f) || (f.required && (this.lacks(f) || !str(f.value).trim()))), left = this.left(), n = need.length, ok = n - need.filter(f => this.waits(f)).length, ch = this.changes.length, S = { all: t('All'), check: t('To check ({0})', left), changed: t('Changed ({0})', ch) } as any;
    this.$('#pt').textContent = !n ? t('Nothing needs a check') : left ? t('{0} of {1} checked', ok, n) : t('All checked'); this.$('#pc').textContent = this.list.length === 1 ? t('1 value') : t('{0} values', this.list.length.toLocaleString()); this.$('.track i').style.width = `${n ? (ok / n) * 100 : 100}%`;
    this.root.querySelectorAll<HTMLElement>('[data-s]').forEach(b => { put(b, S[b.dataset.s!]); b.setAttribute('aria-pressed', String(this.show === b.dataset.s)); }); const go = this.$<HTMLButtonElement>('.go'); put(go, left ? t('Next to check ({0})', left) : this.finished ? t('Finished') : t('Finish review')); go.disabled = this.finished || !this.list.length; this.$('.ft').hidden = this.readonly && !left;
  }
  private tell(s: string) { const e = this.$('#live'); e.textContent = ''; e.textContent = s; }

  // ---- pages ----
  /** Pages in the document. */
  get pageCount(): number { return this.sheets.length; }
  private async open() {
    const job = ++this.job, pages = this.p.pages, src = this.src; this.note = ''; this.setSheets([]); const pdf = async (doc: any, mine: boolean) => { if (job !== this.job) { if (mine) doc.loadingTask?.destroy?.(); return; } if (mine) this.mine = doc; const first = (await doc.getPage(1)).getViewport({ scale: 1 }); if (job !== this.job) return; this.setSheets(Array.from({ length: doc.numPages }, (_, i) => this.sheet({ width: first.width, height: first.height, draw: async (c, scale) => { const pg = await doc.getPage(i + 1), v1 = pg.getViewport({ scale: 1 }), s = this.sheets[i]; if (s && (Math.abs(v1.width - s.w) > 0.5 || Math.abs(v1.height - s.h) > 0.5)) { scale *= s.w / v1.width; s.w = v1.width; s.h = v1.height; this.place(); } const v = pg.getViewport({ scale }); c.width = Math.ceil(v.width); c.height = Math.ceil(v.height); await pg.render({ canvas: c, canvasContext: c.getContext('2d')!, viewport: v }).promise; } }))); };
    this.mine?.loadingTask?.destroy?.(); this.mine = undefined;
    if (pages && typeof pages.getPage === 'function') { try { await pdf(pages, false); } catch (e: any) { this.sorry(job, e); } return; }
    if (Array.isArray(pages) && pages.length) { this.setSheets(pages.map((p: ReviewPage) => this.sheet(typeof p === 'string' ? { src: p } : p))); return; }
    if (!src) { this.setSheets([]); return; }
    const image = /^data:image|\.(png|jpe?g|webp|gif|avif|svg|bmp)([?#]|$)/i.test(src), isPdf = /^data:application\/pdf|\.pdf([?#]|$)/i.test(src);
    if (isPdf && !this.pdfjs) { this.note = t('To show PDF files, set the pdfjs property to your copy of pdf.js.'); this.stage(); return; } if (image || !this.pdfjs) { this.setSheets([this.sheet({ src })]); return; }
    this.note = t('Loading…'); this.stage(); try { await pdf(await this.pdfjs.getDocument({ url: src, isEvalSupported: false }).promise, true); } catch (e: any) { if (isPdf) this.sorry(job, e); else if (job === this.job) this.setSheets([this.sheet({ src })]); }
  }
  private sorry(job: number, e: any) { if (job !== this.job) return; this.note = t('Could not open the document: {0}', String(e?.message ?? e)); this.stage(); }
  private sheet(p: Exclude<ReviewPage, string>): Sheet { const i = h('div', { class: 'in' }); return { src: p.src, w: p.width || 850, h: p.height || 1100, draw: p.draw, in: i, el: h('div', { class: 'p' }, i), seen: false, wide: 0, job: 0, top: 0 }; }
  private setSheets(s: Sheet[]) { this.placed = false; for (const o of this.sheets) this.near?.unobserve(o.el); this.sheets = s; if (s.length) this.note = ''; this.$('.all').replaceChildren(...s.map(x => x.el)); s.forEach(x => this.near?.observe(x.el)); this.pageAt = 1; this.stage(); this.place(); for (const f of this.list) this.dress(f.id); if (this.cur) { this.aim = this.cur; this.reach(); } }
  private stage() { const any = this.sheets.length > 0, solo = !any && !this.note; this.$('.w').classList.toggle('solo', solo); this.$('.doc').hidden = solo; this.$('.pg').hidden = this.$('.bar').hidden = !any; const m = this.$('#dm'); m.hidden = any || !this.note; m.textContent = this.note; this.tools(); }
  private side() { return this.turn % 180 !== 0; }
  /** Sizes every page to the width of the view times the zoom. */
  private place() {
    const pg = this.$('.pg'), room = pg.clientWidth - GAP * 2; this.wide = pg.clientWidth; if (room <= 0 || !this.sheets.length) return; const top = !this.placed || pg.scrollHeight <= pg.clientHeight + 1, mid = (pg.scrollTop + pg.clientHeight / 2) / Math.max(1, pg.scrollHeight), midX = (pg.scrollLeft + pg.clientWidth / 2) / Math.max(1, pg.scrollWidth), W = room * this.zoom, side = this.side(); let y = GAP;
    for (const s of this.sheets) { const k = W / (side ? s.h : s.w), H = (side ? s.w : s.h) * k; s.top = y; s.el.style.cssText = `left:${GAP + Math.max(0, (room - W) / 2)}px;top:${y}px;width:${W}px;height:${H}px`; s.in.style.cssText = `width:${s.w * k}px;height:${s.h * k}px;transform:translate(-50%,-50%) rotate(${this.turn}deg)`; y += H + GAP; }
    const all = this.$('.all'); all.style.height = y + 'px'; all.style.width = W + GAP * 2 + 'px'; if (this.aim) this.reach(); else { pg.scrollTop = top ? 0 : mid * pg.scrollHeight - pg.clientHeight / 2; pg.scrollLeft = midX * pg.scrollWidth - pg.clientWidth / 2; }
    this.placed = true; clearTimeout(this.late); this.late = window.setTimeout(() => { for (const s of this.sheets) if (s.seen && s.draw) this.fill(s); }, 160); this.where();
  }
  private fill(s: Sheet) {
    this.boxes(s); if (s.src && !s.draw) { if (s.in.querySelector('img,.bad')) return; const m = h('img', { alt: '', draggable: 'false', decoding: 'async' }) as HTMLImageElement; m.onload = () => { if (m.naturalWidth && (m.naturalWidth !== s.w || m.naturalHeight !== s.h)) { const r = s.h / s.w, n = m.naturalHeight / m.naturalWidth; if (!s.wide) { s.wide = 1; if (!this.given(s)) { s.w = m.naturalWidth; s.h = m.naturalHeight; if (Math.abs(r - n) > 0.001) this.place(); this.boxes(s); } } } }; m.onerror = () => m.replaceWith(h('div', { class: 'bad', role: 'status' }, t('This page could not be shown'))); m.src = s.src; s.in.prepend(m); return; }
    if (!s.draw) return; const css = parseFloat(s.in.style.width); if (!css) return; const scale = Math.min((css / s.w) * Math.min(devicePixelRatio || 1, 3), Math.sqrt(16e6 / (s.w * s.h))), px = Math.round(s.w * scale); if (s.wide === px) return; s.wide = px; const job = ++s.job, c = document.createElement('canvas'); c.width = px; c.height = Math.round(s.h * scale);
    Promise.resolve().then(() => s.draw!(c, scale)).then(() => { if (job !== s.job || !s.seen) return; s.in.querySelector('canvas,.bad')?.remove(); s.in.prepend(c); this.boxes(s); }, () => { if (job === s.job) { s.in.querySelector('canvas,.bad')?.remove(); s.in.prepend(h('div', { class: 'bad', role: 'status' }, t('This page could not be shown'))); } });
  }
  private given(s: Sheet) { const p = this.p.pages?.[this.sheets.indexOf(s)]; return !!(p && typeof p === 'object' && p.width && p.height); }
  private clear(s: Sheet) { s.job++; if (s.draw) s.wide = 0; s.in.replaceChildren(); }
  private spot(f: ReviewField): { page: number; at: Part } | null { const a = this.own.get(f.id); if (a) return { page: a.page, at: { x: a.box.x, y: a.box.y, w: a.box.width, h: a.box.height } }; if (!f.box) return null; const page = f.page ?? 1, s = this.sheets[page - 1], at = s && boxPart(f.box, s.w, s.h); return at ? { page, at } : null; }
  private marks() { for (const s of this.sheets) if (s.seen) this.boxes(s); }
  private boxes(s: Sheet) {
    const n = this.sheets.indexOf(s) + 1, old = new Map([...s.in.querySelectorAll<HTMLElement>('.b')].map(b => [b.dataset.id!, b]));
    for (const f of this.list) { if ((this.own.get(f.id)?.page ?? f.page ?? 1) !== n) continue; const p = this.spot(f); if (!p) continue; let b = old.get(f.id); if (b) old.delete(f.id); else s.in.append(b = h('button', { type: 'button', tabindex: -1, 'data-id': f.id, title: f.label || f.id, 'aria-label': f.label || f.id })); b.className = `b${this.waits(f) ? ' todo' : this.edited(f) ? ' edit' : ''}${f.id === this.cur ? ' on' : ''}`; b.style.cssText = `left:${p.at.x * 100}%;top:${p.at.y * 100}%;width:${p.at.w * 100}%;height:${p.at.h * 100}%`; }
    for (const b of old.values()) b.remove();
  }
  /** A point on the upright page, as it lies on the turned one. */
  private turned(x: number, y: number): [number, number] { const r = this.turn; return r === 90 ? [1 - y, x] : r === 180 ? [1 - x, 1 - y] : r === 270 ? [y, 1 - x] : [x, y]; }
  /** Brings the chosen field's box into view. */
  private reach(smooth = false) {
    const f = this.by.get(this.aim), p = f && this.spot(f), pg = this.$('.pg'); if (!p) { const s = f?.page && this.sheets[f.page - 1]; if (s && this.pageAt !== f!.page) pg.scrollTop = s.top - GAP; return; } const s = this.sheets[p.page - 1], w = s.el.offsetWidth, hh = s.el.offsetHeight, [x1, y1] = this.turned(p.at.x, p.at.y), [x2, y2] = this.turned(p.at.x + p.at.w, p.at.y + p.at.h);
    const t0 = s.top + Math.min(y1, y2) * hh, t1 = s.top + Math.max(y1, y2) * hh, l0 = s.el.offsetLeft + Math.min(x1, x2) * w, l1 = s.el.offsetLeft + Math.max(x1, x2) * w, pad = 24, out = t0 < pg.scrollTop + pad || t1 > pg.scrollTop + pg.clientHeight - pad, side = l0 < pg.scrollLeft + pad || l1 > pg.scrollLeft + pg.clientWidth - pad;
    if (out || side) pg.scrollTo({ top: out ? (t0 + t1 - pg.clientHeight) / 2 : pg.scrollTop, left: side ? (l0 + l1 - pg.clientWidth) / 2 : pg.scrollLeft, behavior: smooth && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'instant' });
  }
  private where() { const pg = this.$('.pg'), mid = pg.scrollTop + pg.clientHeight / 2; let n = 1; for (let i = 0; i < this.sheets.length && this.sheets[i].top <= mid; i++) n = i + 1; if (n !== this.pageAt) { this.pageAt = n; this.tools(); } }
  private tools() {
    const n = this.sheets.length, set = (id: string, off: boolean) => { this.$<HTMLButtonElement>(id).disabled = off; }; this.$('#pn').textContent = `${this.pageAt} / ${n}`; this.$('#pn').setAttribute('aria-label', t('Page {0} of {1}', this.pageAt, n)); this.$('#pn').setAttribute('role', 'img'); for (const k of ['#pp', '#pn', '#np']) this.$(k).hidden = n < 2; set('#pp', this.pageAt <= 1); set('#np', this.pageAt >= n);
    const fit = Math.abs(this.zoom - 1) < 0.01, z = this.$('#zf'); z.textContent = `${Math.round(this.zoom * 100)}%`; z.title = fit ? t('Show the whole page') : t('Fit width'); z.setAttribute('aria-label', `${z.textContent}, ${z.title}`); set('#zo', this.zoom <= 0.26); set('#zi', this.zoom >= 7.9); this.$('.pg').setAttribute('aria-label', this.label);
    const d = this.$<HTMLButtonElement>('#dr'), f = this.by.get(this.cur); d.hidden = this.readonly || this.nodraw; d.disabled = f ? !!f.readonly : !this.list.some(x => !x.readonly); d.setAttribute('aria-pressed', String(this.drawing)); this.$('.pg').classList.toggle('drawing', this.drawing); const m = this.$('.hint'); m.hidden = !this.drawing; m.textContent = this.drawing && f ? t('Drag over "{0}" on the page. Esc stops.', f.label || f.id) : '';
  }
  private whole() { const pg = this.$('.pg'), s = this.sheets[this.pageAt - 1]; if (!s) return 1; const k = (this.side() ? s.w / s.h : s.h / s.w) * (pg.clientWidth - GAP * 2); return Math.min(1, (pg.clientHeight - GAP * 2) / k); }
  /** Zoom the pages. 1 fits the width. */
  zoomTo(z: number) { this.aim = ''; this.zoom = Math.max(0.25, Math.min(8, z)); this.place(); this.tools(); }
  /** Turn every page a quarter to the right. */
  rotate() { this.turn = (this.turn + 90) % 360; this.aim = this.cur; this.place(); }
  /** Scroll to a page, from 1. */
  toPage(n: number) { const s = this.sheets[Math.max(1, Math.min(this.sheets.length, n)) - 1]; if (s) { this.aim = ''; this.$('.pg').scrollTop = s.top - GAP; } }

  // ---- marking an area ----
  private draw(on: boolean) { this.drawing = on && !!this.cur; this.tools(); if (this.drawing) this.tell(this.$('.hint').textContent!); }
  private mark(e: PointerEvent) {
    const el = (e.target as Element).closest<HTMLElement>('.p'), n = this.sheets.findIndex(s => s.el === el), f = this.by.get(this.cur); if (!this.drawing || !el || n < 0 || !f || e.button) return; e.preventDefault(); const s = this.sheets[n], rub = h('div', { class: 'rub' }); el.append(rub); try { el.setPointerCapture(e.pointerId); } catch { /* a made-up pointer */ }
    const at = (ev: PointerEvent): [number, number] => { const r = el.getBoundingClientRect(); return [Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height))]; }, [x0, y0] = at(e); let p = [x0, y0];
    const move = (ev: PointerEvent) => { p = at(ev); rub.style.cssText = `left:${Math.min(x0, p[0]) * 100}%;top:${Math.min(y0, p[1]) * 100}%;width:${Math.abs(p[0] - x0) * 100}%;height:${Math.abs(p[1] - y0) * 100}%`; };
    const end = (ev: Event) => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end); rub.remove(); if (ev.type === 'pointercancel' || Math.abs(p[0] - x0) * el.offsetWidth < 4 || Math.abs(p[1] - y0) * el.offsetHeight < 4) return; const back = (x: number, y: number) => { const r = this.turn; return r === 90 ? [y, 1 - x] : r === 180 ? [1 - x, 1 - y] : r === 270 ? [1 - y, x] : [x, y]; }, a = back(x0, y0), b = back(p[0], p[1]), r4 = (v: number) => Math.round(v * 1e5) / 1e5; void this.took(f, { id: f.id, page: n + 1, box: { x: r4(Math.min(a[0], b[0])), y: r4(Math.min(a[1], b[1])), width: r4(Math.abs(a[0] - b[0])), height: r4(Math.abs(a[1] - b[1])) } }); void s; };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  private async took(f: ReviewField, area: ReviewArea) {
    this.own.set(f.id, area); this.finished = false; this.draw(false); this.touched(f); this.emit('area', area); const sig = this.sig, focus = () => this.els.get('f:' + f.id)?.querySelector<HTMLElement>('.c')?.focus({ preventScroll: true }); focus(); if (!this.read) return; const before = str(this.val(f)); this.tell(t('Reading…'));
    try { const s = await this.read(area); if (sig !== this.sig || str(this.val(f)) !== before) return; if (str(s).trim()) { this.put(f, str(s).trim()); this.touched(f); this.tell(t('Read: {0}', str(s).trim())); } else this.tell(t('No text found there')); } catch { this.tell(t('The area could not be read')); }
  }

  protected update() {
    this.$('.w').style.setProperty('--ht', this.height || '640px'); const fields = (Array.isArray(this.fields) ? this.fields : []) as ReviewField[], pages = this.p.pages, now = [Array.isArray(pages) ? JSON.stringify(pages) : pages, this.src, this.pdfjs], files = typeof now[0] === 'string' ? now[0] + pages.length : '';
    const sig = JSON.stringify([fields, this.src, files]); if (sig !== this.sig) { this.sig = sig; this.list = fields.filter(f => f && f.id !== undefined).map(f => ({ ...f, id: String(f.id) })); this.by = new Map(this.list.map(f => [f.id, f])); this.list = [...this.by.values()]; this.cur = ''; this.q = this.$<HTMLInputElement>('.find input').value = ''; this.drawing = false; this.reset(); this.$('.ls').scrollTop = 0; }
    if (now.some((v, i) => !Object.is(v, this.from[i]))) { this.from = now; void this.open(); }
    if (this.show !== this.wasShow) { this.wasShow = this.show; this.kept = []; } if (this.readonly !== this.wasRead) { this.wasRead = this.readonly; this.drop(); } this.measure(); this.relist(); for (const f of this.list) this.dress(f.id); this.marks(); this.tools(); if (this.early) { const id = this.early; this.early = ''; this.pick(id, false); }
  }
  private early = ''; private placed = false; private wasShow = 'all'; private wasRead = false;
}
define('hk-doc-review', HkDocReview);
