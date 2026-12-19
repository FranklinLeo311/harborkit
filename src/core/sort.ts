import type { Column, SortItem } from './types';
import { compareValues, isBlank, readValue, toNumber, toTime } from './values';

/**
 * Stable order of `order` by ascending Float64 key.
 * LSD radix on the IEEE-754 bits, 16 bits a pass; passes where every key shares the digit are skipped.
 */
export function radixOrder(keys: Float64Array, order: Uint32Array): Uint32Array {
  const n = order.length;
  // A 65536-entry histogram costs more than it saves on small inputs.
  if (n < 4096) return order.slice().sort((a, b) => (keys[a] < keys[b] ? -1 : keys[a] > keys[b] ? 1 : 0));
  // Adding 0 turns -0 into 0, which would otherwise sort apart.
  const bits = new Uint32Array(keys.map(k => k + 0).buffer);
  for (let i = 0; i < bits.length; i += 2) {
    if (bits[i + 1] & 0x80000000) { bits[i] = ~bits[i]; bits[i + 1] = ~bits[i + 1]; }
    else bits[i + 1] ^= 0x80000000;
  }
  let from: Uint32Array = order.slice(), to: Uint32Array = new Uint32Array(n);
  const count = new Uint32Array(65536);
  for (let pass = 0; pass < 4; pass++) {
    const word = pass >> 1, shift = (pass & 1) * 16;
    count.fill(0);
    for (let i = 0; i < n; i++) count[(bits[from[i] * 2 + word] >>> shift) & 0xffff]++;
    if (count[(bits[from[0] * 2 + word] >>> shift) & 0xffff] === n) continue;
    let sum = 0;
    for (let i = 0; i < 65536; i++) { const c = count[i]; count[i] = sum; sum += c; }
    for (let i = 0; i < n; i++) { const r = from[i]; to[count[(bits[r * 2 + word] >>> shift) & 0xffff]++] = r; }
    const t = from; from = to; to = t;
  }
  return from;
}

const ASCII = /^[\x00-\x7f]*$/;

/** Dense ranks for strings: case-insensitive, with embedded numbers in natural order. */
export function rankStrings(values: (string | null)[]): Float64Array {
  const ids = new Map<string, number>(), uniques: string[] = [];
  const which = new Int32Array(values.length);
  for (let i = 0; i < values.length; i++) {
    const s = values[i];
    if (s === null) { which[i] = -1; continue; }
    let id = ids.get(s);
    if (id === undefined) { id = uniques.length; uniques.push(s); ids.set(s, id); }
    which[i] = id;
  }
  const u = uniques.length, rank = new Float64Array(u);
  if (uniques.every(s => ASCII.test(s))) {
    // A digit run becomes its length then its digits, so 9 sorts before 10 and keys stay short.
    const norm = uniques.map(s => { const l = s.toLowerCase(); return /\d/.test(l) ? l.replace(/\d+/g, d => { const n = d.replace(/^0+(?=\d)/, ''); return String.fromCharCode(48 + Math.min(n.length, 78)) + n; }) : l; });
    // 7 characters pack into one exact double, so two radix passes settle the first 14;
    // only strings that still tie need a string compare.
    const pack = (at: number) => {
      const out = new Float64Array(u);
      for (let i = 0; i < u; i++) { let p = 0; const s = norm[i]; for (let k = at; k < at + 7; k++) p = p * 128 + (k < s.length ? s.charCodeAt(k) : 0); out[i] = p; }
      return out;
    };
    const seq = new Uint32Array(u);
    for (let i = 0; i < u; i++) seq[i] = i;
    const prefix = pack(0), second = pack(7), order = radixOrder(prefix, radixOrder(second, seq));
    for (let a = 0; a < u;) {
      let b = a + 1;
      while (b < u && prefix[order[b]] === prefix[order[a]] && second[order[b]] === second[order[a]]) b++;
      if (b - a > 1) order.subarray(a, b).sort((x, y) => (norm[x] < norm[y] ? -1 : norm[x] > norm[y] ? 1 : 0));
      a = b;
    }
    for (let i = 0, r = 0; i < u; i++) { if (i && norm[order[i]] !== norm[order[i - 1]]) r++; rank[order[i]] = r; }
  } else {
    const order = Array.from({ length: u }, (_, i) => i).sort((x, y) => compareValues(uniques[x], uniques[y]));
    for (let i = 0, r = 0; i < u; i++) { if (i && compareValues(uniques[order[i]], uniques[order[i - 1]])) r++; rank[order[i]] = r; }
  }
  const out = new Float64Array(values.length);
  for (let i = 0; i < out.length; i++) out[i] = which[i] < 0 ? NaN : rank[which[i]];
  return out;
}

/** Row indexes in sorted order. Blank values always come last. */
export function sortRows(rows: any[], sort: SortItem[], columns: Map<string, Column>): Uint32Array {
  const n = rows.length;
  let order: Uint32Array = new Uint32Array(n);
  for (let i = 0; i < n; i++) order[i] = i;
  for (let s = sort.length - 1; s >= 0; s--) {
    const c = columns.get(sort[s].key);
    if (!c) continue;
    const sign = sort[s].desc ? -1 : 1;
    if (c.compare) {
      const vals = rows.map(r => readValue(c, r)), cmp = c.compare;
      order = order.slice().sort((a, b) => {
        const x = isBlank(vals[a]), y = isBlank(vals[b]);
        return x || y ? (x === y ? 0 : x ? 1 : -1) : sign * cmp(vals[a], vals[b]);
      });
      continue;
    }
    let keys: Float64Array;
    if (c.type === 'number' || c.type === 'date' || c.type === 'boolean') {
      const conv = c.type === 'date' ? toTime : c.type === 'number' ? toNumber : (v: any) => (isBlank(v) ? NaN : v ? 1 : 0);
      keys = new Float64Array(n);
      for (let i = 0; i < n; i++) keys[i] = conv(readValue(c, rows[i]));
    } else {
      const text = new Array<string | null>(n);
      for (let i = 0; i < n; i++) { const v = readValue(c, rows[i]); text[i] = isBlank(v) ? null : String(v); }
      keys = rankStrings(text);
    }
    for (let i = 0; i < n; i++) { const k = keys[i]; keys[i] = k !== k ? Infinity : sign * k + 0; }
    order = radixOrder(keys, order);
  }
  return order;
}
