import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DataGrid, ThemeEditor, themeVars, usePrefersDark, type Column, type GridStore, type GridTheme } from '../src/react';
import '../src/styles.css';
import './demo.css';
import { lots, rng, stages, type Lot } from './data';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const columns: Column<Lot>[] = [
  { key: 'lot', title: 'Lot', width: 110, editable: true, validate: v => (String(v ?? '').trim() ? null : 'A lot needs a name') },
  { key: 'roaster', title: 'Roaster', width: 160, editable: true },
  { key: 'origin', title: 'Origin', width: 130, editable: true },
  { key: 'stage', title: 'Stage', type: 'select', options: stages, width: 130, editable: true, tones: { Roasting: 'warn', Packed: 'info', Shipped: 'good' } },
  { key: 'kilos', title: 'Kilos', type: 'number', width: 160, editable: true, dataBar: true, flash: true, validate: v => (v !== null && v < 0 ? 'Cannot be negative' : null) },
  { key: 'price', title: 'Price / kg', type: 'number', width: 120, editable: true, format: v => (v == null ? '' : money.format(v)), colorScale: ['#fbf1dc', '#e8b06a'] },
  { key: 'value', title: 'Value', type: 'number', width: 130, value: r => (r.kilos ?? 0) * r.price, format: v => money.format(v) },
  { key: 'due', title: 'Due', type: 'date', width: 130, editable: true },
  { key: 'organic', title: 'Organic', type: 'boolean', width: 100, editable: true },
  { key: 'trend', title: 'Demand', type: 'sparkline', sparkline: 'area', width: 150 },
  { key: 'notes', title: 'Notes', width: 240, editable: true },
];
const groups = [{ title: 'Coffee', children: ['lot', 'roaster', 'origin'] }, { title: 'Commercial', children: ['kilos', 'price', 'value'] }];
const expose = (s: GridStore<any> | null) => { (window as any).grid = s; };

function Orders({ theme, dir }: { theme: GridTheme; dir: 'ltr' | 'rtl' }) {
  const rows = useMemo(() => lots(5000), []);
  return <DataGrid<Lot> apiRef={expose} ariaLabel="Coffee lots" rows={rows} columns={columns} columnGroups={groups} theme={theme} dir={dir} height="100%" checkboxes rowNumbers rowReorder headerFilters groupBar persistKey="hk-demo"
    detail={r => <div><b>{r.lot}</b> from {r.origin}, roasted by {r.roaster}. {r.notes || 'No notes.'}</div>} detailHeight={90} initialState={{ pinned: { left: ['lot'], right: [] } }} />;
}
interface Part { id: number; parent: number | null; name: string; owner: string; hours: number | null; lazy?: boolean }
function Tree({ theme }: { theme: GridTheme }) {
  const rows = useMemo<Part[]>(() => [...['Roof', 'Frame', 'Kitchen'].map((name, i) => ({ id: i + 1, parent: null, name, owner: ['Ada', 'Bo', 'Cy'][i], hours: null })), ...[[1, 'Slates', 30], [1, 'Battens', 12], [2, 'Posts', 44], [2, 'Beams', 51], [3, 'Cabinets', 25]].map(([parent, name, hours], i) => ({ id: 10 + i, parent: +parent, name: String(name), owner: 'Di', hours: +hours })), { id: 99, parent: null, name: 'Garden (loads on open)', owner: 'Ed', hours: null, lazy: true }], []);
  const tree = useMemo(() => ({ getParentId: (r: Part) => r.parent, label: (r: Part) => r.name, title: 'Task', hasChildren: (r: Part) => !!r.lazy, loadChildren: (r: Part) => new Promise<Part[]>(ok => setTimeout(() => ok([{ id: 100, parent: r.id, name: 'Beds', owner: 'Ed', hours: 9 }]), 300)) }), []);
  const cols = useMemo<Column<Part>[]>(() => [{ key: 'owner', title: 'Owner' }, { key: 'hours', title: 'Hours', type: 'number' }], []);
  return <DataGrid<Part> apiRef={expose} rows={rows} columns={cols} tree={tree} theme={theme} height="100%" checkboxes initialState={{ summaries: { hours: 'sum' } }} />;
}
function Server({ theme }: { theme: GridTheme }) {
  const all = useMemo(() => lots(20000), []), calls = useRef(0), [n, setN] = useState(0), fail = useRef(false);
  const source = useMemo(() => ({ blockSize: 100, getRows: async (q: any) => {
    setN(++calls.current); await new Promise(r => setTimeout(r, 120));
    if (fail.current) { fail.current = false; throw new Error('The server did not answer'); }
    const { GridStore: S } = await import('../src/core'), s = new S<Lot>({ rows: all, columns, initialState: { sort: q.sort, filter: q.filter, quickFilter: q.quickFilter } }), m = s.matchedRows();
    return { rows: Array.from(m.subarray(q.start, q.end), i => all[i]), total: m.length };
  } }), [all]);
  return <DataGrid<Lot> apiRef={expose} columns={columns} source={source} theme={theme} height="100%" headerFilters toolbarEnd={<><button onClick={() => { fail.current = true; (window as any).grid.refresh(); }}>Fail next call</button><span data-calls>{n} requests</span></>} />;
}
function Big({ theme }: { theme: GridTheme }) {
  const rows = useMemo(() => lots(1_000_000, false), []), cols = useMemo(() => columns.filter(c => c.key !== 'trend'), []);
  return <DataGrid<Lot> apiRef={expose} rows={rows} columns={cols} theme={theme} height="100%" checkboxes />;
}
function Live({ theme }: { theme: GridTheme }) {
  const rows = useMemo(() => lots(2000), []), store = useRef<GridStore<Lot> | null>(null), [on, setOn] = useState(true);
  useEffect(() => { if (!on) return; const r = rng(3), t = setInterval(() => store.current?.transact({ update: Array.from({ length: 40 }, () => ({ id: 1 + Math.floor(r() * 60), kilos: Math.round(r() * 900) })) }), 400); return () => clearInterval(t); }, [on]);
  return <DataGrid<Lot> apiRef={s => { store.current = s; expose(s); }} rows={rows} columns={columns} theme={theme} height="100%" toolbarEnd={<button onClick={() => setOn(!on)}>{on ? 'Pause' : 'Resume'}</button>} />;
}
function Cards({ theme }: { theme: GridTheme }) {
  const rows = useMemo(() => lots(3000), []), card = useMemo(() => ({ height: 86, render: (r: Lot) => <div className="card"><div><b>{r.lot}</b><span className={`hk-badge hk-tone-${{ Roasting: 'warn', Packed: 'info', Shipped: 'good' }[r.stage] ?? 'neutral'}`}>{r.stage}</span></div><div><small>{r.roaster}</small><small>{r.kilos ?? 0} kg, due {r.due}</small></div></div> }), []);
  return <div style={{ maxWidth: 440, height: '100%', margin: '0 auto' }}><DataGrid<Lot> apiRef={expose} rows={rows} columns={columns} listView={card} theme={theme} height="100%" /></div>;
}
function Text({ theme }: { theme: GridTheme }) {
  const rows = useMemo(() => Array.from({ length: 2000 }, (_, i) => ({ id: i, kind: ['Alpha', 'Beta', 'Gamma'][Math.floor(i / 3) % 3], a: i % 5 ? `Row ${i}` : 'Spans two columns', b: `b${i}`, body: 'Text that wraps onto more lines. '.repeat(1 + (i % 6)) })), []);
  const cols = useMemo<Column[]>(() => [{ key: 'kind', title: 'Kind', mergeRows: true }, { key: 'a', title: 'A', colSpan: r => (r.id % 5 ? 1 : 2) }, { key: 'b', title: 'B' }, { key: 'body', title: 'Body', width: 340, wrap: true }], []);
  return <DataGrid apiRef={expose} rows={rows} columns={cols} rowHeight="auto" theme={theme} height="100%" />;
}
const PAGES: Record<string, [string, (p: any) => any]> = { orders: ['Everything', Orders], tree: ['Tree data', Tree], server: ['Server rows', Server], big: ['1,000,000 rows', Big], live: ['Live updates', Live], cards: ['Cards', Cards], text: ['Auto height and spans', Text] };

function App() {
  const [page, setPage] = useState(location.hash.slice(1) || 'orders'), [theme, setTheme] = useState<GridTheme>({}), [edit, setEdit] = useState(false), [dir, setDir] = useState<'ltr' | 'rtl'>('ltr');
  useEffect(() => { const f = () => setPage(location.hash.slice(1) || 'orders'); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const prefers = usePrefersDark(), dark = theme.mode === 'dark' || (theme.mode !== 'light' && prefers);
  const Page = (PAGES[page] ?? PAGES.orders)[1];
  return <div className="app" style={{ ...themeVars(theme, dark), colorScheme: dark ? 'dark' : 'light' } as React.CSSProperties}><nav><strong>HarborKit</strong>{Object.entries(PAGES).map(([k, [t]]) => <a key={k} href={`#${k}`} aria-current={page === k ? 'page' : undefined}>{t}</a>)}<span /><a href="./components.html">Components</a><button onClick={() => setDir(dir === 'ltr' ? 'rtl' : 'ltr')}>{dir === 'ltr' ? 'Right to left' : 'Left to right'}</button><button aria-pressed={edit} onClick={() => setEdit(!edit)}>Appearance</button></nav>
    <main><div className="stage"><Page key={page} theme={theme} dir={dir} /></div>{edit && <aside><ThemeEditor value={theme} onChange={setTheme} /></aside>}</main></div>;
}
createRoot(document.getElementById('root')!).render(<App />);
