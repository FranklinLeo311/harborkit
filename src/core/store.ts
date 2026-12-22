import { AGGREGATES, COUNTING } from './aggregate';
import { extendSeries, fromTsv, toTsv } from './clipboard';
import { compileFilter, compileQuick, ruleKeys } from './filter';
import { RowMetrics } from './metrics';
import { sortRows } from './sort';
import type {
  AppliedChange, CellChange, Column, ColumnGroup, DisplayRow, FilterGroup, FilterRule, GridOptions, GridState, GroupNode, Range, RowId, UiState,
} from './types';
import { checkValue, compareValues, formatValue, isBlank, parseText, readValue, toIsoDay } from './values';

export const ROW_HEIGHTS = { compact: 32, standard: 44, comfortable: 56 };
const DETAIL = 0x40000000;
const NARROW = 560;
const HISTORY_LIMIT = 200;
const FIND_LIMIT = 5000;

export interface LaidColumn<R = any> { col: Column<R>; width: number; index: number; pin: 'left' | 'right' | null; /** Offset inside its own section. */ x: number; sticky: number }
export interface Layout<R = any> {
  all: LaidColumn<R>[]; left: LaidColumn<R>[]; center: LaidColumn<R>[]; right: LaidColumn<R>[];
  leftWidth: number; centerWidth: number; rightWidth: number; total: number; byKey: Map<string, LaidColumn<R>>;
}
export interface UtilityColumns { select?: boolean; rowNumbers?: boolean; drag?: boolean; detail?: boolean; actions?: { width: number; title: string; pin: 'left' | 'right' | null } }
interface Display { codes: Int32Array; depths: Uint8Array | null; nodes: GroupNode[]; byRow: Map<number, GroupNode> | null; root: GroupNode | null; total: number; pageStart: number; matched: number }

export const defaultState = (): GridState => ({
  sort: [], filter: { join: 'and', rules: [] }, quickFilter: '', columnOrder: [], hidden: [], widths: {},
  pinned: { left: [], right: [] }, groupBy: [], summaries: {}, pivot: { on: false, rows: [], columns: [], values: [] },
  expandAll: false, toggled: {}, details: [], pinnedRows: { top: [], bottom: [] }, selection: { mode: 'include', ids: [] },
  page: 0, pageSize: 0, density: 'standard',
});
const PIPELINE_KEYS: (keyof GridState)[] = ['sort', 'filter', 'quickFilter', 'groupBy', 'pivot', 'expandAll', 'toggled', 'details', 'page', 'pageSize', 'pinnedRows'];

export class GridStore<R = any> {
  opts: GridOptions<R>;
  rows: R[];
  state: GridState;
  ui: UiState = { active: null, ranges: [], edit: null, find: null, notice: null };
  utility: UtilityColumns = {};
  listColumn: Column<R> | null = null;
  version = 0;
  /** Set by the view so keyboard and find can scroll. */
  reveal: (row: number, col: number) => void = () => {};
  loadingChildren = new Set<RowId>();

  private listeners = new Set<() => void>();
  private cache = new Map<string, { deps: any[]; value: any }>();
  private rowsRev = 0;
  private pipeRev = 0;
  private colRev = 0;
  private undoStack: AppliedChange[][] = [];
  private redoStack: AppliedChange[][] = [];
  private measured = new Map<RowId, number>();
  private measureRev = 0;
  private blocks = new Map<number, 'loading' | 'done' | 'error'>();
  private abort = new AbortController();
  remoteError: string | null = null;
  remoteBusy = 0;

  constructor(opts: GridOptions<R>) {
    this.opts = opts;
    this.rows = opts.rows ?? [];
    this.state = { ...defaultState(), ...opts.initialState };
  }

  // ---- plumbing -----------------------------------------------------------
  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; };
  getVersion = () => this.version;
  emit() { this.version++; for (const f of [...this.listeners]) f(); }
  private memo<T>(name: string, deps: any[], make: () => T): T {
    const hit = this.cache.get(name);
    if (hit && hit.deps.length === deps.length && hit.deps.every((d, i) => Object.is(d, deps[i]))) return hit.value;
    const value = make();
    this.cache.set(name, { deps, value });
    return value;
  }

  set(patch: Partial<GridState>) {
    const before = this.state;
    const next = { ...before, ...patch };
    const changed = (Object.keys(patch) as (keyof GridState)[]).filter(k => before[k] !== next[k]);
    if (!changed.length) return;
    if (changed.some(k => k === 'filter' || k === 'quickFilter' || k === 'groupBy' || k === 'pivot' || k === 'pageSize') && !('page' in patch)) next.page = 0;
    this.state = next;
    if (changed.some(k => PIPELINE_KEYS.includes(k) || k === 'columnOrder' || k === 'hidden' || k === 'pinned')) {
      // Positions moved, so a positional range or find hit would point at other cells.
      this.ui = { ...this.ui, ranges: [], find: this.ui.find ? { query: this.ui.find.query, matches: [], at: -1 } : null };
      const a = this.ui.active, n = this.display().codes.length, cols = this.layout().all.length;
      if (a) this.ui.active = { row: Math.min(a.row, n - 1), col: Math.min(a.col, cols - 1) };
      if (this.ui.find) this.ui.find = this.search(this.ui.find.query);
    }
    if (this.opts.source && changed.some(k => k === 'sort' || k === 'filter' || k === 'quickFilter')) this.resetRemote();
    this.opts.onStateChange?.(this.state);
    if (changed.includes('selection')) this.opts.onSelectionChange?.(this.state.selection);
    this.emit();
  }
  setUi(patch: Partial<UiState>) { this.ui = { ...this.ui, ...patch }; this.emit(); }

  /** Take new options from the host. Only real changes do work. */
  configure(opts: GridOptions<R>, utility: UtilityColumns, listColumn: Column<R> | null) {
    const prev = this.opts;
    this.opts = opts;
    let dirty = false;
    if (opts.columns !== prev.columns || opts.columnGroups !== prev.columnGroups || opts.aggregates !== prev.aggregates || opts.tree !== prev.tree) { this.colRev++; dirty = true; }
    if (opts.rowHeight !== prev.rowHeight || opts.detailHeight !== prev.detailHeight) { this.measureRev++; dirty = true; }
    if (JSON.stringify(utility) !== JSON.stringify(this.utility)) { this.utility = utility; this.colRev++; dirty = true; }
    if (!!listColumn !== !!this.listColumn) { this.colRev++; dirty = true; }
    this.listColumn = listColumn;
    if (opts.source !== prev.source) { this.resetRemote(); dirty = true; }
    else if (!opts.source && opts.rows !== prev.rows && opts.rows && opts.rows !== this.rows) {
      this.rows = opts.rows; this.undoStack = []; this.redoStack = []; this.touchRows(null); dirty = true;
    }
    if (dirty) this.emit();
  }

  exportState(): GridState { return structuredClone(this.state); }
  importState(s: Partial<GridState>) { this.set({ ...defaultState(), ...s }); }

  // ---- columns ------------------------------------------------------------
  get columnMap(): Map<string, Column<R>> { return this.memo('colMap', [this.colRev], () => new Map(this.opts.columns.map(c => [c.key, c]))); }
  column(key: string): Column<R> | undefined { return this.columnMap.get(key) ?? this.layout().byKey.get(key)?.col; }

  /** User columns in display order, hidden ones included. */
  orderedColumns(): Column<R>[] {
    return this.memo('ordered', [this.colRev, this.state.columnOrder], () => {
      const seen = new Set<string>(), out: Column<R>[] = [];
      for (const k of this.state.columnOrder) { const c = this.columnMap.get(k); if (c && !seen.has(k)) { seen.add(k); out.push(c); } }
      // Columns the saved order does not know about go after their declared neighbour.
      this.opts.columns.forEach((c, i) => {
        if (seen.has(c.key)) return;
        const prev = i ? out.findIndex(o => o.key === this.opts.columns[i - 1].key) : -1;
        out.splice(prev + 1 || (i ? out.length : 0), 0, c);
        seen.add(c.key);
      });
      return out;
    });
  }

  private lastWidth = 0;
  layout(viewport = this.lastWidth): Layout<R> {
    this.lastWidth = viewport;
    const s = this.state, pivotCols = s.pivot.on ? this.pivotInfo().columns : null;
    return this.memo('layout', [this.colRev, s.columnOrder, s.hidden, s.widths, s.pinned, s.groupBy, s.pivot, pivotCols, viewport, this.listColumn, String(this.rows.length).length], () => {
      const util = (key: string, width: number): Column<R> => ({ key, title: '', width, minWidth: width, generated: 'utility', sortable: false, filterable: false, resizable: false, movable: false, hideable: false, pinnable: false, exportable: false });
      // On a phone-sized grid, pinned columns would leave no room for the rest.
      const lead: Column<R>[] = [], u = this.utility, narrow = viewport > 0 && viewport < NARROW;
      if (u.drag && !narrow) lead.push(util('__drag', 28));
      if (u.rowNumbers && !narrow) lead.push(util('__num', String(this.rows.length).length * 8 + 16));
      if (u.select) lead.push(util('__select', 40));
      if (u.detail) lead.push(util('__detail', 36));
      if (this.opts.tree || s.groupBy.length || s.pivot.on) {
        const t = this.opts.tree;
        lead.push({ key: '__group', title: t && !s.pivot.on ? t.title ?? 'Name' : (s.pivot.on ? s.pivot.rows : s.groupBy).map(k => this.titleOf(k)).join(' / ') || 'Total', width: t?.width ?? 240, generated: 'group', sortable: false, filterable: false, movable: false, hideable: false });
      }
      const hidden = new Set(s.hidden);
      let body: Column<R>[], l: Column<R>[] = [], r: Column<R>[] = [];
      if (this.listColumn) body = [this.listColumn];
      else if (pivotCols) body = pivotCols;
      else {
        body = this.orderedColumns().filter(c => !hidden.has(c.key));
        const pick = (keys: string[]) => keys.map(k => body.find(c => c.key === k)).filter((c): c is Column<R> => !!c);
        l = pick(s.pinned.left); r = pick(s.pinned.right);
        const fixed = new Set([...s.pinned.left, ...s.pinned.right]);
        body = body.filter(c => !fixed.has(c.key));
        if (narrow) { body = [...l, ...body, ...r]; l = []; r = []; }
      }
      const a = u.actions, acts: Column<R> | null = a && !this.listColumn && !pivotCols ? { ...util('__actions', a.width), title: a.title } : null;
      if (acts) { if (a!.pin === 'left') lead.push(acts); else if (a!.pin === 'right') r = [...r, acts]; else body = [...body, acts]; }
      const sections = [[...lead, ...l], body, r];
      const clamp = (c: Column<R>, w: number) => Math.max(c.minWidth ?? 56, Math.min(c.maxWidth ?? Infinity, w));
      const flat = sections.flat(), width = new Map<string, number>();
      let used = 0;
      const flexing = flat.filter(c => c.flex && s.widths[c.key] === undefined);
      for (const c of flat) if (!flexing.includes(c)) { const w = clamp(c, s.widths[c.key] ?? c.width ?? 140); width.set(c.key, w); used += w; }
      // Columns that hit a limit leave the pool and the rest share what remains.
      let pool = flexing;
      while (pool.length) {
        const share = Math.max(0, viewport - used) / pool.reduce((a, c) => a + c.flex!, 0);
        const stuck = pool.filter(c => clamp(c, share * c.flex!) !== share * c.flex!);
        for (const c of stuck.length ? stuck : pool) { const w = clamp(c, share * c.flex!); width.set(c.key, w); used += w; }
        pool = stuck.length ? pool.filter(c => !stuck.includes(c)) : [];
      }
      let index = 0;
      const lay = (cols: Column<R>[], pin: 'left' | 'right' | null) => { let x = 0; return cols.map(col => { const w = width.get(col.key)!, o: LaidColumn<R> = { col, width: w, index: index++, pin, x, sticky: x }; x += w; return o; }); };
      const [left, center, right] = [lay(sections[0], 'left'), lay(sections[1], null), lay(sections[2], 'right')];
      const sum = (c: LaidColumn[]) => c.reduce((a, x) => a + x.width, 0);
      const rightWidth = sum(right);
      for (const c of right) c.sticky = rightWidth - c.x - c.width;
      const all = [...left, ...center, ...right];
      return { all, left, center, right, leftWidth: sum(left), centerWidth: sum(center), rightWidth, total: sum(all), byKey: new Map(all.map(c => [c.col.key, c])) };
    });
  }
  titleOf(key: string) { return this.columnMap.get(key)?.title ?? key; }

  /** Header group titles above each column, outermost first. */
  headerPaths(): { paths: Map<string, string[]>; depth: number } {
    const pv = this.state.pivot.on ? this.pivotInfo() : null;
    return this.memo('headers', [this.colRev, pv], () => {
      const paths = new Map<string, string[]>();
      if (pv) for (const [k, p] of pv.paths) paths.set(k, p);
      else {
        const walk = (g: ColumnGroup, path: string[]) => g.children.forEach(c => (typeof c === 'string' ? paths.set(c, [...path, g.title]) : walk(c, [...path, g.title])));
        this.opts.columnGroups?.forEach(g => walk(g, []));
      }
      return { paths, depth: Math.max(0, ...[...paths.values()].map(p => p.length)) };
    });
  }
  moveColumn(key: string, target: string, after: boolean) {
    if (key === target) return;
    const { pinned } = this.state;
    const side = pinned.left.includes(target) ? 'left' : pinned.right.includes(target) ? 'right' : null;
    const insert = (list: string[]) => { const l = list.filter(k => k !== key), i = l.indexOf(target); l.splice(i + (after ? 1 : 0), 0, key); return l; };
    const next = { left: pinned.left.filter(k => k !== key), right: pinned.right.filter(k => k !== key) };
    if (side) next[side] = insert(next[side]);
    this.set({ columnOrder: insert(this.orderedColumns().map(c => c.key)), pinned: next });
  }
  pinColumn(key: string, side: 'left' | 'right' | null) {
    const p = this.state.pinned, next = { left: p.left.filter(k => k !== key), right: p.right.filter(k => k !== key) };
    if (side === 'left') next.left.push(key);
    if (side === 'right') next.right.unshift(key);
    this.set({ pinned: next });
  }
  resizeColumn(key: string, width: number) { this.set({ widths: { ...this.state.widths, [key]: Math.round(width) } }); }
  hideColumn(key: string, hide = true) { const h = this.state.hidden.filter(k => k !== key); this.set({ hidden: hide ? [...h, key] : h }); }
  toggleSort(key: string, add = false) {
    const cur = this.state.sort.find(s => s.key === key), rest = add ? this.state.sort : [];
    if (!cur) this.set({ sort: [...rest.filter(s => s.key !== key), { key }] });
    else if (!cur.desc) this.set({ sort: add ? rest.map(s => (s.key === key ? { key, desc: true } : s)) : [{ key, desc: true }] });
    else this.set({ sort: rest.filter(s => s.key !== key) });
  }
  /** Replace the rule that the header filter or facet list owns for a column. */
  /** A rule, or a group of rules such as two conditions joined by and/or, owned by one column's filter. */
  setColumnFilter(key: string, rule: { op: any; value?: any } | FilterGroup | null) {
    const id = `col:${key}`, rules = this.state.filter.rules.filter(r => r.id !== id);
    const own = rule && 'rules' in rule ? { ...rule, id, rules: rule.rules.map(r => ('rules' in r ? r : { ...r, key })) } : rule ? { id, key, ...rule } : null;
    this.set({ filter: { ...this.state.filter, rules: own ? [...rules, own as FilterRule | FilterGroup] : rules } });
  }
  columnFilter(key: string): any { return this.state.filter.rules.find(r => r.id === `col:${key}`); }

  // ---- row identity -------------------------------------------------------
  idOf(row: R): RowId { return this.opts.getRowId ? this.opts.getRowId(row) : (row as any).id; }
  private get idIndex(): Map<RowId, number> {
    return this.memo('ids', [this.rowsRev], () => { const m = new Map<RowId, number>(); this.rows.forEach((r, i) => { if (r !== undefined) m.set(this.idOf(r), i); }); return m; });
  }
  getRow(id: RowId): R | undefined { const i = this.idIndex.get(id); return i === undefined ? undefined : this.rows[i]; }

  /** `keys === null` means rows were added, removed or replaced. */
  private touchRows(keys: Set<string> | null) {
    const structural = keys === null;
    if (structural) this.rowsRev++;
    if (structural || this.affectsPipeline(keys)) this.pipeRev++;
    this.dataRev++;
  }
  private dataRev = 0;
  private affectsPipeline(keys: Set<string>) {
    const s = this.state;
    if (this.opts.source) return false;
    if (s.quickFilter || this.opts.tree) return true;
    const used = ruleKeys(s.filter);
    for (const k of [...s.sort.map(x => x.key), ...s.groupBy, ...Object.keys(s.summaries)]) used.add(k);
    if (s.pivot.on) for (const k of [...s.pivot.rows, ...s.pivot.columns, ...s.pivot.values.map(v => v.key)]) used.add(k);
    // A computed column may read any field, so treat it as touched.
    for (const k of used) if (keys.has(k) || this.columnMap.get(k)?.value) return true;
    return false;
  }

  // ---- pipeline -----------------------------------------------------------
  private filterMask() {
    const s = this.state;
    return this.memo('mask', [this.pipeRev, this.colRev, s.filter, s.quickFilter], () => {
      const a = compileFilter(s.filter, this.columnMap), b = compileQuick(s.quickFilter, this.opts.columns);
      if (!a && !b) return null;
      const n = this.rows.length, mask = new Uint8Array(n);
      for (let i = 0; i < n; i++) if ((!a || a(this.rows[i])) && (!b || b(this.rows[i]))) mask[i] = 1;
      return mask;
    });
  }
  private sortedOrder() {
    return this.memo('order', [this.pipeRev, this.colRev, this.state.sort], () => sortRows(this.rows, this.state.sort, this.columnMap));
  }
  /** Indexes of rows that pass the filters, in sorted order. */
  matchedRows(): Uint32Array {
    const order = this.sortedOrder(), mask = this.filterMask();
    return this.memo('matched', [order, mask], () => {
      if (!mask) return order;
      let n = 0;
      const out = new Uint32Array(order.length);
      for (let i = 0; i < order.length; i++) if (mask[order[i]]) out[n++] = order[i];
      return out.slice(0, n);
    });
  }

  aggregate(fn: string, key: string, leaves: ArrayLike<number>): any {
    const f = this.opts.aggregates?.[fn] ?? AGGREGATES[fn], c = this.columnMap.get(key);
    if (!f || !c) return null;
    const vals = new Array(leaves.length), rows = new Array(leaves.length);
    for (let i = 0; i < leaves.length; i++) { rows[i] = this.rows[leaves[i]]; vals[i] = readValue(c, rows[i]); }
    return f(vals, rows);
  }
  aggregateText(key: string, value: any, fn?: string): string {
    if (isBlank(value)) return '';
    const c = this.layout().byKey.get(key)?.col ?? this.columnMap.get(key);
    const f = fn ?? this.state.summaries[key];
    if (!c || COUNTING.has(f)) return new Intl.NumberFormat().format(value);
    // Column formatters usually expect a whole row; a summary has none.
    try { return formatValue(c, value, {} as R); } catch { return String(value); }
  }
  private summarise(leaves: ArrayLike<number>) {
    const agg: Record<string, any> = {};
    for (const [k, fn] of Object.entries(this.state.summaries)) agg[k] = this.aggregate(fn, k, leaves);
    return agg;
  }

  private groupTree(keys: string[], rows: ArrayLike<number>, agg: (leaves: number[]) => Record<string, any>): GroupNode {
    const sort = this.state.sort;
    const root: GroupNode = { id: 'root', key: null, label: 'Total', column: '', depth: -1, row: -1, leaves: Array.from(rows), children: null, agg: {} };
    const split = (node: GroupNode, level: number) => {
      node.agg = agg(node.leaves);
      if (level === keys.length) return;
      const c = this.columnMap.get(keys[level]);
      if (!c) return;
      const buckets = new Map<any, number[]>();
      for (const i of node.leaves) {
        const v = readValue(c, this.rows[i]), k = isBlank(v) ? null : v instanceof Date ? v.getTime() : v;
        const b = buckets.get(k);
        if (b) b.push(i); else buckets.set(k, [i]);
      }
      node.children = [...buckets].map(([k, leaves]) => {
        const row = this.rows[leaves[0]], v = readValue(c, row);
        const child: GroupNode = { id: `${node.id}/${level}:${String(k)}`, key: v, label: isBlank(v) ? '(blank)' : formatValue(c, v, row), column: c.key, depth: level, row: -1, leaves, children: null, agg: {} };
        split(child, level + 1);
        return child;
      });
      const bySort = sort.find(s => s.key === c.key || (node.children!.length && s.key in node.children![0].agg));
      const desc = bySort?.desc ? -1 : 1, aggKey = bySort && bySort.key !== c.key ? bySort.key : null;
      node.children.sort((a, b) => {
        const x = aggKey ? a.agg[aggKey] : a.key, y = aggKey ? b.agg[aggKey] : b.key;
        if (isBlank(x) || isBlank(y)) return compareValues(x, y);
        return desc * (!aggKey && c.compare ? c.compare(x, y) : compareValues(x, y));
      });
    };
    split(root, 0);
    return root;
  }

  /** Generated pivot columns, their header paths, and the aggregated row tree. */
  pivotInfo(): { columns: Column<R>[]; paths: Map<string, string[]>; root: GroupNode } {
    const { pivot, sort } = this.state, matched = this.matchedRows();
    return this.memo('pivot', [matched, pivot, sort, this.colRev, this.opts.aggregates], () => {
      const dims = pivot.columns.map(k => this.columnMap.get(k)).filter((c): c is Column<R> => !!c);
      const values = pivot.values.filter(v => this.columnMap.has(v.key));
      const bucketOf = new Int32Array(this.rows.length), seen = new Map<string, number>(), keys: { raw: any[]; path: string[]; at: number }[] = [];
      for (const i of matched) {
        const raw = dims.map(c => readValue(c, this.rows[i])), id = JSON.stringify(raw);
        let b = seen.get(id);
        if (b === undefined) { b = keys.length; seen.set(id, b); keys.push({ raw, at: b, path: dims.map((c, d) => (isBlank(raw[d]) ? '(blank)' : formatValue(c, raw[d], this.rows[i]))) }); }
        bucketOf[i] = b;
      }
      const sorted = [...keys].sort((a, b) => { for (let d = 0; d < dims.length; d++) { const r = compareValues(a.raw[d], b.raw[d]); if (r) return r; } return 0; });
      const columns: Column<R>[] = [], paths = new Map<string, string[]>();
      const add = (key: string, path: string[], v: { key: string; fn: string }) => {
        const src = this.columnMap.get(v.key)!, counting = COUNTING.has(v.fn);
        columns.push({ key, title: `${this.titleOf(v.key)} (${v.fn})`, type: counting || src.type === 'number' || src.type !== 'date' ? 'number' : 'date', format: counting ? undefined : src.format, width: 140, align: 'end', generated: 'pivot', filterable: false, groupable: false, hideable: false, movable: false, pinnable: false });
        paths.set(key, path);
      };
      const pk = (at: number, v: { key: string; fn: string }) => `__pv:${at}:${v.key}:${v.fn}`;
      if (dims.length) for (const k of sorted) for (const v of values) add(pk(k.at, v), k.path, v);
      for (const v of values) add(pk(-1, v), dims.length ? ['Total'] : [], v);
      const root = this.groupTree(pivot.rows.filter(k => this.columnMap.has(k)), matched, leaves => {
        const agg: Record<string, any> = {};
        if (dims.length) {
          const parts = new Map<number, number[]>();
          for (const i of leaves) { const p = parts.get(bucketOf[i]); if (p) p.push(i); else parts.set(bucketOf[i], [i]); }
          for (const [b, list] of parts) for (const v of values) agg[pk(b, v)] = this.aggregate(v.fn, v.key, list);
          for (const k of keys) for (const v of values) agg[pk(k.at, v)] ??= null;
        }
        for (const v of values) agg[pk(-1, v)] = this.aggregate(v.fn, v.key, leaves);
        return agg;
      });
      return { columns, paths, root };
    });
  }

  private treeRoot(): GroupNode {
    const t = this.opts.tree!, matched = this.sortedOrder(), mask = this.filterMask();
    return this.memo('tree', [matched, mask, this.state.summaries, t, this.opts.aggregates], () => {
      const root: GroupNode = { id: 'root', key: null, label: 'Total', column: '', depth: -1, row: -1, leaves: [], children: [], agg: {} };
      const make = (id: string, label: string, row: number): GroupNode => ({ id, key: label, label, column: '', depth: 0, row, leaves: [], children: null, agg: {} });
      const label = (i: number, last?: string) => (t.label ? t.label(this.rows[i]) : last ?? String(this.idOf(this.rows[i])));
      const nodes = new Map<any, GroupNode>(), attached = new Set<GroupNode>();
      const attach = (n: GroupNode, p: GroupNode) => { if (!attached.has(n)) { attached.add(n); (p.children ??= []).push(n); } };
      if (t.getPath) {
        const key = (p: string[]) => JSON.stringify(p), paths = this.rows.map(r => t.getPath!(r));
        paths.forEach((p, i) => nodes.set(key(p), make(`t:${this.idOf(this.rows[i])}`, label(i, p[p.length - 1]), i)));
        for (const i of matched) {
          let parent = root;
          for (let d = 1; d <= paths[i].length; d++) {
            const k = key(paths[i].slice(0, d));
            let n = nodes.get(k);
            if (!n) nodes.set(k, n = make(`p:${k}`, paths[i][d - 1], -1));
            attach(n, parent); parent = n;
          }
        }
      } else {
        this.rows.forEach((r, i) => nodes.set(this.idOf(r), make(`t:${this.idOf(r)}`, label(i), i)));
        for (const i of matched) {
          const n = nodes.get(this.idOf(this.rows[i]))!, p = t.getParentId?.(this.rows[i]);
          attach(n, (isBlank(p) ? null : nodes.get(p)) ?? root);
        }
      }
      // Keep a node when it or any descendant passes the filter.
      const finish = (n: GroupNode, depth: number): boolean => {
        n.depth = depth;
        if (n.children) {
          n.children = n.children.filter(c => finish(c, depth + 1));
          for (const c of n.children) { if (c.children?.length) for (const l of c.leaves) n.leaves.push(l); else if (c.row >= 0) n.leaves.push(c.row); }
          if (n.leaves.length) n.agg = this.summarise(n.leaves);
          if (!n.children.length && n !== root) n.children = null;
        }
        return !!n.children?.length || (n.row >= 0 && (!mask || !!mask[n.row]));
      };
      finish(root, -1);
      return root;
    });
  }

  isOpen(id: string) { return this.state.expandAll !== !!this.state.toggled[id]; }
  toggleOpen(id: string) {
    const t = { ...this.state.toggled };
    if (t[id]) delete t[id]; else t[id] = true;
    this.set({ toggled: t });
    const tree = this.opts.tree;
    if (tree?.loadChildren && id.startsWith('t:') && this.isOpen(id)) {
      const row = this.rows.find(r => `t:${this.idOf(r)}` === id);
      if (row) void this.loadChildren(row);
    }
  }
  expandAll(open: boolean) { this.set({ expandAll: open, toggled: {} }); }
  private async loadChildren(row: R) {
    const id = this.idOf(row), tree = this.opts.tree!;
    if (this.loadingChildren.has(id) || this.rows.some(r => tree.getParentId?.(r) === id)) return;
    this.loadingChildren.add(id); this.emit();
    try { const kids = await tree.loadChildren!(row); this.loadingChildren.delete(id); this.transact({ add: kids }); }
    catch (e) {
      this.loadingChildren.delete(id);
      const t = { ...this.state.toggled }, k = `t:${id}`;
      if (t[k]) delete t[k]; else t[k] = true;
      this.set({ toggled: t });
      this.setUi({ notice: `Could not load children: ${(e as Error)?.message ?? e}` });
    }
  }
  toggleDetail(id: RowId) { const d = this.state.details; this.set({ details: d.includes(id) ? d.filter(x => x !== id) : [...d, id] }); }

  display(): Display {
    const s = this.state, remote = !!this.opts.source;
    const root = remote ? null : s.pivot.on ? this.pivotInfo().root : this.opts.tree ? this.treeRoot() : s.groupBy.length ? this.groupRoot() : null;
    const matched = remote ? null : this.matchedRows();
    return this.memo('display', [root, matched, remote && this.rowsRev, s.toggled, s.expandAll, s.details, s.page, s.pageSize, s.pinnedRows, this.rowsRev, this.opts.tree], () => {
      const nodes: GroupNode[] = [], details = new Set(s.details), ids = details.size || s.pinnedRows.top.length || s.pinnedRows.bottom.length ? this.idIndex : null;
      const detailRows = new Set<number>(), pinnedSet = new Set<number>();
      if (ids) {
        for (const d of details) { const i = ids.get(d); if (i !== undefined) detailRows.add(i); }
        for (const p of [...s.pinnedRows.top, ...s.pinnedRows.bottom]) { const i = ids.get(p); if (i !== undefined) pinnedSet.add(i); }
      }
      let codes: Int32Array, depths: Uint8Array | null = null, n = 0, byRow: Map<number, GroupNode> | null = null;
      if (root) {
        const out: number[] = [], dep: number[] = [], isTree = !!this.opts.tree && !s.pivot.on;
        if (isTree) byRow = new Map();
        const row = (i: number, depth: number) => { if (pinnedSet.has(i)) return; out.push(i); dep.push(depth); if (detailRows.has(i)) { out.push(i + DETAIL); dep.push(depth); } };
        const walk = (g: GroupNode) => {
          for (const c of g.children ?? []) {
            if (c.row >= 0) { byRow!.set(c.row, c); row(c.row, c.depth); } else { out.push(-(nodes.length + 1)); dep.push(c.depth); nodes.push(c); }
            if (!this.isOpen(c.id)) continue;
            if (c.children) walk(c); else if (!isTree && !s.pivot.on) for (const l of c.leaves) row(l, c.depth + 1);
          }
        };
        walk(root);
        codes = Int32Array.from(out); depths = Uint8Array.from(dep); n = codes.length;
      } else if (!detailRows.size && !pinnedSet.size) {
        if (matched) codes = new Int32Array(matched.buffer, matched.byteOffset, matched.length);
        else { codes = new Int32Array(this.rows.length); for (let i = 0; i < codes.length; i++) codes[i] = i; }
        n = codes.length;
      } else {
        const len = matched ? matched.length : this.rows.length;
        codes = new Int32Array(len + detailRows.size);
        for (let k = 0; k < len; k++) { const i = matched ? matched[k] : k; if (pinnedSet.has(i)) continue; codes[n++] = i; if (detailRows.has(i)) codes[n++] = i + DETAIL; }
        codes = codes.subarray(0, n);
      }
      let pageStart = 0;
      if (s.pageSize > 0) {
        // A detail panel belongs to its row and does not use up a place on the page.
        const starts: number[] = [];
        for (let i = 0; i < n; i++) if (codes[i] < DETAIL) starts.push(i);
        const last = Math.max(0, Math.ceil(starts.length / s.pageSize) - 1), page = Math.min(s.page, last);
        const a = starts[page * s.pageSize] ?? 0, b = starts[(page + 1) * s.pageSize] ?? n;
        codes = codes.subarray(a, b); if (depths) depths = depths.subarray(a, b);
        pageStart = page * s.pageSize; n = starts.length;
      }
      return { codes, depths, nodes, byRow, root, total: n, pageStart, matched: matched ? matched.length : this.rows.length };
    });
  }
  private groupRoot() {
    const m = this.matchedRows(), s = this.state;
    return this.memo('groups', [m, s.groupBy, s.summaries, s.sort, this.colRev, this.opts.aggregates], () => this.groupTree(s.groupBy, m, l => this.summarise(l)));
  }
  get count() { return this.display().codes.length; }
  get pageCount() { const s = this.state; return s.pageSize > 0 ? Math.max(1, Math.ceil(this.display().total / s.pageSize)) : 1; }

  /** Grand totals over every matching row. */
  totals(): Record<string, any> | null {
    const s = this.state;
    if (s.pivot.on) return this.pivotInfo().root.agg;
    if (this.opts.source || !Object.keys(s.summaries).length) return null;
    const m = this.matchedRows();
    return this.memo('totals', [m, s.summaries, this.opts.aggregates], () => this.summarise(m));
  }

  at(i: number): DisplayRow<R> | undefined {
    const d = this.display(), code = d.codes[i];
    if (code === undefined) return undefined;
    const depth = d.depths ? d.depths[i] : 0;
    if (code < 0) { const node = d.nodes[-code - 1]; return { kind: 'group', id: node.id, node, depth }; }
    if (code >= DETAIL) { const row = this.rows[code - DETAIL], rowId = this.idOf(row); return { kind: 'detail', id: `d:${rowId}`, rowId, row, depth }; }
    const row = this.rows[code];
    if (row === undefined) return { kind: 'loading', id: `l:${code}`, depth };
    return { kind: 'row', id: this.idOf(row), row, index: code, depth, node: d.byRow?.get(code) };
  }
  positionOf(id: RowId): number { const i = this.idIndex.get(id); return i === undefined ? -1 : this.display().codes.indexOf(i); }

  get baseHeight() { const h = this.opts.rowHeight; return typeof h === 'number' ? h : ROW_HEIGHTS[this.state.density]; }
  metrics(): RowMetrics {
    const d = this.display(), rh = this.opts.rowHeight, base = this.baseHeight;
    const perRow = rh === 'auto' || typeof rh === 'function';
    return this.memo('metrics', [d, rh, base, this.opts.detailHeight, perRow && this.dataRev, this.measureRev], () => {
      if (!perRow && !this.state.details.length) return new RowMetrics(d.codes.length, base);
      const dh = this.opts.detailHeight ?? 220;
      return new RowMetrics(d.codes.length, base, i => {
        const code = d.codes[i];
        if (code < 0) return base;
        if (code >= DETAIL) return typeof dh === 'function' ? dh(this.rows[code - DETAIL]) : dh;
        const row = this.rows[code];
        if (row === undefined) return base;
        return typeof rh === 'function' ? rh(row) : rh === 'auto' ? this.measured.get(this.idOf(row)) ?? base : base;
      });
    });
  }
  setMeasured(list: [RowId, number][]) {
    let dirty = false;
    for (const [id, h] of list) if (Math.abs((this.measured.get(id) ?? this.baseHeight) - h) > 0.5) { this.measured.set(id, h); dirty = true; }
    if (dirty) { this.measureRev++; this.emit(); }
  }

  columnRange(key: string): { min: number; max: number } {
    return this.memo(`stat:${key}`, [this.dataRev, this.rowsRev, this.colRev], () => {
      const c = this.columnMap.get(key)!;
      let min = Infinity, max = -Infinity;
      for (const r of this.rows) { if (r === undefined) continue; const v = readValue(c, r); if (typeof v === 'number' && v === v) { if (v < min) min = v; if (v > max) max = v; } }
      return { min, max };
    });
  }
  /** Distinct values of a column with counts, for the checklist filter. */
  facets(key: string, limit = 1000): { value: any; label: string; count: number }[] {
    const c = this.columnMap.get(key);
    if (!c) return [];
    const m = new Map<string, { value: any; label: string; count: number }>();
    for (const r of this.rows) {
      if (r === undefined) continue;
      const v = readValue(c, r);
      // Each item of a list (tags) is its own choice.
      for (const x of Array.isArray(v) && v.length ? v : [v]) {
        const k = isBlank(x) ? '' : String(x), hit = m.get(k);
        if (hit) hit.count++; else if (m.size < limit) m.set(k, { value: k, label: k === '' ? '(blank)' : formatValue(Array.isArray(v) ? { ...c, type: 'select' } : c, x, r), count: 1 });
      }
    }
    return [...m.values()].sort((a, b) => compareValues(a.label, b.label));
  }

  // ---- selection ----------------------------------------------------------
  private get selectedSet() { return this.memo('sel', [this.state.selection], () => new Set(this.state.selection.ids)); }
  isSelected(id: RowId) { return this.selectedSet.has(id) === (this.state.selection.mode === 'include'); }
  canSelect(row: R) { return this.opts.isRowSelectable?.(row) ?? true; }
  get selectedCount() { const s = this.state.selection; return s.mode === 'include' ? s.ids.length : this.rows.length - s.ids.length; }
  selectRows(ids: RowId[], on: boolean) {
    const sel = this.state.selection, set = new Set(sel.ids), add = on === (sel.mode === 'include');
    for (const id of ids) { const r = this.getRow(id); if (r === undefined || !this.canSelect(r)) continue; if (add) set.add(id); else set.delete(id); }
    this.set({ selection: { mode: sel.mode, ids: [...set] } });
  }
  selectBetween(a: number, b: number, on: boolean) {
    const ids: RowId[] = [];
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) { const r = this.at(i); if (r?.kind === 'row') ids.push(r.id); }
    this.selectRows(ids, on);
  }
  selectLeaves(node: GroupNode, on: boolean) { this.selectRows(node.leaves.map(i => this.idOf(this.rows[i])), on); }
  selectAll(on: boolean) {
    if (!on) return this.set({ selection: { mode: 'include', ids: [] } });
    if (!this.filterMask() && !this.opts.isRowSelectable) return this.set({ selection: { mode: 'exclude', ids: [] } });
    this.set({ selection: { mode: 'include', ids: Array.from(this.matchedRows(), i => this.rows[i]).filter(r => this.canSelect(r)).map(r => this.idOf(r)) } });
  }
  get allSelected() {
    if (!this.rows.length) return false;
    const s = this.state.selection;
    if (s.mode === 'exclude') return !s.ids.length;
    if (!s.ids.length) return false;
    const m = this.matchedRows();
    return this.memo('allSel', [m, s], () => { let any = false; for (const i of m) { const r = this.rows[i]; if (!this.canSelect(r)) continue; if (!this.selectedSet.has(this.idOf(r))) return false; any = true; } return any; });
  }
  selectedRows(): R[] { return this.rows.filter(r => r !== undefined && this.isSelected(this.idOf(r))); }
  pinRow(id: RowId, side: 'top' | 'bottom' | null) {
    const p = this.state.pinnedRows, next = { top: p.top.filter(x => x !== id), bottom: p.bottom.filter(x => x !== id) };
    if (side) next[side].push(id);
    this.set({ pinnedRows: next });
  }

  // ---- data changes -------------------------------------------------------
  transact(t: { add?: R[]; update?: Partial<R>[]; remove?: RowId[]; at?: number }) {
    let rows = this.rows.slice();
    const keys = new Set<string>(), index = this.idIndex;
    for (const p of t.update ?? []) {
      const i = index.get(this.idOf(p as R));
      if (i === undefined) continue;
      rows[i] = { ...rows[i], ...p };
      for (const k in p) keys.add(k);
    }
    const structural = !!(t.add?.length || t.remove?.length);
    if (t.remove?.length) { const gone = new Set(t.remove); rows = rows.filter(r => !gone.has(this.idOf(r))); }
    if (t.add?.length) rows = t.at === undefined ? rows.concat(t.add) : [...rows.slice(0, t.at), ...t.add, ...rows.slice(t.at)];
    this.rows = rows;
    this.touchRows(structural ? null : keys);
    this.opts.onRowsChange?.(rows, []);
    this.emit();
  }
  moveRow(id: RowId, targetId: RowId, after: boolean) {
    const from = this.idIndex.get(id), row = from === undefined ? undefined : this.rows[from];
    if (row === undefined || id === targetId) return;
    const rows = this.rows.filter(r => r !== row), to = rows.findIndex(r => this.idOf(r) === targetId);
    if (to < 0) return;
    rows.splice(to + (after ? 1 : 0), 0, row);
    this.rows = rows; this.touchRows(null); this.opts.onRowsChange?.(rows, []); this.emit();
  }

  canEdit(c: Column<R> | undefined, row: R) { return !!c && !c.generated && (typeof c.editable === 'function' ? c.editable(row) : !!c.editable); }
  private write(list: { id: RowId; key: string; value: any }[]) {
    const rows = this.rows.slice(), keys = new Set<string>();
    for (const c of list) {
      const i = this.idIndex.get(c.id), col = this.columnMap.get(c.key);
      if (i === undefined || !col) continue;
      rows[i] = col.setValue ? col.setValue(rows[i], c.value) : { ...rows[i], [c.key]: c.value };
      keys.add(c.key);
    }
    this.rows = rows; this.touchRows(keys);
  }
  /** Apply edits as one undoable step. Returns the changes that failed validation or are read-only. */
  setCells(changes: CellChange[]): { applied: AppliedChange[]; rejected: (CellChange & { message: string })[] } {
    const applied: AppliedChange[] = [], rejected: (CellChange & { message: string })[] = [];
    for (const c of changes) {
      const row = this.getRow(c.id), col = this.columnMap.get(c.key);
      if (row === undefined || !col || !this.canEdit(col, row)) { rejected.push({ ...c, message: 'Read-only' }); continue; }
      const message = checkValue(col, c.value, row);
      if (message) { rejected.push({ ...c, message }); continue; }
      const before = readValue(col, row);
      if (!Object.is(before, c.value) && !(isBlank(before) && isBlank(c.value))) applied.push({ id: c.id, key: c.key, before, after: c.value });
    }
    if (applied.length) {
      this.write(applied.map(a => ({ id: a.id, key: a.key, value: a.after })));
      this.undoStack.push(applied); if (this.undoStack.length > HISTORY_LIMIT) this.undoStack.shift();
      this.redoStack = [];
      this.committed(applied, () => { this.undoStack = this.undoStack.filter(b => b !== applied); });
    }
    this.emit();
    return { applied, rejected };
  }
  private committed(list: AppliedChange[], onFail: () => void) {
    this.opts.onRowsChange?.(this.rows, list);
    const ids = new Set(list.map(a => a.id));
    const result = this.opts.onCommit?.(list, [...ids].map(id => this.getRow(id)!));
    if (result && typeof (result as any).then === 'function') (result as Promise<unknown>).catch(e => {
      onFail();
      // Roll back only cells that still hold the rejected value.
      const back = list.filter(a => { const r = this.getRow(a.id); return r !== undefined && Object.is(readValue(this.columnMap.get(a.key)!, r), a.after); });
      this.write(back.map(a => ({ id: a.id, key: a.key, value: a.before })));
      this.opts.onRowsChange?.(this.rows, back.map(a => ({ ...a, before: a.after, after: a.before })));
      this.setUi({ notice: `Change not saved: ${e?.message ?? e}` });
    });
  }
  get canUndo() { return this.undoStack.length > 0; }
  get canRedo() { return this.redoStack.length > 0; }
  undo() { this.replay(this.undoStack, this.redoStack, true); }
  redo() { this.replay(this.redoStack, this.undoStack, false); }
  private replay(from: AppliedChange[][], to: AppliedChange[][], back: boolean) {
    const batch = from.pop();
    if (!batch) return;
    const list = (back ? [...batch].reverse() : batch).map(a => (back ? { ...a, before: a.after, after: a.before } : a));
    this.write(list.map(a => ({ id: a.id, key: a.key, value: a.after })));
    to.push(batch);
    this.committed(list, () => { const i = to.indexOf(batch); if (i >= 0) to.splice(i, 1); });
    this.emit();
  }

  // ---- editing ------------------------------------------------------------
  startEdit(id: RowId, key: string, mode: 'cell' | 'row' = 'cell', seed?: string) {
    const row = this.getRow(id), col = this.columnMap.get(key);
    if (row === undefined || !this.canEdit(col, row)) return false;
    if (this.ui.edit && !this.commitEdit()) return false;
    const draft: Record<string, any> = {};
    for (const c of mode === 'row' ? this.opts.columns.filter(c => this.canEdit(c, row)) : [col!]) draft[c.key] = this.editText(c, row);
    if (seed !== undefined) draft[key] = seed;
    this.setUi({ edit: { id, key, mode, draft, errors: {}, seeded: seed !== undefined } });
    return true;
  }
  private editText(c: Column<R>, row: R): any {
    const v = readValue(c, row);
    if (c.editor || c.type === 'boolean' || c.type === 'select') return v;
    return isBlank(v) ? '' : c.type === 'date' ? toIsoDay(v) : c.type === 'tags' ? formatValue(c, v, row) : String(v);
  }
  setDraft(key: string, value: any) {
    const e = this.ui.edit;
    if (!e) return;
    const errors = { ...e.errors }; delete errors[key];
    this.setUi({ edit: { ...e, draft: { ...e.draft, [key]: value }, errors } });
  }
  /** Returns false and keeps the editor open when a value is invalid. */
  commitEdit(): boolean {
    const e = this.ui.edit;
    if (!e) return true;
    const row = this.getRow(e.id);
    if (row === undefined) { this.setUi({ edit: null }); return true; }
    const changes: CellChange[] = [], errors: Record<string, string> = {};
    for (const [key, raw] of Object.entries(e.draft)) {
      const c = this.columnMap.get(key)!;
      if (Object.is(raw, this.editText(c, row))) continue;
      const value = typeof raw === 'string' && !c.editor && c.type !== 'select' ? parseText(c, raw, row) : raw;
      const message = checkValue(c, value, row);
      if (message) errors[key] = message; else changes.push({ id: e.id, key, value });
    }
    if (Object.keys(errors).length) { this.setUi({ edit: { ...e, errors } }); return false; }
    this.ui = { ...this.ui, edit: null };
    if (changes.length) this.setCells(changes); else this.emit();
    return true;
  }
  cancelEdit() { if (this.ui.edit) this.setUi({ edit: null }); }

  // ---- ranges and clipboard -----------------------------------------------
  activate(row: number, col: number, extend: 'none' | 'range' | 'add' = 'none') {
    const a = this.ui.active, ranges = this.ui.ranges;
    if (extend === 'range' && a) {
      const last = ranges[ranges.length - 1] ?? { r0: a.row, c0: a.col, r1: a.row, c1: a.col };
      this.setUi({ ranges: [...ranges.slice(0, -1), { ...last, r1: row, c1: col }] });
    } else this.setUi({ active: { row, col }, ranges: [...(extend === 'add' ? ranges : []), { r0: row, c0: col, r1: row, c1: col }] });
  }
  static norm(r: Range): Range { return { r0: Math.min(r.r0, r.r1), r1: Math.max(r.r0, r.r1), c0: Math.min(r.c0, r.c1), c1: Math.max(r.c0, r.c1) }; }
  /** Plain text that pastes back without loss: raw numbers and ISO dates. */
  copyText(c: Column<R>, row: R): string {
    const v = readValue(c, row);
    if (isBlank(v)) return '';
    if (Array.isArray(v)) return v.join(', ');
    return c.type === 'number' ? String(v) : c.type === 'date' ? toIsoDay(v) || String(v) : formatValue(c, v, row);
  }
  copyMatrix(range?: Range): string[][] {
    const r = range ?? this.ui.ranges[this.ui.ranges.length - 1];
    if (!r) return [];
    const { r0, r1, c0, c1 } = GridStore.norm(r), cols = this.layout().all.slice(c0, c1 + 1).filter(c => c.col.generated !== 'utility'), out: string[][] = [];
    for (let i = r0; i <= r1; i++) {
      const d = this.at(i);
      if (d?.kind === 'row') out.push(cols.map(c => (c.col.generated === 'group' ? d.node?.label ?? '' : this.copyText(c.col, d.row))));
      else if (d?.kind === 'group') out.push(cols.map(c => (c.col.generated === 'group' ? d.node.label : isBlank(d.node.agg[c.col.key]) ? '' : String(d.node.agg[c.col.key]))));
    }
    return out;
  }
  copy(): string { return toTsv(this.copyMatrix()); }
  private targets(r: Range) {
    const { r0, r1, c0, c1 } = GridStore.norm(r), cols = this.layout().all.slice(c0, c1 + 1), out: { id: RowId; row: R; col: Column<R>; r: number; c: number }[] = [];
    let line = 0;
    for (let i = r0; i <= r1; i++) { const d = this.at(i); if (d?.kind !== 'row') continue; cols.forEach((c, k) => out.push({ id: d.id, row: d.row, col: c.col, r: line, c: k })); line++; }
    return out;
  }
  paste(text: string) {
    const data = fromTsv(text), sel = this.ui.ranges[this.ui.ranges.length - 1];
    if (!data.length || !sel) return;
    const n = GridStore.norm(sel), h = data.length, w = Math.max(...data.map(r => r.length));
    // A larger selection is filled by repeating the block; otherwise the block decides the size.
    const box = { r0: n.r0, c0: n.c0, r1: Math.max(n.r1, n.r0 + h - 1), c1: Math.max(n.c1, n.c0 + w - 1) };
    box.r1 = Math.min(box.r1, this.count - 1); box.c1 = Math.min(box.c1, this.layout().all.length - 1);
    const changes = this.targets(box).filter(t => data[t.r % h][t.c % w] !== undefined).map(t => ({ id: t.id, key: t.col.key, value: parseText(t.col, data[t.r % h][t.c % w], t.row) }));
    this.report(changes);
    this.setUi({ ranges: [box] });
  }
  clearRange() {
    this.report(this.ui.ranges.flatMap(r => this.targets(r)).filter(t => this.canEdit(t.col, t.row)).map(t => ({ id: t.id, key: t.col.key, value: t.col.type === 'boolean' ? false : t.col.type === 'text' || !t.col.type ? '' : null })));
  }
  /** Drag-fill the selection down or up to `row`. */
  fillTo(row: number) {
    const sel = this.ui.ranges[this.ui.ranges.length - 1];
    if (!sel) return;
    const n = GridStore.norm(sel), down = row > n.r1, up = row < n.r0;
    if (!down && !up) return;
    const src = this.targets(n), dst = this.targets(down ? { ...n, r0: n.r1 + 1, r1: row } : { ...n, r0: row, r1: n.r0 - 1 }), changes: CellChange[] = [];
    for (let c = 0; c <= n.c1 - n.c0; c++) {
      const from = src.filter(t => t.c === c), to = dst.filter(t => t.c === c);
      if (!from.length || !to.length || !this.canEdit(from[0].col, from[0].row)) continue;
      const seed = from.map(t => readValue(t.col, t.row));
      if (up) { seed.reverse(); to.reverse(); }
      extendSeries(seed, to.length).forEach((value, i) => changes.push({ id: to[i].id, key: to[i].col.key, value }));
    }
    this.report(changes);
    this.setUi({ ranges: [{ ...n, r0: Math.min(n.r0, row), r1: Math.max(n.r1, row) }] });
  }
  private report(changes: CellChange[]) {
    const { rejected } = this.setCells(changes);
    if (rejected.length) this.setUi({ notice: `${rejected.length} cell${rejected.length > 1 ? 's were' : ' was'} skipped: ${[...new Set(rejected.map(r => r.message))].slice(0, 2).join(', ')}` });
  }
  rangeStats(): { cells: number; count: number; sum: number; avg: number; min: number; max: number } | null {
    const { ranges } = this.ui;
    return this.memo('rangeStats', [ranges, this.dataRev, this.pipeRev], () => {
      let cells = 0, count = 0, sum = 0, min = Infinity, max = -Infinity;
      const cols = this.layout().all;
      for (const g of ranges) {
        const r = GridStore.norm(g);
        for (let i = r.r0; i <= r.r1; i++) {
          const d = this.at(i);
          if (d?.kind !== 'row' && d?.kind !== 'group') continue;
          for (let c = r.c0; c <= r.c1; c++) {
            const col = cols[c]?.col;
            if (!col || col.generated === 'utility') continue;
            cells++;
            const v = d.kind === 'row' ? (col.generated ? null : readValue(col, d.row)) : d.node.agg[col.key];
            if (typeof v === 'number' && v === v) { count++; sum += v; if (v < min) min = v; if (v > max) max = v; }
          }
        }
      }
      return cells > 1 ? { cells, count, sum, avg: count ? sum / count : 0, min, max } : null;
    });
  }

  // ---- find ---------------------------------------------------------------
  private search(query: string): NonNullable<UiState['find']> {
    const q = query.toLowerCase(), matches: { row: number; key: string }[] = [];
    if (q) {
      const cols = this.layout().all.filter(c => !c.col.generated && c.col.type !== 'sparkline').map(c => c.col);
      for (let i = 0, n = this.count; i < n && matches.length < FIND_LIMIT; i++) {
        const d = this.at(i);
        if (d?.kind === 'row') for (const c of cols) if (formatValue(c, readValue(c, d.row), d.row).toLowerCase().includes(q)) matches.push({ row: i, key: c.key });
      }
    }
    return { query, matches, at: matches.length ? 0 : -1 };
  }
  find(query: string | null) { this.setUi({ find: query === null ? null : this.search(query) }); this.showMatch(); }
  findNext(step: 1 | -1) {
    const f = this.ui.find;
    if (!f?.matches.length) return;
    this.setUi({ find: { ...f, at: (f.at + step + f.matches.length) % f.matches.length } });
    this.showMatch();
  }
  private showMatch() {
    const f = this.ui.find, m = f?.matches[f.at];
    if (m) this.reveal(m.row, this.layout().byKey.get(m.key)?.index ?? 0);
  }

  // ---- remote rows --------------------------------------------------------
  private resetRemote() {
    this.abort.abort(); this.abort = new AbortController();
    this.blocks.clear(); this.rows = []; this.remoteError = null; this.remoteBusy = 0; this.touchRows(null);
  }
  refresh() { if (this.opts.source) { this.resetRemote(); this.emit(); } }
  /** Load whatever blocks cover the display rows `start` to `end`. */
  ensure(start: number, end: number) {
    const src = this.opts.source;
    if (!src) return;
    const size = src.blockSize ?? 100;
    if (!this.blocks.size) { void this.loadBlock(0, size); return; }
    const codes = this.display().codes, seen = new Set<number>();
    for (let i = start; i <= end && i < codes.length; i++) { const c = codes[i]; if (c >= 0 && c < DETAIL) seen.add(Math.floor(c / size)); }
    for (const b of seen) if (!this.blocks.has(b)) void this.loadBlock(b, size);
  }
  private async loadBlock(block: number, size: number) {
    const { signal } = this.abort, s = this.state;
    this.blocks.set(block, 'loading'); this.remoteBusy++;
    queueMicrotask(() => this.emit());
    try {
      const start = block * size;
      const res = await this.opts.source!.getRows({ start, end: start + size, sort: s.sort, filter: s.filter, quickFilter: s.quickFilter, signal });
      if (signal.aborted) return;
      const end = start + res.rows.length;
      const total = res.total ?? Math.max(this.rows.length, end) + (res.hasMore && end >= this.rows.length ? size : 0);
      const rows = this.rows.slice(0, res.total === undefined && !res.hasMore ? end : total);
      rows.length = res.total === undefined && !res.hasMore ? end : total;
      res.rows.forEach((r, i) => { rows[start + i] = r; });
      this.rows = rows; this.blocks.set(block, 'done'); this.remoteError = null;
    } catch (e) {
      if (signal.aborted) return;
      // The block stays marked until a retry, so a failing server is not hammered on every scroll.
      this.blocks.set(block, 'error'); this.remoteError = (e as Error)?.message ?? String(e);
    }
    this.remoteBusy--; this.touchRows(null); this.emit();
  }
  retry() { for (const [b, s] of this.blocks) if (s === 'error') this.blocks.delete(b); this.remoteError = null; this.emit(); }
}
