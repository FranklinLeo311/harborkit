// QR code encoder (ISO/IEC 18004): byte mode, versions 1 to 10, error correction L, M, Q or H.
// Enough for web addresses and short text (up to 271 bytes at L). No dependencies, no DOM.

export type QrLevel = 'L' | 'M' | 'Q' | 'H';
// Per version, per level: [error correction codewords per block, blocks in group 1, data codewords each, blocks in group 2, data codewords each]
const EC: Record<QrLevel, number[][]> = {
  L: [[7, 1, 19, 0, 0], [10, 1, 34, 0, 0], [15, 1, 55, 0, 0], [20, 1, 80, 0, 0], [26, 1, 108, 0, 0], [18, 2, 68, 0, 0], [20, 2, 78, 0, 0], [24, 2, 97, 0, 0], [30, 2, 116, 0, 0], [18, 2, 68, 2, 69]],
  M: [[10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0], [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]],
  Q: [[13, 1, 13, 0, 0], [22, 1, 22, 0, 0], [18, 2, 17, 0, 0], [26, 2, 24, 0, 0], [18, 2, 15, 2, 16], [24, 4, 19, 0, 0], [18, 2, 14, 4, 15], [22, 4, 18, 2, 19], [20, 4, 16, 4, 17], [24, 6, 19, 2, 20]],
  H: [[17, 1, 9, 0, 0], [28, 1, 16, 0, 0], [22, 2, 13, 0, 0], [16, 4, 9, 0, 0], [22, 2, 11, 2, 12], [28, 4, 15, 0, 0], [26, 4, 13, 1, 14], [26, 4, 14, 2, 15], [24, 4, 12, 4, 13], [28, 6, 15, 2, 16]],
};
const ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const LEVEL_BITS: Record<QrLevel, number> = { L: 1, M: 0, Q: 3, H: 2 };

// Galois field GF(256) with the QR polynomial 0x11D.
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const mul = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function remainder(data: number[], n: number): number[] {
  let g = [1]; // generator polynomial: product of (x - a^i), i < n
  for (let i = 0; i < n; i++) { const next = new Array(g.length + 1).fill(0); g.forEach((c, j) => { next[j] ^= c; next[j + 1] ^= mul(c, EXP[i]); }); g = next; }
  const r = new Array(n).fill(0);
  for (const d of data) { const f = d ^ r.shift()!; r.push(0); for (let j = 0; j < n; j++) r[j] ^= mul(g[j + 1], f); }
  return r;
}
const dataCodewords = (v: number, l: QrLevel) => { const [, b1, d1, b2, d2] = EC[l][v - 1]; return b1 * d1 + b2 * d2; };

/** The modules of a QR code: `true` is dark. Throws when the text is too long. */
export function qrMatrix(text: string, level: QrLevel = 'M'): boolean[][] {
  const bytes = [...new TextEncoder().encode(text)];
  let v = 1; while (v <= 10 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > dataCodewords(v, level) * 8) v++;
  if (v > 10) throw new RangeError(`Too long for a QR code at level ${level}: ${bytes.length} bytes`);
  // Bits: byte mode, length, the bytes, terminator, padding.
  const bits: number[] = [], put = (x: number, n: number) => { for (let i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); };
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); for (const b of bytes) put(b, 8);
  const cap = dataCodewords(v, level) * 8; put(0, Math.min(4, cap - bits.length)); while (bits.length % 8) bits.push(0);
  for (let p = 0; bits.length < cap; p ^= 1) put(p ? 0x11 : 0xec, 8);
  const data: number[] = []; for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  // Split into blocks, add error correction, interleave.
  const [ecn, b1, d1, b2, d2] = EC[level][v - 1], blocks: number[][] = [], ecs: number[][] = []; let at = 0;
  for (let i = 0; i < b1 + b2; i++) { const len = i < b1 ? d1 : d2, blk = data.slice(at, at + len); at += len; blocks.push(blk); ecs.push(remainder(blk, ecn)); }
  const out: number[] = [];
  for (let i = 0; i < Math.max(d1, d2); i++) for (const b of blocks) if (i < b.length) out.push(b[i]);
  for (let i = 0; i < ecn; i++) for (const e of ecs) out.push(e[i]);

  const size = v * 4 + 17, m: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false)), fixed: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (r: number, c: number, dark: boolean) => { m[r][c] = dark; fixed[r][c] = true; };
  // Finder patterns with separators, timing lines, alignment patterns, dark module.
  for (const [r0, c0] of [[0, 0], [0, size - 7], [size - 7, 0]]) for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) { const R = r0 + r, C = c0 + c; if (R < 0 || C < 0 || R >= size || C >= size) continue; const d = Math.max(Math.abs(r - 3), Math.abs(c - 3)); set(R, C, d !== 2 && d !== 4); }
  for (let i = 8; i < size - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const al = ALIGN[v - 1];
  for (const r of al) for (const c of al) { if ((r === 6 && c === 6) || (r === 6 && c === al[al.length - 1]) || (r === al[al.length - 1] && c === 6)) continue; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(r + y, c + x, Math.max(Math.abs(x), Math.abs(y)) !== 1); }
  set(size - 8, 8, true);
  // Reserve format and version areas.
  for (let i = 0; i < 9; i++) { if (!fixed[8][i]) set(8, i, false); if (!fixed[i][8]) set(i, 8, false); }
  for (let i = 0; i < 8; i++) { set(8, size - 1 - i, false); if (!fixed[size - 1 - i][8]) set(size - 1 - i, 8, false); }
  if (v >= 7) for (let i = 0; i < 18; i++) { set(Math.floor(i / 3), size - 11 + (i % 3), false); set(size - 11 + (i % 3), Math.floor(i / 3), false); }
  // Data, in two-column zigzags from the bottom right, skipping the vertical timing line.
  const all: number[] = []; for (const b of out) for (let i = 7; i >= 0; i--) all.push((b >>> i) & 1);
  let k = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let n = 0; n < size; n++) for (let j = 0; j < 2; j++) {
      const c = right - j, up = ((right + 1) & 2) === 0, r = up ? size - 1 - n : n;
      if (!fixed[r][c]) { m[r][c] = k < all.length ? all[k] === 1 : false; k++; }
    }
  }
  // Try the eight masks; keep the one with the lowest penalty.
  const MASKS = [(r: number, c: number) => (r + c) % 2 === 0, (r: number) => r % 2 === 0, (_: number, c: number) => c % 3 === 0, (r: number, c: number) => (r + c) % 3 === 0,
    (r: number, c: number) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r: number, c: number) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r: number, c: number) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r: number, c: number) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0];
  const format = (mask: number) => { const d = (LEVEL_BITS[level] << 3) | mask; let r = d << 10; for (let i = 14; i >= 10; i--) if ((r >>> i) & 1) r ^= 0x537 << (i - 10); return ((d << 10) | r) ^ 0x5412; };
  const draw = (g: boolean[][], mask: number) => {
    const f = format(mask), bit = (i: number) => ((f >>> i) & 1) === 1;
    // g[row][column]: first copy around the top-left finder, second split between the other two.
    for (let i = 0; i <= 5; i++) g[i][8] = bit(i);
    g[7][8] = bit(6); g[8][8] = bit(7); g[8][7] = bit(8);
    for (let i = 9; i < 15; i++) g[8][14 - i] = bit(i);
    for (let i = 0; i < 8; i++) g[8][size - 1 - i] = bit(i);
    for (let i = 8; i < 15; i++) g[size - 15 + i][8] = bit(i);
    g[size - 8][8] = true;
    if (v >= 7) { let r = v << 12; for (let i = 17; i >= 12; i--) if ((r >>> i) & 1) r ^= 0x1f25 << (i - 12); const vb = (v << 12) | r; for (let i = 0; i < 18; i++) { const b = ((vb >>> i) & 1) === 1, a = Math.floor(i / 3), c = size - 11 + (i % 3); g[a][c] = b; g[c][a] = b; } }
  };
  const penalty = (g: boolean[][]) => {
    let p = 0;
    for (const line of [g, g[0].map((_, c) => g.map(row => row[c]))]) for (const row of line) {
      let run = 1; for (let i = 1; i <= size; i++) { if (i < size && row[i] === row[i - 1]) run++; else { if (run >= 5) p += run - 2; run = 1; } }
      for (let i = 0; i + 10 < size + 1; i++) { const s = row.slice(i, i + 11).map(x => (x ? 1 : 0)).join(''); if (s === '10111010000' || s === '00001011101') p += 40; }
    }
    for (let r = 0; r < size - 1; r++) for (let c = 0; c < size - 1; c++) { const x = g[r][c]; if (x === g[r][c + 1] && x === g[r + 1][c] && x === g[r + 1][c + 1]) p += 3; }
    const dark = g.flat().filter(Boolean).length; p += Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5) * 10;
    return p;
  };
  let best: boolean[][] = m, low = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const g = m.map((row, r) => row.map((x, c) => (fixed[r][c] ? x : x !== MASKS[mask](r, c))));
    draw(g, mask); const p = penalty(g); if (p < low) { low = p; best = g; }
  }
  return best;
}
