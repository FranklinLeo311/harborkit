import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { DataGrid as Mui, useGridApiRef } from '@mui/x-data-grid';
import { DataGrid } from '../../dist/react/index.js';
import '../../dist/styles.css';
const q = new URLSearchParams(location.search), n = +(q.get('n') ?? 100000), who = q.get('grid');
const rows = Array.from({ length: n }, (_, i) => ({ id: i, name: `Lot ${(i * 7919) % n}`, ...Object.fromEntries(Array.from({ length: 10 }, (_, k) => [`c${k}`, (i * (k + 3) * 2654435761 % 100000) / 100])) }));
const keys = ['name', ...Array.from({ length: 10 }, (_, k) => `c${k}`)];
const ours = keys.map(key => ({ key, title: key, type: key === 'name' ? 'text' : 'number', width: 130 })) as any, mui = keys.map(field => ({ field, type: field === 'name' ? 'string' : 'number', width: 130 })) as any;
function M() { const api = useGridApiRef(); (window as any).act = { sort: (f: string) => api.current!.setSortModel([{ field: f, sort: 'asc' }]), filter: (v: string) => api.current!.setFilterModel({ items: [{ field: 'name', operator: 'contains', value: v }] }) }; return <Mui apiRef={api} rows={rows} columns={mui} initialState={{ pagination: { paginationModel: { pageSize: 100 } } }} />; }
const opts = { pageSize: 100 };
function G() { return <DataGrid height={700} rows={rows} columns={ours} initialState={opts} apiRef={(s: any) => { if (s) (window as any).act = { sort: (f: string) => s.set({ sort: [{ key: f }] }), filter: (v: string) => s.set({ filter: { join: 'and', rules: [{ key: 'name', op: 'contains', value: v }] } }) }; }} />; }
const t = performance.now(); flushSync(() => createRoot(document.getElementById('root')!).render(who === 'mui' ? <M /> : <G />));
requestAnimationFrame(() => setTimeout(() => { (window as any).mounted = performance.now() - t; }));
