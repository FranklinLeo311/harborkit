// JSON viewer and document review, on the built docs site, in every browser.
import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';

const SITE = process.env.SITE ?? 'http://localhost:5194/', errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => { const l: string[] = []; errors.set(page, l); page.on('pageerror', e => l.push(String(e))); page.on('console', m => { if (m.type() === 'error') l.push(m.text()); }); });
test.afterEach(async ({ page }) => { expect(errors.get(page)).toEqual([]); });
const open = async (page: Page, id: string) => { await page.goto(`${SITE}#/components/${id}`); await page.locator('#site-main > *').first().waitFor(); await page.waitForTimeout(300); };
const get = <T>(l: Locator, f: (e: any) => T) => l.evaluate(f as any) as Promise<T>;
const axe = async (page: Page, sel: string) => { await page.evaluate(() => Promise.all((document as any).getAnimations({ subtree: true }).filter((a: Animation) => a.effect?.getTiming().iterations !== Infinity).map((a: Animation) => a.finished.catch(() => {})))); await page.evaluate(readFileSync('node_modules/axe-core/axe.min.js', 'utf8')); expect(await page.evaluate(async s => (await (window as any).axe.run(s, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v: any) => v.id + ' ' + v.nodes[0].html.slice(0, 90)), sel)).toEqual([]); };

test('json: tree, keyboard, big numbers, search and matches only', async ({ page }) => {
  await open(page, 'json'); const j = page.locator('#basic hk-json'), rows = j.locator('.r'); await j.scrollIntoViewIfNeeded();
  await expect(j.locator('.r', { hasText: '90071992547409931234' })).toHaveCount(1);
  await j.evaluate((e: any) => e.reveal(['order', 'lines'])); await j.locator('.l').press('ArrowRight'); await j.locator('.l').press('ArrowLeft'); expect(await get(j, e => e.selected.path)).toBe('$.order.lines');
  await j.evaluate((e: any) => e.collapseAll()); await expect(rows).toHaveCount(2); await j.locator('#open').click(); expect(await rows.count()).toBeGreaterThan(12);
  await j.locator('#q').fill('gauge'); await expect(j.locator('.n')).toHaveText('1 of 1'); expect(await get(j, e => e.selected.path)).toBe('$.order.lines[2].name');
  await j.locator('#only').click(); await expect(rows).toHaveCount(5); await axe(page, '#basic hk-json');
  await j.locator('#q').press('Escape'); expect(await rows.count()).toBeGreaterThan(5);
});
test('json: a million values open, search and scroll to the last one', async ({ page }) => {
  await open(page, 'json'); const j = page.locator('#js-big'); await page.locator('#js-make').click(); await j.locator('#open').click(); await j.locator('#q').fill('Item 249999'); await expect(j.locator('.n')).toHaveText('1 of 1', { timeout: 20_000 });
  expect(await get(j, e => e.selected.path)).toBe('$[249999].name'); await j.locator('.l').press('End'); await j.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await expect(j.locator('.r.on')).toContainText('price'); await expect(j.locator('.r.on')).toBeInViewport(); expect(await j.locator('.r').count()).toBeLessThan(40);
});
test('json: edit, text view and broken text', async ({ page }) => {
  await open(page, 'json'); const j = page.locator('#js-edit'); await j.evaluate((e: any) => { e.reveal(['order', 'number']); }); await j.locator('.l').press('F2'); await page.keyboard.type('SO-1'); await page.keyboard.press('Enter'); await expect(page.locator('#js-log')).toHaveText('$.order.number: SO-48213 is now SO-1');
  await j.locator('#mode').click(); await expect(j.locator('.cc', { hasText: '"SO-1"' })).toHaveCount(1); await expect(page.locator('#text-that-is-not-valid hk-json').locator('.msg')).toContainText('Line 3, column 12: unexpected }');
});
test('doc-review: next, fix, accept, finish', async ({ page }) => {
  await open(page, 'doc-review'); const d = page.locator('#dr-save'), log = page.locator('#dr-log'); await d.scrollIntoViewIfNeeded(); await expect(d.locator('.p img').first()).toBeVisible(); expect(await get(d, e => e.shadowRoot.querySelector('.pg').scrollTop)).toBe(0);
  await d.locator('.go').click(); expect(await get(d, e => e.selected)).toBe('date'); await expect(d.locator('.b.on')).toBeVisible(); await axe(page, '#dr-save');
  await d.locator('.r[data-id=date] .d button').click(); await d.locator('.go').click(); await page.keyboard.type('PO 55-1093'); await page.keyboard.press('Enter'); expect(await get(d, e => e.selected)).toBe('total');
  await page.keyboard.type('4,165.20'); await page.keyboard.press('Enter'); expect(await get(d, e => e.selected)).toBe('bank'); await expect(d.locator('#pn')).toHaveText('2 / 2'); await page.keyboard.press('Enter'); await expect(log).toHaveText('0 values to check, 3 changed');
  await page.keyboard.press('Enter'); await expect(log).toHaveText('Finished: 4 of 11 values settled by a person'); expect(await get(d, e => e.values.po)).toBe('PO 55-1093');
});
test('doc-review: a click right after an edit is not lost', async ({ page }) => {
  await open(page, 'doc-review'); const d = page.locator('#basic hk-doc-review'); await d.scrollIntoViewIfNeeded(); await d.locator('.b[data-id=customer]').click(); await page.keyboard.type('Z'); await d.locator('.b[data-id=number]').click(); expect(await get(d, e => [e.selected, e.values.customer])).toEqual(['number', 'Z']);
  await page.keyboard.type('N1'); await d.locator('.r[data-id=number] .d button').click(); expect(await get(d, e => e.values.number)).toBe('INV-20718'); await page.keyboard.type('N2'); await d.locator('[data-s=changed]').click(); await expect(d.locator('.r')).toHaveCount(2);
});
test('doc-review: mark an area on a turned page and read it', async ({ page }) => {
  await open(page, 'doc-review'); const d = page.locator('#dr-read'); await d.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await d.locator('#ro').click(); await d.locator('#dr').click(); await d.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(300); const b = (await d.locator('.pg').boundingBox())!, x = b.x + b.width / 2, y = b.y + 120;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 60, y + 30, { steps: 3 }); await page.mouse.up(); await expect(d.locator('.r[data-id=due] .c')).toHaveValue('02/10/2026'); const m = (await d.locator('.b[data-id=due]').boundingBox())!; expect(Math.abs(m.x + 4 - x)).toBeLessThan(7); expect(Math.abs(m.y + 4 - y)).toBeLessThan(7);
});
test('doc-review and json fit every width', async ({ page }) => {
  for (const id of ['doc-review', 'json']) for (const w of [320, 768, 1440]) { await page.setViewportSize({ width: w, height: 800 }); await open(page, id); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${id} ${w}`).toBeLessThanOrEqual(0); }
});
