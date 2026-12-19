// Engine timings. Run `npm run build` first. Reports the median of 5 runs.
import { GridStore } from '../dist/core/index.js';
const places = ['Kenya', 'Brazil', 'Rwanda', 'Sumatra', 'Colombia'], columns = [{ key: 'name' }, { key: 'place' }, { key: 'qty', type: 'number' }, { key: 'day', type: 'date' }];
const med = f => { const t = []; for (let i = 0; i < 5; i++) t.push(f(i)); return t.sort((a, b) => a - b)[2]; };
for (const n of [100_000, 1_000_000]) {
  const rows = Array.from({ length: n }, (_, i) => ({ id: i, name: `Lot ${(i * 7919) % n}`, place: places[i % 5], qty: Math.random() * 1000, day: Date.UTC(2026, 0, 1) + (i % 365) * 864e5 }));
  const run = patch => med(() => { const s = new GridStore({ rows, columns }); s.display(); const a = performance.now(); s.set(patch); s.display(); return performance.now() - a; });
  const f = (key, op, value) => ({ filter: { join: 'and', rules: [{ key, op, value }] } });
  console.log(`\n${n.toLocaleString()} rows (ms)`);
  for (const [k, p] of Object.entries({ 'sort number': { sort: [{ key: 'qty' }] }, 'sort unique text': { sort: [{ key: 'name' }] }, 'sort 2 columns': { sort: [{ key: 'place' }, { key: 'qty' }] }, 'filter number': f('qty', 'gt', 500), 'filter text contains': f('name', 'contains', '99'), 'quick filter': { quickFilter: 'kenya 12' }, 'group + sum': { groupBy: ['place'], summaries: { qty: 'sum' } } })) console.log(k.padEnd(22), run(p).toFixed(0).padStart(6));
}
