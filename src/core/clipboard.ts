import { toIsoDay, toTime } from './values';

export function toTsv(m: string[][]) {
  return m.map(r => r.map(c => (/[\t\n\r"]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join('\t')).join('\n');
}
/** Parse TSV as spreadsheets write it, including quoted cells with tabs or line breaks. */
export function fromTsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false, start = true;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (ch === '"' && start) { quoted = true; start = false; }
    else if (ch === '\t') { row.push(cell); cell = ''; start = true; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = ''; start = true;
    } else { cell += ch; start = false; }
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
/** Evenly spaced values give their step; a single value gives `single`; otherwise null. */
function stepOf(xs: number[], single: number): number | null {
  if (xs.length === 1) return single;
  const step = (xs[xs.length - 1] - xs[0]) / (xs.length - 1);
  return xs.every((x, i) => Math.abs(x - xs[0] - i * step) < 1e-9 * Math.max(1, Math.abs(x))) ? step : null;
}

/** Continue a series: numbers and dates keep their step, text ending in a number counts on, anything else repeats. */
export function extendSeries(seed: any[], count: number): any[] {
  const n = seed.length, fill = (f: (i: number) => any) => Array.from({ length: count }, (_, i) => f(i));
  if (seed.every(v => typeof v === 'number')) {
    const step = stepOf(seed, 0);
    if (step !== null) return fill(i => +(seed[n - 1] + step * (i + 1)).toPrecision(14));
  } else if (seed.every(v => v instanceof Date || (typeof v === 'string' && ISO.test(v)))) {
    // Whole UTC days, so daylight-saving changes cannot shift a date.
    const days = seed.map(v => { const d = new Date(toTime(v)); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; });
    const step = stepOf(days, 1);
    if (step !== null) return fill(i => {
      const u = new Date((days[n - 1] + step * (i + 1)) * 864e5), d = new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate());
      return seed[0] instanceof Date ? d : toIsoDay(d);
    });
  } else {
    const parts = seed.map(v => (typeof v === 'string' ? /^(.*?)(\d+)$/.exec(v) : null));
    if (parts.every(p => p && p[1] === parts[0]![1])) {
      const nums = parts.map(p => +p![2]), step = stepOf(nums, 1);
      if (step !== null && nums[n - 1] + step * count >= 0)
        return fill(i => parts[0]![1] + String(nums[n - 1] + step * (i + 1)).padStart(parts[0]![2].length, '0'));
    }
  }
  return fill(i => seed[i % n]);
}
