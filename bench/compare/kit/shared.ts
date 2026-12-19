// The same screen in each library: an order form and n order lines, each line with five controls.
export const n = +(new URLSearchParams(location.search).get('n') ?? 200);
export const ORIGINS = ['Kenya AA', 'Brazil Cerrado', 'Peru Cajamarca'];
export const lines = Array.from({ length: n }, (_, i) => ({ id: i, name: `Lot ${1000 + i}`, origin: ORIGINS[i % 3], kilos: (i % 40) + 1, rush: i % 4 === 0 }));
export function done(t: number) { requestAnimationFrame(() => setTimeout(() => { (window as any).mounted = performance.now() - t; })); }
