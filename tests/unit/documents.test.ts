import { describe, expect, it } from 'vitest';
import { BigNumber, jsonPath, parseJson, stringifyJson } from '../../src/ui/json';
import { boxPart } from '../../src/ui/review';

const fail = (s: string) => { try { parseJson(s); } catch (e: any) { return e.message as string; } return 'no error'; };
describe('parseJson', () => {
  it('reads plain JSON like JSON.parse', () => { for (const s of ['{"a":[1,2.5e3,null,true,"x\\"y"]}', '[]', '3', '"a"', ' null ']) expect(parseJson(s)).toEqual(JSON.parse(s)); });
  it('keeps every digit of long whole numbers, and nothing else', () => {
    const v = parseJson('{"id":12345678901234567890,"neg":-98765432109876543210,"safe":1234567890123456,"text":"12345678901234567890","f":0.12345678901234567890}');
    expect(v.id).toBeInstanceOf(BigNumber); expect(String(v.neg)).toBe('-98765432109876543210'); expect(v.safe).toBe(1234567890123456); expect(v.text).toBe('12345678901234567890'); expect(v.f).toBeCloseTo(0.1234567890123);
    expect(stringifyJson(v, 0)).toBe('{"id":12345678901234567890,"neg":-98765432109876543210,"safe":1234567890123456,"text":"12345678901234567890","f":0.12345678901234568}');
  });
  it('reads JSON Lines and a byte order mark', () => { expect(parseJson('{"a":1}\n{"a":2}\r\n\n{"a":3}\n')).toEqual([{ a: 1 }, { a: 2 }, { a: 3 }]); expect(parseJson('\ufeff[1]')).toEqual([1]); });
  it('says where a mistake is', () => {
    expect(fail('{"a":1,\n "b":}')).toBe('Line 2, column 6: unexpected }'); expect(fail('[1,2')).toBe('Line 1, column 5: the text ends too early'); expect(fail('')).toContain('ends too early'); expect(fail('[1,]')).toBe('Line 1, column 4: unexpected ]'); expect(fail('{"a" 1}')).toBe('Line 1, column 6: unexpected 1}'); expect(fail('{"a":1} x')).toBe('Line 1, column 9: unexpected x');
    expect(fail('{"a":01}')).toContain('column 7'); expect(fail("{'a':1}")).toContain('column 2'); expect(fail('{"a":1}\n{"a":2}\n{"a":}\n{"a":4}')).toBe('Line 3, column 6: unexpected }');
  });
  it('finds an error wherever JSON.parse does (random damage)', () => {
    let seed = 7; const rnd = (n: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n, base = '{"a":[1,-2.5,{"b":"x\\n"}],"c":null,"d":{"e":true}}';
    for (let i = 0; i < 4000; i++) { const at = rnd(base.length), s = base.slice(0, at) + ['', ',', '}', '"', ' ', '1', ':'][rnd(7)] + base.slice(at + rnd(3)); let ok = true; try { JSON.parse(s); } catch { ok = false; } const m = fail(s); expect(m === 'no error', s).toBe(ok); if (!ok) expect(m, s).toMatch(/^Line \d+, column \d+: /); }
  });
  it('reads a very long string and deep nesting in an error', () => { expect(fail(`["${'a'.repeat(3e6)}",]`)).toContain('unexpected ]'); expect(fail('['.repeat(5000))).toContain('ends too early'); });
});
it('jsonPath', () => { expect(jsonPath(['a', 0, 'b c', 'd"e'])).toBe('$.a[0]["b c"]["d\\"e"]'); expect(jsonPath([])).toBe('$'); });
describe('boxPart', () => {
  const near = (b: any, w?: number, h?: number) => { const r = boxPart(b, w, h)!; return [r.x, r.y, r.w, r.h].map(v => +v.toFixed(4)); }, want = [0.1, 0.2, 0.3, 0.05];
  it('takes every usual shape', () => {
    expect(near([0.1, 0.2, 0.3, 0.05], 850, 1100)).toEqual(want); expect(near([85, 220, 255, 55], 850, 1100)).toEqual(want); expect(near({ x: 85, y: 220, width: 255, height: 55 }, 850, 1100)).toEqual(want); expect(near({ Left: 0.1, Top: 0.2, Width: 0.3, Height: 0.05 })).toEqual(want);
    expect(near([85, 220, 340, 220, 340, 275, 85, 275], 850, 1100)).toEqual(want); expect(near([{ x: 85, y: 220 }, { x: 340, y: 220 }, { x: 340, y: 275 }, { x: 85, y: 275 }], 850, 1100)).toEqual(want); expect(near([{ X: 0.1, Y: 0.2 }, { X: 0.4, Y: 0.2 }, { X: 0.4, Y: 0.25 }])).toEqual(want);
  });
  it('refuses what is not a box', () => { for (const b of [null, undefined, [], [1, 2], {}, ['a', 1, 2, 3], 'x']) expect(boxPart(b)).toBeNull(); });
});
