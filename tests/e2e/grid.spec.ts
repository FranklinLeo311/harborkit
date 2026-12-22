import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => {
  const list: string[] = []; errors.set(page, list);
  page.on('pageerror', e => list.push(String(e))); page.on('console', m => { if (m.type() === 'error') list.push(m.text()); });
});
test.afterEach(async ({ page }) => { expect(errors.get(page)).toEqual([]); });

const open = async (page: Page, hash = 'orders') => { await page.goto(`/#${hash}`); await page.locator('.hk-row').first().waitFor(); };
const cell = (p: Page, row: number, key: string) => p.locator(`.hk-window [data-r="${row}"] [data-k="${key}"]`);
const head = (p: Page, key: string) => p.locator(`[data-h="${key}"]`);
const grid = <T,>(p: Page, f: (g: any) => T) => p.evaluate(`(${f.toString()})(window.grid)`) as Promise<T>;
const drag = async (p: Page, from: any, to: any, at?: { x: number; y: number }) => {
  const a = (await from.boundingBox())!, b = (await to.boundingBox())!;
  await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down();
  await p.mouse.move(b.x + (at?.x ?? b.width / 2), b.y + (at?.y ?? b.height / 2), { steps: 8 }); await p.mouse.up();
};

test('sorts, multi-sorts and shows the order', async ({ page }) => {
  await open(page);
  await head(page, 'kilos').locator('.hk-text').click(); await expect(head(page, 'kilos')).toHaveAttribute('aria-sort', 'ascending'); await expect(cell(page, 0, 'kilos')).toHaveText('60');
  await head(page, 'origin').locator('.hk-text').click(); await head(page, 'price').locator('.hk-text').click({ modifiers: ['Shift'] });
  await expect(head(page, 'price').locator('small')).toHaveText('2'); await expect(cell(page, 0, 'origin')).toHaveText('Brazil');
});
test('filters from the header, search box, value list and nested builder', async ({ page }) => {
  await open(page);
  await page.locator('.hk-hfilter').getByLabel('Kilos').fill('>=950'); await expect(page.locator('.hk-status')).toContainText('of 5,000 rows'); expect(await grid(page, g => g.selectedRows() && Array.from(g.matchedRows() as number[]).every(i => g.rows[i].kilos >= 950))).toBe(true);
  await page.locator('.hk-hfilter').getByLabel('Kilos').fill(''); await page.getByLabel('Search all columns').fill('kenya north quay'); await expect(cell(page, 0, 'origin')).toHaveText('Kenya');
  await page.getByLabel('Search all columns').fill('zzz'); await expect(page.getByText('No rows match the filters')).toBeVisible(); await page.getByRole('button', { name: 'Clear filters' }).click(); await expect(page.locator('.hk-status')).toContainText('5,000 rows');
  await head(page, 'stage').hover(); await page.getByLabel('Column menu: Stage').click(); await page.locator('.hk-pop').getByText('Shipped').click(); await page.keyboard.press('Escape'); await expect(cell(page, 0, 'stage')).toHaveText('Shipped');
  await page.getByRole('button', { name: 'Filters' }).click(); await page.getByRole('button', { name: 'Add group' }).first().click(); await page.locator('.hk-rules .hk-rules').getByLabel('Lot').fill('lot 12'); await expect.poll(() => grid(page, g => g.display().matched)).toBeLessThan(200);
});
test('resizes, fits, reorders, pins and hides columns', async ({ page }) => {
  await open(page);
  const w = async () => (await head(page, 'roaster').boundingBox())!.width, before = await w(), h = (await head(page, 'roaster').locator('.hk-resize').boundingBox())!;
  await page.mouse.move(h.x + 4, h.y + 10); await page.mouse.down(); await page.mouse.move(h.x + 64, h.y + 10, { steps: 4 }); await page.mouse.up(); expect(await w()).toBeCloseTo(before + 60, 0);
  await head(page, 'roaster').locator('.hk-resize').dblclick(); expect(await w()).toBeLessThan(before + 20);
  await drag(page, head(page, 'origin').locator('.hk-text'), head(page, 'roaster'), { x: 5, y: 15 }); expect(await grid(page, g => g.layout().center.slice(0, 2).map((c: any) => c.col.key))).toEqual(['origin', 'roaster']);
  await head(page, 'due').hover(); await page.getByLabel('Column menu: Due').click(); await page.getByRole('menuitem', { name: 'Pin to end' }).click();
  const x = (await head(page, 'due').boundingBox())!.x; await page.locator('.hk-scroller').evaluate(e => { e.scrollLeft = 400; }); expect((await head(page, 'due').boundingBox())!.x).toBeCloseTo(x, 0); expect((await cell(page, 0, 'due').boundingBox())!.x).toBeCloseTo(x, 0);
  await page.getByRole('button', { name: 'Columns' }).click(); await page.locator('.hk-pop').getByText('Roaster').click(); await expect(head(page, 'roaster')).toHaveCount(0);
});
test('header and body columns stay aligned while scrolling sideways', async ({ page }) => {
  await open(page);
  for (const left of [0, 333, 900]) { await page.locator('.hk-scroller').evaluate((e, l) => { e.scrollLeft = l; }, left); await page.waitForTimeout(60); const off = await page.evaluate(() => [...document.querySelectorAll('.hk-window .hk-row:nth-child(2) [data-k]')].map(c => Math.abs(c.getBoundingClientRect().x - document.querySelector(`[data-h="${c.getAttribute('data-k')}"]`)!.getBoundingClientRect().x))); expect(Math.max(...off)).toBeLessThan(1); }
});
test('edits with validation, keyboard flow, undo and redo', async ({ page }) => {
  await open(page); const was = await cell(page, 0, 'kilos').innerText();
  await cell(page, 0, 'kilos').dblclick(); await page.keyboard.type('-5'); await page.keyboard.press('Enter'); await expect(page.locator('.hk-error')).toHaveText('Cannot be negative');
  await page.locator('.hk-editor input').fill('777'); await page.keyboard.press('Enter'); await expect(cell(page, 0, 'kilos')).toHaveText('777'); await expect(cell(page, 1, 'kilos')).toHaveClass(/hk-active/);
  await page.keyboard.press('Control+z'); await expect(cell(page, 0, 'kilos')).toHaveText(was); await page.keyboard.press('Control+y'); await expect(cell(page, 0, 'kilos')).toHaveText('777');
  await cell(page, 2, 'roaster').click(); await page.keyboard.type('New name'); await page.keyboard.press('Tab'); await expect(cell(page, 2, 'roaster')).toHaveText('New name'); await expect(cell(page, 2, 'origin').locator('input')).toBeFocused(); await page.keyboard.press('Escape');
  await cell(page, 3, 'stage').dblclick(); await page.locator('.hk-editor select').selectOption('Packed'); await page.keyboard.press('Enter'); await expect(cell(page, 3, 'stage')).toHaveText('Packed');
  await cell(page, 3, 'due').dblclick(); await page.locator('.hk-editor input').fill('2027-02-03'); await page.keyboard.press('Enter'); expect(await grid(page, g => g.at(3).row.due)).toBe('2027-02-03');
});
test('selects ranges, copies, pastes, fills, clears and charts', async ({ page }) => {
  await open(page);
  await drag(page, cell(page, 0, 'roaster'), cell(page, 2, 'origin')); await expect(page.locator('.hk-stats')).toContainText('Count 6'); await page.keyboard.press('Control+c');
  const text = await page.evaluate(() => navigator.clipboard.readText()); expect(text.split('\n')).toHaveLength(3);
  await cell(page, 5, 'roaster').click(); await page.keyboard.press('Control+v'); expect(await grid(page, g => [5, 6, 7].map(i => `${g.at(i).row.roaster}\t${g.at(i).row.origin}`).join('\n'))).toBe(text);
  await cell(page, 0, 'lot').click(); await drag(page, page.locator('[data-fill]'), cell(page, 3, 'lot')); await expect(cell(page, 3, 'lot')).toHaveText('Lot 4');
  await cell(page, 1, 'kilos').click(); await page.keyboard.press('Delete'); await expect(cell(page, 1, 'kilos')).toHaveText('');
  await drag(page, cell(page, 2, 'stage'), cell(page, 8, 'price')); await cell(page, 4, 'kilos').click({ button: 'right' }); await page.getByRole('menuitem', { name: 'Chart selection' }).click(); await expect(page.locator('.hk-chart rect')).toHaveCount(14); await page.screenshot({ path: 'test-results/chart.png' });
});
test('selects rows with shift, all, and group checkboxes', async ({ page }) => {
  await open(page);
  await cell(page, 1, '__select').click(); await cell(page, 4, '__select').click({ modifiers: ['Shift'] }); await expect(page.locator('.hk-status')).toContainText('4 selected'); await page.getByLabel('Select all rows').click(); await expect(page.locator('.hk-status')).toContainText('5,000 selected');
  await page.getByLabel('Select all rows').click(); await drag(page, head(page, 'origin').locator('.hk-text'), page.locator('.hk-groupbar')); await cell(page, 0, '__select').click(); expect(await grid(page, g => g.selectedRows().every((r: any) => r.origin === 'Brazil') && g.selectedCount > 100)).toBe(true);
});
test('groups with summaries, then pivots', async ({ page }) => {
  await open(page);
  await drag(page, head(page, 'origin').locator('.hk-text'), page.locator('.hk-groupbar')); await expect(cell(page, 0, '__group')).toContainText('Brazil');
  await head(page, 'kilos').hover(); await page.getByLabel('Column menu: Kilos').click(); await page.getByRole('combobox', { name: 'Summary' }).selectOption('sum'); await page.keyboard.press('Escape');
  const sum = await grid(page, g => g.rows.reduce((a: number, r: any) => a + (r.kilos ?? 0), 0)); await expect(page.locator('[data-total="kilos"]')).toContainText(sum.toLocaleString('en-US'));
  await cell(page, 0, '__group').locator('button').click(); await expect(cell(page, 1, 'origin')).toHaveText('Brazil'); await page.screenshot({ path: 'test-results/grouped.png' });
  await page.getByRole('button', { name: 'Pivot' }).click(); const pop = page.locator('.hk-pop'); await pop.getByLabel('Add: Rows').selectOption('roaster'); await pop.getByLabel('Add: Columns').selectOption('stage'); await pop.getByLabel('Add: Values').selectOption('kilos'); await pop.getByText('Pivot mode').click(); await page.keyboard.press('Escape');
  await expect(page.locator('.hk-hgroup', { hasText: 'Roasting' })).toBeVisible(); await expect(page.locator('.hk-window .hk-row')).toHaveCount(8); const edges = await page.evaluate(() => [...document.querySelectorAll('.hk-window [data-r="0"] [data-k^="__pv"] .hk-text')].map(c => Math.abs(c.getBoundingClientRect().right - document.querySelector(`[data-h="${c.closest('[data-k]')!.getAttribute('data-k')}"] .hk-text`)!.getBoundingClientRect().right))); expect(Math.max(...edges)).toBeLessThan(1); await page.screenshot({ path: 'test-results/pivot.png' });
});
test('opens details, moves and pins rows', async ({ page }) => {
  await open(page);
  await cell(page, 0, '__detail').locator('button').click(); await expect(page.locator('.hk-detail')).toContainText('Lot 1 from'); await cell(page, 0, '__detail').locator('button').click(); await expect(page.locator('.hk-detail')).toHaveCount(0);
  const r = (await cell(page, 2, 'roaster').boundingBox())!; await drag(page, cell(page, 0, '__drag').locator('.hk-grip'), cell(page, 2, 'roaster'), { x: 20, y: r.height - 4 }); expect(await grid(page, g => [0, 1, 2].map(i => g.at(i).id))).toEqual([2, 3, 1]);
  await cell(page, 4, 'roaster').click({ button: 'right' }); await page.getByRole('menuitem', { name: 'Pin row to top' }).click(); await page.locator('.hk-scroller').evaluate(e => { e.scrollTop = 5000; }); await expect(page.locator('.hk-pins')).toContainText('Lot 5'); await expect(page.locator('.hk-pins')).toBeInViewport();
});
test('finds text and scrolls to it', async ({ page }) => {
  await open(page); await cell(page, 0, 'lot').click(); await page.keyboard.press('Control+f'); await page.getByPlaceholder('Find').fill('Lot 4321'); await expect(page.locator('.hk-find')).toContainText('1 of 1'); await expect(page.locator('.hk-hit')).toBeInViewport(); await expect(page.locator('.hk-hit mark')).toHaveText('Lot 4321'); await page.keyboard.press('Escape'); await expect(page.locator('.hk-find')).toHaveCount(0);
});
test('works by keyboard alone', async ({ page }) => {
  await open(page); await page.locator('.hk-scroller').focus(); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Control+End'); await expect(page.locator('.hk-active')).toBeInViewport(); expect(await grid(page, g => g.ui.active.row)).toBe(4999);
  await page.keyboard.press('Control+Home'); for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('Enter'); await expect(head(page, 'lot')).toHaveAttribute('aria-sort', 'ascending');
  const id = await page.locator('.hk-scroller').getAttribute('aria-activedescendant'); await expect(page.locator(`[id="${id}"]`)).toHaveCount(1); await page.keyboard.press('Alt+ArrowDown'); await expect(page.locator('.hk-pop')).toBeVisible();
});
test('saves views and restores layout after a reload', async ({ page }) => {
  await open(page); await grid(page, g => { g.pinColumn('due', 'left'); g.hideColumn('notes'); }); await page.getByRole('button', { name: 'Views' }).click(); await page.getByLabel('View name').fill('Mine'); await page.getByRole('button', { name: 'Save view' }).click(); await page.getByRole('button', { name: 'Reset view' }).click(); expect(await grid(page, g => g.state.hidden.length)).toBe(0);
  await page.locator('.hk-link', { hasText: 'Mine' }).click(); await page.waitForTimeout(450); await page.reload(); await page.locator('.hk-row').first().waitFor(); expect(await grid(page, g => [g.state.hidden, g.state.pinned.left])).toEqual([['notes'], ['lot', 'due']]);
});
test('downloads Excel and CSV', async ({ page }) => {
  await open(page); for (const [name, sig] of [['Excel (.xlsx)', 'PK'], ['CSV', '﻿Lot']]) { await page.getByRole('button', { name: 'Export' }).click(); const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name }).click()]); expect(readFileSync((await d.path())!, 'utf8').startsWith(sig)).toBe(true); }
});
test('pages', async ({ page }) => {
  await open(page); await grid(page, g => g.set({ pageSize: 50 })); await page.getByLabel('Next page').click(); await expect(cell(page, 0, 'lot')).toHaveText('Lot 51'); await expect(page.locator('.hk-pager .hk-range')).toHaveText(`51–100 of ${(5000).toLocaleString('en-US')}`); await expect(page.getByRole('button', { name: 'Page 2', exact: true })).toHaveAttribute('aria-current', 'page');
});
test('tree data totals children and loads lazily', async ({ page }) => {
  await open(page, 'tree'); await expect(cell(page, 0, 'hours')).toHaveText('42'); await cell(page, 0, '__group').locator('button').click(); await expect(cell(page, 1, '__group')).toHaveText('Slates'); await page.getByRole('button', { name: 'Garden' }).click(); await expect(page.locator('.hk-window')).toContainText('Beds');
});
test('server rows load on demand, sort remotely and recover from an error', async ({ page }) => {
  await open(page, 'server'); await expect(cell(page, 0, 'lot')).toHaveText('Lot 1'); await page.locator('.hk-scroller').evaluate(e => { e.scrollTop = 400000; }); await expect(page.locator('.hk-bone').first()).toBeVisible(); await expect(page.locator('.hk-bone')).toHaveCount(0); await expect(page.locator('[data-calls]')).toHaveText(/^[234] requests/);
  await head(page, 'kilos').locator('.hk-text').click(); await expect(cell(page, 0, 'kilos')).toHaveText('60'); await page.getByRole('button', { name: 'Fail next call' }).click(); await expect(page.getByRole('alert')).toContainText('did not answer'); await page.getByRole('button', { name: 'Try again' }).click(); await expect(cell(page, 0, 'kilos')).toHaveText('60');
});
test('a million rows reach the very last one with few elements', async ({ page }) => {
  await open(page, 'big'); await page.locator('.hk-scroller').evaluate(e => { e.scrollTop = e.scrollHeight; }); await expect(page.locator('.hk-window')).toContainText('Lot 1000000'); const last = page.locator('[data-r="999999"]'); await expect(last).toBeInViewport({ ratio: 0.95 }); expect(await page.locator('.hk-window .hk-row').count()).toBeLessThan(45);
  await grid(page, g => { g.activate(500000, 2); g.reveal(500000, 2); }); await expect(page.locator('.hk-active')).toBeInViewport();
});
test('live updates keep the scroll position', async ({ page }) => {
  await open(page, 'live'); await page.locator('.hk-scroller').evaluate(e => { e.scrollTop = 200; }); const a = await grid(page, g => g.version); await page.waitForTimeout(1300); expect(await grid(page, g => g.version)).toBeGreaterThan(a); expect(await page.locator('.hk-scroller').evaluate(e => e.scrollTop)).toBe(200);
});
test('cards, wrapped rows, merged cells and spans', async ({ page }) => {
  await open(page, 'cards'); await expect(page.locator('.hk-window .hk-row').first()).toContainText('Harbour Row|Lot 1'.split('|')[1]); await page.screenshot({ path: 'test-results/cards.png' });
  await page.goto('/#text'); await page.locator('[data-k="body"]').first().waitFor(); await page.waitForTimeout(200);
  const gaps = await page.evaluate(() => { const r = [...document.querySelectorAll('.hk-window .hk-row')].map(e => e.getBoundingClientRect()); return r.slice(1).map((b, i) => Math.abs(b.top - r[i].bottom)); }); expect(Math.max(...gaps)).toBeLessThan(1.5);
  const [a, h1, h2] = await Promise.all([cell(page, 0, 'a').boundingBox(), head(page, 'a').boundingBox(), head(page, 'b').boundingBox()]); expect(a!.width).toBeCloseTo(h1!.width + h2!.width, 0); await expect(cell(page, 1, 'kind').locator('.hk-text')).toBeHidden(); await page.screenshot({ path: 'test-results/text.png' });
});
test('appearance changes apply live, reject bad values, and right-to-left mirrors', async ({ page }) => {
  await open(page); await cell(page, 0, 'lot').dblclick(); await page.getByRole('button', { name: 'Appearance' }).click(); await page.getByRole('button', { name: 'Night' }).click(); await expect(page.locator('.hk')).toHaveAttribute('data-mode', 'dark'); await page.screenshot({ path: 'test-results/night.png' });
  await page.getByRole('button', { name: 'JSON' }).click(); await page.getByLabel('Theme JSON').fill('{"accent":"red;}","radius":900,"customCss":"@import url(http://x);.hk-hcell{letter-spacing:1px}"}'); await page.getByRole('button', { name: 'Apply JSON' }).click();
  expect(await page.locator('.hk').first().evaluate(e => [e.style.getPropertyValue('--hk-accent'), e.style.getPropertyValue('--hk-radius'), e.querySelector('style')!.textContent])).toEqual(['#1d6b57', '24px', '.hk-hcell{letter-spacing:1px}']);
  await page.getByRole('button', { name: 'Right to left' }).click(); const [s, r] = await Promise.all([page.locator('.hk').boundingBox(), head(page, 'lot').boundingBox()]); expect(r!.x).toBeGreaterThan(s!.x + s!.width / 2); await page.locator('.hk-scroller').evaluate(e => { e.scrollLeft = -500; }); await page.waitForTimeout(80); await expect(head(page, 'due')).toBeInViewport(); await page.screenshot({ path: 'test-results/rtl.png' });
});
test('looks right', async ({ page }) => { await open(page); await drag(page, cell(page, 3, 'stage'), cell(page, 7, 'price')); await page.screenshot({ path: 'test-results/orders.png' }); });

test('spacing holds together: no clipped totals, bars clear of numbers, even header controls', async ({ page }) => {
  await open(page); await grid(page, g => g.set({ summaries: { kilos: 'sum', value: 'sum' } })); await page.locator('[data-total="kilos"]').waitFor();
  const bad = await page.evaluate(() => ({
    clipped: [...document.querySelectorAll('[data-total] .hk-text')].filter(e => e.scrollWidth > e.clientWidth + 1).length,
    overlap: [...document.querySelectorAll('.hk-window [data-k="kilos"]')].filter(c => { const b = c.querySelector('.hk-bar'), t = c.querySelector('.hk-text'); return b && t && b.getBoundingClientRect().right > t.getBoundingClientRect().left; }).length,
    heights: new Set([...document.querySelectorAll('.hk-hfilter .hk-input')].map(e => e.getBoundingClientRect().height)).size,
  })); expect(bad).toEqual({ clipped: 0, overlap: 0, heights: 1 });
});
test('a phone keeps room for data and panels stay on screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 }); await open(page);
  expect(await grid(page, g => g.layout().leftWidth)).toBeLessThan(100); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.locator('.hk-tool').nth(1).click(); await page.getByRole('button', { name: 'Add rule' }).click(); const b = (await page.locator('.hk-pop').boundingBox())!; expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(390);
  expect(await page.locator('.hk-pop').evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
});
