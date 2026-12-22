// Grid round 4: list (tags) values, column-owned condition groups, page buttons, filter descriptions.
import { describe, expect, it } from 'vitest';
import { GridStore, formatValue, parseText, type Column } from '../../src/core';
import { pageList } from '../../src/react/DataGrid';
import { describeFilter } from '../../src/react/panels';
import { DEFAULT_LABELS } from '../../src/react/ui';

const columns: Column[] = [
  { key: 'name' },
  { key: 'beans', type: 'tags', options: [{ value: 'ke', label: 'Kenya' }, { value: 'br', label: 'Brazil' }, { value: 'pe', label: 'Peru' }] },
  { key: 'total', type: 'number', title: 'Total' },
  { key: 'ok', type: 'boolean', title: 'Organic' },
];
const rows = [
  { id: 1, name: 'a', beans: ['ke'], total: 100, ok: true },
  { id: 2, name: 'b', beans: ['br', 'pe'], total: 250, ok: false },
  { id: 3, name: 'c', beans: [], total: 400, ok: true },
  { id: 4, name: 'd', beans: ['pe', 'ke'], total: 450, ok: false },
];
const make = () => new GridStore({ rows: rows.map(r => ({ ...r })), columns });
const ids = (s: GridStore) => Array.from({ length: s.count }, (_, i) => s.at(i)!.id);

describe('tags columns', () => {
  it('formats and parses lists using option labels', () => {
    expect(formatValue(columns[1], ['br', 'pe'], {})).toBe('Brazil, Peru');
    expect(parseText(columns[1], 'Peru; kenya, xx', {})).toEqual(['pe', 'ke', 'xx']);
    expect(formatValue({ key: 'x' }, ['a', 'b'], {})).toBe('a, b');
  });
  it('counts each item as its own value and matches any of them', () => {
    const s = make();
    expect(s.facets('beans').map(f => [f.label, f.count])).toEqual([['(blank)', 1], ['Brazil', 1], ['Kenya', 2], ['Peru', 2]]);
    s.setColumnFilter('beans', { op: 'anyOf', value: ['pe'] }); expect(ids(s)).toEqual([2, 4]);
    s.setColumnFilter('beans', { op: 'noneOf', value: ['ke'] }); expect(ids(s)).toEqual([2, 3]);
    s.setColumnFilter('beans', { op: 'anyOf', value: [''] }); expect(ids(s)).toEqual([3]);
    s.setColumnFilter('beans', { op: 'empty' }); expect(ids(s)).toEqual([3]);
    s.setColumnFilter('beans', { op: 'contains', value: 'pe' }); expect(ids(s)).toEqual([2, 4]);
  });
});

describe('column filters', () => {
  it('keep one rule or group per column, replaced and removed by id', () => {
    const s = make();
    s.setColumnFilter('total', { join: 'and', rules: [{ key: 'total', op: 'gte', value: 200 }, { key: 'total', op: 'lt', value: 450 }] });
    expect(ids(s)).toEqual([2, 3]);
    s.setColumnFilter('total', { join: 'or', rules: [{ key: 'total', op: 'lt', value: 150 }, { key: 'total', op: 'gt', value: 420 }] });
    expect(ids(s)).toEqual([1, 4]); expect(s.state.filter.rules).toHaveLength(1);
    s.setColumnFilter('ok', { op: 'anyOf', value: ['true'] }); expect(ids(s)).toEqual([1]);
    expect(s.columnFilter('total').join).toBe('or');
    s.setColumnFilter('total', null); expect(ids(s)).toEqual([1, 3]); expect(s.columnFilter('total')).toBeUndefined();
  });
  it('describe themselves for the filter chips', () => {
    const s = make(), L = DEFAULT_LABELS as any;
    expect(describeFilter(s, L, { id: 'col:total', join: 'and', rules: [{ key: 'total', op: 'gte', value: '200' }, { key: 'total', op: 'lt', value: '450' }] })).toBe('Total at least 200 and less than 450');
    expect(describeFilter(s, L, { key: 'beans', op: 'anyOf', value: ['ke', 'br', 'pe', ''] })).toBe('beans: Kenya, Brazil, Peru +1 more');
    expect(describeFilter(s, L, { key: 'ok', op: 'anyOf', value: ['false'] })).toBe('Organic: No');
    expect(describeFilter(s, L, { key: 'total', op: 'between', value: ['1', '9'] })).toBe('Total between 1 and 9');
    expect(describeFilter(s, L, { key: 'name', op: 'empty' })).toBe('name is blank');
  });
});

describe('page buttons', () => {
  const show = (p: number, n: number) => pageList(p, n).map(x => (x === null ? '…' : x + 1)).join(' ');
  it('fit in seven places with the first and last always there', () => {
    expect(show(0, 1)).toBe('1'); expect(show(3, 7)).toBe('1 2 3 4 5 6 7');
    expect(show(0, 20)).toBe('1 2 3 4 5 … 20'); expect(show(3, 20)).toBe('1 2 3 4 5 … 20');
    expect(show(4, 20)).toBe('1 … 4 5 6 … 20'); expect(show(15, 20)).toBe('1 … 15 16 17 … 20');
    expect(show(16, 20)).toBe('1 … 16 17 18 19 20'); expect(show(19, 20)).toBe('1 … 16 17 18 19 20');
    for (let n = 1; n < 60; n++) for (let p = 0; p < n; p++) { const l = pageList(p, n); expect(l.length).toBeLessThanOrEqual(7); expect(l).toContain(p); }
  });
});
