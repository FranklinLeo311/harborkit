import { useEffect, useId, useImperativeHandle, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent as RPointer, type ReactNode, type Ref } from 'react';
import { flushSync } from 'react-dom';
import { GridStore, ScrollMap, formatValue, readValue, type Column, type Density, type DisplayRow, type FilterGroup, type FilterRule, type GridOptions, type LaidColumn, type RowId } from '../core';
import { ColumnFilterPanel, ColumnMenu, ColumnsPanel, FilterPanel, PivotPanel, QuickChart, ValueInput, ViewsPanel, describeFilter, exportGrid, printGrid } from './panels';
import { Row, stickyStyle } from './Row';
import { cleanCss, sanitizeTheme, themeValue, themeVars, type GridTheme } from './theme';
import { DEFAULT_LABELS, Icon, Menu, Popover, ViewContext, anchorOf, useIsoLayoutEffect, usePrefersDark, type Anchor, type Labels, type MenuItem } from './ui';

export type ActionTone = 'neutral' | 'primary' | 'danger';
/** A button for each row. */
export interface RowAction<R = any> {
  /** Names the action in events and tests. Defaults to the label. */
  key?: string;
  label: string;
  /** A grid icon (edit, trash, eye, copy, refresh, check, mail, link, lock, plus, export...) or any kit icon such as `tabler:send`. Without one, the label is shown. */
  icon?: string;
  tone?: ActionTone;
  /** `inline` shows a button in the row, `menu` puts the action in the row's More menu. By default the first `actionsColumn.inline` actions (2) are buttons. */
  placement?: 'inline' | 'menu';
  hidden?(row: R): boolean;
  /** Return true, or a reason that is shown as the tooltip. */
  disabled?(row: R): boolean | string;
  /** Ask before running, for example "Delete this loan?". */
  confirm?: string | ((row: R) => string);
  /** A returned promise shows a spinner on the button until it settles; a rejection shows its message. */
  run(row: R, api: { id: RowId; store: GridStore<R> }): void | Promise<unknown>;
}
/** A button shown while rows are selected, for all of them at once. */
export interface BulkAction<R = any> {
  key?: string; label: string; icon?: string; tone?: ActionTone;
  disabled?(rows: R[]): boolean | string;
  confirm?: string | ((rows: R[]) => string);
  run(rows: R[], api: { ids: RowId[]; store: GridStore<R>; clearSelection(): void }): void | Promise<unknown>;
}
/** A button at the end of the toolbar, such as Reload or Add row. */
export interface ToolbarAction<R = any> {
  key?: string; label: string; icon?: string; tone?: ActionTone;
  /** Show only the icon; the label becomes the tooltip. */
  iconOnly?: boolean;
  disabled?: boolean;
  run(api: { store: GridStore<R> }): void | Promise<unknown>;
}

export interface DataGridProps<R = any> extends GridOptions<R> {
  apiRef?: Ref<GridStore<R>>;
  height?: number | string;
  theme?: GridTheme;
  labels?: Partial<Labels>;
  dir?: 'ltr' | 'rtl';
  toolbar?: boolean;
  toolbarEnd?: ReactNode;
  statusBar?: boolean;
  groupBar?: boolean;
  headerFilters?: boolean;
  checkboxes?: boolean;
  rowNumbers?: boolean;
  rowReorder?: boolean;
  /** Content of the expandable panel under a row. */
  detail?(row: R): ReactNode;
  editMode?: 'cell' | 'row';
  /** Replace columns with one card per row, for narrow screens. */
  listView?: { render(row: R): ReactNode; height: number } | null;
  /** Remember layout, filters and named views in this browser. */
  persistKey?: string;
  overscan?: number;
  /** Turn off for small grids that must render every row, such as for page search or tests. */
  virtualize?: boolean;
  loading?: boolean;
  pageSizes?: number[];
  ariaLabel?: string;
  className?: string;
  onRowClick?(row: R): void;
  contextItems?(row: R, defaults: MenuItem[]): MenuItem[];
  /** Heading at the start of the toolbar. */
  title?: ReactNode;
  /** Buttons at the end of the toolbar, such as Reload or Add row. */
  toolbarActions?: ToolbarAction<R>[];
  /** Buttons for every row, in their own column. A function can give each row its own list. */
  actions?: RowAction<R>[] | ((row: R) => RowAction<R>[]);
  /** Where the actions column goes (pinned to the end by default), its title and width, and how many actions are buttons before the rest go into a More menu. */
  actionsColumn?: { title?: string; width?: number; pin?: 'left' | 'right' | null; inline?: number };
  /** Buttons that replace the toolbar while rows are selected. Turn on `checkboxes` to select rows. */
  bulkActions?: BulkAction<R>[];
  /** A filter button in every header that opens conditions (two, joined by and/or) and a checklist of values, applied with Apply. */
  columnFilters?: boolean;
  /** Show the active filters as chips under the toolbar. On by default when `columnFilters` is on. */
  filterChips?: boolean;
  /** `numbers` (default) shows page buttons and "1–25 of 480"; `simple` shows "Page 1 of 20". */
  pager?: 'numbers' | 'simple';
}
type Confirm = { text: string; label: string; tone?: ActionTone; run(): void };
type Panel = { kind: 'columns' | 'filters' | 'pivot' | 'export' | 'views' | 'density' | 'column' | 'cell' | 'colfilter' | 'rowactions' | 'confirm' | 'tags'; at: Anchor; column?: Column; row?: number; confirm?: Confirm; values?: string[] };
const actKey = (a: { key?: string; label: string }) => a.key ?? a.label;
const errorText = (e: unknown) => (e instanceof Error ? e.message : typeof e === 'string' ? e : 'The action failed.');

const readSaved = (key?: string) => { if (!key) return null; try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; } };
const interactive = (t: EventTarget | null) => !!(t as Element | null)?.closest?.('input:not([data-select]),select,textarea,button,a,[contenteditable]');

export function DataGrid<R = any>(props: DataGridProps<R>) {
  const { height = 560, toolbar = true, statusBar = true, overscan = 6, virtualize = true, pageSizes = [25, 50, 100, 500], persistKey, dir = 'ltr' } = props;
  const rtl = dir === 'rtl', uid = useId().replace(/:/g, ''), labels = useMemo(() => ({ ...DEFAULT_LABELS, ...props.labels }), [props.labels]);
  const listRef = useRef(props.listView); listRef.current = props.listView;
  const options = (): GridOptions<R> => (props.listView ? { ...props, rowHeight: props.listView.height } : props);
  const actsRef = useRef(props.actions); actsRef.current = props.actions;
  const inlineRef = useRef(2);
  const splitActions = useMemo(() => (row: R) => { const list = rowActions(row), inline = list.filter((a, i) => a.placement === 'inline' || (a.placement !== 'menu' && i < inlineRef.current)); return { inline, menu: list.filter(a => !inline.includes(a)) }; }, []);
  const rowActions = useMemo(() => (row: R): RowAction<R>[] => { const a = actsRef.current; return (typeof a === 'function' ? a(row) : a ?? []).filter(x => !x.hidden?.(row)); }, []);
  const actionsWidth = () => {
    const ac = props.actionsColumn ?? {}, a = props.actions; if (ac.width) return ac.width;
    const list = typeof a === 'function' ? (props.rows?.length ? a(props.rows[0]) : []) : a ?? [], max = ac.inline ?? 2, inline = list.filter((x, i) => x.placement === 'inline' || (x.placement !== 'menu' && i < max)).slice(0, Math.max(max, list.filter(x => x.placement === 'inline').length));
    const w = inline.reduce((t, x) => t + (x.icon ? 30 : x.label.length * 7.4 + 22) + 4, 0) + (list.length > inline.length || typeof a === 'function' ? 34 : 0) + 20;
    return Math.max(Math.round(w), ((ac.title ?? (props.labels?.actions ?? DEFAULT_LABELS.actions)).length * 8 + 32), 64);
  };
  const utility = props.listView ? {} : { select: props.checkboxes, rowNumbers: props.rowNumbers, drag: props.rowReorder, detail: !!props.detail, actions: props.actions ? { width: actionsWidth(), title: props.actionsColumn?.title ?? labels.actions, pin: props.actionsColumn?.pin === undefined ? 'right' as const : props.actionsColumn.pin } : undefined };
  const listColumn = useMemo<Column<R> | null>(() => (props.listView ? { key: '__list', title: '', flex: 1, generated: 'list', sortable: false, hideable: false, render: c => listRef.current?.render(c.row) } : null), [!!props.listView]);
  const [store] = useState(() => {
    const s = new GridStore<R>({ ...options(), initialState: { ...props.initialState, ...readSaved(persistKey) } });
    s.configure(options(), utility, listColumn);
    return s;
  });
  const version = useSyncExternalStore(store.subscribe, store.getVersion, store.getVersion);
  useIsoLayoutEffect(() => { store.configure(options(), utility, listColumn); });
  useImperativeHandle(props.apiRef, () => store, [store]);

  const root = useRef<HTMLDivElement>(null), scroller = useRef<HTMLDivElement>(null), win = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 }), [, redraw] = useState(0), [panel, setPanel] = useState<Panel | null>(null), [chart, setChart] = useState(false), [finding, setFinding] = useState(false);
  const [drop, setDrop] = useState<{ kind: 'col' | 'row' | 'group'; key: string | number; after: boolean } | null>(null), [ghost, setGhost] = useState<{ x: number; y: number; text: string } | null>(null);
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());
  const view = useMemo(() => ({ store: store as GridStore, labels, root, rtl }), [store, labels, rtl]);
  const { state, ui } = store;

  useIsoLayoutEffect(() => {
    const el = scroller.current!, read = () => setSize(s => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!persistKey) return;
    const t = setTimeout(() => { const { selection: _s, page: _p, ...rest } = state; try { localStorage.setItem(persistKey, JSON.stringify(rest)); } catch { /* storage is full or blocked; the grid still works */ } }, 300);
    return () => clearTimeout(t);
  }, [state, persistKey]);
  useEffect(() => { if (!ui.notice) return; const t = setTimeout(() => store.setUi({ notice: null }), 6000); return () => clearTimeout(t); }, [ui.notice, store]);

  // ---- geometry -----------------------------------------------------------
  const L = store.layout(size.w), metrics = store.metrics(), base = store.baseHeight, { paths, depth } = props.listView ? { paths: new Map<string, string[]>(), depth: 0 } : store.headerPaths();
  const headH = props.listView ? 0 : 44, groupH = 32, filterH = props.headerFilters && !state.pivot.on && !props.listView ? 42 : 0, headerH = headH + depth * groupH + filterH;
  const totals = props.listView ? null : store.totals(), topPins = state.pinnedRows.top.map(id => store.getRow(id)).filter((r): r is NonNullable<typeof r> => r != null), endPins = state.pinnedRows.bottom.map(id => store.getRow(id)).filter((r): r is NonNullable<typeof r> => r != null);
  const topH = topPins.length * base, bottomH = endPins.length * base + (totals ? base : 0), viewH = Math.max(0, size.h - headerH - topH - bottomH), map = new ScrollMap(metrics.total, viewH);
  const rowW = Math.max(L.total, size.w), bodyW = Math.max(0, size.w - L.leftWidth - L.rightWidth);

  const visible = () => {
    const el = scroller.current, top = map.toContent(el?.scrollTop ?? 0), left = Math.abs(el?.scrollLeft ?? 0);
    const colAt = (x: number) => { let lo = 0, hi = L.center.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (L.center[m].x <= x) lo = m; else hi = m - 1; } return Math.max(0, lo); };
    return { top, r0: metrics.indexAt(top), r1: metrics.indexAt(top + viewH), c0: colAt(left), c1: colAt(left + bodyW) };
  };
  const v = visible(), count = metrics.count;
  const span = virtualize ? { r0: Math.max(0, v.r0 - overscan), r1: Math.min(count - 1, v.r1 + overscan), c0: Math.max(0, v.c0 - 1), c1: Math.min(L.center.length - 1, v.c1 + 1) } : { r0: 0, r1: count - 1, c0: 0, c1: L.center.length - 1 };
  // Positions are relative to a coarse origin, so they stay small and rows are not re-rendered while scrolling.
  const origin = Math.floor(metrics.offset(Math.min(span.r0, Math.max(0, count - 1))) / 1e6) * 1e6;
  const place = (contentTop: number) => { const el = scroller.current; if (win.current && el) win.current.style.transform = `translateY(${origin + el.scrollTop - contentTop}px)`; };
  const live = useRef({ span, visible, place, viewH, metrics, map, L, bodyW }); live.current = { span, visible, place, viewH, metrics, map, L, bodyW };
  useIsoLayoutEffect(() => place(map.toContent(scroller.current!.scrollTop)));
  useEffect(() => { store.ensure(Math.max(0, span.r0 - 10), span.r1 + 10); }, [store, version, span.r0, span.r1]);

  useEffect(() => {
    const el = scroller.current!;
    const onScroll = () => {
      const { span: s, visible: see, place: put, metrics: m, L: lay } = live.current, n = see();
      put(n.top);
      // Shadows appear only while something is hidden beneath them.
      el.toggleAttribute('data-down', el.scrollTop > 0); el.toggleAttribute('data-along', Math.abs(el.scrollLeft) > 0);
      // Draw again only when the spare rows around the view are nearly used up.
      const keep = Math.min(2, overscan);
      if (n.r0 - keep < s.r0 && s.r0 > 0 || n.r1 + keep > s.r1 && s.r1 < m.count - 1 || n.c0 < s.c0 || n.c1 > s.c1 && s.c1 < lay.center.length - 1) flushSync(() => redraw(x => x + 1));
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [overscan]);

  store.reveal = (row, col) => {
    const el = scroller.current!, { metrics: m, map: s, viewH: vh, L: lay, bodyW: bw } = live.current, now = s.toContent(el.scrollTop);
    if (row >= 0 && row < m.count) {
      const y = m.offset(row), h = m.height(row);
      if (y < now) el.scrollTop = Math.floor(s.toScroll(y)); else if (y + h > now + vh) el.scrollTop = Math.ceil(s.toScroll(y + h - vh));
    }
    const c = lay.all[col];
    if (c && !c.pin) { const x = Math.abs(el.scrollLeft), to = c.x < x ? c.x : c.x + c.width > x + bw ? Math.min(c.x, c.x + c.width - bw) : x; if (to !== x) el.scrollLeft = rtl ? -to : to; }
  };
  // New filters, sorting or pages start at the top.
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } scroller.current!.scrollTop = 0; }, [state.sort, state.filter, state.quickFilter, state.page, state.pivot, state.groupBy]);

  // ---- pointer ------------------------------------------------------------
  const cellAt = (t: Element | null) => { const c = t?.closest('[data-c]'), r = t?.closest('[data-r]'); return r && c && root.current!.contains(r) ? { row: +r.getAttribute('data-r')!, col: +c.getAttribute('data-c')! } : null; };
  const focusGrid = () => scroller.current!.focus({ preventScroll: true });
  const anchor = useRef<number | null>(null);

  /** Follow the pointer until release, scrolling when it is held near an edge. */
  const track = (e: { clientX: number; clientY: number }, move: (under: Element | null, x: number, y: number) => void, up: () => void, scroll: 'both' | 'x' | 'none' = 'both') => {
    let x = e.clientX, y = e.clientY, raf = 0;
    const step = () => {
      const el = scroller.current!, b = el.getBoundingClientRect(), pull = (p: number, a: number, z: number) => (p < a + 24 ? p - a - 24 : p > z - 24 ? p - z + 24 : 0);
      const dy = scroll === 'both' ? pull(y, b.top + headerH, b.bottom - bottomH) : 0, dx = pull(x, b.left, b.right);
      if (scroll !== 'none' && (dx || dy)) { el.scrollTop += dy / 2; el.scrollLeft += dx / 2; move(scroll === 'x' ? document.elementFromPoint(x, y) : document.elementFromPoint(Math.max(b.left + 2, Math.min(b.right - 20, x)), Math.max(b.top + headerH + 2, Math.min(b.bottom - bottomH - 20, y))), x, y); }
      raf = requestAnimationFrame(step);
    };
    const onMove = (m: PointerEvent) => { x = m.clientX; y = m.clientY; move(document.elementFromPoint(x, y), x, y); };
    const done = () => { cancelAnimationFrame(raf); document.removeEventListener('pointermove', onMove); document.removeEventListener('pointerup', end); document.removeEventListener('pointercancel', cancel); };
    const end = () => { done(); up(); }, cancel = () => { done(); setDrop(null); setGhost(null); };
    document.addEventListener('pointermove', onMove); document.addEventListener('pointerup', end); document.addEventListener('pointercancel', cancel);
    raf = requestAnimationFrame(step);
  };

  const onBodyDown = (e: RPointer) => {
    const t = e.target as Element, at = cellAt(t);
    if (!at || e.button !== 0) return;
    if (t.closest('.hk-editor') || t.closest('.hk-detail')) return;
    if (ui.edit && !store.commitEdit()) return;
    const d = store.at(at.row);
    if (t.closest('[data-fill]')) { e.preventDefault(); let to = at.row; track(e, u => { const c = cellAt(u); if (c) { to = c.row; setDrop({ kind: 'row', key: to, after: true }); } }, () => { setDrop(null); store.fillTo(to); }); return; }
    if (t.closest('[data-drag]') && d?.kind === 'row') {
      e.preventDefault(); let to: { id: any; after: boolean } | null = null;
      track(e, (u, x, y) => {
        const r = u?.closest('[data-r]'), o = r && store.at(+r.getAttribute('data-r')!);
        if (r && o?.kind === 'row') { const b = r.getBoundingClientRect(), after = y > b.top + b.height / 2; to = { id: o.id, after }; setDrop({ kind: 'row', key: +r.getAttribute('data-r')!, after }); }
        setGhost({ x, y, text: `${labels.selectRow.replace(/^\S+\s/, '')} ${at.row + 1}` });
      }, () => { setDrop(null); setGhost(null); if (to) store.moveRow(d.id, to.id, to.after); });
      return;
    }
    if (interactive(t)) return;
    focusGrid();
    if (t.closest('[data-select]') || L.all[at.col]?.col.key === '__select') return;
    store.activate(at.row, at.col, e.shiftKey ? 'range' : e.ctrlKey || e.metaKey ? 'add' : 'none');
    if (e.pointerType !== 'mouse') return;
    e.preventDefault();
    let prev = `${at.row},${at.col}`;
    track(e, u => { const c = cellAt(u); if (c && `${c.row},${c.col}` !== prev) { prev = `${c.row},${c.col}`; store.activate(c.row, c.col, 'range'); } }, () => {});
  };
  const onBodyClick = (e: React.MouseEvent) => {
    const t = e.target as Element, at = cellAt(t);
    if (!at) return;
    const d = store.at(at.row); if (!d) return;
    const act = t.closest<HTMLElement>('[data-act]');
    if (act && d.kind === 'row') { const a = rowActions(d.row).find(x => actKey(x) === act.dataset.act); if (a) runRowAction(a, d.row, anchorOf(act)); return; }
    if (t.closest('[data-actmore]')) { openRowMenu(at.row, t.closest('[data-actmore]')!); return; }
    const more = t.closest<HTMLElement>('[data-tags]');
    if (more && d.kind === 'row') { const c = L.all[at.col]?.col, v = c && readValue(c, d.row); if (Array.isArray(v)) setPanel({ kind: 'tags', at: anchorOf(more), column: c, values: formatValue(c!, v, d.row).split(', ') }); return; }
    if (t.closest('[data-toggle]')) { store.toggleOpen(d.kind === 'row' ? d.node!.id : String(d.id)); return; }
    if (t.closest('[data-detail]') && d.kind === 'row') { store.toggleDetail(d.id); return; }
    if (t.closest('[data-select]') || (L.all[at.col]?.col.key === '__select' && !interactive(t))) { pick(at.row, e.shiftKey); return; }
    if (d.kind === 'row' && !interactive(t)) props.onRowClick?.(d.row);
  };
  const pick = (row: number, range: boolean) => {
    const d = store.at(row); if (!d) return;
    if (d.kind === 'group') { store.selectLeaves(d.node, !d.node.leaves.every(i => store.isSelected(store.idOf(store.rows[i])))); return; }
    if (d.kind !== 'row') return;
    const on = !store.isSelected(d.id);
    if (range && anchor.current !== null) store.selectBetween(anchor.current, row, on); else store.selectRows([d.id], on);
    anchor.current = row;
  };
  const openEditor = (row: number, col: number, seed?: string) => {
    const d = store.at(row), c = L.all[col]?.col;
    if (d?.kind !== 'row' || !c || !store.canEdit(c, d.row)) return false;
    if (c.type === 'boolean' && props.editMode !== 'row' && !c.editor) { store.setCells([{ id: d.id, key: c.key, value: !readValue(c, d.row) }]); return true; }
    return store.startEdit(d.id, c.key, props.editMode, seed);
  };

  // ---- actions ------------------------------------------------------------
  /** Run an action; a promise marks `tag` busy until it settles, and a failure is shown as a notice. */
  const perform = (tag: string, go: () => void | Promise<unknown>) => {
    let out: void | Promise<unknown>;
    try { out = go(); } catch (e) { store.setUi({ notice: errorText(e) }); return; }
    if (out && typeof (out as Promise<unknown>).then === 'function') {
      setBusy(b => new Set(b).add(tag));
      (out as Promise<unknown>).catch(e => store.setUi({ notice: errorText(e) })).finally(() => setBusy(b => { const n = new Set(b); n.delete(tag); return n; }));
    }
  };
  const ask = (at: Anchor, confirm: Confirm) => setPanel({ kind: 'confirm', at, confirm });
  const runRowAction = (a: RowAction<R>, row: R, at: Anchor) => {
    const id = store.idOf(row), go = () => perform(`${String(id)}\u0001${actKey(a)}`, () => a.run(row, { id, store }));
    if (a.disabled?.(row) || busy.has(`${String(id)}\u0001${actKey(a)}`)) return;
    if (a.confirm) ask(at, { text: typeof a.confirm === 'function' ? a.confirm(row) : a.confirm, label: a.label, tone: a.tone, run: go }); else go();
  };
  const actionItems = (row: R, at: () => Anchor, only?: RowAction<R>[]): MenuItem[] => (only ?? rowActions(row)).map(a => { const off = a.disabled?.(row); return { label: a.label, icon: a.icon, danger: a.tone === 'danger', disabled: !!off, title: typeof off === 'string' ? off : undefined, run: () => runRowAction(a, row, at()) }; });
  inlineRef.current = props.actionsColumn?.inline ?? 2;
  const openRowMenu = (rowIndex: number, el: Element, all = false) => {
    const d = store.at(rowIndex); if (d?.kind !== 'row') return;
    const at = anchorOf(el); setPanel({ kind: 'rowactions', at, row: rowIndex, values: all ? ['all'] : undefined });
  };
  const runBulk = (a: BulkAction<R>, el: Element) => {
    const rows = store.selectedRows(), ids = rows.map(r => store.idOf(r)), clearSelection = () => store.set({ selection: { mode: 'include', ids: [] } });
    const go = () => perform(`bulk\u0001${actKey(a)}`, () => a.run(rows, { ids, store, clearSelection }));
    if (a.confirm) ask(anchorOf(el), { text: typeof a.confirm === 'function' ? a.confirm(rows) : a.confirm, label: a.label, tone: a.tone, run: go }); else go();
  };
  const openColumnFilter = (key: string, el: Element) => { const c = store.column(key); if (c) setPanel({ kind: 'colfilter', at: anchorOf(el), column: c }); };

  const headerDown = (e: RPointer, c: LaidColumn<R>) => {
    const t = e.target as Element; if (e.button !== 0 || t.closest('.hk-hbtn,.hk-fbtn')) return;
    if (t.closest('.hk-resize')) {
      e.preventDefault(); const x0 = e.clientX, w0 = c.width, min = c.col.minWidth ?? 56, max = c.col.maxWidth ?? Infinity, sign = (rtl ? -1 : 1) * (c.pin === 'right' ? -1 : 1);
      track(e, (_, x) => store.resizeColumn(c.col.key, Math.max(min, Math.min(max, w0 + (x - x0) * sign))), () => {}, 'none'); return;
    }
    const x0 = e.clientX, y0 = e.clientY, shift = e.shiftKey || e.ctrlKey || e.metaKey; let dragging = false, to: typeof drop = null;
    track(e, (u, x, y) => {
      if (!dragging && Math.hypot(x - x0, y - y0) < 6) return;
      if (c.col.generated) return;
      dragging = true; setGhost({ x, y, text: c.col.title ?? c.col.key });
      const h = u?.closest('[data-h]'), bar = u?.closest('.hk-groupbar'), target = h && L.byKey.get(h.getAttribute('data-h')!)?.col;
      if (bar && c.col.groupable !== false) to = { kind: 'group', key: '', after: false };
      else if (h && target && !target.generated && c.col.movable !== false) { const b = h.getBoundingClientRect(); to = { kind: 'col', key: target.key, after: (x > b.left + b.width / 2) !== rtl }; } else to = null;
      setDrop(to);
    }, () => {
      setDrop(null); setGhost(null);
      if (!dragging) { if (c.col.sortable !== false) store.toggleSort(c.col.key, shift); return; }
      if (to?.kind === 'col') store.moveColumn(c.col.key, String(to.key), to.after);
      if (to?.kind === 'group' && !state.groupBy.includes(c.col.key)) store.set({ groupBy: [...state.groupBy, c.col.key] });
    }, 'x');
  };
  const autosize = (c: LaidColumn<R>) => {
    const ctx = document.createElement('canvas').getContext('2d')!, st = getComputedStyle(root.current!), pad = 2 * themeValue(theme, 'cellPadding') + 6;
    ctx.font = `${st.getPropertyValue('--hk-header-weight')} ${st.fontSize} ${st.fontFamily}`;
    let w = ctx.measureText(c.col.title ?? c.col.key).width + 48; ctx.font = `${st.fontSize} ${st.fontFamily}`;
    for (let i = 0, n = Math.min(count, 1000); i < n; i++) {
      const d = store.at(i), text = d?.kind === 'row' ? (c.col.generated === 'group' ? d.node?.label ?? '' : c.col.generated ? '' : formatValue(c.col, readValue(c.col, d.row), d.row)) : d?.kind === 'group' ? (c.col.generated === 'group' ? d.node.label : store.aggregateText(c.col.key, d.node.agg[c.col.key])) : '';
      w = Math.max(w, ctx.measureText(text).width + (c.col.generated === 'group' ? 70 + (d?.depth ?? 0) * 18 : 0));
    }
    store.resizeColumn(c.col.key, Math.max(c.col.minWidth ?? 56, Math.min(c.col.maxWidth ?? 600, w + pad)));
  };

  // ---- keyboard -----------------------------------------------------------
  const onKey = (e: KeyboardEvent) => {
    const a = ui.active, mod = e.ctrlKey || e.metaKey, t = e.target as Element;
    if (e.nativeEvent.isComposing || t.closest('.hk-pop,.hk-chart')) return;
    if (t.closest('.hk-editor')) {
      if (e.key === 'Escape') { e.preventDefault(); store.cancelEdit(); focusGrid(); }
      else if ((e.key === 'Enter' && !e.shiftKey && !(e.target instanceof HTMLTextAreaElement)) || (e.key === 'Tab' && ui.edit?.mode === 'cell')) {
        e.preventDefault(); const tab = e.key === 'Tab'; if (!store.commitEdit()) return;
        focusGrid(); if (!a) return;
        if (!tab) { const r = Math.min(count - 1, a.row + 1); store.activate(r, a.col); store.reveal(r, a.col); return; }
        const d = store.at(a.row); if (d?.kind !== 'row') return;
        for (let c = a.col + (e.shiftKey ? -1 : 1); c >= 0 && c < L.all.length; c += e.shiftKey ? -1 : 1) if (store.canEdit(L.all[c].col, d.row)) { store.activate(a.row, c); store.reveal(a.row, c); if (L.all[c].col.type !== 'boolean') openEditor(a.row, c); return; }
      }
      return;
    }
    if (mod && e.key.toLowerCase() === 'f') { e.preventDefault(); setFinding(true); return; }
    if (interactive(t) || !scroller.current!.contains(t)) return;
    const stop = () => e.preventDefault();
    if (mod && e.key.toLowerCase() === 'z') { stop(); if (e.shiftKey) store.redo(); else store.undo(); return; }
    if (mod && e.key.toLowerCase() === 'y') { stop(); store.redo(); return; }
    if (mod && e.key.toLowerCase() === 'a') { stop(); if (props.checkboxes) store.selectAll(true); else if (count) store.setUi({ active: a ?? { row: 0, col: 0 }, ranges: [{ r0: 0, c0: 0, r1: count - 1, c1: L.all.length - 1 }] }); return; }
    if (!a) { if (e.key.startsWith('Arrow') && count) { stop(); store.activate(0, 0); } return; }
    const cur = ui.ranges[ui.ranges.length - 1], from = e.shiftKey && cur ? { row: cur.r1, col: cur.c1 } : a, lastC = L.all.length - 1, lastR = count - 1, page = Math.max(1, Math.floor(viewH / base) - 1), fwd = rtl ? -1 : 1;
    let { row, col } = from;
    switch (e.key) {
      case 'ArrowDown': if (e.altKey && a.row < 0) { stop(); menuFor(L.all[a.col]); return; } row = mod ? lastR : row + 1; break;
      case 'ArrowUp': row = mod ? 0 : row - 1; break;
      case 'ArrowRight': case 'ArrowLeft': {
        const step = (e.key === 'ArrowRight' ? 1 : -1) * fwd, d = store.at(a.row), n = d?.kind === 'group' || d?.kind === 'row' ? d.node : undefined;
        if (n && L.all[a.col]?.col.generated === 'group' && !e.shiftKey && !mod && (d!.kind === 'group' || n.children || store.opts.tree?.hasChildren?.((d as any).row)) && store.isOpen(n.id) === (step < 0)) { stop(); store.toggleOpen(n.id); return; }
        col = mod ? (step > 0 ? lastC : 0) : col + step; break;
      }
      case 'Home': col = 0; if (mod) row = 0; break;
      case 'End': col = lastC; if (mod) row = lastR; break;
      case 'PageDown': row += page; break;
      case 'PageUp': row -= page; break;
      case 'Escape': store.setUi({ ranges: [], find: null }); setFinding(false); return;
      case 'Delete': case 'Backspace': stop(); store.clearRange(); return;
      case ' ': { stop(); const d = store.at(a.row); if (L.all[a.col]?.col.key === '__actions' && d?.kind === 'row') { const el = scroller.current!.querySelector(`[data-r="${a.row}"] [data-k="__actions"]`); if (el) openRowMenu(a.row, el, true); return; } if (L.all[a.col]?.col.type === 'boolean' && d?.kind === 'row' && openEditor(a.row, a.col)) return; if (L.all[a.col]?.col.key === '__detail' && d?.kind === 'row') store.toggleDetail(d.id); else if (props.checkboxes) pick(a.row, e.shiftKey); return; }
      case 'F2': case 'Enter': {
        stop(); if (a.row < 0) { const c = L.all[a.col].col; if (c.sortable !== false) store.toggleSort(c.key, e.shiftKey); return; }
        const d = store.at(a.row); if (d?.kind === 'group') store.toggleOpen(d.id); else if (L.all[a.col]?.col.key === '__actions' && d?.kind === 'row') { const el = scroller.current!.querySelector(`[data-r="${a.row}"] [data-k="__actions"]`); if (el) openRowMenu(a.row, el, true); } else openEditor(a.row, a.col); return;
      }
      default:
        if (e.key.length === 1 && !mod && !e.altKey && a.row >= 0) { const c = L.all[a.col]?.col; if (c && !c.editor && !c.options && c.type !== 'boolean' && c.type !== 'date' && openEditor(a.row, a.col, e.key)) stop(); }
        return;
    }
    stop();
    // Row -1 is the header, so sorting and column menus are reachable without a mouse.
    row = Math.max(e.shiftKey || mod || e.key === 'PageUp' ? 0 : -1, Math.min(lastR, row)); col = Math.max(0, Math.min(lastC, col));
    if (row < 0) store.setUi({ active: { row, col }, ranges: [] }); else store.activate(row, col, e.shiftKey ? 'range' : 'none');
    store.reveal(row, col);
  };
  const menuFor = (c: LaidColumn) => { const el = scroller.current!.querySelector(`[data-h="${CSS.escape(c.col.key)}"]`); if (el && c.col.generated !== 'utility') setPanel({ kind: 'column', at: anchorOf(el), column: c.col }); };
  const onCopy = (e: React.ClipboardEvent, cut = false) => { if (interactive(e.target) || !ui.ranges.length) return; e.preventDefault(); e.clipboardData.setData('text/plain', store.copy()); if (cut) store.clearRange(); };

  // ---- theme --------------------------------------------------------------
  const prefersDark = usePrefersDark(), theme = useMemo(() => sanitizeTheme(props.theme), [props.theme]), mode = themeValue(theme, 'mode'), dark = mode === 'dark' || (mode === 'auto' && prefersDark);
  const vars = useMemo(() => themeVars(theme, dark), [theme, dark]);
  const flags = ['stripes', 'rowLines', 'columnLines'].filter(k => themeValue(theme, k as 'stripes')).map(k => `hk-${k}`).join(' ');

  // ---- drawing ------------------------------------------------------------
  const merges = L.all.filter(c => c.col.mergeRows);
  const mergeInfo = (i: number, d: DisplayRow) => {
    if (!merges.length || d.kind !== 'row') return '';
    const eq = (o: DisplayRow | undefined, c: Column) => o?.kind === 'row' && Object.is(readValue(c, o.row), readValue(c, d.row)), up = store.at(i - 1), down = store.at(i + 1);
    return merges.map(({ col }) => (eq(up, col) ? `|${col.key}<` : '') + (eq(down, col) ? `|${col.key}>` : '')).join('');
  };
  const norm = ui.ranges.map(GridStore.norm), lastRange = norm[norm.length - 1], solo = norm.length === 1 && lastRange.r0 === lastRange.r1 && lastRange.c0 === lastRange.c1;
  const canFill = lastRange && L.all.slice(lastRange.c0, lastRange.c1 + 1).some(c => c.col.editable), hit = ui.find?.matches[ui.find.at], detailSet = new Set(state.details);
  const shared = { store: store as GridStore, layout: L, c0: span.c0, c1: span.c1, labels, uid, width: rowW, find: ui.find?.query ?? '', detail: props.detail, actions: props.actions ? splitActions : undefined };
  const actingOf = (id: RowId) => { if (!busy.size) return ''; const pre = `${String(id)}\u0001`; return [...busy].filter(k => k.startsWith(pre)).map(k => k.slice(pre.length)).join('|'); };
  const draw = (d: DisplayRow, i: number, y: number, h: number, pinned = false) => {
    const nodeId = d.kind === 'group' ? d.id : d.kind === 'row' ? d.node?.id : undefined;
    return <Row key={String(d.id)} {...shared} d={d} index={i} y={y} h={h} pinned={pinned} auto={props.rowHeight === 'auto' && !pinned && !props.listView}
      active={!pinned && ui.active?.row === i ? ui.active.col : -1} ranges={pinned || solo ? '' : norm.filter(r => i >= r.r0 && i <= r.r1).map(r => `${r.c0},${r.c1},${+(i === r.r0)},${+(i === r.r1)}`).join('|')}
      fill={!pinned && canFill && !ui.edit && i === lastRange.r1 ? lastRange.c1 : -1} edit={d.kind === 'row' && ui.edit?.id === d.id ? ui.edit : null} selected={d.kind === 'row' && store.isSelected(d.id)}
      open={nodeId ? store.isOpen(nodeId) : false} detailOpen={d.kind === 'row' && detailSet.has(d.id)} busy={d.kind === 'row' && store.loadingChildren.has(d.id)} hit={!pinned && hit?.row === i ? hit.key : ''} merged={mergeInfo(i, d)} acting={d.kind === 'row' ? actingOf(d.id) : ''} rev={d.kind === 'group' || d.kind === 'loading' ? version : 0} />;
  };
  const rows: ReactNode[] = [];
  if (size.h) for (let i = span.r0; i <= span.r1; i++) { const d = store.at(i); if (d) rows.push(draw(d, i, metrics.offset(i) - origin, metrics.height(i))); }
  const pins = (list: R[], at: string) => list.map((row, i) => draw({ kind: 'row', id: store.idOf(row), row, index: -1, depth: 0 }, at === 'top' ? i : 1000 + i, 0, base, true));

  const pad = (w: number) => (w > 0 ? <i className="hk-pad" style={{ width: w }} /> : null);
  const across = (cell: (c: LaidColumn<R>) => ReactNode) => { const shown = L.center.slice(span.c0, span.c1 + 1), end = shown[shown.length - 1]; return <>{L.left.map(cell)}{pad(shown[0]?.x ?? 0)}{shown.map(cell)}{pad(end ? L.centerWidth - end.x - end.width : 0)}<i className="hk-grow" />{L.right.map(cell)}</>; };
  const edge = (c: LaidColumn) => `${c.pin === 'left' ? ' hk-pl' : c.pin === 'right' ? ' hk-pr' : ''}${c.pin === 'left' && c.index === L.left.length - 1 ? ' hk-edge-l' : ''}${c.pin === 'right' && c.index === L.all.length - L.right.length ? ' hk-edge-r' : ''}`;

  const groupRows = Array.from({ length: depth }, (_, level) => {
    const idAt = (c?: LaidColumn) => { const p = c && paths.get(c.col.key)?.slice(0, level + 1); return p?.[level] ? p.join('\u0001') : ''; };
    // A group split by pinning shows its title once, on the pinned part.
    const split = idAt(L.left[L.left.length - 1]) && idAt(L.left[L.left.length - 1]) === idAt(L.center[0]);
    const runs = (list: LaidColumn<R>[]) => {
      const out: { title: string; cols: LaidColumn<R>[]; id: string }[] = [];
      for (const c of list) { const p = paths.get(c.col.key)?.slice(0, level + 1) ?? [], title = p[level] ?? '', id = title ? p.join('\u0001') : ''; const prev = out[out.length - 1]; if (prev && prev.id === id) prev.cols.push(c); else out.push({ title, cols: [c], id }); }
      return out.map(r => { const w = r.cols.reduce((a, c) => a + c.width, 0), f = r.cols[0], z = r.cols[r.cols.length - 1]; return <div key={f.col.key} role="columnheader" aria-colindex={f.index + 1} aria-colspan={r.cols.length} className={`hk-hgroup${edge(z)}${r.title ? '' : ' hk-blank'}${split && z === L.left[L.left.length - 1] ? ' hk-ends' : ''}${split && f === L.center[0] ? ' hk-again' : ''}`} style={f.pin === 'right' ? { width: w, insetInlineEnd: z.sticky } : stickyStyle(f, w)}><span>{r.title}</span></div>; });
    };
    return <div key={level} role="row" className="hk-hrow" style={{ height: groupH, width: rowW }}>{runs(L.left)}{runs(L.center)}<i className="hk-grow" />{runs(L.right)}</div>;
  });
  const filterCount = state.filter.rules.length, show = (kind: Panel['kind']) => (e: React.MouseEvent) => setPanel({ kind, at: anchorOf(e.currentTarget) });
  const cellMenu = (): MenuItem[] => {
    const d = panel?.row === undefined ? undefined : store.at(panel.row); if (d?.kind !== 'row') return [{ label: labels.copy, run: () => void navigator.clipboard.writeText(store.copy()) }];
    const p = state.pinnedRows, isPinned = p.top.includes(d.id) || p.bottom.includes(d.id);
    const list: MenuItem[] = [{ label: labels.copy, run: () => void navigator.clipboard.writeText(store.copy()) }, { label: labels.clearCells, run: () => store.clearRange() }, { label: labels.chart, icon: 'chart', run: () => setChart(true) }, '-', ...(isPinned ? [{ label: labels.unpinRow, run: () => store.pinRow(d.id, null) }] : [{ label: labels.pinTop, icon: 'up', run: () => store.pinRow(d.id, 'top') }, { label: labels.pinBottom, icon: 'down', run: () => store.pinRow(d.id, 'bottom') }])];
    const acts = props.actions ? actionItems(d.row, () => panel!.at) : [], all = acts.length ? [...acts, '-' as const, ...list] : list;
    return props.contextItems ? props.contextItems(d.row, all) : all;
  };
  const tool = (kind: Panel['kind'], icon: string, label: string, badge?: number) => <button type="button" className="hk-tool" aria-haspopup="dialog" aria-expanded={panel?.kind === kind} onClick={show(kind)}><Icon name={icon} /><span>{label}</span>{!!badge && <b>{badge}</b>}</button>;
  const stats = statusBar ? store.rangeStats() : null, n2 = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }), disp = store.display(), tree = !!(store.opts.tree || state.groupBy.length || state.pivot.on), filtered = filterCount > 0 || !!state.quickFilter;

  const direct = (c: Column) => !!props.columnFilters && !c.generated && c.filterable !== false && c.type !== 'sparkline' && !state.pivot.on;
  const showChips = (props.filterChips ?? !!props.columnFilters) && !props.listView && (state.filter.rules.length > 0 || !!state.quickFilter);
  const chips = showChips && (
    <div className="hk-chips"><div role="list" aria-label={labels.activeFilters}>
      {state.quickFilter && <span role="listitem" className="hk-chip"><span className="hk-chip-text">{labels.searchChip}: “{state.quickFilter}”</span><button type="button" aria-label={`${labels.removeFilter}: ${labels.searchChip}`} onClick={() => store.set({ quickFilter: '' })}><Icon name="close" size={12} /></button></span>}
      {state.filter.rules.map((r: FilterRule | FilterGroup, i) => {
        const text = describeFilter(store as GridStore, labels as any, r), own = r.id?.startsWith('col:') ? r.id.slice(4) : null;
        return <span key={r.id ?? i} role="listitem" className="hk-chip">
          <button type="button" className="hk-chip-text" title={text} onClick={e => own && props.columnFilters ? openColumnFilter(own, e.currentTarget) : setPanel({ kind: 'filters', at: anchorOf(e.currentTarget) })}>{text}</button>
          <button type="button" aria-label={`${labels.removeFilter}: ${text}`} onClick={() => store.set({ filter: { ...state.filter, rules: state.filter.rules.filter(x => x !== r) } })}><Icon name="close" size={12} /></button>
        </span>;
      })}
      </div><button type="button" className="hk-link" onClick={() => store.set({ filter: { join: 'and', rules: [] }, quickFilter: '' })}>{labels.clearAll}</button>
    </div>
  );
  const bulkOn = !!props.bulkActions?.length && store.selectedCount > 0;
  const actionButton = (a: { key?: string; label: string; icon?: string; tone?: ActionTone; iconOnly?: boolean }, tag: string, onClick: (el: Element) => void, off?: boolean | string) => (
    <button key={actKey(a)} type="button" className={`hk-abtn hk-tone-${a.tone ?? 'neutral'}${a.iconOnly ? ' hk-icon-only' : ''}`} data-action={actKey(a)} disabled={!!off || busy.has(tag)} aria-busy={busy.has(tag) || undefined}
      aria-label={a.iconOnly ? a.label : undefined} title={typeof off === 'string' ? off : a.iconOnly ? a.label : undefined} onClick={e => onClick(e.currentTarget)}>
      {busy.has(tag) ? <span className="hk-spin" /> : a.icon && <Icon name={a.icon} />}{!a.iconOnly && <span>{a.label}</span>}
    </button>
  );
  const toolbarButtons = props.toolbarActions?.map(a => actionButton(a, `tool\u0001${actKey(a)}`, () => perform(`tool\u0001${actKey(a)}`, () => a.run({ store })), a.disabled));
  const groupBar = props.groupBar && !store.opts.tree && !store.opts.source && !state.pivot.on && (
          <div className={`hk-groupbar${drop?.kind === 'group' ? ' hk-over' : ''}`}>
            {state.groupBy.length ? state.groupBy.map(k => <span key={k} className="hk-chip">{store.titleOf(k)}<button type="button" aria-label={`${labels.ungroup}: ${store.titleOf(k)}`} onClick={() => store.set({ groupBy: state.groupBy.filter(x => x !== k) })}><Icon name="close" size={12} /></button></span>) : <span>{labels.groupHint}</span>}
            {state.groupBy.length > 0 && <><button type="button" className="hk-link" onClick={() => store.expandAll(true)}>{labels.expandAll}</button><button type="button" className="hk-link" onClick={() => store.expandAll(false)}>{labels.collapseAll}</button></>}
          </div>
        );

  return (
    <ViewContext.Provider value={view}>
      <div ref={root} dir={dir} className={`hk ${flags} hk-${state.density} hk-shadow-${themeValue(theme, 'shadow')} hk-scroll-${themeValue(theme, 'scrollbar')}${props.listView ? ' hk-cards' : ''}${props.className ? ` ${props.className}` : ''}`} data-mode={dark ? 'dark' : 'light'} style={{ ...vars, height, colorScheme: dark ? 'dark' : 'light' } as CSSProperties} onKeyDown={onKey}>
        {theme.customCss && <style>{cleanCss(theme.customCss)}</style>}
        {props.title !== undefined && <div className="hk-titlebar"><h2 className="hk-title">{props.title}</h2><span className="hk-grow" />{toolbarButtons}</div>}
        {bulkOn ? (
          <div className="hk-toolbar hk-bulk" role="toolbar" aria-label={labels.actions}>
            <b aria-live="polite">{store.selectedCount.toLocaleString()} {labels.selected}</b>
            {props.bulkActions!.map(a => { const off = a.disabled?.(store.selectedRows()); return actionButton(a, `bulk\u0001${actKey(a)}`, el => runBulk(a, el), off); })}
            <span className="hk-grow" /><button type="button" className="hk-link" onClick={() => store.set({ selection: { mode: 'include', ids: [] } })}>{labels.clearSelection}</button>
          </div>
        ) : toolbar && (
          <div className="hk-toolbar" role="toolbar" aria-label={props.ariaLabel}>
            <label className="hk-search"><Icon name="search" /><QuickFilter store={store as GridStore} label={labels.search} /></label>
            {!props.listView && <>{tool('columns', 'columns', labels.columns, state.hidden.length)}{tool('filters', 'filter', labels.filters, filterCount)}{!store.opts.source && tool('pivot', 'pivot', labels.pivot)}{tool('export', 'export', labels.export)}{persistKey && tool('views', 'views', labels.views)}{tool('density', 'density', labels.density)}</>}
            {props.columns.some(c => c.editable) && <><button type="button" className="hk-btn" title={labels.undo} aria-label={labels.undo} disabled={!store.canUndo} onClick={() => store.undo()}><Icon name="undo" /></button><button type="button" className="hk-btn" title={labels.redo} aria-label={labels.redo} disabled={!store.canRedo} onClick={() => store.redo()}><Icon name="redo" /></button></>}
            <span className="hk-grow" />{groupBar}{props.toolbarEnd}{props.title === undefined && toolbarButtons}
          </div>
        )}
        {chips}
        {!toolbar && groupBar}
        {finding && <FindBar store={store as GridStore} labels={labels} onClose={() => { setFinding(false); store.find(null); focusGrid(); }} />}
        <div className="hk-frame">
          <div ref={scroller} className="hk-scroller" tabIndex={0} role={tree ? 'treegrid' : 'grid'} aria-label={props.ariaLabel ?? 'Data grid'} aria-rowcount={disp.total + 1} aria-colcount={L.all.length} aria-multiselectable="true" aria-busy={!!props.loading || store.remoteBusy > 0}
            aria-activedescendant={ui.active ? `${uid}-${ui.active.row < 0 ? 'h' : ui.active.row}-${ui.active.col}` : undefined}
            onPointerDown={onBodyDown} onClick={onBodyClick} onDoubleClick={e => { const at = cellAt(e.target as Element); if (at && !interactive(e.target)) openEditor(at.row, at.col); }}
            onContextMenu={e => { const at = cellAt(e.target as Element); if (!at || interactive(e.target)) return; e.preventDefault(); if (!norm.some(r => at.row >= r.r0 && at.row <= r.r1 && at.col >= r.c0 && at.col <= r.c1)) store.activate(at.row, at.col); setPanel({ kind: 'cell', at: { x: e.clientX, y: e.clientY }, row: at.row }); }}
            onBlur={e => { if (ui.edit && e.relatedTarget && !root.current!.contains(e.relatedTarget as Node)) store.commitEdit(); }}
            onCopy={e => onCopy(e)} onCut={e => onCopy(e, true)} onPaste={e => { if (interactive(e.target) || !ui.ranges.length) return; e.preventDefault(); store.paste(e.clipboardData.getData('text/plain')); }}>
            <div className="hk-sheet" style={{ width: rowW }}>
              {!props.listView && <div className="hk-head" role="rowgroup">
                {groupRows}
                <div role="row" aria-rowindex={1} className="hk-hrow" style={{ height: headH, width: rowW }}>{across(c => {
                  const k = c.col.key, s = state.sort.findIndex(x => x.key === k), desc = state.sort[s]?.desc, util = c.col.generated === 'utility', al = c.col.align ?? (c.col.type === 'number' ? 'end' : c.col.type === 'boolean' ? 'center' : 'start');
                  return (
                    <div key={k} id={`${uid}-h-${c.index}`} role="columnheader" aria-colindex={c.index + 1} aria-sort={s < 0 ? undefined : desc ? 'descending' : 'ascending'} title={c.col.description} data-h={k} onPointerDown={e => !util && headerDown(e, c)}
                      className={`hk-hcell hk-${al}${edge(c)}${direct(c.col) ? ' hk-hasf' : ''}${k === '__actions' ? ' hk-acthead' : ''}${ui.active?.row === -1 && ui.active.col === c.index ? ' hk-active' : ''}${drop?.kind === 'col' && drop.key === k ? (drop.after ? ' hk-drop-e' : ' hk-drop-s') : ''}`} style={stickyStyle(c)}>
                      {k === '__select' ? <input type="checkbox" aria-label={labels.selectAll} checked={store.allSelected} ref={el => { if (el) el.indeterminate = !store.allSelected && store.selectedCount > 0; }} onChange={() => store.selectAll(!store.allSelected)} /> : <>
                        <span className="hk-text">{c.col.renderHeader ? c.col.renderHeader(c.col) : c.col.title ?? k}</span>
                        {s >= 0 && <span className="hk-sort"><Icon name={desc ? 'down' : 'up'} size={13} />{state.sort.length > 1 && <small>{s + 1}</small>}</span>}
                        {direct(c.col) && <button type="button" tabIndex={-1} className={`hk-fbtn${store.columnFilter(k) ? ' hk-on' : ''}`} aria-label={`${labels.filterColumn}: ${c.col.title ?? k}`} aria-pressed={!!store.columnFilter(k)} aria-haspopup="dialog" title={labels.filterColumn} onClick={e => openColumnFilter(k, e.currentTarget)}><Icon name="filter" /></button>}
                        {!util && c.col.generated !== 'pivot' && <button type="button" tabIndex={-1} className="hk-hbtn" aria-label={`${labels.menu}: ${c.col.title ?? k}`} onClick={e => setPanel({ kind: 'column', at: anchorOf(e.currentTarget), column: c.col })}><Icon name={store.columnFilter(k) && !props.columnFilters ? 'filter' : 'more'} /></button>}
                        {c.col.resizable !== false && <i className="hk-resize" onDoubleClick={() => autosize(c)} />}
                      </>}
                    </div>
                  );
                })}</div>
                {filterH > 0 && <div role="row" className="hk-hrow" style={{ height: filterH, width: rowW }}>{across(c => {
                  const r = store.columnFilter(c.col.key), op = c.col.options ? 'anyOf' : c.col.type === 'number' || c.col.type === 'date' || c.col.type === 'boolean' ? 'equals' : 'contains';
                  return <div key={c.col.key} role="gridcell" className={`hk-hcell hk-hfilter${edge(c)}`} style={stickyStyle(c)}>{c.col.filterable !== false && !c.col.generated && c.col.type !== 'sparkline' && (c.col.type === 'number' ? <NumberFilter store={store as GridStore} column={c.col} rule={r} /> : <ValueInput compact column={c.col} op={r?.op ?? op} value={r?.value} onChange={v => store.setColumnFilter(c.col.key, v === '' ? null : { op, value: op === 'anyOf' ? [v] : v })} />)}</div>;
                })}</div>}
                {topPins.length > 0 && <div className="hk-pins">{pins(topPins, 'top')}</div>}
              </div>}
              <div className="hk-canvas" role="rowgroup" style={{ height: map.height }}>
                <div ref={win} className="hk-window">{rows}{drop?.kind === 'row' && <i className="hk-dropline" style={{ top: metrics.offset(+drop.key) - origin + (drop.after ? metrics.height(+drop.key) : 0) }} />}</div>
              </div>
              {(endPins.length > 0 || totals) && <div className="hk-foot" role="rowgroup">{pins(endPins, 'bottom')}{totals && <div role="row" className="hk-row hk-total" style={{ position: 'relative', height: base, width: rowW }}>{across(c => {
                const v = totals[c.col.key], firstData = L.all.find(x => x.col.generated !== 'utility'), fn = c.col.generated === 'pivot' ? c.col.key.split(':').pop() : state.summaries[c.col.key];
                return <div key={c.col.key} role="gridcell" aria-colindex={c.index + 1} data-total={c.col.key} className={`hk-cell hk-${c.col.align ?? (c.col.type === 'number' ? 'end' : 'start')}${edge(c)}`} style={stickyStyle(c)}>{v !== undefined ? <span className="hk-text">{!c.col.generated && <small>{fn} </small>}{store.aggregateText(c.col.key, v, fn)}</span> : c === firstData ? labels.total : null}</div>;
              })}</div>}</div>}
            </div>
          </div>
          {!count && !props.loading && !store.remoteBusy && !store.remoteError && <div className="hk-empty"><p>{filtered ? labels.noMatches : labels.noRows}</p>{filtered && <button type="button" onClick={() => store.set({ filter: { join: 'and', rules: [] }, quickFilter: '' })}>{labels.clearFilters}</button>}</div>}
          {(props.loading || (store.remoteBusy > 0 && !count)) && <div className="hk-empty" role="status"><span className="hk-spin" />{labels.loading}</div>}
        </div>
        {(ui.notice || store.remoteError) && <div className="hk-notice" role="alert"><span>{ui.notice ?? store.remoteError}</span>{store.remoteError && !ui.notice && <button type="button" onClick={() => store.retry()}>{labels.retry}</button>}</div>}
        {statusBar && (
          <div className="hk-status">
            <span>{filtered && !store.opts.source && disp.matched !== store.rows.length ? `${disp.matched.toLocaleString()} ${labels.of} ` : ''}{store.rows.length.toLocaleString()} {labels.rows}</span>
            {store.selectedCount > 0 && <span>{store.selectedCount.toLocaleString()} {labels.selected}</span>}
            <span className="hk-grow" />
            {stats && <span className="hk-stats" aria-live="polite">{stats.count ? <>{labels.sum} <b>{n2.format(stats.sum)}</b> {labels.avg} <b>{n2.format(stats.avg)}</b> {labels.min} <b>{n2.format(stats.min)}</b> {labels.max} <b>{n2.format(stats.max)}</b> </> : null}{labels.count} <b>{stats.cells.toLocaleString()}</b></span>}
            {state.pageSize > 0 && props.pager !== 'simple' && <Pager page={state.page} count={store.pageCount} size={state.pageSize} total={disp.total} sizes={pageSizes} labels={labels} onPage={n => store.set({ page: n })} onSize={n => store.set({ pageSize: n })} />}
            {state.pageSize > 0 && props.pager === 'simple' && <span className="hk-pager">
              <select className="hk-input" aria-label={labels.perPage} value={state.pageSize} onChange={e => store.set({ pageSize: +e.target.value })}>{[...new Set([...pageSizes, state.pageSize])].sort((a, b) => a - b).map(n => <option key={n}>{n}</option>)}</select>
              <button type="button" className="hk-btn hk-flip" aria-label={labels.previous} disabled={state.page <= 0} onClick={() => store.set({ page: state.page - 1 })}><Icon name="chevron" /></button>
              <span>{labels.page} {Math.min(state.page + 1, store.pageCount)} {labels.of2} {store.pageCount}</span>
              <button type="button" className="hk-btn" aria-label={labels.next} disabled={state.page >= store.pageCount - 1} onClick={() => store.set({ page: state.page + 1 })}><Icon name="chevron" /></button>
            </span>}
          </div>
        )}
        {ghost && <div className="hk-ghost" style={{ left: ghost.x + 12, top: ghost.y + 12 }}>{ghost.text}</div>}
        {chart && <QuickChart onClose={() => setChart(false)} />}
        {panel && <Popover key={panel.kind + (panel.column?.key ?? '') + (panel.row ?? '')} at={panel.at} width={{ filters: 560, pivot: 300, columns: 300, views: 300, column: 260, colfilter: 300, confirm: 280 }[panel.kind as string]}
          title={['filters', 'pivot', 'columns', 'views', 'colfilter'].includes(panel.kind)} role={panel.kind === 'confirm' ? 'alertdialog' : undefined}
          label={panel.kind === 'colfilter' ? `${labels.filterColumn}: ${panel.column!.title ?? panel.column!.key}` : panel.kind === 'confirm' ? panel.confirm!.label : panel.kind === 'rowactions' ? labels.actions : panel.kind === 'tags' ? panel.column!.title ?? panel.column!.key : labels[panel.kind === 'column' || panel.kind === 'cell' ? 'menu' : panel.kind]} onClose={() => setPanel(null)}>
          {panel.kind === 'colfilter' && <ColumnFilterPanel column={panel.column!} onDone={() => setPanel(null)} />}
          {panel.kind === 'confirm' && <div className="hk-panel hk-confirm"><p>{panel.confirm!.text}</p><footer><span className="hk-grow" /><button type="button" onClick={() => setPanel(null)}>{labels.cancel}</button><button type="button" className={panel.confirm!.tone === 'danger' ? 'hk-primary hk-danger-btn' : 'hk-primary'} onClick={() => { const c = panel.confirm!; setPanel(null); c.run(); }}>{panel.confirm!.label}</button></footer></div>}
          {panel.kind === 'rowactions' && (() => { const d = store.at(panel.row!); if (d?.kind !== 'row') return null; const at = panel.at; return <Menu onDone={() => setPanel(null)} items={actionItems(d.row, () => at, panel.values ? undefined : splitActions(d.row).menu)} />; })()}
          {panel.kind === 'tags' && <ul className="hk-taglist">{panel.values!.map((v, i) => <li key={i}><span className="hk-tag">{v}</span></li>)}</ul>}
          {panel.kind === 'columns' && <ColumnsPanel />}{panel.kind === 'filters' && <FilterPanel />}{panel.kind === 'pivot' && <PivotPanel />}{panel.kind === 'views' && <ViewsPanel storageKey={persistKey!} />}
          {panel.kind === 'density' && <Menu onDone={() => setPanel(null)} items={(['compact', 'standard', 'comfortable'] as Density[]).map(d => ({ label: labels[d], checked: state.density === d, run: () => store.set({ density: d }) }))} />}
          {panel.kind === 'export' && <Menu onDone={() => setPanel(null)} items={[...(['xlsx', 'csv', 'json', 'md'] as const).map(k => ({ label: { xlsx: 'Excel (.xlsx)', csv: 'CSV', json: 'JSON', md: 'Markdown' }[k], run: () => void exportGrid(store as GridStore, k) })), '-', { label: labels.print, run: () => printGrid(store as GridStore) }]} />}
          {panel.kind === 'column' && <ColumnMenu column={panel.column!} onDone={() => setPanel(null)} onAutosize={() => autosize(L.byKey.get(panel.column!.key)!)} />}
          {panel.kind === 'cell' && <Menu onDone={() => setPanel(null)} items={cellMenu()} />}
        </Popover>}
      </div>
    </ViewContext.Provider>
  );
}

function QuickFilter({ store, label }: { store: GridStore; label: string }) {
  const [text, setText] = useState(store.state.quickFilter), outside = store.state.quickFilter, sent = useRef(outside);
  useEffect(() => { if (outside !== sent.current) { sent.current = outside; setText(outside); } }, [outside]);
  useEffect(() => { if (text === sent.current) return; const t = setTimeout(() => { sent.current = text; store.set({ quickFilter: text }); }, 160); return () => clearTimeout(t); }, [text, store]);
  return <input type="search" placeholder={label} aria-label={label} value={text} onChange={e => setText(e.target.value)} />;
}

const OPS: Record<string, string> = { '>=': 'gte', '<=': 'lte', '>': 'gt', '<': 'lt', '=': 'equals', '!': 'notEquals' };
/** Number filter that understands `>100`, `<=5` and `10-20`. */
function NumberFilter({ store, column, rule }: { store: GridStore; column: Column; rule: any }) {
  const [text, setText] = useState('');
  useEffect(() => { if (!rule) setText(''); }, [rule]);
  return <input className="hk-input" aria-label={column.title ?? column.key} placeholder={'>10, 5-20'} value={text} onChange={e => {
    const t = e.target.value; setText(t);
    const r = /^\s*(-?[\d.]+)\s*-\s*(-?[\d.]+)\s*$/.exec(t), m = /^\s*(>=|<=|>|<|=|!)?\s*(-?[\d.,]+)\s*$/.exec(t);
    if (r) store.setColumnFilter(column.key, { op: 'between', value: [r[1], r[2]] }); else if (m) store.setColumnFilter(column.key, { op: OPS[m[1] ?? '='], value: m[2] }); else if (rule) { store.setColumnFilter(column.key, null); setText(t); }
  }} />;
}

function FindBar({ store, labels: L, onClose }: { store: GridStore; labels: Labels; onClose(): void }) {
  const [q, setQ] = useState(store.ui.find?.query ?? ''), f = store.ui.find;
  useEffect(() => { const t = setTimeout(() => { if ((store.ui.find?.query ?? '') !== q) store.find(q); }, 150); return () => clearTimeout(t); }, [q, store]);
  return (
    <div className="hk-find" role="search">
      <Icon name="search" /><input autoFocus className="hk-input" aria-label={L.find} placeholder={L.find} value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); store.findNext(e.shiftKey ? -1 : 1); } if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }} />
      <span aria-live="polite">{f?.query ? `${f.at + 1} ${L.of} ${f.matches.length.toLocaleString()}${f.matches.length >= 5000 ? '+' : ''}` : ''}</span>
      <button type="button" className="hk-btn" aria-label={`${L.find} ↑`} onClick={() => store.findNext(-1)}><Icon name="up" /></button><button type="button" className="hk-btn" aria-label={`${L.find} ↓`} onClick={() => store.findNext(1)}><Icon name="down" /></button><button type="button" className="hk-btn" aria-label={L.close} onClick={onClose}><Icon name="close" /></button>
    </div>
  );
}

/** Page buttons around the current page, with the first and last always shown. */
export function pageList(page: number, count: number, room = 7): (number | null)[] {
  if (count <= room) return Array.from({ length: count }, (_, i) => i);
  const inner = room - 2, run = (from: number, n: number) => Array.from({ length: n }, (_, i) => from + i);
  if (page < inner - 1) return [...run(0, inner), null, count - 1];
  if (page > count - inner) return [0, null, ...run(count - inner, inner)];
  const mid = room - 4;
  return [0, null, ...run(page - (mid >> 1), mid), null, count - 1];
}
function Pager({ page, count, size, total, sizes, labels: L, onPage, onSize }: { page: number; count: number; size: number; total: number; sizes: number[]; labels: Labels; onPage(n: number): void; onSize(n: number): void }) {
  const from = total ? page * size + 1 : 0, to = Math.min(total, (page + 1) * size), f = (n: number) => n.toLocaleString();
  return (
    <span className="hk-pager hk-pages">
      <label className="hk-perpage"><span>{L.perPage}</span><select className="hk-input" aria-label={L.perPage} value={size} onChange={e => onSize(+e.target.value)}>{[...new Set([...sizes, size])].sort((a, b) => a - b).map(n => <option key={n}>{n}</option>)}</select></label>
      <span className="hk-range" aria-live="polite">{f(from)}–{f(to)} {L.of} {f(total)}</span>
      <nav className="hk-pagenav" aria-label={L.page}>
        <button type="button" className="hk-btn hk-flip" aria-label={L.previous} disabled={page <= 0} onClick={() => onPage(page - 1)}><Icon name="chevron" /></button>
        {pageList(page, count).map((n, i) => n === null ? <span key={`g${i}`} className="hk-gap" aria-hidden="true">…</span>
          : <button key={n} type="button" className="hk-pnum" aria-label={`${L.goToPage} ${n + 1}`} aria-current={n === page ? 'page' : undefined} onClick={() => onPage(n)}>{f(n + 1)}</button>)}
        <button type="button" className="hk-btn" aria-label={L.next} disabled={page >= count - 1} onClick={() => onPage(page + 1)}><Icon name="chevron" /></button>
      </nav>
    </span>
  );
}
