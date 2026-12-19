import jsQR from 'jsqr';
import { describe, expect, it } from 'vitest';
import { qrMatrix, type QrLevel } from '../../src/ui/qr';

// Draw the matrix as pixels (4 px per module, 4-module quiet zone) and read it back with a real decoder.
function read(m: boolean[][]) {
  const s = 4, q = 4, n = (m.length + q * 2) * s, px = new Uint8ClampedArray(n * n * 4).fill(255);
  m.forEach((row, r) => row.forEach((dark, c) => { if (!dark) return; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const i = (((r + q) * s + y) * n + (c + q) * s + x) * 4; px[i] = px[i + 1] = px[i + 2] = 0; } }));
  return jsQR(px, n, n)?.data;
}

describe('qrMatrix', () => {
  const texts = ['A', 'https://example.com/orders/1042', 'Grüße aus München — 東京 ✓', 'x'.repeat(100), 'https://example.com/' + 'a'.repeat(190)];
  for (const level of ['L', 'M', 'Q', 'H'] as QrLevel[]) for (const t of texts) {
    it(`${level}: ${t.length} characters decode back`, () => {
      let m: boolean[][];
      try { m = qrMatrix(t, level); } catch (e) { expect(String(e)).toMatch(/Too long/); return; }
      expect(read(m)).toBe(t);
    });
  }
  it('versions 1 to 10 all decode', () => {
    for (let n = 1; n <= 210; n += 13) { const t = 'Q'.repeat(n), m = qrMatrix(t, 'M'); expect(read(m), `length ${n}, size ${m.length}`).toBe(t); }
  });
  it('rejects text that does not fit', () => expect(() => qrMatrix('x'.repeat(400), 'H')).toThrow(/Too long/));
});
