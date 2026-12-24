// The HarborQuery page of the docs site: samples, live conversion, errors, share links, sizes and accessibility.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
const SITE = process.env.SITE ?? 'http://localhost:5194/';
const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => { const l: string[] = []; errors.set(page, l); page.on('pageerror', e => l.push(String(e))); page.on('console', m => { if (m.type() === 'error') l.push(m.text()); }); });
test.afterEach(async ({ page }) => { expect(errors.get(page)).toEqual([]); });
const open = async (page: Page, q = '') => { await page.goto(`${SITE}#/harborquery${q}`); await expect(page.locator('#q-out pre, #q-out hk-alert').first()).toBeVisible(); };
const choose = async (page: Page, id: string, label: string) => { await page.locator(id).getByRole('combobox').click(); await page.getByRole('option', { name: label, exact: true }).click(); };
const out = (page: Page) => page.locator('#q-out');

test('menu, search and the converter only load on this page', async ({ page }) => {
  const scripts: string[] = []; page.on('request', r => { if (r.url().includes('/harborquery/')) scripts.push(r.url()); });
  await page.goto(SITE); await page.waitForTimeout(300); expect(scripts).toEqual([]);
  await page.locator('.links a', { hasText: 'HarborQuery' }).click(); await expect(page.locator('h1')).toHaveText('Query converter');
  await expect(page.locator('.links a[aria-current]')).toHaveText('HarborQuery'); await expect(out(page)).toContainText('db.customers.aggregate'); expect(scripts).toHaveLength(1);
  expect(await page.evaluate(() => (document.querySelector('#site-nav') as any).value)).toBe('harborquery');
});
test('every sample converts to its database', async ({ page }) => {
  await open(page); const cards = page.locator('.qcard'); expect(await cards.count()).toBe(14);
  for (let i = 0; i < 14; i++) { const id = await cards.nth(i).getAttribute('data-id'); await cards.nth(i).click(); await expect.poll(() => page.evaluate(() => (document.querySelector('#q-sample') as any).value)).toBe(id); await expect(out(page).locator('pre'), id!).toBeVisible(); await expect(page.locator('#q-out hk-alert, #q-notes hk-alert[tone=warn]')).toHaveCount(0); }
});
test('typing, choosing databases, detecting and swapping', async ({ page }) => {
  await open(page); await page.locator('#q-in').fill("SELECT TOP 3 name FROM customers WHERE city = 'Leeds' ORDER BY name"); await choose(page, '#q-to', 'MySQL');
  await expect(out(page)).toContainText('LIMIT 3'); await choose(page, '#q-from', 'Detect'); await expect(page.locator('#q-seen')).toHaveText('Looks like SQL Server');
  await page.locator('#q-swap').click(); await expect(page.locator('#q-in')).toHaveValue(/LIMIT 3/); await expect(out(page)).toContainText('TOP (3)');
  await choose(page, '#q-to', 'All databases'); await expect(out(page).locator('h3')).toHaveText(['SQL Server', 'PostgreSQL', 'Snowflake', 'MongoDB']);
});
test('code has colours, notes name the controls on the page', async ({ page }) => {
  await open(page); for (const sel of ['.ed .t-k', '#q-out .t-s']) expect(await page.locator(sel).first().evaluate(e => getComputedStyle(e).color !== getComputedStyle(e.parentElement!).color), sel).toBe(true);
  await expect(page.locator('#q-notes')).toContainText('Turn on “Ignore upper and lower case” in Options');
});
test('errors point to the line; empty input', async ({ page }) => {
  await open(page); await page.locator('#q-in').fill('SELECT a,\n FROM t'); await expect(out(page).locator('hk-alert')).toContainText('Expected a value');
  await page.getByRole('button', { name: 'Go to line 2' }).click(); expect(await page.evaluate(() => (document.querySelector('#q-in') as HTMLTextAreaElement).selectionStart)).toBe(11);
  await page.getByRole('button', { name: 'Clear' }).click(); await expect(out(page)).toContainText('Type or paste a query');
});
test('tables, options, index ideas and code', async ({ page }) => {
  await open(page); await page.locator('#q-in').fill('SELECT qty / 2 AS half FROM t'); await choose(page, '#q-to', 'MySQL'); await expect(page.locator('#q-notes hk-alert[tone=warn]')).toContainText('qty');
  await page.locator('#q-schema').fill('CREATE TABLE t (qty INT)'); await expect(out(page)).toContainText('qty DIV 2'); await expect(page.locator('#q-notes hk-alert[tone=warn]')).toHaveCount(0);
  await page.locator('#q-in').fill("SELECT qty FROM t WHERE note = 'a'"); await choose(page, '#q-to', 'PostgreSQL'); await page.getByRole('tab', { name: 'Options' }).click(); await page.locator('#q-ignoreCase').getByRole('switch').click(); await expect(out(page)).toContainText(/LOWER|ILIKE/i);
  await page.getByRole('tab', { name: 'Index ideas' }).click(); await expect(page.locator('#q-indexes')).toContainText('CREATE INDEX');
  await page.getByRole('tab', { name: 'Use it in your code' }).click(); await expect(page.locator('.quse')).toContainText('npx harborquery --from mssql --to postgres query.sql');
});
test('a share link opens the same query and shows text as text', async ({ page, context }) => {
  await open(page); await page.locator('#q-in').fill("SELECT 'é <img src=x onerror=alert(1)>' AS a FROM t"); await choose(page, '#q-to', 'Snowflake'); await expect(out(page)).toContainText('<img'); await page.locator('#q-share').click(); await expect.poll(() => page.url()).toContain('?q=');
  const p = await context.newPage(); await p.goto(page.url()); await expect(p.locator('#q-in')).toHaveValue(/é <img/); await expect(p.locator('#q-out')).toContainText('é <img src=x'); expect(await p.locator('.qp img').count()).toBe(0); expect(await p.evaluate(() => (document.querySelector('#q-to') as any).value)).toBe('snowflake');
});
test('a damaged share link still opens', async ({ page }) => { await open(page, '?q=%%%25zz'); await expect(out(page).locator('pre')).toBeVisible(); });
test('no sideways scrolling from 320 to 1920 px', async ({ page }) => {
  for (const w of [320, 375, 480, 620, 768, 920, 1024, 1100, 1240, 1440, 1920]) { await page.setViewportSize({ width: w, height: 860 }); await open(page); await page.waitForTimeout(100); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), String(w)).toBeLessThanOrEqual(0); expect(await page.evaluate(() => { const t = document.querySelector('.top')!; return t.scrollWidth - t.clientWidth; }), `top ${w}`).toBeLessThanOrEqual(0); }
});
test('accessibility in light and dark', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' }); await open(page); await page.waitForTimeout(300); if (!(await page.evaluate(() => !!(window as any).axe))) await page.evaluate(readFileSync('node_modules/axe-core/axe.min.js', 'utf8'));
    expect(await page.evaluate(async () => (await (window as any).axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v: any) => `${v.id}: ${v.nodes.map((n: any) => n.target.flat().join(' ')).slice(0, 3)}`)), colorScheme).toEqual([]);
  }
});
