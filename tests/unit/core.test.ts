import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { GridStore, RowMetrics, ScrollMap, extendSeries, fromTsv, radixOrder, rankStrings, toCsv, toTsv, toXlsx, type Column } from '../../src/core';

const columns: Column[] = [
  { key: 'name', editable: true },
  { key: 'team', type: 'select', options: ['Red', 'Blue', 'Green'], editable: true },
  { key: 'qty', type: 'number', editable: true, validate: v => (v < 0 ? 'No negatives' : null) },
  { key: 'day', type: 'date', editable: true },
  { key: 'note' },
];
const rows = () => [
  { id: 1, name: 'item 10', team: 'Red', qty: 5, day: '2026-01-05', note: 'x' },
  { id: 2, name: 'Item 2', team: 'Blue', qty: null, day: '2026-02-01', note: '=1+1' },
  { id: 3, name: 'alpha', team: 'Red', qty: -0, day: '2025-12-31', note: '' },
  { id: 4, name: 'Beta', team: 'Green', qty: 12.5, day: null, note: 'a,b' },
  { id: 5, name: 'beta', team: 'Blue', qty: 7, day: '2026-01-20', note: 'he said "hi"' },
];
const make = (o: any = {}) => new GridStore({ rows: rows(), columns, ...o });
const ids = (s: GridStore) => Array.from({ length: s.count }, (_, i) => s.at(i)!.id);
const col = (s: GridStore, k: string) => s.layout(900).byKey.get(k)!.index;

describe('sorting', () => {
  it('radix order matches a stable comparison sort, negatives and infinities included', () => {
    const n = 20000, keys = Float64Array.from({ length: n }, (_, i) => (i % 997 === 0 ? Infinity : Math.round((Math.random() - 0.5) * 2000) / 4));
    const seq = Uint32Array.from({ length: n }, (_, i) => i);
    expect(Array.from(radixOrder(keys, seq))).toEqual(Array.from(seq).sort((a, b) => (keys[a] === keys[b] ? a - b : keys[a] < keys[b] ? -1 : 1)));
  });
  it('ranks text case-insensitively with natural numbers', () => {
    const r = rankStrings(['item 10', 'Item 2', 'item 2', null, 'abcdefgh2', 'abcdefgh10']);
    expect(r[1]).toBe(r[2]); expect(r[1]).toBeLessThan(r[0]); expect(r[4]).toBeLessThan(r[5]); expect(r[3]).toBeNaN();
  });
  it('orders many similar strings like a natural sort', () => {
    const v = Array.from({ length: 6000 }, (_, i) => `Warehouse shelf ${(i * 7919) % 6000}`), r = rankStrings(v);
    v.forEach((s, i) => expect(r[i]).toBe(+s.slice(16)));
  });
  it('keeps blanks last both ways and sorts by several columns', () => {
    const s = make();
    s.set({ sort: [{ key: 'qty' }] }); expect(ids(s)).toEqual([3, 1, 5, 4, 2]);
    s.set({ sort: [{ key: 'qty', desc: true }] }); expect(ids(s)).toEqual([4, 5, 1, 3, 2]);
    s.set({ sort: [{ key: 'team' }, { key: 'qty', desc: true }] }); expect(ids(s)).toEqual([5, 2, 4, 1, 3]);
    s.set({ sort: [{ key: 'name' }] }); expect(ids(s)).toEqual([3, 4, 5, 2, 1]);
  });
  it('sorts non-ASCII text', () => {
    const s = make({ rows: ['zeta', 'émile', 'eve', 'Ángel'].map((name, id) => ({ id, name })) });
    s.set({ sort: [{ key: 'name' }] }); expect(ids(s)).toEqual([3, 1, 2, 0]);
  });
});

describe('filtering', () => {
  const f = (rules: any[], join: any = 'and') => { const s = make(); s.set({ filter: { join, rules } }); return ids(s); };
  it('handles each kind of rule', () => {
    expect(f([{ key: 'name', op: 'contains', value: 'BETA' }])).toEqual([4, 5]);
    expect(f([{ key: 'qty', op: 'between', value: [0, 7] }])).toEqual([1, 3, 5]);
    expect(f([{ key: 'qty', op: 'empty' }])).toEqual([2]);
    expect(f([{ key: 'day', op: 'gte', value: '2026-01-20' }])).toEqual([2, 5]);
    expect(f([{ key: 'team', op: 'noneOf', value: ['Red'] }])).toEqual([2, 4, 5]);
    expect(f([{ key: 'name', op: 'matches', value: '^item \\d$' }])).toEqual([2]);
  });
  it('ignores unfinished rules and bad patterns', () => {
    expect(f([{ key: 'qty', op: 'gt', value: '' }, { key: 'name', op: 'matches', value: '(' }])).toHaveLength(5);
  });
  it('nests and/or groups', () => {
    expect(f([{ key: 'team', op: 'equals', value: 'Blue' }, { join: 'or', rules: [{ key: 'qty', op: 'empty' }, { key: 'qty', op: 'gt', value: 10 }] }])).toEqual([2]);
  });
  it('quick filter needs every word', () => { const s = make(); s.set({ quickFilter: 'blue beta' }); expect(ids(s)).toEqual([5]); });
});

describe('grouping, tree and pivot', () => {
  it('groups with summaries and sorts groups by a summary', () => {
    const s = make(); s.set({ groupBy: ['team'], summaries: { qty: 'sum' }, sort: [{ key: 'qty', desc: true }] });
    const g = [0, 1, 2].map(i => s.at(i) as any);
    expect(g.map(x => [x.node.label, x.node.agg.qty])).toEqual([['Green', 12.5], ['Blue', 7], ['Red', 5]]);
    s.toggleOpen(g[1].id); expect(ids(s).slice(2, 4)).toEqual([5, 2]);
    expect(s.totals()).toEqual({ qty: 24.5 });
  });
  it('builds a tree from paths, generating missing parents and keeping ancestors of matches', () => {
    const s = new GridStore({ columns: [{ key: 'n' }], rows: [{ id: 1, p: ['a', 'b'], n: 'x' }, { id: 2, p: ['a'], n: 'y' }, { id: 3, p: ['c', 'd'], n: 'z' }], tree: { getPath: (r: any) => r.p } });
    s.expandAll(true); expect(ids(s)).toEqual([2, 1, 'p:["c"]', 3]);
    s.set({ filter: { join: 'and', rules: [{ key: 'n', op: 'equals', value: 'x' }] } }); expect(ids(s)).toEqual([2, 1]);
  });
  it('loads tree children on demand, once, and recovers from failure', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValue([{ id: 2, parent: 1 }]);
    const s = new GridStore<any>({ columns: [{ key: 'id' }], rows: [{ id: 1 }], tree: { getParentId: r => r.parent, hasChildren: r => r.id === 1, loadChildren: load } });
    s.toggleOpen('t:1'); await vi.waitFor(() => expect(s.ui.notice).toContain('down')); expect(s.isOpen('t:1')).toBe(false);
    s.toggleOpen('t:1'); await vi.waitFor(() => expect(ids(s)).toEqual([1, 2]));
    s.toggleOpen('t:1'); s.toggleOpen('t:1'); expect(load).toHaveBeenCalledTimes(2);
  });
  it('pivots', () => {
    const s = make({ rows: [['A', 'x', 1], ['A', 'y', 2], ['B', 'x', 4], ['A', 'x', 8]].map(([name, note, qty], id) => ({ id, name, note, qty })) });
    s.set({ pivot: { on: true, rows: ['name'], columns: ['note'], values: [{ key: 'qty', fn: 'sum' }] } });
    const keys = s.layout(900).center.map(c => c.col.key), read = (i: number) => keys.map(k => (s.at(i) as any).node.agg[k]);
    expect([read(0), read(1)]).toEqual([[9, 2, 11], [4, null, 4]]);
    expect(keys.map(k => s.totals()![k])).toEqual([13, 2, 15]);
    expect(s.headerPaths().paths.get(keys[0])).toEqual(['x']);
  });
});

describe('rows', () => {
  it('pages without counting detail panels, and pins rows out of the flow', () => {
    const s = make(); s.set({ pageSize: 2, details: [1] });
    expect(ids(s)).toEqual([1, 'd:1', 2]); expect(s.pageCount).toBe(3);
    s.set({ page: 2 }); expect(ids(s)).toEqual([5]);
    s.set({ pageSize: 0, details: [], pinnedRows: { top: [3], bottom: [] } }); expect(ids(s)).toEqual([1, 2, 4, 5]);
  });
  it('selects all cheaply, and only matches when filtered', () => {
    const s = make(); s.selectAll(true); expect(s.state.selection).toEqual({ mode: 'exclude', ids: [] }); expect(s.allSelected).toBe(true);
    s.selectRows([2], false); expect(s.selectedCount).toBe(4); expect(s.isSelected(2)).toBe(false);
    s.selectAll(false); s.set({ quickFilter: 'beta' }); s.selectAll(true); expect(s.selectedRows().map((r: any) => r.id)).toEqual([4, 5]);
  });
  it('does not re-run the pipeline for a change nothing depends on', () => {
    const s = make(); s.set({ sort: [{ key: 'qty' }] });
    const d = s.display(); s.transact({ update: [{ id: 1, note: 'new' }] }); expect(s.display()).toBe(d);
    s.transact({ update: [{ id: 1, qty: 99 }] }); expect(ids(s)).toEqual([3, 5, 4, 1, 2]);
  });
  it('adds, removes and moves rows', () => {
    const s = make(); s.transact({ add: [{ id: 9 }], at: 0, remove: [2, 3] }); expect(ids(s)).toEqual([9, 1, 4, 5]);
    s.moveRow(9, 4, true); expect(ids(s)).toEqual([1, 4, 9, 5]);
  });
});

describe('editing', () => {
  it('validates, commits, undoes and redoes', () => {
    const s = make(); s.startEdit(1, 'qty'); s.setDraft('qty', '-3'); expect(s.commitEdit()).toBe(false); expect(s.ui.edit!.errors.qty).toBe('No negatives');
    s.setDraft('qty', 'abc'); expect(s.commitEdit()).toBe(false);
    s.setDraft('qty', '1,250.5'); expect(s.commitEdit()).toBe(true); expect(s.getRow(1).qty).toBe(1250.5);
    s.undo(); expect(s.getRow(1).qty).toBe(5); s.redo(); expect(s.getRow(1).qty).toBe(1250.5);
    expect(s.startEdit(1, 'note')).toBe(false);
  });
  it('edits a whole row as one undo step', () => {
    const s = make(); s.startEdit(1, 'name', 'row'); s.setDraft('name', 'N'); s.setDraft('day', '2027-03-04'); s.commitEdit();
    expect(s.getRow(1)).toMatchObject({ name: 'N', day: '2027-03-04', qty: 5 }); s.undo(); expect(s.getRow(1).name).toBe('item 10'); expect(s.canUndo).toBe(false);
  });
  it('rolls back when saving fails', async () => {
    const s = make({ onCommit: () => Promise.reject(new Error('offline')) }); s.setCells([{ id: 1, key: 'qty', value: 8 }]); expect(s.getRow(1).qty).toBe(8);
    await vi.waitFor(() => expect(s.getRow(1).qty).toBe(5)); expect(s.ui.notice).toContain('offline'); expect(s.canUndo).toBe(false);
  });
  it('pastes, tiles, skips invalid cells and round-trips quotes', () => {
    const s = make(), q = col(s, 'qty'); s.activate(0, q); s.paste('1\n-2\n3'); expect([1, 2, 3].map(i => s.getRow(i).qty)).toEqual([1, null, 3]); expect(s.ui.notice).toContain('1 cell was skipped');
    s.activate(0, q); s.activate(3, q, 'range'); s.paste('6\n7'); expect([1, 2, 3, 4].map(i => s.getRow(i).qty)).toEqual([6, 7, 6, 7]);
    const m = [['a\tb', 'say "x"'], ['l1\nl2', '']]; expect(fromTsv(toTsv(m))).toEqual(m);
  });
  it('fills series', () => {
    expect(extendSeries([2, 4], 3)).toEqual([6, 8, 10]); expect(extendSeries([1, 2, 5], 2)).toEqual([1, 2]);
    expect(extendSeries(['2026-03-28'], 3)).toEqual(['2026-03-29', '2026-03-30', '2026-03-31']); expect(extendSeries(['Q-08'], 2)).toEqual(['Q-09', 'Q-10']);
    const s = make(), n = col(s, 'name'); s.activate(1, n); s.fillTo(3); expect([3, 4].map(i => s.getRow(i).name)).toEqual(['Item 3', 'Item 4']);
  });
});

describe('remote rows', () => {
  it('loads blocks on demand, resets on sort and reports errors', async () => {
    const getRows = vi.fn(async ({ start, end }: any) => { if (start === 200) throw new Error('boom'); return { rows: Array.from({ length: end - start }, (_, i) => ({ id: start + i })), total: 1000 }; });
    const s = new GridStore<any>({ columns: [{ key: 'id' }], source: { getRows, blockSize: 50 } });
    s.ensure(0, 10); await vi.waitFor(() => expect(s.count).toBe(1000)); expect(s.at(60)!.kind).toBe('loading');
    s.ensure(40, 60); await vi.waitFor(() => expect(s.at(60)!.kind).toBe('row')); expect(getRows).toHaveBeenCalledTimes(2);
    s.ensure(210, 220); await vi.waitFor(() => expect(s.remoteError).toBe('boom')); s.ensure(210, 220); expect(getRows).toHaveBeenCalledTimes(3);
    s.set({ sort: [{ key: 'id', desc: true }] }); expect(s.count).toBe(0);
  });
  it('supports endless lists', async () => {
    const s = new GridStore<any>({ columns: [{ key: 'id' }], source: { blockSize: 10, getRows: async q => ({ rows: Array.from({ length: q.start >= 20 ? 3 : 10 }, (_, i) => ({ id: q.start + i })), hasMore: q.start < 20 }) } });
    for (const [at, n] of [[0, 20], [12, 30], [22, 23]]) { s.ensure(at, at); await vi.waitFor(() => expect(s.count).toBe(n)); }
  });
});

describe('layout and scrolling', () => {
  it('shares spare width among flex columns within limits', () => {
    const s = new GridStore({ columns: [{ key: 'a', width: 100 }, { key: 'b', flex: 1, maxWidth: 120 }, { key: 'c', flex: 1 }] });
    expect(s.layout(500).all.map(c => c.width)).toEqual([100, 120, 280]);
  });
  it('moves and pins columns', () => {
    const s = make(); s.moveColumn('note', 'name', false); s.pinColumn('day', 'left'); s.pinColumn('qty', 'right');
    expect(s.layout(900).all.map(c => c.col.key)).toEqual(['day', 'note', 'name', 'team', 'qty']);
  });
  it('finds rows by offset and reaches the end of a scaled list', () => {
    const m = new RowMetrics(4, 10, i => [10, 50, 10, 10][i]); expect([0, 9, 10, 59, 60, 999].map(y => m.indexAt(y))).toEqual([0, 0, 1, 1, 2, 3]);
    const z = new ScrollMap(40_000_000, 600); expect(z.toContent(z.height - 600)).toBe(40_000_000 - 600);
  });
});

describe('export', () => {
  it('writes CSV that cannot run formulas, across every page', () => {
    const s = make({ initialState: { pageSize: 2 } }); s.layout(900); const csv = toCsv(s).split('\r\n');
    expect(csv).toHaveLength(6); expect(csv[2]).toContain("'=1+1"); expect(csv[4]).toContain('"a,b"'); expect(csv[5]).toContain('"he said ""hi"""'); expect(s.count).toBe(2);
  });
  it('writes an XLSX file Python openpyxl can read', async () => {
    const s = make(); s.set({ groupBy: ['team'], summaries: { qty: 'sum' }, expandAll: true }); s.layout(900);
    const file = join(mkdtempSync(join(tmpdir(), 'hk-')), 'out.xlsx'); writeFileSync(file, await toXlsx(s));
    const out = JSON.parse(execFileSync('python', ['-c', 'import sys,json,openpyxl;w=openpyxl.load_workbook(sys.argv[1]).active;print(json.dumps([[str(c) if hasattr(c,"year") else c for c in r] for r in w.iter_rows(values_only=True)]))', file], { encoding: 'utf8' }));
    expect(out[0]).toEqual(['team', 'name', 'team', 'qty', 'day', 'note']); expect(out[1].slice(0, 4)).toEqual(['Blue', null, null, 7]);
    expect(out.find((r: any) => r[1] === 'beta')[4]).toBe('2026-01-20 00:00:00'); expect(out.at(-1)[0]).toBe('Total'); expect(out.at(-1)[3]).toBe(24.5);
  }, 30_000);
});
