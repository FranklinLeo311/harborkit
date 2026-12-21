// Stepper options, animations under reduced motion, skeleton, icon install steps, back to top, sticky form actions and sortable select, on the built docs site.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SITE = process.env.SITE ?? 'http://localhost:5194/';
const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => { const l: string[] = []; errors.set(page, l); page.on('pageerror', e => l.push(String(e))); page.on('console', m => { if (m.type() === 'error') l.push(m.text()); }); });
test.afterEach(async ({ page }) => { expect(errors.get(page)).toEqual([]); });
const open = async (page: Page, route: string) => { await page.goto(SITE + route); await page.locator('#site-main > *').first().waitFor(); await page.waitForTimeout(200); };
const settle = async (page: Page) => { await page.waitForTimeout(150); await page.evaluate(() => Promise.all((document as any).getAnimations({ subtree: true }).filter((a: Animation) => a.effect?.getTiming().iterations !== Infinity).map((a: Animation) => a.finished.catch(() => {})))); };
const axe = async (page: Page, what: string, include: string) => {
  await settle(page);
  if (!(await page.evaluate(() => !!(window as any).axe))) await page.evaluate(readFileSync('node_modules/axe-core/axe.min.js', 'utf8'));
  const r = await page.evaluate(async inc => (await (window as any).axe.run({ include: [inc] }, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v: any) => `${v.id}: ${v.nodes.slice(0, 3).map((n: any) => n.target.join(' ')).join(' | ')}`), include);
  expect(r, what).toEqual([]);
};

test('stepper: many examples, clickable steps move back, error and vertical look', async ({ page }) => {
  await open(page, '#/components/stepper');
  expect(await page.locator('section.ex').count()).toBeGreaterThanOrEqual(7);
  const wz = page.locator('#wz');
  await page.locator('#wz-next').click(); await page.locator('#wz-next').click();
  await expect.poll(() => wz.evaluate((e: any) => e.current)).toBe(2);
  await wz.getByRole('button', { name: /Your details/ }).click();
  await expect.poll(() => wz.evaluate((e: any) => e.current)).toBe(0);
  await expect(page.locator('#wz-panel')).toContainText('Step 1');
  // linear: steps ahead are not buttons
  expect(await wz.getByRole('button').count()).toBe(0);
  const err = await page.locator('#a-problem-on-a-step hk-stepper').first().evaluate(e => getComputedStyle(e.shadowRoot!.querySelector('li.error .dot')!).backgroundColor);
  expect(err).not.toBe('rgba(0, 0, 0, 0)');
  const v = await page.locator('#vertical hk-stepper').evaluate(e => getComputedStyle(e.shadowRoot!.querySelector('.s')!).flexDirection);
  expect(v).toBe('row');
  await axe(page, 'stepper examples', '.exs');
});

test('animations: Play works even when the device asks for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '#/docs/animations');
  await expect(page.locator('.an-note')).toBeVisible();
  await page.locator('.anim').nth(5).getByRole('button', { name: 'Play', exact: true }).click();
  expect(await page.evaluate(() => [...document.querySelectorAll('.an-thing')].filter(e => e.getAnimations().length).length)).toBe(1);
  await page.locator('#an-all').click();
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.an-thing')].filter(e => e.getAnimations().length).length)).toBeGreaterThan(5);
  await page.locator('#an-stop').click();
  expect(await page.evaluate(() => [...document.querySelectorAll('.an-thing')].filter(e => e.getAnimations().length).length)).toBe(0);
});

test('skeleton: animates with and without reduced motion, and swaps to content', async ({ page }) => {
  await open(page, '#/components/skeleton');
  const running = () => page.evaluate(() => [...document.querySelectorAll('#effects hk-skeleton')].map(s => s.shadowRoot!.getAnimations().length > 0));
  expect(await running()).toEqual([true, true, true, false]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(100);
  expect(await running()).toEqual([true, true, true, false]);
  const sk = page.locator('#sk-load');
  await expect(sk).toHaveAttribute('aria-busy', 'false', { timeout: 5000 });
  await expect(sk.getByText('Ordered 3 items')).toBeVisible();
  await page.locator('#sk-again').click();
  await expect(sk).toHaveAttribute('aria-busy', 'true');
  await expect(sk.getByText('Ordered 3 items')).toBeHidden();
});

test('icon page shows how to install harboricon', async ({ page }) => {
  await open(page, '#/components/icon');
  await expect(page.locator('#install-icons')).toBeVisible();
  const tabs = page.locator('hk-tabs.setup');
  expect(await tabs.locator('hk-code').first().evaluate((e: any) => e.code)).toContain('npm install harboricon');
  await tabs.getByRole('tab', { name: 'Bundle one pack' }).click();
  expect(await tabs.locator('hk-tab[name=bundle-one-pack] hk-code').evaluate((e: any) => e.code)).toContain('harboricon/icons/tabler.json');
});

test('back to top: works inside a scrolling box, with text and a reading ring', async ({ page }) => {
  await open(page, '#/components/back-top');
  const box = page.locator('#bt-box'), btn = box.locator('hk-back-top').getByRole('button', { name: 'Back to top' });
  await box.scrollIntoViewIfNeeded();
  await expect(btn).toBeHidden();
  await box.evaluate(e => { e.scrollTop = 500; });
  await expect(btn).toBeVisible(); await expect(btn).toContainText('Top');
  const offset = await box.locator('hk-back-top').evaluate(e => parseFloat(getComputedStyle(e.shadowRoot!.querySelector('.ring .on')!).strokeDashoffset));
  expect(offset).toBeGreaterThanOrEqual(0);
  await btn.click();
  await expect.poll(() => box.evaluate(e => e.scrollTop)).toBe(0);
  // the page button uses the accent colour
  const bg = await page.locator('body > hk-back-top, #site-back-top, hk-back-top:not([target])').first().evaluate(e => getComputedStyle(e.shadowRoot!.querySelector('button')!).backgroundColor);
  expect(bg).not.toBe('rgba(0, 0, 0, 0)');
});

test('form: actions stay at the bottom while a long form scrolls', async ({ page }) => {
  await open(page, '#/components/form');
  const box = page.locator('#long-form-with-sticky-buttons .demo > div'), bar = page.locator('#long hk-form-actions');
  await box.scrollIntoViewIfNeeded(); await settle(page);
  await expect(bar).toHaveAttribute('stuck', '');
  const b1 = await box.boundingBox(), r1 = await bar.boundingBox();
  expect(Math.abs((b1!.y + b1!.height) - (r1!.y + r1!.height))).toBeLessThan(4);
  await expect(bar.getByRole('button', { name: 'Save profile' })).toBeInViewport();
  await box.evaluate(e => { e.scrollTop = e.scrollHeight; });
  await expect(bar).not.toHaveAttribute('stuck', '');
  await bar.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.locator('#long hk-input[name=first]')).toBeFocused();
});

test('select: chosen tags can be dragged and moved with the keyboard', async ({ page }) => {
  await open(page, '#/components/select');
  const tags = page.locator('#rank').locator('.tag[data-k]'), out = page.locator('#rank-out');
  await tags.first().scrollIntoViewIfNeeded(); await settle(page);
  const a = (await tags.nth(0).boundingBox())!, c = (await tags.nth(2).boundingBox())!;
  await page.mouse.move(a.x + 10, a.y + a.height / 2); await page.mouse.down();
  await page.mouse.move(a.x + 40, a.y + a.height / 2, { steps: 4 });
  await page.mouse.move(c.x + c.width - 6, c.y + c.height / 2, { steps: 8 }); await page.mouse.up();
  await expect(out).toHaveText('Order: Kyoto, Cape Town, Lisbon');
  await tags.nth(2).focus(); await page.keyboard.press('Alt+ArrowLeft');
  await expect(out).toHaveText('Order: Kyoto, Lisbon, Cape Town');
  await page.keyboard.press('Delete');
  await expect(out).toHaveText('Order: Kyoto, Cape Town');
  await axe(page, 'sortable select', '#drag-to-put-them-in-order');
});
