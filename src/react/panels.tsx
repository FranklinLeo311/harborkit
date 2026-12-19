import { useMemo, useState } from 'react';
import { AGGREGATES, OPERATORS, isGroup, optionLabel, optionValue, readValue, isBlank, tableOf, toCsv, toJson, toMarkdown, toXlsx, type Column, type FilterGroup, type FilterRule, type GridStore } from '../core';
import { Icon, Menu, useView } from './ui';

export function save(data: BlobPart, name: string, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
export async function exportGrid(store: GridStore, kind: 'xlsx' | 'csv' | 'json' | 'md', name = 'export') {
  if (kind === 'xlsx') save(await toXlsx(store), `${name}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  // The byte-order mark makes Excel read the file as UTF-8.
  if (kind === 'csv') save('﻿' + toCsv(store), `${name}.csv`, 'text/csv;charset=utf-8');
  if (kind === 'json') save(toJson(store), `${name}.json`, 'application/json');
  if (kind === 'md') save(toMarkdown(store), `${name}.md`, 'text/markdown');
}
export function printGrid(store: GridStore) {
  const t = tableOf(store), f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;width:0;height:0;border:0'; document.body.append(f);
  const d = f.contentDocument!, table = d.createElement('table');
  const style = d.createElement('style');
  style.textContent = 'table{border-collapse:collapse;font:11px system-ui}td,th{border:1px solid #bbb;padding:3px 6px;text-align:left}thead{display:table-header-group}tr{break-inside:avoid}.b{font-weight:600}';
  d.head.append(style);
  const line = (cells: string[], tag: 'td' | 'th', to: HTMLElement, cls = '') => { const tr = d.createElement('tr'); tr.className = cls; for (const c of cells) { const x = d.createElement(tag); x.textContent = c; tr.append(x); } to.append(tr); };
  line(t.columns.map(c => c.title ?? c.key), 'th', table.createTHead());
  const body = table.createTBody(); t.rows.forEach(r => line(r.cells.map(c => c.text), 'td', body, r.bold ? 'b' : ''));
  d.body.append(table);
  f.contentWindow!.onafterprint = () => f.remove();
  f.contentWindow!.print();
}

export function ColumnsPanel() {
  const { store, labels: L } = useView(), [q, setQ] = useState(''), hidden = new Set(store.state.hidden);
  const list = store.orderedColumns().filter(c => c.hideable !== false && (c.title ?? c.key).toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="hk-panel">
      <input className="hk-input" data-autofocus placeholder={L.findColumn} aria-label={L.findColumn} value={q} onChange={e => setQ(e.target.value)} />
      <div className="hk-list">{list.map(c => <label key={c.key}><input type="checkbox" checked={!hidden.has(c.key)} onChange={e => store.hideColumn(c.key, !e.target.checked)} />{c.title ?? c.key}</label>)}</div>
      <footer><button type="button" onClick={() => store.set({ hidden: [] })}>{L.showAll}</button><button type="button" onClick={() => store.set({ hidden: store.orderedColumns().filter(c => c.hideable !== false).map(c => c.key) })}>{L.hideAll}</button></footer>
    </div>
  );
}

/** Checklist of the distinct values in a column. */
export function FacetList({ column, value, onChange }: { column: Column; value: any[] | undefined; onChange(v: any[] | undefined): void }) {
  const { store, labels: L } = useView(), [q, setQ] = useState('');
  const facets = useMemo(() => store.opts.source ? (column.options ?? []).map(o => ({ value: String(optionValue(o)), label: optionLabel(o), count: 0 })) : store.facets(column.key), [store, column]);
  const on = new Set((value ?? []).map(String)), shown = facets.filter(f => f.label.toLowerCase().includes(q.toLowerCase())).slice(0, 200);
  return (
    <div className="hk-facets">
      <input className="hk-input" placeholder={L.values} aria-label={L.values} value={q} onChange={e => setQ(e.target.value)} />
      <div className="hk-list">{shown.map(f => (
        <label key={f.value}><input type="checkbox" checked={on.has(f.value)} onChange={e => { const n = new Set(on); if (e.target.checked) n.add(f.value); else n.delete(f.value); onChange(n.size ? [...n] : undefined); }} /><span>{f.label}</span>{f.count > 0 && <small>{f.count.toLocaleString()}</small>}</label>
      ))}</div>
    </div>
  );
}

export function ValueInput({ column, op, value, onChange, compact }: { column: Column; op: string; value: any; onChange(v: any): void; compact?: boolean }) {
  const { labels: L } = useView(), name = `${column.title ?? column.key}`;
  if (op === 'empty' || op === 'notEmpty') return null;
  if ((op === 'anyOf' || op === 'noneOf') && !compact) return <FacetList column={column} value={value} onChange={onChange} />;
  const type = op === 'lastDays' ? 'number' : column.type === 'number' ? 'number' : column.type === 'date' ? 'date' : 'text';
  if (op === 'between') { const v = Array.isArray(value) ? value : ['', '']; return <span className="hk-pair">{[0, 1].map(i => <input key={i} className="hk-input" type={type} aria-label={`${name} ${i ? L.to : L.from}`} value={v[i] ?? ''} onChange={e => onChange(i ? [v[0], e.target.value] : [e.target.value, v[1]])} />)}</span>; }
  if (column.type === 'boolean' || (column.options && (op === 'equals' || op === 'notEquals' || compact))) {
    const opts = column.type === 'boolean' ? [{ value: 'true', label: L.yes }, { value: 'false', label: L.no }] : column.options!.map(o => ({ value: String(optionValue(o)), label: optionLabel(o) }));
    return <select className="hk-input" aria-label={name} value={Array.isArray(value) ? value[0] ?? '' : value ?? ''} onChange={e => onChange(e.target.value)}><option value="" />{opts.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
  }
  return <input className="hk-input" type={type} aria-label={name} data-set={value ? '' : undefined} value={value ?? ''} onChange={e => onChange(e.target.value)} />;
}

function GroupEditor({ group, onChange, onRemove }: { group: FilterGroup; onChange(g: FilterGroup): void; onRemove?(): void }) {
  const { store, labels: L } = useView(), cols = store.orderedColumns().filter(c => c.filterable !== false);
  const put = (i: number, r: FilterRule | FilterGroup | null) => onChange({ ...group, rules: r ? group.rules.map((x, k) => (k === i ? r : x)) : group.rules.filter((_, k) => k !== i) });
  const fresh = (): FilterRule => ({ key: cols[0].key, op: OPERATORS[cols[0].type ?? 'text'][0] });
  return (
    <div className="hk-rules">
      <div className="hk-rule">{L.match}<select className="hk-input" aria-label={L.match} value={group.join} onChange={e => onChange({ ...group, join: e.target.value as 'and' })}><option value="and">{L.all}</option><option value="or">{L.any}</option></select>{L.ofThese}{onRemove && <button type="button" className="hk-btn" aria-label={L.remove} onClick={onRemove}><Icon name="close" /></button>}</div>
      {group.rules.map((r, i) => {
        if (isGroup(r)) return <GroupEditor key={i} group={r} onChange={g => put(i, g)} onRemove={() => put(i, null)} />;
        const c = store.column(r.key) ?? cols[0];
        return (
          <div key={i} className="hk-rule">
            <select className="hk-input" aria-label={L.columns} value={r.key} onChange={e => { const n = store.column(e.target.value)!; put(i, { key: n.key, op: OPERATORS[n.type ?? 'text'][0] }); }}>{cols.map(x => <option key={x.key} value={x.key}>{x.title ?? x.key}</option>)}</select>
            <select className="hk-input" aria-label={L.filters} value={r.op} onChange={e => put(i, { ...r, op: e.target.value as any, value: undefined })}>{OPERATORS[c.type ?? 'text'].map(o => <option key={o} value={o}>{L[`op_${o}`]}</option>)}</select>
            <ValueInput column={c} op={r.op} value={r.value} onChange={value => put(i, { ...r, value })} />
            <button type="button" className="hk-btn" aria-label={L.remove} onClick={() => put(i, null)}><Icon name="close" /></button>
          </div>
        );
      })}
      <footer><button type="button" onClick={() => onChange({ ...group, rules: [...group.rules, fresh()] })}>{L.addRule}</button><button type="button" onClick={() => onChange({ ...group, rules: [...group.rules, { join: group.join === 'and' ? 'or' : 'and', rules: [fresh()] }] })}>{L.addGroup}</button></footer>
    </div>
  );
}
export function FilterPanel() {
  const { store, labels: L } = useView();
  return <div className="hk-panel"><GroupEditor group={store.state.filter} onChange={filter => store.set({ filter })} />{store.state.filter.rules.length > 0 && <footer><button type="button" onClick={() => store.set({ filter: { join: 'and', rules: [] } })}>{L.clearFilters}</button></footer>}</div>;
}

export function PivotPanel() {
  const { store, labels: L } = useView(), p = store.state.pivot, cols = store.orderedColumns().filter(c => c.type !== 'sparkline');
  const set = (x: Partial<typeof p>) => store.set({ pivot: { ...p, ...x } });
  const fns = [...Object.keys(AGGREGATES), ...Object.keys(store.opts.aggregates ?? {})];
  const dims = (which: 'rows' | 'columns', title: string) => (
    <section><h4>{title}</h4>
      {p[which].map(k => <span key={k} className="hk-chip">{store.titleOf(k)}<button type="button" aria-label={`${L.remove} ${store.titleOf(k)}`} onClick={() => set({ [which]: p[which].filter(x => x !== k) })}><Icon name="close" size={12} /></button></span>)}
      <select className="hk-input" aria-label={`${L.add}: ${title}`} value="" onChange={e => set({ [which]: [...p[which], e.target.value] })}><option value="">{L.add}</option>{cols.filter(c => c.groupable !== false && !p.rows.includes(c.key) && !p.columns.includes(c.key)).map(c => <option key={c.key} value={c.key}>{c.title ?? c.key}</option>)}</select>
    </section>
  );
  return (
    <div className="hk-panel">
      <label className="hk-switch"><input type="checkbox" data-autofocus checked={p.on} onChange={e => set({ on: e.target.checked })} />{L.usePivot}</label>
      {dims('rows', L.pivotRows)}{dims('columns', L.pivotColumns)}
      <section><h4>{L.pivotValues}</h4>
        {p.values.map((v, i) => <div key={i} className="hk-rule">{store.titleOf(v.key)}<select className="hk-input" aria-label={`${L.summary} ${store.titleOf(v.key)}`} value={v.fn} onChange={e => set({ values: p.values.map((x, k) => (k === i ? { ...x, fn: e.target.value } : x)) })}>{fns.map(f => <option key={f}>{f}</option>)}</select><button type="button" className="hk-btn" aria-label={L.remove} onClick={() => set({ values: p.values.filter((_, k) => k !== i) })}><Icon name="close" /></button></div>)}
        <select className="hk-input" aria-label={`${L.add}: ${L.pivotValues}`} value="" onChange={e => set({ values: [...p.values, { key: e.target.value, fn: store.column(e.target.value)?.type === 'number' ? 'sum' : 'count' }] })}><option value="">{L.add}</option>{cols.map(c => <option key={c.key} value={c.key}>{c.title ?? c.key}</option>)}</select>
      </section>
    </div>
  );
}

export function ColumnMenu({ column: c, onDone, onAutosize }: { column: Column; onDone(): void; onAutosize(): void }) {
  const { store, labels: L } = useView(), s = store.state, sort = s.sort.find(x => x.key === c.key), others = s.sort.filter(x => x.key !== c.key);
  const pin = s.pinned.left.includes(c.key) ? 'left' : s.pinned.right.includes(c.key) ? 'right' : null, grouped = s.groupBy.includes(c.key), rule = store.columnFilter(c.key);
  return (
    <div className="hk-panel">
      <Menu onDone={onDone} items={[
        ...(c.sortable !== false ? [
          { label: L.sortAsc, icon: 'up', checked: sort && !sort.desc ? true : undefined, run: () => store.set({ sort: [...others, { key: c.key }] }) },
          { label: L.sortDesc, icon: 'down', checked: sort?.desc ? true : undefined, run: () => store.set({ sort: [...others, { key: c.key, desc: true }] }) },
          ...(sort ? [{ label: L.sortClear, run: () => store.set({ sort: others }) }] : []), '-' as const] : []),
        ...(c.pinnable !== false ? [
          ...(pin !== 'left' ? [{ label: L.pinLeft, run: () => store.pinColumn(c.key, 'left') }] : []),
          ...(pin !== 'right' ? [{ label: L.pinRight, run: () => store.pinColumn(c.key, 'right') }] : []),
          ...(pin ? [{ label: L.unpin, run: () => store.pinColumn(c.key, null) }] : []), '-' as const] : []),
        ...(c.groupable !== false && !store.opts.tree && !store.opts.source && !c.generated ? [{ label: grouped ? L.ungroup : L.groupBy, run: () => store.set({ groupBy: grouped ? s.groupBy.filter(k => k !== c.key) : [...s.groupBy, c.key] }) }] : []),
        { label: L.autosize, run: onAutosize },
        ...(c.hideable !== false ? [{ label: L.hide, run: () => store.hideColumn(c.key) }] : []),
      ]} />
      {!c.generated && !store.opts.source && <label className="hk-rule">{L.summary}<select className="hk-input" value={s.summaries[c.key] ?? ''} onChange={e => { const m = { ...s.summaries }; if (e.target.value) m[c.key] = e.target.value; else delete m[c.key]; store.set({ summaries: m }); }}><option value="">{L.none}</option>{[...Object.keys(AGGREGATES), ...Object.keys(store.opts.aggregates ?? {})].map(f => <option key={f}>{f}</option>)}</select></label>}
      {c.filterable !== false && !c.generated && c.type !== 'sparkline' && <FacetList column={c} value={rule?.op === 'anyOf' ? rule.value : undefined} onChange={v => store.setColumnFilter(c.key, v ? { op: 'anyOf', value: v } : null)} />}
    </div>
  );
}

export function ViewsPanel({ storageKey }: { storageKey: string }) {
  const { store, labels: L } = useView(), key = `${storageKey}:views`, [name, setName] = useState('');
  const [views, setViews] = useState<Record<string, any>>(() => { try { return JSON.parse(localStorage.getItem(key) ?? '{}'); } catch { return {}; } });
  const keep = (v: Record<string, any>) => { setViews(v); try { localStorage.setItem(key, JSON.stringify(v)); } catch { store.setUi({ notice: 'This browser did not allow the view to be saved.' }); } };
  return (
    <div className="hk-panel">
      {Object.keys(views).map(n => <div key={n} className="hk-rule"><button type="button" className="hk-link" onClick={() => store.importState(views[n])}>{n}</button><button type="button" className="hk-btn" aria-label={`${L.remove} ${n}`} onClick={() => { const v = { ...views }; delete v[n]; keep(v); }}><Icon name="close" /></button></div>)}
      <form className="hk-rule" onSubmit={e => { e.preventDefault(); if (!name.trim()) return; const { selection: _s, page: _p, ...rest } = store.exportState(); keep({ ...views, [name.trim()]: rest }); setName(''); }}><input className="hk-input" data-autofocus placeholder={L.viewName} aria-label={L.viewName} value={name} onChange={e => setName(e.target.value)} /><button type="submit">{L.saveView}</button></form>
      <footer><button type="button" onClick={() => store.importState(store.opts.initialState ?? {})}>{L.reset}</button></footer>
    </div>
  );
}

/** A quick look at the selected cells: the first text column labels the points, number columns become series. */
export function QuickChart({ onClose }: { onClose(): void }) {
  const { store, labels: L } = useView(), [kind, setKind] = useState<'bar' | 'line'>('bar');
  const [data] = useState(() => {
    const r = store.ui.ranges[store.ui.ranges.length - 1];
    if (!r) return null;
    const [a, b] = [Math.min(r.r0, r.r1), Math.max(r.r0, r.r1)], cols = store.layout().all.slice(Math.min(r.c0, r.c1), Math.max(r.c0, r.c1) + 1).map(c => c.col);
    const lines: any[] = []; for (let i = a; i <= b && lines.length < 200; i++) { const d = store.at(i); if (d?.kind === 'row' || d?.kind === 'group') lines.push(d); }
    const get = (d: any, c: Column) => c.generated === 'group' ? d.node?.label : d.kind === 'group' ? d.node.agg[c.key] : c.generated ? null : readValue(c, d.row);
    const nums = cols.filter(c => c.generated !== 'utility' && lines.some(d => typeof get(d, c) === 'number')), tag = cols.find(c => c.generated !== 'utility' && !nums.includes(c));
    return { labels: lines.map((d, i) => (tag ? String(get(d, tag) ?? '') : String(a + i + 1))), series: nums.slice(0, 6).map(c => ({ title: c.title ?? c.key, values: lines.map(d => { const v = get(d, c); return typeof v === 'number' && !isBlank(v) ? v : null; }) })) };
  });
  const W = 640, H = 260, P = { l: 56, r: 12, t: 12, b: 34 }, all = data?.series.flatMap(s => s.values.filter((v): v is number => v !== null)) ?? [];
  const lo = Math.min(0, ...all), hi = Math.max(0, ...all), span = hi - lo || 1, raw = span / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map(m => m * mag).find(s => s >= raw)!;
  const y0 = Math.floor(lo / step) * step, y1 = Math.ceil(hi / step) * step || step, n = data?.labels.length ?? 0, bw = (W - P.l - P.r) / Math.max(1, n);
  const y = (v: number) => P.t + (1 - (v - y0) / (y1 - y0)) * (H - P.t - P.b), x = (i: number) => P.l + bw * (i + 0.5), fmt = new Intl.NumberFormat(undefined, { notation: 'compact' });
  return (
    <div className="hk-chart" role="dialog" aria-label={L.chart}>
      <header><b>{L.chart}</b><span className="hk-grow" />{(['bar', 'line'] as const).map(k => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{L[k]}</button>)}<button type="button" className="hk-btn" aria-label={L.close} onClick={onClose}><Icon name="close" /></button></header>
      {!data?.series.length ? <p>{L.noNumbers}</p> : <>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={data.series.map(s => s.title).join(', ')}>
          {Array.from({ length: Math.round((y1 - y0) / step) + 1 }, (_, i) => y0 + i * step).map(v => <g key={v}><line className="hk-axis" x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} /><text x={P.l - 6} y={y(v) + 4} textAnchor="end">{fmt.format(v)}</text></g>)}
          {data.labels.map((t, i) => (i % Math.ceil(n / 8) === 0 ? <text key={i} x={x(i)} y={H - 12} textAnchor="middle">{t.length > 12 ? `${t.slice(0, 11)}…` : t}</text> : null))}
          {data.series.map((s, k) => kind === 'bar'
            ? s.values.map((v, i) => v === null ? null : <rect key={`${k}-${i}`} className={`hk-s${k}`} x={P.l + bw * i + bw * 0.12 + (bw * 0.76 * k) / data.series.length} width={Math.max(1, (bw * 0.76) / data.series.length - 1)} y={Math.min(y(v), y(0))} height={Math.max(1, Math.abs(y(v) - y(0)))}><title>{`${data.labels[i]} · ${s.title}: ${v.toLocaleString()}`}</title></rect>)
            : <path key={k} className={`hk-l${k}`} d={s.values.map((v, i) => (v === null ? '' : `${i && s.values[i - 1] !== null ? 'L' : 'M'}${x(i)} ${y(v)}`)).join('')} />)}
        </svg>
        {data.series.length > 1 && <footer>{data.series.map((s, k) => <span key={k}><i className={`hk-k${k}`} />{s.title}</span>)}</footer>}
      </>}
    </div>
  );
}
