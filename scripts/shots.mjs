// Screenshots of every page and panel, for checking the look by eye. Needs the demo on :5190.
import { chromium } from '@playwright/test';
const out = 'test-results/audit/', b = await chromium.launch();
const go = async (h, size = { width: 1440, height: 860 }, scheme = 'light') => { const p = await b.newPage({ viewport: size, colorScheme: scheme }); await p.goto('http://localhost:5190/#' + h); await p.locator('.hk-window .hk-row').first().waitFor(); await p.waitForTimeout(300); return p; };
for (const h of ['orders', 'tree', 'server', 'cards', 'text']) { const p = await go(h); await p.screenshot({ path: `${out}${h}.png` }); await p.close(); }
{ const p = await go('orders', undefined, 'dark'); await p.screenshot({ path: out + 'dark.png' }); await p.close(); }
{ const p = await go('orders', { width: 390, height: 780 }); await p.screenshot({ path: out + 'phone.png' }); await p.close(); }
for (const n of ['Filters', 'Pivot', 'Columns', 'Export']) { const p = await go('orders'); await p.getByRole('button', { name: n }).first().click(); if (n === 'Filters') { await p.getByRole('button', { name: 'Add rule' }).click(); await p.getByRole('button', { name: 'Add group' }).first().click(); } await p.waitForTimeout(250); await p.screenshot({ path: `${out}panel-${n}.png`, clip: { x: 0, y: 0, width: 900, height: 560 } }); await p.close(); }
{ const p = await go('orders'); await p.locator('[data-h="stage"]').hover(); await p.getByLabel('Column menu: Stage').click(); await p.waitForTimeout(250); await p.screenshot({ path: out + 'panel-menu.png', clip: { x: 400, y: 0, width: 900, height: 860 } }); await p.close(); }
{ const p = await go('orders'); await p.evaluate(() => { window.grid.set({ groupBy: ['origin'], summaries: { kilos: 'sum', value: 'sum' } }); window.grid.toggleOpen(window.grid.at(0).id); window.grid.selectRows([window.grid.at(2).id, window.grid.at(3).id], true); }); await p.waitForTimeout(250); await p.screenshot({ path: out + 'grouped.png' }); await p.close(); }
{ const p = await go('orders'); await p.getByRole('button', { name: 'Appearance' }).click(); await p.waitForTimeout(250); await p.screenshot({ path: out + 'appearance.png' }); await p.close(); }
await b.close();
