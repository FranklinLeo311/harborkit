import { describe, expect, it } from 'vitest';
import { formatNumber, histogramBins, niceTicks, nodeValue, quartiles, safeUrl, sunburstLayout, timeTicks, waterfallSteps } from '../../src/ui/extra';

describe('niceTicks', () => {
  it('covers the range with round steps', () => {
    expect(niceTicks(0, 97)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(niceTicks(0, 620)).toEqual([0, 200, 400, 600, 800]);
    expect(niceTicks(180, 620)).toEqual([100, 200, 300, 400, 500, 600, 700]);
    expect(niceTicks(0, 1)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    expect(niceTicks(0.003, 0.0071, 4)).toEqual([0.002, 0.004, 0.006, 0.008]);
  });
  it('handles negatives, reversed and equal ends', () => {
    expect(niceTicks(-35, 42)).toEqual([-40, -20, 0, 20, 40, 60]);
    expect(niceTicks(42, -35)).toEqual(niceTicks(-35, 42));
    expect(niceTicks(5, 5)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(niceTicks(-5, -5)).toEqual([-5, -4, -3, -2, -1, 0]);
    expect(niceTicks(0, 0)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    expect(niceTicks(NaN, 3)).toEqual([0, 1]);
  });
  it('always includes both ends and has no floating-point noise', () => {
    for (const [a, b] of [[0.1, 0.7], [13, 1307], [-0.25, 0.25], [1e6, 3.3e6], [0.0001, 0.00042]]) {
      const ticks = niceTicks(a, b);
      expect(ticks[0]).toBeLessThanOrEqual(a); expect(ticks[ticks.length - 1]).toBeGreaterThanOrEqual(b);
      expect(ticks.length).toBeGreaterThanOrEqual(3); expect(ticks.length).toBeLessThanOrEqual(11);
      for (const v of ticks) expect(String(v)).not.toMatch(/\.\d*(0000|9999)\d/);
    }
  });
});

describe('safeUrl', () => {
  it('keeps web, mail, phone and relative links', () => {
    for (const u of ['https://example.com/a?b=1', 'http://x.y', 'mailto:a@b.c', 'tel:+15551234', '/orders/1', 'page.html', '#top', '//cdn.example.com/x', 'a/b:c']) expect(safeUrl(u)).toBe(u);
  });
  it('drops script and data links, however they are written', () => {
    for (const u of ['javascript:alert(1)', 'JavaScript:alert(1)', ' javascript:alert(1)', 'java\tscript:alert(1)', 'java\nscript:x', '\u0001javascript:x', 'vbscript:x', 'data:text/html,<script>alert(1)</script>', 'file:///etc/passwd']) expect(safeUrl(u)).toBe('');
    expect(safeUrl('')).toBe('');
  });
});

describe('histogramBins', () => {
  it('splits values into round bins and counts each value once', () => {
    const b = histogramBins([1, 2, 2, 3, 3, 3, 4, 4, 5], 4);
    expect(b.map(x => [x.x0, x.x1])).toEqual([[1, 2], [2, 3], [3, 4], [4, 5]]);
    expect(b.map(x => x.count)).toEqual([1, 2, 3, 3]); // the last bin includes its upper edge
  });
  it('uses Sturges when no count is given and never loses a value', () => {
    const v = Array.from({ length: 100 }, (_, i) => i), b = histogramBins(v);
    expect(b).toHaveLength(10); expect(b[0].x0).toBe(0); expect(b[9].x1).toBe(100);
    expect(b.reduce((a, x) => a + x.count, 0)).toBe(100);
    const r = Array.from({ length: 500 }, (_, i) => Math.sin(i) * 37.3 + 12);
    expect(histogramBins(r, 7).reduce((a, x) => a + x.count, 0)).toBe(500);
  });
  it('handles one value, no values, nulls and given edges', () => {
    expect(histogramBins([5, 5, 5])).toEqual([{ x0: 4.5, x1: 5.5, count: 3 }]);
    expect(histogramBins([])).toEqual([]);
    expect(histogramBins([1, null, NaN, 2] as any, 1).reduce((a, x) => a + x.count, 0)).toBe(2);
    expect(histogramBins([0, 5, 10, 15, 99], 0, [0, 10, 20]).map(x => x.count)).toEqual([2, 2]);
  });
});

describe('quartiles', () => {
  it('interpolates like QUARTILE.INC', () => {
    expect(quartiles([1, 2, 3, 4, 5, 6, 7, 8, 9])).toMatchObject({ min: 1, q1: 3, median: 5, q3: 7, max: 9, mean: 5, outliers: [], n: 9 });
    expect(quartiles([4, 1, 3, 2])).toMatchObject({ q1: 1.75, median: 2.5, q3: 3.25 });
  });
  it('ends whiskers within 1.5 IQR and lists outliers', () => {
    const q = quartiles([1, 2, 3, 4, 5, 6, 7, 8, 9, 100])!;
    expect(q.q1).toBe(3.25); expect(q.median).toBe(5.5); expect(q.q3).toBe(7.75);
    expect(q.max).toBe(9); expect(q.outliers).toEqual([100]);
  });
  it('returns null without numbers and copes with one value', () => {
    expect(quartiles([])).toBeNull(); expect(quartiles([null, undefined])).toBeNull();
    expect(quartiles([7])).toMatchObject({ min: 7, q1: 7, median: 7, q3: 7, max: 7 });
  });
});

describe('waterfallSteps', () => {
  it('keeps a running total and floats each change from it', () => {
    const s = waterfallSteps([100, 40, -30, null, -10, 0], [3, 5]);
    expect(s.map(x => [x.start, x.end, x.kind])).toEqual([[0, 100, 'up'], [100, 140, 'up'], [140, 110, 'down'], [0, 110, 'total'], [110, 100, 'down'], [0, 100, 'total']]);
    expect(s[3].value).toBe(110); expect(s[2].value).toBe(-30);
  });
  it('has no floating-point drift', () => {
    expect(waterfallSteps([0.1, 0.2], [])[1].end).toBe(0.3);
  });
});

describe('sunburstLayout', () => {
  const tree = [{ name: 'A', children: [{ name: 'A1', value: 30 }, { name: 'A2', value: 10 }] }, { name: 'B', value: 60 }];
  it('gives each node its share of the circle and nests children inside', () => {
    const arcs = sunburstLayout(tree), [a, a1, a2, b] = arcs;
    expect(arcs.map(x => x.node.name)).toEqual(['A', 'A1', 'A2', 'B']);
    expect(a.a1 - a.a0).toBeCloseTo(Math.PI * 2 * 0.4); expect(b.a1 - b.a0).toBeCloseTo(Math.PI * 2 * 0.6);
    expect(a1.a0).toBeCloseTo(a.a0); expect(a2.a1).toBeCloseTo(a.a1); expect(a1.a1 - a1.a0).toBeCloseTo((a.a1 - a.a0) * 0.75);
    expect(a1.depth).toBe(2); expect(a1.path).toEqual([0, 0]); expect(b.a1).toBeCloseTo(Math.PI * 2);
  });
  it('uses a parent value larger than its children, depth limits and skipped branches', () => {
    expect(nodeValue({ name: 'x', value: 50, children: [{ name: 'y', value: 10 }] })).toBe(50);
    const arcs = sunburstLayout([{ name: 'x', value: 50, children: [{ name: 'y', value: 10 }] }]);
    expect(arcs[1].a1 - arcs[1].a0).toBeCloseTo(Math.PI * 2 * 0.2);
    expect(sunburstLayout(tree, 0, 1, 1)).toHaveLength(2);
    const skipped = sunburstLayout(tree, 0, Math.PI * 2, Infinity, new Set([1]));
    expect(skipped.map(x => x.node.name)).toEqual(['A', 'A1', 'A2']); expect(skipped[0].a1).toBeCloseTo(Math.PI * 2);
  });
});

describe('timeTicks', () => {
  it('picks round time steps', () => {
    const y = timeTicks(Date.UTC(2026, 0, 1), Date.UTC(2026, 11, 31), 6);
    expect(y.unit).toBe('month'); expect(y.ticks.map(t => new Date(t).getUTCMonth())).toEqual([0, 3, 6, 9]);
    const w = timeTicks(Date.UTC(2026, 2, 4), Date.UTC(2026, 3, 20), 8);
    expect(w.unit).toBe('day'); expect(w.step).toBe(7); expect(w.ticks.every(t => new Date(t).getUTCDay() === 1)).toBe(true);
    const h = timeTicks(Date.UTC(2026, 0, 1, 0), Date.UTC(2026, 0, 1, 12), 6);
    expect(h.unit).toBe('hour'); expect(h.ticks.every(t => new Date(t).getUTCMinutes() === 0)).toBe(true);
    expect(timeTicks(Date.UTC(2000, 0, 1), Date.UTC(2030, 0, 1), 6).ticks.map(t => new Date(t).getUTCFullYear())).toEqual([2000, 2010, 2020, 2030]);
  });
});

describe('formatNumber', () => {
  it('writes plain, currency, percent and compact numbers', () => {
    expect(formatNumber(1234.5, { locale: 'en-US' })).toBe('1,234.5');
    expect(formatNumber(1234.5, { style: 'currency', currency: 'USD', locale: 'en-US' })).toBe('$1,234.50');
    expect(formatNumber(25, { style: 'percent', locale: 'en-US' })).toBe('25%');
    expect(formatNumber(12500, { style: 'compact', locale: 'en-US' })).toBe('12.5K');
    expect(formatNumber(3.14159, { decimals: 2, prefix: '~', suffix: ' kg', locale: 'en-US' })).toBe('~3.14 kg');
    expect(formatNumber(null)).toBe('–');
  });
});
