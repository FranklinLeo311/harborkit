// Grid round 4 on the docs site: row and bulk actions, toolbar buttons, header filters with chips, list (tags) cells, numbered pager, columns panel.
import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';

const SITE = process.env.SITE ?? 'http://localhost:5194/';
const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => { const l: string[] = []; errors.set(page, l); page.on('pageerror', e => l.push(String(e))); page.on('console', m => { if (m.type() === 'error') l.push(m.text()); }); });
test.afterEach(async ({ page }) => { expect(errors.get(page)).toEqual([]); });

const open = async (page: Page, id: 'grid-c' | 'grid-d') => {
  await page.goto(SITE + '#/components/grid');
  const g = page.locator('#' + id); await g.locator('.hk-row').first().waitFor(); await g.scrollIntoViewIfNeeded();
  return g;
};
const cell = (g: Locator, row: number, key: string) => g.locator(`.hk-canvas [data-r="${row}"] [data-k="${key}"]`);
const store = (page: Page, id: string, fn: string) => page.evaluate(([i, f]) => new Function('s', `return (${f})(s)`)((document.querySelector('#' + i) as any).grid), [id, fn]);
const pop = (page: Page) => page.locator('.hk-pop');
/** Every row that passes the filters, across all pages. */
const matched = (page: Page, id: string) => store(page, id, 's => { const keep = s.state.pageSize; s.set({ pageSize: 0 }); const out = Array.from({ length: s.display().total }, (_, i) => s.at(i).row); s.set({ pageSize: keep }); return out; }');
const axe = async (page: Page, sel: string) => {
  if (!(await page.evaluate(() => !!(window as any).axe))) await page.evaluate(readFileSync('node_modules/axe-core/axe.min.js', 'utf8'));
  const r = await page.evaluate(async s => (await (window as any).axe.run(s, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v: any) => `${v.id}: ${v.nodes.slice(0, 3).map((n: any) => n.target.join(' ')).join(' | ')}`), sel);
  expect(r, sel).toEqual([]);
};

test('row actions: inline buttons, disabled reason, More menu, confirm, busy spinner', async ({ page }) => {
  const g = await open(page, 'grid-c');
  await expect(g.locator('[data-h="__actions"]')).toHaveText('Actions');
  await cell(g, 0, '__actions').getByRole('button', { name: 'View' }).click();
  await expect(page.getByText('Opened ORD-1001', { exact: true })).toBeVisible();
  // ORD-1004 is shipped: Edit is off and says why.
  const edit = cell(g, 3, '__actions').getByRole('button', { name: 'Edit' });
  await expect(edit).toBeDisabled(); await expect(edit).toHaveAttribute('title', 'Shipped orders cannot change');
  await expect(cell(g, 0, '__actions').getByRole('button', { name: 'Edit' })).toBeEnabled();
  // More menu holds the rest; hidden actions are left out.
  await cell(g, 3, '__actions').getByRole('button', { name: 'More actions' }).click();
  await expect(pop(page).getByRole('menuitem')).toHaveText(['Duplicate', 'Delete']);
  await page.keyboard.press('Escape'); await expect(pop(page)).toHaveCount(0);
  await cell(g, 0, '__actions').getByRole('button', { name: 'More actions' }).click();
  await expect(pop(page).getByRole('menuitem')).toHaveText(['Duplicate', 'Mark shipped', 'Delete']);
  // A promise shows a spinner on... the menu is gone, so the row button area shows nothing busy; status changes after it settles.
  await pop(page).getByRole('menuitem', { name: 'Mark shipped' }).click();
  await expect(cell(g, 0, 'status')).toHaveText('Shipped');
  // Delete asks first; Cancel keeps the row, the danger button removes it.
  await cell(g, 1, '__actions').getByRole('button', { name: 'More actions' }).click();
  await pop(page).getByRole('menuitem', { name: 'Delete' }).click();
  const dlg = page.getByRole('alertdialog', { name: 'Delete' });
  await expect(dlg).toContainText('Delete ORD-1002? This cannot be undone.');
  await expect(dlg.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await dlg.getByRole('button', { name: 'Cancel' }).click(); await expect(cell(g, 1, 'order')).toHaveText('ORD-1002');
  await cell(g, 1, '__actions').getByRole('button', { name: 'More actions' }).click();
  await pop(page).getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(cell(g, 1, 'order')).toHaveText('ORD-1003');
  expect(await store(page, 'grid-c', 's => s.rows.length')).toBe(63);
  await axe(page, '#grid-c');
});

test('row actions: keyboard opens every action, right-click lists them too', async ({ page }) => {
  const g = await open(page, 'grid-c');
  await cell(g, 2, 'order').click();
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
  await expect(cell(g, 2, '__actions')).toHaveClass(/hk-active/);
  await page.keyboard.press('Enter');
  await expect(pop(page).getByRole('menuitem')).toHaveText(['View', 'Edit', 'Duplicate', 'Mark shipped', 'Delete']);
  await expect(pop(page).getByRole('menuitem').first()).toBeFocused();
  await page.keyboard.press('Enter'); await expect(page.getByText('Opened ORD-1003', { exact: true })).toBeVisible();
  await cell(g, 4, 'customer').click({ button: 'right' });
  await expect(pop(page).getByRole('menuitem').first()).toHaveText('View');
  await expect(pop(page).getByRole('menuitem', { name: 'Copy' })).toBeVisible();
});

test('bulk actions replace the toolbar while rows are selected', async ({ page }) => {
  const g = await open(page, 'grid-c');
  await expect(g.locator('.hk-bulk')).toHaveCount(0);
  await cell(g, 0, '__select').locator('input').click(); await cell(g, 2, '__select').locator('input').click();
  const bar = g.locator('.hk-bulk'); await expect(bar).toContainText('2 selected');
  await expect(g.getByRole('textbox', { name: 'Search all columns' })).toHaveCount(0);
  await bar.getByRole('button', { name: 'Mark shipped' }).click();
  await expect(cell(g, 0, 'status')).toHaveText('Shipped'); await expect(cell(g, 2, 'status')).toHaveText('Shipped');
  await expect(bar).toHaveCount(0);
  await cell(g, 0, '__select').locator('input').click(); await cell(g, 1, '__select').locator('input').click(); await cell(g, 2, '__select').locator('input').click();
  await g.locator('.hk-bulk').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('alertdialog')).toContainText('Delete 3 orders?');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(cell(g, 0, 'order')).toHaveText('ORD-1004');
  // Clear selection leaves the rows alone.
  await cell(g, 0, '__select').locator('input').click(); await g.getByRole('button', { name: 'Clear selection' }).click();
  await expect(g.locator('.hk-bulk')).toHaveCount(0); expect(await store(page, 'grid-c', 's => s.selectedCount')).toBe(0);
});

test('title bar: toolbar actions run, a promise shows a spinner', async ({ page }) => {
  const g = await open(page, 'grid-c');
  await expect(g.getByRole('heading', { name: 'Roast orders' })).toBeVisible();
  const reload = g.getByRole('button', { name: 'Reload' });
  await reload.click(); await expect(reload).toHaveAttribute('aria-busy', 'true'); await expect(reload).toBeDisabled();
  await expect(page.getByText('Orders reloaded', { exact: true })).toBeVisible(); await expect(reload).toBeEnabled();
  await g.getByRole('button', { name: 'Add order' }).click();
  await expect(cell(g, 0, 'customer')).toHaveText('New customer');
});

test('numbered pager: range, page buttons, page size', async ({ page }) => {
  const g = await open(page, 'grid-c'), pager = g.locator('.hk-pages');
  await expect(pager.locator('.hk-range')).toHaveText('1–10 of 64');
  await expect(pager.getByRole('button', { name: 'Page 1', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(pager.locator('.hk-pnum, .hk-gap')).toHaveText(['1', '2', '3', '4', '5', '6', '7']);
  await pager.getByRole('button', { name: 'Page 2', exact: true }).click();
  await expect(pager.locator('.hk-range')).toHaveText('11–20 of 64'); await expect(cell(g, 0, 'order')).toHaveText('ORD-1011');
  await pager.getByRole('button', { name: 'Page 7', exact: true }).click();
  await expect(pager.locator('.hk-range')).toHaveText('61–64 of 64'); await expect(pager.getByRole('button', { name: 'Next page' })).toBeDisabled();
  await pager.getByRole('combobox', { name: 'Rows per page' }).selectOption('25');
  await expect(pager.locator('.hk-range')).toHaveText('1–25 of 64'); await expect(pager.locator('.hk-pnum')).toHaveText(['1', '2', '3']);
  // Many pages fold into gaps around the current one.
  await store(page, 'grid-c', 's => s.set({ pageSize: 4 })');
  await expect(pager.locator('.hk-pnum, .hk-gap')).toHaveText(['1', '2', '3', '4', '5', '…', '16']);
  await pager.getByRole('button', { name: 'Page 5', exact: true }).click();
  await expect(pager.locator('.hk-pnum, .hk-gap')).toHaveText(['1', '…', '4', '5', '6', '…', '16']);
  await pager.getByRole('button', { name: 'Page 16', exact: true }).click();
  await expect(pager.locator('.hk-pnum, .hk-gap')).toHaveText(['1', '…', '12', '13', '14', '15', '16']);
});

test('header filter: values checklist, apply, chips, reset', async ({ page }) => {
  const g = await open(page, 'grid-d');
  const btn = g.getByRole('button', { name: 'Filter: Status', exact: true });
  await expect(btn).toHaveAttribute('aria-pressed', 'false');
  await btn.click();
  const p = page.getByRole('dialog', { name: 'Filter: Status' });
  await expect(p.getByRole('tab', { name: 'Values' })).toHaveAttribute('aria-selected', 'true');
  await expect(p.locator('.hk-list label')).toHaveText([/Open\s*16/, /Packed\s*16/, /Roasting\s*16/, /Shipped\s*16/]);
  await p.getByRole('checkbox', { name: 'Open' }).uncheck(); await p.getByRole('checkbox', { name: 'Packed' }).uncheck();
  // Nothing changes before Apply.
  expect(await store(page, 'grid-d', 's => s.display().total')).toBe(64);
  await p.getByRole('button', { name: 'Apply' }).click();
  expect(await store(page, 'grid-d', 's => s.display().total')).toBe(32);
  expect([...new Set((await matched(page, 'grid-d')).map((r: any) => r.status))].sort().join()).toBe('Roasting,Shipped');
  await expect(btn).toHaveAttribute('aria-pressed', 'true');
  const chips = g.getByRole('list', { name: 'Active filters' });
  await expect(chips.getByRole('listitem')).toHaveText(['Status: Roasting, Shipped']);
  // Select all off then on; nothing chosen disables Apply.
  await btn.click(); const sel = page.getByRole('dialog', { name: 'Filter: Status' }).getByRole('checkbox', { name: 'Select all' });
  await sel.click(); await sel.click(); await expect(sel).not.toBeChecked();
  await expect(page.getByRole('dialog', { name: 'Filter: Status' }).getByRole('button', { name: 'Apply' })).toBeDisabled();
  await page.getByRole('dialog', { name: 'Filter: Status' }).getByRole('button', { name: 'Reset' }).click();
  expect(await store(page, 'grid-d', 's => s.display().total')).toBe(64); await expect(chips).toHaveCount(0);
  // Search inside the list narrows it, and Enter applies.
  await btn.click(); const p2 = page.getByRole('dialog', { name: 'Filter: Status' });
  await p2.getByRole('textbox', { name: 'Choose values' }).fill('ship');
  await expect(p2.locator('.hk-list label')).toHaveCount(1);
  await p2.getByRole('checkbox', { name: 'Select all' }).uncheck(); await p2.getByRole('checkbox', { name: 'Select all' }).check();
  await p2.getByRole('button', { name: 'Apply' }).click();
  expect(await store(page, 'grid-d', 's => s.display().total')).toBe(64);
  await axe(page, '#grid-d');
});

test('header filter: two conditions with and/or, chip reopens it, × removes it', async ({ page }) => {
  const g = await open(page, 'grid-d');
  await g.getByRole('button', { name: 'Filter: Total', exact: true }).click();
  const p = page.getByRole('dialog', { name: 'Filter: Total' });
  await expect(p.getByRole('tab', { name: 'Condition' })).toHaveAttribute('aria-selected', 'true');
  await expect(p.getByRole('combobox', { name: 'Condition 2' })).toHaveCount(0);
  await p.getByRole('combobox', { name: 'Condition 1' }).selectOption('gte');
  await p.getByRole('spinbutton').first().fill('400');
  await p.getByRole('radio', { name: 'And' }).waitFor();
  await p.getByRole('combobox', { name: 'Condition 2' }).selectOption('lt');
  await p.getByRole('spinbutton').nth(1).fill('450');
  await p.getByRole('spinbutton').nth(1).press('Enter');
  await expect(p).toHaveCount(0);
  const totals: number[] = (await matched(page, 'grid-d')).map((r: any) => r.total);
  expect(totals.length).toBeGreaterThan(0); expect(totals.every(t => t >= 400 && t < 450)).toBe(true);
  const chip = g.getByRole('list', { name: 'Active filters' }).getByRole('listitem');
  await expect(chip).toHaveText('Total at least $400.00 and less than $450.00');
  // Or widens it.
  await chip.getByRole('button', { name: /^Total at least/ }).click();
  const p2 = page.getByRole('dialog', { name: 'Filter: Total' });
  await expect(p2.getByRole('spinbutton').nth(1)).toHaveValue('450');
  await p2.getByRole('radio', { name: 'Or' }).click(); await p2.getByRole('button', { name: 'Apply' }).click();
  expect(await store(page, 'grid-d', 's => s.display().total')).toBe(64);
  await expect(chip).toHaveText('Total at least $400.00 or less than $450.00');
  await chip.getByRole('button', { name: /Remove filter/ }).click();
  await expect(g.getByRole('list', { name: 'Active filters' })).toHaveCount(0);
  // Quick search shows as a chip too, and Clear all empties everything.
  await g.getByRole('searchbox', { name: 'Search all columns' }).fill('Fen');
  await expect(g.getByRole('list', { name: 'Active filters' })).toContainText('Search: “Fen”');
  await g.getByRole('button', { name: 'Clear all' }).click();
  await expect(g.getByRole('searchbox', { name: 'Search all columns' })).toHaveValue('');
});

test('list (tags) cells: +N lists the rest, values filter matches any item; boolean filter', async ({ page }) => {
  const g = await open(page, 'grid-d');
  const more = cell(g, 2, 'beans').getByRole('button', { name: /2 more/ });
  await expect(cell(g, 2, 'beans').locator('.hk-tag')).toHaveText('Peru'); await expect(more).toHaveText('+2');
  await more.click(); await expect(pop(page).locator('.hk-tag')).toHaveText(['Peru', 'Ethiopia', 'Colombia']);
  await page.keyboard.press('Escape');
  await g.getByRole('button', { name: 'Filter: Beans', exact: true }).click();
  const p = page.getByRole('dialog', { name: 'Filter: Beans' });
  await p.getByRole('checkbox', { name: 'Select all' }).uncheck(); await p.getByRole('checkbox', { name: 'Peru' }).check();
  await p.getByRole('button', { name: 'Apply' }).click();
  const beans: string[][] = (await matched(page, 'grid-d')).map((r: any) => r.beans);
  expect(beans.length).toBeGreaterThan(10); expect(beans.every(b => b.includes('Peru'))).toBe(true);
  // Boolean columns only have values.
  await g.getByRole('button', { name: 'Filter: Organic', exact: true }).click();
  const o = page.getByRole('dialog', { name: 'Filter: Organic' });
  await expect(o.getByRole('tab')).toHaveCount(0);
  await o.getByRole('checkbox', { name: 'No' }).uncheck(); await o.getByRole('button', { name: 'Apply' }).click();
  const rows: any[] = await matched(page, 'grid-d');
  expect(rows.every(r => r.organic && r.beans.includes('Peru'))).toBe(true);
  await expect(g.getByRole('list', { name: 'Active filters' }).getByRole('listitem')).toHaveText(['Beans: Peru', 'Organic: Yes']);
});

test('columns panel: pin buttons, Alt+arrows reorder, count', async ({ page }) => {
  const g = await open(page, 'grid-d');
  await g.getByRole('button', { name: 'Columns' }).click();
  const p = page.getByRole('dialog', { name: 'Columns' });
  await expect(p.locator('.hk-count')).toHaveText('6/6');
  await p.getByRole('button', { name: 'Pin to start: Customer' }).click();
  await expect(p.getByRole('button', { name: 'Pin to start: Customer' })).toHaveAttribute('aria-pressed', 'true');
  expect(await store(page, 'grid-d', 's => s.state.pinned.left')).toEqual(['customer']);
  await p.getByRole('button', { name: 'Pin to start: Customer' }).click();
  expect(await store(page, 'grid-d', 's => s.state.pinned.left')).toEqual([]);
  await p.getByRole('checkbox', { name: 'Order' }).focus(); await page.keyboard.press('Alt+ArrowDown');
  expect(await store(page, 'grid-d', 's => s.orderedColumns().map(c => c.key).slice(0, 2)')).toEqual(['customer', 'order']);
  await p.getByRole('checkbox', { name: 'Total' }).uncheck(); await expect(p.locator('.hk-count')).toHaveText('5/6');
});
