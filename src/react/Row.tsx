import { memo, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { formatValue, isBlank, optionLabel, optionValue, readValue, toIsoDay, type Column, type DisplayRow, type EditState, type GridStore, type LaidColumn, type Layout } from '../core';
import { Icon, useIsoLayoutEffect, type Labels } from './ui';

export interface RowProps {
  store: GridStore; d: DisplayRow; index: number; y: number; h: number; auto: boolean; layout: Layout; c0: number; c1: number;
  active: number; ranges: string; fill: number; edit: EditState | null; selected: boolean; open: boolean; detailOpen: boolean; busy: boolean; find: string; hit: string; merged: string;
  labels: Labels; detail?(row: any): ReactNode; uid: string; width: number; pinned?: boolean; rev: number;
  /** Row action buttons and the More menu's actions. */
  actions?(row: any): { inline: ActionLike[]; menu: ActionLike[] };
  /** Keys of this row's actions that are running, joined by `|`. */
  acting: string;
}
export interface ActionLike { key?: string; label: string; icon?: string; tone?: string; disabled?(row: any): boolean | string }
const same = (a: RowProps, b: RowProps) => {
  for (const k in b) {
    if (k === 'd') {
      const x: any = a.d, y: any = b.d;
      if (x.kind !== y.kind || x.id !== y.id || x.row !== y.row || x.node !== y.node || x.depth !== y.depth || x.index !== y.index) return false;
    } else if ((a as any)[k] !== (b as any)[k]) return false;
  }
  return true;
};
export const stickyStyle = (c: LaidColumn, width = c.width): CSSProperties => ({ width, ...(c.pin === 'left' ? { insetInlineStart: c.sticky } : c.pin === 'right' ? { insetInlineEnd: c.sticky } : null) });

function Highlight({ text, find }: { text: string; find: string }) {
  if (!find) return <>{text}</>;
  const i = text.toLowerCase().indexOf(find.toLowerCase());
  return i < 0 ? <>{text}</> : <>{text.slice(0, i)}<mark>{text.slice(i, i + find.length)}</mark>{text.slice(i + find.length)}</>;
}
function Spark({ values, kind = 'line' }: { values: number[]; kind?: 'line' | 'bar' | 'area' }) {
  const n = values.length; if (!n) return null;
  let lo = Math.min(...values), hi = Math.max(...values); if (kind !== 'line') { lo = Math.min(0, lo); hi = Math.max(0, hi); }
  const y = (v: number) => 18 - ((v - lo) / (hi - lo || 1)) * 16, x = (i: number) => (n > 1 ? (i / (n - 1)) * 98 + 1 : 50);
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  return (
    <svg className="hk-spark" viewBox="0 0 100 20" preserveAspectRatio="none" role="img" aria-label={values.join(', ')}>
      {kind === 'bar' ? values.map((v, i) => <rect key={i} x={(i * 100) / n + 0.5} width={Math.max(0.5, 100 / n - 1)} y={Math.min(y(v), y(0))} height={Math.max(0.5, Math.abs(y(v) - y(0)))} />) : <>{kind === 'area' && <path className="hk-area" d={`${line}L${x(n - 1)} 18L${x(0)} 18Z`} />}<path d={line} vectorEffect="non-scaling-stroke" /></>}
    </svg>
  );
}
function scaleColor(c: Column, v: number, store: GridStore) {
  const { min, max } = store.columnRange(c.key), s = c.colorScale!, t = max > min ? (v - min) / (max - min) : 0.5, p = t * (s.length - 1), i = Math.min(s.length - 2, Math.floor(p));
  return s.length < 2 ? s[0] : `color-mix(in oklab, ${s[i + 1]} ${((p - i) * 100).toFixed(1)}%, ${s[i]})`;
}

function Editor({ store, edit, column: c, row, main }: { store: GridStore; edit: EditState; column: Column; row: any; main: boolean }) {
  const ref = useRef<any>(null), value = edit.draft[c.key], error = edit.errors[c.key], set = (v: any) => store.setDraft(c.key, v);
  useIsoLayoutEffect(() => {
    if (!main) return;
    const el = ref.current ?? null; if (!el) return;
    el.focus({ preventScroll: true });
    // Typing replaced the value, so keep the caret after the first character.
    if (el.select && !edit.seeded) el.select(); else if (el.setSelectionRange && el.type === 'text') el.setSelectionRange(el.value.length, el.value.length);
  }, []);
  const common = { ref, 'aria-label': c.title ?? c.key, 'aria-invalid': !!error || undefined, title: error };
  let body: ReactNode;
  if (c.editor) body = c.editor({ value, row, column: c, error, setValue: set, commit: () => store.commitEdit(), cancel: () => store.cancelEdit() });
  else if (c.type === 'boolean') body = <input {...common} type="checkbox" checked={!!value} onChange={e => set(e.target.checked)} />;
  else if (c.options) body = <select {...common} value={isBlank(value) ? '' : String(value)} onChange={e => { const o = c.options!.find(o => String(optionValue(o)) === e.target.value); set(o === undefined ? null : optionValue(o)); }}><option value="" />{c.options.map(o => <option key={String(optionValue(o))} value={String(optionValue(o))}>{optionLabel(o)}</option>)}</select>;
  else body = <input {...common} type={c.type === 'date' ? 'date' : 'text'} inputMode={c.type === 'number' ? 'decimal' : undefined} value={value ?? ''} onChange={e => set(e.target.value)} />;
  return <span className="hk-editor">{body}{error && <span className="hk-error" role="alert">{error}</span>}</span>;
}

export const Row = memo(function Row(p: RowProps) {
  const { store, d, index, layout: L, labels: T } = p, ref = useRef<HTMLDivElement>(null);
  const row: any = d.kind === 'row' ? d.row : null, node = d.kind === 'group' ? d.node : d.kind === 'row' ? d.node : undefined, last = useRef(row);
  useEffect(() => {
    const before = last.current; last.current = row;
    if (!row || !before || before === row) return;
    for (const { col } of L.all) {
      if (!col.flash || col.generated) continue;
      const a = readValue(col, before), b = readValue(col, row);
      if (a !== b) ref.current?.querySelector(`[data-k="${CSS.escape(col.key)}"]`)?.animate([{ backgroundColor: typeof a === 'number' && b < a ? 'color-mix(in srgb, var(--hk-danger) 35%, transparent)' : 'color-mix(in srgb, var(--hk-accent) 35%, transparent)' }, { backgroundColor: 'transparent' }], { duration: 700 });
    }
  }, [row]);
  useIsoLayoutEffect(() => { if (p.auto && d.kind === 'row' && ref.current) measure(store, d.id, ref.current.offsetHeight); });

  const style: CSSProperties = { [p.pinned ? 'position' : 'top']: p.pinned ? 'relative' : p.y, [p.auto && d.kind === 'row' ? 'minHeight' : 'height']: p.h, width: p.width };
  if (d.kind === 'detail') return <div className="hk-row hk-detail" role="row" aria-rowindex={index + 2} style={style} data-r={index}><div role="gridcell" aria-colspan={L.all.length}>{p.detail?.(d.row)}</div></div>;

  const boxes = p.ranges ? p.ranges.split('|').map(r => r.split(',').map(Number)) : [];
  const cell = (c: LaidColumn, width = c.width) => {
    const { col } = c, k = c.index, cls = ['hk-cell']; let css: CSSProperties = stickyStyle(c, width), content: ReactNode = null;
    if (c.pin) cls.push(c.pin === 'left' ? 'hk-pl' : 'hk-pr');
    if (c.pin === 'left' && k === L.left.length - 1) cls.push('hk-edge-l'); if (c.pin === 'right' && k === L.all.length - L.right.length) cls.push('hk-edge-r');
    if (p.active === k) cls.push('hk-active');
    for (const [a, b, top, bottom] of boxes) if (k >= a && k <= b) { cls.push('hk-in'); if (k === a) cls.push('hk-bl'); if (k === b) cls.push('hk-br'); if (top) cls.push('hk-bt'); if (bottom) cls.push('hk-bb'); }
    const align = col.align ?? (col.type === 'number' ? 'end' : col.type === 'boolean' ? 'center' : 'start'); if (align !== 'start') cls.push(`hk-${align}`);
    if (d.kind === 'loading') content = col.generated === 'utility' ? null : <span className="hk-bone" />;
    else if (col.key === '__select') {
      const leaves = d.kind === 'group' ? d.node.leaves : null, on = leaves ? leaves.every(i => store.isSelected(store.idOf(store.rows[i]))) : p.selected;
      content = <input type="checkbox" tabIndex={-1} aria-label={T.selectRow} checked={on} disabled={row && !store.canSelect(row)} readOnly data-select ref={el => { if (el && leaves) el.indeterminate = !on && leaves.some(i => store.isSelected(store.idOf(store.rows[i]))); }} />;
    } else if (col.key === '__num') content = p.pinned ? null : store.display().pageStart + index + 1;
    else if (col.key === '__actions') {
      const acts = row && p.actions?.(row), running = p.acting ? p.acting.split('|') : [];
      content = acts && <span className="hk-acts">
        {acts.inline.map((a: ActionLike) => {
          const k = a.key ?? a.label, off = a.disabled?.(row), working = running.includes(k);
          return <button key={k} type="button" tabIndex={-1} data-act={k} className={`hk-act hk-tone-${a.tone ?? 'neutral'}${a.icon ? ' hk-act-icon' : ''}`} aria-label={a.label} title={typeof off === 'string' ? off : a.label} disabled={!!off} aria-busy={working || undefined}>{working ? <span className="hk-spin" /> : a.icon ? <Icon name={a.icon} /> : a.label}</button>;
        })}
        {acts.menu.length > 0 && <button type="button" tabIndex={-1} data-actmore className="hk-act hk-act-icon" aria-label={T.moreActions} title={T.moreActions} aria-haspopup="menu"><Icon name="dots" /></button>}
      </span>;
    }
    else if (col.key === '__drag') content = row && <span className="hk-grip" data-drag title={T.dragRow}><Icon name="grip" /></span>;
    else if (col.key === '__detail') content = row && <button type="button" tabIndex={-1} className={`hk-twist${p.detailOpen ? ' hk-open' : ''}`} aria-label={T.toggleDetail} aria-expanded={p.detailOpen} data-detail><Icon name="chevron" /></button>;
    else if (col.generated === 'group') {
      const kids = node && (node.children?.length || (d.kind === 'group' && !store.state.pivot.on && !store.opts.tree) || (row && store.opts.tree?.hasChildren?.(row)));
      css = { ...css, '--hk-depth': d.depth } as CSSProperties; cls.push('hk-tree');
      content = node && <>{kids ? <button type="button" tabIndex={-1} className={`hk-twist${p.open ? ' hk-open' : ''}`} aria-label={node.label} aria-expanded={p.open} data-toggle>{p.busy ? <span className="hk-spin" /> : <Icon name="chevron" />}</button> : <i className="hk-twist" />}<span className="hk-text">{node.label}</span>{d.kind === 'group' && <small>{node.leaves.length.toLocaleString()}</small>}</>;
    } else if (d.kind === 'group' || col.generated === 'pivot') content = store.aggregateText(col.key, node?.agg[col.key], col.generated === 'pivot' ? col.key.split(':').pop() : undefined);
    else {
      const value = readValue(col, row), fromKids = isBlank(value) && node?.agg[col.key] !== undefined;
      if (p.edit && col.key in p.edit.draft) { cls.push('hk-editing'); content = <Editor store={store} edit={p.edit} column={col} row={row} main={p.edit.key === col.key} />; }
      else {
        const text = fromKids ? store.aggregateText(col.key, node!.agg[col.key]) : formatValue(col, value, row);
        if (col.className) cls.push(col.className); if (col.wrap || p.auto) cls.push('hk-wrap');
        for (const r of col.rules ?? []) if (r.when(value, row)) { if (r.className) cls.push(r.className); if (r.style) css = { ...css, ...r.style }; }
        if (col.colorScale && typeof value === 'number') cls.push('hk-tinted');
        if (p.merged && p.merged.includes(`|${col.key}<`)) cls.push('hk-merge-up'); if (p.merged && p.merged.includes(`|${col.key}>`)) cls.push('hk-merge-down');
        if (p.hit === col.key) cls.push('hk-hit');
        if (col.render) content = col.render({ value, text, row, id: d.id, column: col });
        else if (col.type === 'sparkline' && Array.isArray(value)) content = <Spark values={value} kind={col.sparkline} />;
        else if (col.type === 'tags' && Array.isArray(value)) {
          const all = text ? text.split(', ') : [], tone = (i: number) => col.tones?.[String(value[i])];
          // One line: the first value and a +N button that lists the rest. `wrap` shows every value.
          content = col.wrap || p.auto ? <span className="hk-tags hk-tags-all">{all.map((x, i) => <span key={i} className={`hk-tag${tone(i) ? ` hk-tone-${tone(i)}` : ''}`}><Highlight text={x} find={p.find} /></span>)}</span>
            : <span className="hk-tags">{all.length > 0 && <span className={`hk-tag${tone(0) ? ` hk-tone-${tone(0)}` : ''}`}><Highlight text={all[0]} find={p.find} /></span>}{all.length > 1 && <button type="button" tabIndex={-1} className="hk-more" data-tags title={all.join(', ')} aria-label={`${all.length - 1} ${T.moreValues}: ${all.slice(1).join(', ')}`}>+{all.length - 1}</button>}</span>;
        }
        else if (col.type === 'boolean') content = isBlank(value) ? null : <span className={value ? 'hk-yes' : 'hk-no'} role="img" aria-label={value ? T.yes : T.no}>{value ? '✓' : '–'}</span>;
        else if (col.tones && text) content = <span className={`hk-badge hk-tone-${col.tones[String(value)] ?? 'neutral'}`}><span className="hk-text"><Highlight text={text} find={p.find} /></span></span>;
        else content = <span className="hk-text"><Highlight text={text} find={p.find} /></span>;
        if (col.dataBar && typeof value === 'number') {
          const o = typeof col.dataBar === 'object' ? col.dataBar : {}, r = o.min === undefined || o.max === undefined ? store.columnRange(col.key) : { min: 0, max: 0 }, lo = o.min ?? Math.min(0, r.min), hi = o.max ?? r.max;
          content = <><span className="hk-bars"><i className="hk-bar" style={{ width: `${Math.max(0, Math.min(1, (value - lo) / (hi - lo || 1))) * 100}%`, background: o.color }} /></span>{content}</>;
        }
        if (col.colorScale && typeof value === 'number') content = <><i className="hk-tint" style={{ background: `color-mix(in oklab, ${scaleColor(col, value, store)} var(--hk-tint-mix), var(--hk-bg))` }} />{content}</>;
      }
    }
    return <div key={col.key} id={`${p.uid}-${p.pinned ? 'p' : ''}${index}-${k}`} role={col.key === '__num' ? 'rowheader' : 'gridcell'} aria-colindex={k + 1} aria-selected={cls.includes('hk-in') || undefined} className={cls.join(' ')} style={css} data-c={k} data-k={col.key}>{content}{p.fill === k && <i className="hk-fill" data-fill />}</div>;
  };
  // A spanning cell that starts left of the window still has to cover the part in view.
  const center: ReactNode[] = [], spans = row && L.center.some(c => c.col.colSpan), from = spans ? Math.max(0, p.c0 - 6) : p.c0;
  let start = -1;
  for (let i = from; i <= p.c1 && i < L.center.length;) {
    const c = L.center[i], n = Math.max(1, Math.min(L.center.length - i, (row && c.col.colSpan?.(row)) || 1));
    if (i + n > p.c0) { if (start < 0) start = c.x; let w = 0; for (let k = i; k < i + n; k++) w += L.center[k].width; center.push(cell(c, w)); if (i + n - 1 > p.c1) { const e = L.center[i + n - 1]; center.push(<i key="pad" className="hk-pad" style={{ width: L.centerWidth - e.x - e.width }} />); } }
    i += n;
    if (i > p.c1 && i < L.center.length && center[center.length - 1] && (center[center.length - 1] as any).key !== 'pad') center.push(<i key="pad" className="hk-pad" style={{ width: L.centerWidth - L.center[i].x }} />);
  }
  return (
    <div ref={ref} role="row" aria-rowindex={index + 2} aria-selected={p.selected || undefined} aria-level={node ? d.depth + 1 : undefined} aria-expanded={node?.children ? p.open : undefined} data-r={p.pinned ? undefined : index} data-id={String(d.id)}
      className={`hk-row${d.kind === 'group' ? ' hk-group' : ''}${p.selected ? ' hk-selected' : ''}${index % 2 ? ' hk-odd' : ''}`} style={style}>
      {L.left.map(c => cell(c))}{start > 0 && <i className="hk-pad" style={{ width: start }} />}{center}<i className="hk-grow" />{L.right.map(c => cell(c))}
    </div>
  );
}, same);

const pending = new Map<GridStore, [string | number, number][]>();
function measure(store: GridStore, id: string | number, h: number) {
  const list = pending.get(store);
  if (list) { list.push([id, h]); return; }
  pending.set(store, [[id, h]]);
  queueMicrotask(() => { const l = pending.get(store)!; pending.delete(store); store.setMeasured(l); });
}
export { toIsoDay };
