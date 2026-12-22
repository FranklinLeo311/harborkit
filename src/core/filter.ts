import type { Column, ColumnType, FilterGroup, FilterOp, FilterRule } from './types';
import { formatValue, isBlank, readValue, toNumber, toTime } from './values';

export const OPERATORS: Record<ColumnType, FilterOp[]> = {
  text: ['contains', 'notContains', 'equals', 'notEquals', 'startsWith', 'endsWith', 'matches', 'anyOf', 'noneOf', 'empty', 'notEmpty'],
  number: ['equals', 'notEquals', 'gt', 'gte', 'lt', 'lte', 'between', 'anyOf', 'empty', 'notEmpty'],
  date: ['equals', 'notEquals', 'gt', 'gte', 'lt', 'lte', 'between', 'lastDays', 'empty', 'notEmpty'],
  boolean: ['equals', 'empty', 'notEmpty'],
  select: ['anyOf', 'noneOf', 'equals', 'notEquals', 'empty', 'notEmpty'],
  sparkline: ['empty', 'notEmpty'],
  tags: ['anyOf', 'noneOf', 'contains', 'notContains', 'empty', 'notEmpty'],
};
export const isGroup = (r: FilterRule | FilterGroup): r is FilterGroup => 'rules' in r;
type Test = (row: any) => boolean;
const day = (v: any) => { const t = toTime(v); return Number.isNaN(t) ? NaN : new Date(t).setHours(0, 0, 0, 0); };

function compileRule(rule: FilterRule, columns: Map<string, Column>): Test | null {
  const c = columns.get(rule.key);
  if (!c) return null;
  const { op, value } = rule, get = (r: any) => readValue(c, r);
  if (op === 'empty') return r => isBlank(get(r));
  if (op === 'notEmpty') return r => !isBlank(get(r));
  if (op === 'anyOf' || op === 'noneOf') {
    if (!Array.isArray(value) || !value.length) return null;
    const set = new Set(value.map(v => (isBlank(v) ? '' : String(v)))), want = op === 'anyOf';
    // A list value (tags) matches when any of its items is chosen.
    return r => { const v = get(r); return (Array.isArray(v) ? (v.length ? v.some(x => set.has(isBlank(x) ? '' : String(x))) : set.has('')) : set.has(isBlank(v) ? '' : String(v))) === want; };
  }
  // A rule the user has not finished typing must not hide every row.
  if (isBlank(value)) return null;
  if (op === 'lastDays') {
    const span = toNumber(value);
    if (Number.isNaN(span)) return null;
    const to = new Date().setHours(23, 59, 59, 999), d = new Date(to);
    d.setDate(d.getDate() - span);
    const from = d.getTime();
    return r => { const t = toTime(get(r)); return t > from && t <= to; };
  }
  if (c.type === 'boolean') { const want = value === true || value === 'true'; return r => !!get(r) === want; }
  if (c.type === 'number' || c.type === 'date') {
    const conv = c.type === 'number' ? toNumber : day;
    if (op === 'between') {
      const a = conv(value[0]), b = conv(value[1]);
      if (Number.isNaN(a) && Number.isNaN(b)) return null;
      return r => { const v = conv(get(r)); return v === v && !(v < a) && !(v > b); };
    }
    const x = conv(value);
    if (Number.isNaN(x)) return null;
    switch (op) {
      case 'equals': return r => conv(get(r)) === x;
      case 'notEquals': return r => conv(get(r)) !== x;
      case 'gt': return r => conv(get(r)) > x;
      case 'gte': return r => conv(get(r)) >= x;
      case 'lt': return r => conv(get(r)) < x;
      case 'lte': return r => conv(get(r)) <= x;
      default: return null;
    }
  }
  if (op === 'matches') {
    try { const re = new RegExp(String(value), 'i'); return r => re.test(String(get(r) ?? '')); } catch { return null; }
  }
  const x = String(value).toLowerCase(), low = (r: any) => { const v = get(r); return (Array.isArray(v) ? v.join(', ') : String(v ?? '')).toLowerCase(); };
  switch (op) {
    case 'contains': return r => low(r).includes(x);
    case 'notContains': return r => !low(r).includes(x);
    case 'equals': return r => low(r) === x;
    case 'notEquals': return r => low(r) !== x;
    case 'startsWith': return r => low(r).startsWith(x);
    case 'endsWith': return r => low(r).endsWith(x);
    default: return null;
  }
}

export function compileFilter(group: FilterGroup, columns: Map<string, Column>): Test | null {
  const tests = group.rules.map(r => (isGroup(r) ? compileFilter(r, columns) : compileRule(r, columns))).filter((t): t is Test => !!t);
  if (!tests.length) return null;
  if (tests.length === 1) return tests[0];
  return group.join === 'or' ? r => tests.some(t => t(r)) : r => tests.every(t => t(r));
}

/** Every word must appear somewhere in the row, using the text the user sees. */
export function compileQuick(query: string, columns: Column[]): Test | null {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const usable = columns.filter(c => c.type !== 'sparkline' && c.filterable !== false);
  // Formatting is the slow part: try plain text first, reuse formatted dates, and skip numbers for words without digits.
  const slow = (c: Column) => +(!!c.format || c.type === 'number' || c.type === 'date');
  const cols = [...usable].sort((a, b) => slow(a) - slow(b));
  const dates = new Map<any, string>();
  const text = (c: Column, v: any, row: any) => {
    if (c.type !== 'date' || c.format) return formatValue(c, v, row).toLowerCase();
    const k = v instanceof Date ? v.getTime() : v;
    let t = dates.get(k);
    if (t === undefined) { t = formatValue(c, v, row).toLowerCase(); if (dates.size < 50_000) dates.set(k, t); }
    return t;
  };
  const tests = words.map(w => { const list = /\p{Nd}|^[^\p{L}]+$/u.test(w) ? cols : cols.filter(c => c.type !== 'number' || c.format); return (row: any) => list.some(c => { const v = readValue(c, row); return !isBlank(v) && text(c, v, row).includes(w); }); });
  return row => tests.every(t => t(row));
}
export function ruleKeys(g: FilterGroup, out = new Set<string>()): Set<string> {
  for (const r of g.rules) if (isGroup(r)) ruleKeys(r, out); else out.add(r.key);
  return out;
}
