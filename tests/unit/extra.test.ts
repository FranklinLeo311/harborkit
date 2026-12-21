import { describe, expect, it } from 'vitest';
import { niceTicks, safeUrl } from '../../src/ui/extra';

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
