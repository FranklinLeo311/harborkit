import type { AggregateFn } from './types';
import { compareValues, isBlank, toNumber } from './values';

const numbers = (v: any[]) => { const out: number[] = []; for (const x of v) { const n = toNumber(x); if (n === n) out.push(n); } return out; };
const total = (n: number[]) => { let s = 0; for (const x of n) s += x; return s; };
const extreme = (v: any[], sign: number) => {
  let best: any = null;
  for (const x of v) if (!isBlank(x) && (best === null || sign * compareValues(x, best) > 0)) best = x;
  return best;
};
export const AGGREGATES: Record<string, AggregateFn> = {
  sum: v => total(numbers(v)),
  avg: v => { const n = numbers(v); return n.length ? total(n) / n.length : null; },
  min: v => extreme(v, -1),
  max: v => extreme(v, 1),
  count: v => { let n = 0; for (const x of v) if (!isBlank(x)) n++; return n; },
  distinct: v => new Set(v.filter(x => !isBlank(x)).map(x => (x instanceof Date ? x.getTime() : x))).size,
  median: v => {
    const n = numbers(v).sort((a, b) => a - b), m = n.length >> 1;
    return n.length ? (n.length % 2 ? n[m] : (n[m - 1] + n[m]) / 2) : null;
  },
};
/** Aggregates whose result is a plain number whatever the column type. */
export const COUNTING = new Set(['count', 'distinct']);
