import type { Column, Option } from './types';

export const readValue = (c: Column, row: any): any => (c.value ? c.value(row) : row[c.key]);
export const isBlank = (v: any) => v === null || v === undefined || v === '' || (typeof v === 'number' && Number.isNaN(v)) || (Array.isArray(v) && v.length === 0);

/** Milliseconds for a Date, number or string. Plain YYYY-MM-DD is local time, not UTC. */
export function toTime(v: any): number {
  if (v instanceof Date) return v.getTime();
  if (typeof v === 'number') return v;
  if (isBlank(v)) return NaN;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : Date.parse(v);
}
export function toIsoDay(v: any): string {
  const t = toTime(v);
  if (Number.isNaN(t)) return '';
  const d = new Date(t), p = (n: number) => String(n).padStart(2, '0');
  return `${String(d.getFullYear()).padStart(4, '0')}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function toNumber(v: any): number {
  if (typeof v === 'number') return v;
  if (isBlank(v)) return NaN;
  if (typeof v !== 'string') return Number(v);
  let s = v.trim();
  const neg = /^\(.*\)$/.test(s), pct = s.endsWith('%');
  // Currency signs, spaces and thousands separators are fine; letters are not a number.
  s = s.replace(/[\s,()%$€£¥₹]/g, '');
  const n = s === '' ? NaN : Number(s);
  return (neg ? -n : n) / (pct ? 100 : 1);
}
export const optionValue = (o: Option) => (typeof o === 'string' ? o : o.value);
export const optionLabel = (o: Option) => (typeof o === 'string' ? o : o.label);

const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 6 });
const dateFormat = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: '2-digit' });

export function formatValue(c: Column, value: any, row: any): string {
  if (c.format) return c.format(value, row);
  if (isBlank(value)) return '';
  switch (c.type) {
    case 'number': return typeof value === 'number' ? numberFormat.format(value) : String(value);
    case 'date': { const t = toTime(value); return Number.isNaN(t) ? String(value) : dateFormat.format(t); }
    case 'boolean': return value ? 'Yes' : 'No';
    case 'select': {
      const o = c.options?.find(o => optionValue(o) === value);
      return o === undefined ? String(value) : optionLabel(o);
    }
    case 'tags': return Array.isArray(value) ? value.map(v => { const o = c.options?.find(o => optionValue(o) === v); return o === undefined ? String(v) : optionLabel(o); }).join(', ') : String(value);
    default: return Array.isArray(value) ? value.join(', ') : String(value);
  }
}

/** Convert editor or clipboard text to the column's value type, keeping the date representation in use. */
export function parseText(c: Column, text: string, row: any): any {
  if (c.parse) return c.parse(text, row);
  const t = text.trim();
  switch (c.type) {
    case 'number': return t === '' ? null : toNumber(t);
    case 'boolean': return /^(true|yes|y|1|on)$/i.test(t);
    case 'select': {
      const o = c.options?.find(o => optionLabel(o).toLowerCase() === t.toLowerCase() || String(optionValue(o)) === t);
      return t === '' ? null : o === undefined ? t : optionValue(o);
    }
    case 'tags': return t.split(/\s*[,;\n]\s*/).filter(Boolean).map(x => { const o = c.options?.find(o => optionLabel(o).toLowerCase() === x.toLowerCase() || String(optionValue(o)) === x); return o === undefined ? x : optionValue(o); });
    case 'date': {
      if (t === '') return null;
      const ms = toTime(t);
      if (Number.isNaN(ms)) return NaN;
      const old = readValue(c, row);
      return old instanceof Date ? new Date(ms) : typeof old === 'number' ? ms : toIsoDay(ms);
    }
    default: return text;
  }
}

export function checkValue(c: Column, value: any, row: any): string | null {
  const nan = typeof value === 'number' && Number.isNaN(value);
  if (c.type === 'number' && (nan || (!isBlank(value) && typeof value !== 'number'))) return 'Enter a number';
  if (c.type === 'date' && (nan || (!isBlank(value) && Number.isNaN(toTime(value))))) return 'Enter a valid date';
  if (c.type === 'select' && c.options && !isBlank(value) && !c.options.some(o => optionValue(o) === value)) return 'Choose one of the listed options';
  return c.validate?.(value, row) || null;
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
export function compareValues(a: any, b: any): number {
  const x = isBlank(a), y = isBlank(b);
  if (x || y) return x === y ? 0 : x ? 1 : -1;
  if (a instanceof Date || b instanceof Date) return toTime(a) - toTime(b);
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return collator.compare(String(a), String(b));
}
