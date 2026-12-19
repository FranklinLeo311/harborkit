/** Row offsets. Uniform heights are O(1); mixed heights use prefix sums with binary search. */
export class RowMetrics {
  private sums: Float64Array | null = null;
  readonly total: number;
  constructor(readonly count: number, readonly base: number, heightOf?: (i: number) => number) {
    if (heightOf) {
      const s = new Float64Array(count + 1);
      for (let i = 0; i < count; i++) s[i + 1] = s[i] + heightOf(i);
      this.sums = s;
      this.total = s[count];
    } else this.total = count * base;
  }
  offset(i: number) { return this.sums ? this.sums[i] : i * this.base; }
  height(i: number) { return this.sums ? this.sums[i + 1] - this.sums[i] : this.base; }
  indexAt(y: number) {
    if (this.count === 0 || y <= 0) return 0;
    if (!this.sums) return Math.min(this.count - 1, Math.floor(y / this.base));
    let lo = 0, hi = this.count - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.sums[m] <= y) lo = m; else hi = m - 1; }
    return lo;
  }
}

/** Browsers clamp very tall elements, so beyond this height the scrollbar is scaled. */
export const MAX_SCROLL = 15_000_000;
export class ScrollMap {
  readonly height: number;
  private ratio: number;
  constructor(total: number, viewport: number) {
    this.height = Math.min(total, MAX_SCROLL);
    this.ratio = total > MAX_SCROLL ? (total - viewport) / (MAX_SCROLL - viewport) : 1;
  }
  toContent(scrollTop: number) { return this.ratio === 1 ? scrollTop : Math.round(scrollTop * this.ratio); }
  toScroll(y: number) { return y / this.ratio; }
}
