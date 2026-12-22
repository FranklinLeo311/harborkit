import { createContext, createElement, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { GridStore } from '../core';

/** Layout effects cannot run on a server, and React 18 warns about them there. */
export const useIsoLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

export function usePrefersDark() {
  return useSyncExternalStore(f => { const m = matchMedia('(prefers-color-scheme: dark)'); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, () => matchMedia('(prefers-color-scheme: dark)').matches, () => false);
}

export const DEFAULT_LABELS = {
  search: 'Search all columns', findColumn: 'Find a column', columns: 'Columns', filters: 'Filters', pivot: 'Pivot', export: 'Export', views: 'Views', find: 'Find', undo: 'Undo', redo: 'Redo', density: 'Density',
  compact: 'Compact', standard: 'Standard', comfortable: 'Comfortable', noRows: 'No rows to show', noMatches: 'No rows match the filters', clearFilters: 'Clear filters', loading: 'Loading', retry: 'Try again',
  sortAsc: 'Sort ascending', sortDesc: 'Sort descending', sortClear: 'Clear sort', pinLeft: 'Pin to start', pinRight: 'Pin to end', unpin: 'Unpin', groupBy: 'Group by this column', ungroup: 'Stop grouping', autosize: 'Fit to content', hide: 'Hide column', summary: 'Summary', none: 'None', values: 'Choose values', menu: 'Column menu',
  showAll: 'Show all', hideAll: 'Hide all', addRule: 'Add rule', addGroup: 'Add group', remove: 'Remove', all: 'all', any: 'any', match: 'Match', ofThese: 'of these', apply: 'Apply', clear: 'Clear',
  groupHint: 'Drag a column here to group', expandAll: 'Expand all', collapseAll: 'Collapse all', rows: 'rows', of: 'of', selected: 'selected', sum: 'Sum', avg: 'Average', min: 'Min', max: 'Max', count: 'Count',
  page: 'Page', previous: 'Previous page', next: 'Next page', perPage: 'Rows per page', copy: 'Copy', pinTop: 'Pin row to top', pinBottom: 'Pin row to bottom', unpinRow: 'Unpin row', clearCells: 'Clear cells', chart: 'Chart selection', close: 'Close', total: 'Total',
  usePivot: 'Pivot mode', pivotRows: 'Rows', pivotColumns: 'Columns', pivotValues: 'Values', add: 'Add', saveView: 'Save view', viewName: 'View name', reset: 'Reset view', print: 'Print', selectAll: 'Select all rows', selectRow: 'Select row', toggleDetail: 'Toggle details', dragRow: 'Drag to move row', of2: 'of', yes: 'Yes', no: 'No', from: 'From', to: 'To', bar: 'Bars', line: 'Lines', noNumbers: 'Select cells that contain numbers to draw a chart.',
  actions: 'Actions', moreActions: 'More actions', confirm: 'Confirm', cancel: 'Cancel', working: 'Working', filterColumn: 'Filter', condition: 'Condition', valuesTab: 'Values', and: 'And', or: 'Or', applyFilter: 'Apply', resetFilter: 'Reset', selectAllValues: 'Select all',
  clearSelection: 'Clear selection', activeFilters: 'Active filters', removeFilter: 'Remove filter', clearAll: 'Clear all', searchChip: 'Search', showing: 'Showing', goToPage: 'Page', moreValues: 'more', moveUp: 'Move up', moveDown: 'Move down', blank: '(blank)',
  op_contains: 'contains', op_notContains: 'does not contain', op_equals: 'is', op_notEquals: 'is not', op_startsWith: 'starts with', op_endsWith: 'ends with', op_matches: 'matches pattern', op_gt: 'more than', op_gte: 'at least', op_lt: 'less than', op_lte: 'at most', op_between: 'between', op_lastDays: 'in the last (days)', op_empty: 'is blank', op_notEmpty: 'is not blank', op_anyOf: 'is any of', op_noneOf: 'is none of',
};
export type Labels = typeof DEFAULT_LABELS;

export interface View { store: GridStore; labels: Labels; root: React.RefObject<HTMLDivElement | null>; rtl: boolean }
export const ViewContext = createContext<View>(null!);
export const useView = () => useContext(ViewContext);

// Hand-drawn on a 16px grid, 1.5px round strokes.
const PATHS: Record<string, string> = {
  up: 'M8 13V3.5M4 7l4-3.7L12 7', down: 'M8 3v9.5M4 9l4 3.7L12 9', chevron: 'M6 3.5 10.5 8 6 12.5', more: 'M8 3.2v.1M8 8v.1M8 12.8v.1', close: 'm4 4 8 8m0-8-8 8',
  columns: 'M2.5 3h11v10h-11zM6.2 3v10M9.8 3v10', filter: 'M2.5 4h11M4.8 8h6.4M7 12h2', pivot: 'M2.5 2.5h11v11h-11zM2.5 6.2h11M6.2 2.5v11', export: 'M8 2.5v7M5 7l3 3 3-3M3 12.8h10', search: 'M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10.4 10.4l3.1 3.1',
  edit: 'M10.4 3.2 12.8 5.6 6 12.4H3.6V10zM9 4.6l2.4 2.4', trash: 'M3 4.5h10M6.4 4.5V3h3.2v1.5M4.6 4.5l.6 8.5h5.6l.6-8.5M6.8 7v3.6M9.2 7v3.6', eye: 'M1.8 8S4 3.8 8 3.8 14.2 8 14.2 8 12 12.2 8 12.2 1.8 8 1.8 8zM8 9.8a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z',
  copy: 'M5.5 5.5h7v7h-7zM3.5 10.5v-7h7', refresh: 'M13 8a5 5 0 1 1-1.5-3.6M13 2.6v2.8h-2.8', check: 'm3.5 8.5 3 3 6-7', pinned: 'M6 2.5h4M7 2.5v4L4.5 9h7L9 6.5v-4M8 9v4.5', dots: 'M3.2 8h.1M8 8h.1M12.8 8h.1', mail: 'M2.5 4h11v8h-11zM2.5 4.5 8 9l5.5-4.5', link: 'M7 9a2.5 2.5 0 0 0 3.5 0l2-2A2.5 2.5 0 0 0 9 3.5L8.2 4.3M9 7a2.5 2.5 0 0 0-3.5 0l-2 2A2.5 2.5 0 0 0 7 12.5l.8-.8', lock: 'M4 7.5h8v6H4zM5.8 7.5V5.2a2.2 2.2 0 0 1 4.4 0v2.3',
  pinStart: 'M3 3v10M6.5 8H13M9.5 5l-3 3 3 3', pinEnd: 'M13 3v10M9.5 8H3M6.5 5l3 3-3 3',
  undo: 'M6 3 3 6l3 3M3.2 6h5.6a3.7 3.7 0 0 1 0 7.4H6', redo: 'm10 3 3 3-3 3M12.8 6H7.2a3.7 3.7 0 0 0 0 7.4H10', views: 'M4 2.5h8v11L8 10.4 4 13.5z', density: 'M3 3.5h10M3 8h10M3 12.5h10', grip: 'M6 4v.1M10 4v.1M6 8v.1M10 8v.1M6 12v.1M10 12v.1', plus: 'M8 3.5v9M3.5 8h9', chart: 'M3 13V7.5M8 13V3M13 13V9.5',
};
/** A built-in grid icon; any other name, such as `tabler:bell`, is drawn by the kit's `hk-icon` element when the page has loaded it. */
export const Icon = ({ name, size = 16 }: { name: string; size?: number }) => !PATHS[name]
  ? createElement('hk-icon', { class: 'hk-icon', name, size: String(size), 'aria-hidden': 'true', style: { width: size, height: size } })
  : <svg className="hk-icon" width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={name === 'grip' || name === 'more' || name === 'dots' ? 2.2 : 1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>;

export type Anchor = { x: number; y: number; h?: number };
export const anchorOf = (el: Element): Anchor => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.bottom + 4, h: r.height + 8 }; };

/** Floating panel kept inside the window; closes on Escape or an outside press and returns focus. */
export function Popover({ at, onClose, children, label, width, title, role = 'dialog' }: { title?: boolean; at: Anchor; onClose(): void; children: ReactNode; label: string; width?: number; role?: string }) {
  const { root } = useView(), ref = useRef<HTMLDivElement>(null), [pos, setPos] = useState({ left: at.x, top: at.y });
  const close = useRef(onClose); close.current = onClose;
  useLayoutEffect(() => {
    const place = () => {
      const r = ref.current!.getBoundingClientRect(), below = at.y + r.height <= innerHeight - 8;
      setPos({ left: Math.max(8, Math.min(at.x, innerWidth - r.width - 8)), top: below ? at.y : Math.max(8, at.y - r.height - (at.h ?? 0)) });
    };
    place();
    const ro = new ResizeObserver(place); ro.observe(ref.current!);
    return () => ro.disconnect();
  }, [at.x, at.y, at.h]);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, el = ref.current!;
    (el.querySelector<HTMLElement>('[autofocus],[data-autofocus],button:not(:disabled),input,select') ?? el).focus({ preventScroll: true });
    const out = (e: PointerEvent) => { if (!el.contains(e.target as Node)) close.current(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close.current(); } };
    document.addEventListener('pointerdown', out, true); el.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', out, true); el.removeEventListener('keydown', key); if (el.contains(document.activeElement) || document.activeElement === document.body) before?.focus({ preventScroll: true }); };
  }, []);
  return createPortal(<div ref={ref} className="hk-pop" role={role} aria-label={label} tabIndex={-1} style={{ ...pos, width }}>{title && <h3>{label}</h3>}{children}</div>, root.current!);
}

export type MenuItem = { label: string; icon?: string; run(): void; disabled?: boolean; checked?: boolean; danger?: boolean; title?: string } | '-';
export function Menu({ items, onDone }: { items: MenuItem[]; onDone(): void }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div className="hk-menu" role="menu" ref={ref} onKeyDown={e => {
      const all = [...ref.current!.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')], i = all.indexOf(document.activeElement as HTMLButtonElement);
      const to = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : null;
      if (to !== null) { e.preventDefault(); all[(to + all.length) % all.length]?.focus(); }
    }}>
      {items.map((m, i) => m === '-' ? <hr key={i} /> : (
        <button key={i} type="button" role={m.checked === undefined ? 'menuitem' : 'menuitemradio'} aria-checked={m.checked} disabled={m.disabled} title={m.title} className={m.danger ? 'hk-danger' : undefined} onClick={() => { onDone(); m.run(); }}>
          <span className="hk-menu-icon">{m.checked ? '✓' : m.icon && <Icon name={m.icon} />}</span>{m.label}
        </button>
      ))}
    </div>
  );
}
