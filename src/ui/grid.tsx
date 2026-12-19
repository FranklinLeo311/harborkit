// The data grid as <hk-grid>, for pages without React. The build swaps React for Preact (about 5 kB) in this file only.
import { createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DataGrid, type DataGridProps } from '../react/DataGrid';
import type { GridStore } from '../core';
import css from '../styles.css?inline';

const Base = (typeof HTMLElement === 'undefined' ? class {} : HTMLElement) as typeof HTMLElement;
/** Set `options` (the same props as the React DataGrid). `grid` is the store. Fires `rowschange`, `statechange`, `selectionchange`. */
export class HkGrid extends Base {
  private view?: Root; private o: DataGridProps = { columns: [] }; grid: GridStore | null = null;
  get options() { return this.o; }
  set options(o: DataGridProps) { this.o = o; this.draw(); }
  connectedCallback() {
    if (Object.hasOwn(this, 'options')) { const o = this.options; delete (this as any).options; this.o = o; }
    this.style.display ||= 'block';
    const root = this.getRootNode() as Document | ShadowRoot; if (!root.querySelector('style[data-hk-grid]')) { const s = document.createElement('style'); s.dataset.hkGrid = ''; s.textContent = css; (root === document ? document.head : root as ShadowRoot).append(s); }
    this.view ??= createRoot(this); this.draw();
  }
  disconnectedCallback() { queueMicrotask(() => { if (!this.isConnected) { this.view?.unmount(); this.view = undefined; } }); }
  private say(type: string, detail: any) { this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true })); }
  private draw() {
    const o = this.o;
    this.view?.render(createElement(DataGrid, { ...o, apiRef: (s: any) => { this.grid = s; }, onRowsChange: (rows: any[], changes: any) => { o.onRowsChange?.(rows, changes); this.say('rowschange', { rows, changes }); }, onStateChange: (s: any) => { o.onStateChange?.(s); this.say('statechange', s); }, onSelectionChange: (s: any) => { o.onSelectionChange?.(s); this.say('selectionchange', s); } } as any));
  }
}
if (typeof customElements !== 'undefined' && !customElements.get('hk-grid')) customElements.define('hk-grid', HkGrid);
