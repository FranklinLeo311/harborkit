export function rng(seed: number) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const roasters = ['Harbour Row', 'Tallow & Finch', 'North Quay', 'Copper Lane', 'Juniper Yard', 'Millrace', 'Saltmarsh', 'Ember Street'];
const origins = ['Ethiopia', 'Colombia', 'Kenya', 'Guatemala', 'Sumatra', 'Rwanda', 'Brazil'];
export const stages = ['Booked', 'Roasting', 'Packed', 'Shipped'];
export interface Lot { id: number; lot: string; roaster: string; origin: string; stage: string; kilos: number | null; price: number; due: string; organic: boolean; trend: number[]; notes: string }
export function lots(n: number, trends = true): Lot[] {
  const r = rng(7), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)], out = new Array<Lot>(n), start = Date.UTC(2026, 0, 1);
  for (let i = 0; i < n; i++) out[i] = { id: i + 1, lot: `Lot ${i + 1}`, roaster: pick(roasters), origin: pick(origins), stage: pick(stages), kilos: i % 41 === 40 ? null : Math.round(r() * 900 + 60), price: Math.round((r() * 14 + 6) * 100) / 100, due: new Date(start + Math.floor(r() * 365) * 864e5).toISOString().slice(0, 10), organic: r() > 0.6, trend: trends ? Array.from({ length: 12 }, () => Math.round(r() * 50)) : [], notes: i % 9 === 0 ? 'Hold for cupping before release' : '' };
  return out;
}
