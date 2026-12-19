import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => { const l: string[] = []; errors.set(page, l); page.on('pageerror', e => l.push(String(e))); page.on('console', m => { if (m.type() === 'error') l.push(m.text()); }); await page.goto('/components.html'); await page.locator('#g .hk-row').first().waitFor(); });
test.afterEach(async ({ page }) => { expect(errors.get(page)).toEqual([]); });
const val = (p: Page, q: string) => p.evaluate(s => (document.querySelector(s) as any).value, q);

test('every element is defined', async ({ page }) => { expect(await page.evaluate(() => [...document.querySelectorAll('*')].filter(e => e.localName.startsWith('hk-') && !customElements.get(e.localName)).map(e => e.localName))).toEqual([]); });
test('accessibility: no axe violations in light, dark and with overlays open', async ({ page }) => {
  const run = async (what: string) => { const r = await page.evaluate(async () => (await (window as any).axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v: any) => `${v.id}: ${v.nodes.slice(0, 4).map((n: any) => n.target.flat().join(' ') + ' ' + n.html.slice(0, 120)).join(' | ')}`)); expect(r, what).toEqual([]); };
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(readFileSync('node_modules/axe-core/axe.min.js', 'utf8')); await run('light');
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' }); await page.waitForTimeout(400); await run('dark');
  await page.locator('#multi').getByRole('combobox').click(); await run('select'); await page.keyboard.press('Escape');
  await page.locator('#day').getByLabel('Open calendar').click(); await run('calendar'); await page.keyboard.press('Escape');
  await page.click('#menu hk-button'); await run('menu'); await page.keyboard.press('Escape'); await page.click('#ask'); await page.waitForTimeout(300); await run('dialog'); await page.keyboard.press('Escape');
  await page.click('#look'); await page.waitForTimeout(200); await run('appearance');
});
test('button: click, keyboard, disabled', async ({ page }) => {
  await page.evaluate(() => { (window as any).n = 0; for (const id of ['save', 'off']) document.getElementById(id)!.addEventListener('click', () => (window as any).n++); });
  await page.click('#save'); await page.keyboard.press('Enter'); await page.keyboard.press('Space'); await page.locator('#off').dispatchEvent('click'); await page.evaluate(() => document.getElementById('off')!.click());
  expect(await page.evaluate(() => (window as any).n)).toBe(3); await expect(page.locator('hk-alert', { hasText: 'Order saved' })).toHaveCount(3);
});
test('form: blocks when invalid, submits real form data, resets', async ({ page }) => {
  const f = page.locator('#form'); await f.getByText('Place order').click(); await expect(page.locator('#sent')).toBeEmpty(); await expect(f.getByText('This field is required').first()).toBeVisible();
  await f.getByLabel('Contact name').fill('Ada Okafor'); await f.getByRole('textbox', { name: 'Email' }).fill('nope'); await page.keyboard.press('Tab'); await expect(f.getByText('Enter a valid email address')).toBeVisible(); await f.getByRole('textbox', { name: 'Email' }).fill('ada@example.com');
  await f.getByRole('button', { name: 'Show password' }).click(); await expect(f.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text');
  await f.getByLabel('Weight').focus(); await page.keyboard.press('ArrowUp'); await f.getByRole('combobox', { name: 'Roast' }).click(); await f.getByRole('option', { name: 'Dark' }).click();
  await f.getByLabel('Delivery date').fill('2027-01-05'); await page.keyboard.press('Tab'); await f.getByText('Post', { exact: true }).click(); await f.getByText('I agree to the terms').click(); await f.getByText('Place order').click();
  await expect(page.locator('#sent')).toContainText('"due"'); const d = JSON.parse((await page.locator('#sent').textContent())!); expect(d).toMatchObject({ name: 'Ada Okafor', email: 'ada@example.com', kilos: '13', roast: 'dark', due: '2027-01-05', ship: 'post', terms: 'on', news: 'on' });
  await f.getByText('Reset').click(); await expect(f.getByLabel('Contact name')).toHaveValue(''); await expect(f.getByLabel('Weight')).toHaveValue('12.5'); expect(await val(page, '[name=ship]')).toBe('van'); expect(await page.evaluate(() => (document.querySelector('[name=terms]') as any).checked)).toBe(false);
});
test('Enter in a field submits its form', async ({ page }) => { await page.locator('#form').getByLabel('Contact name').fill('Bo'); await page.keyboard.press('Enter'); await expect(page.locator('#form').getByText('This field is required').first()).toBeVisible(); });
test('number: steps, limits, bad text', async ({ page }) => { const n = page.locator('[name=kilos]').getByRole('spinbutton'); await n.fill('99'); await n.press('Tab'); expect(await val(page, '[name=kilos]')).toBe(60); await n.fill('abc'); await n.press('Tab'); await expect(page.getByText('Enter a number')).toBeVisible(); await expect(n).toHaveValue('abc'); });
test('multi-select: search, pick, remove, clear', async ({ page }) => {
  const s = page.locator('#multi'), i = s.getByRole('combobox'); await i.click(); await i.pressSequentially('per'); await expect(s.getByRole('option')).toHaveCount(1); await page.keyboard.press('Enter'); expect(await val(page, '#multi')).toEqual(['ke', 'co', 'pe']);
  await i.pressSequentially('zzz'); await expect(s.getByText('No matches')).toBeVisible(); await page.keyboard.press('Escape'); await page.keyboard.press('Backspace'); expect(await val(page, '#multi')).toEqual(['ke', 'co']); await s.getByLabel('Remove Kenya').click(); expect(await val(page, '#multi')).toEqual(['co']); await s.getByLabel('Clear').click(); expect(await val(page, '#multi')).toEqual([]);
});
test('select: create tags, server search, 100,000 options stay light', async ({ page }) => {
  const t = page.locator('#tags').getByRole('combobox'); await t.click(); await t.pressSequentially('Shade grown'); await page.keyboard.press('Enter'); expect(await val(page, '#tags')).toEqual(['Shade grown']); await page.keyboard.press('Escape');
  const r = page.locator('#remote'); await r.getByRole('combobox').click(); await r.getByRole('combobox').pressSequentially('ad'); await expect(r.getByRole('option')).toHaveCount(2); await r.getByRole('option', { name: 'Adam' }).click(); expect(await val(page, '#remote')).toBe('Adam Reyes');
  const h = page.locator('#huge'); await h.getByRole('combobox').click(); expect(await h.getByRole('option').count()).toBeLessThan(25); await page.keyboard.press('End'); await page.keyboard.press('Enter'); expect(await val(page, '#huge')).toBe('99999'); await expect(h.getByRole('combobox')).toHaveValue('Lot 100000');
});
test('date: keyboard, limits, range, presets, locale', async ({ page }) => {
  const d = page.locator('#day'); await d.getByLabel('Open calendar').click(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); expect(await val(page, '#day')).toBe('2026-12-26');
  await d.getByRole('textbox').fill('2026-12-01'); await page.keyboard.press('Tab'); await expect(d.getByText(/or later/)).toBeVisible(); await d.getByRole('textbox').fill('2026-02-30'); await page.keyboard.press('Tab'); await expect(d.getByText('Enter a valid date')).toBeVisible();
  const r = page.locator('#range'); await r.getByLabel('Open calendar').click(); await r.getByText('December', { exact: true }).click(); expect(await val(page, '#range')).toBe('2026-12-01/2026-12-31'); await r.getByLabel('Open calendar').click(); await r.locator('[data-d="2026-12-20"]').click(); await r.locator('[data-d="2026-12-09"]').click(); expect(await val(page, '#range')).toBe('2026-12-09/2026-12-20');
  await r.getByRole('textbox').focus(); await page.keyboard.press('End'); await page.keyboard.press('Tab'); expect(await val(page, '#range')).toBe('2026-12-09/2026-12-20'); await expect(page.locator('hk-date[locale=de]').getByRole('textbox')).toHaveValue('24. Dez. 2026');
});
test('choices: segmented, rating, sliders, pin, upload', async ({ page }) => {
  await page.locator('#seg').getByText('Folders').click(); expect(await val(page, '#seg')).toBe('folder'); await page.locator('#rate label').nth(2).click(); expect(await val(page, '#rate')).toBe('2');
  await page.locator('#slide').getByRole('slider').focus(); await page.keyboard.press('ArrowRight'); expect(await val(page, '#slide')).toBe(36); await page.locator('#span').getByRole('slider').first().focus(); await page.keyboard.press('End'); expect(await val(page, '#span')).toEqual([65, 65]);
  await page.locator('#pin input').pressSequentially('12a3456'); expect(await val(page, '#pin')).toBe('123456');
  await page.locator('#up input').setInputFiles([{ name: 'lab.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }, { name: 'run.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('x') }]); expect(await val(page, '#up')).toEqual(['lab.pdf']); await expect(page.locator('#up').getByText(/Not added/)).toBeVisible(); await page.locator('#up').getByLabel('Remove lab.pdf').click(); expect(await val(page, '#up')).toEqual([]);
});
test('dialog: focus stays inside, select works in it, Escape returns focus', async ({ page }) => {
  await page.click('#ask'); const d = page.locator('#dlg'); await expect(d.getByRole('dialog', { name: 'Rename lot' })).toBeVisible(); await d.getByRole('combobox').click(); await d.getByRole('option', { name: 'Light' }).click(); await page.keyboard.press('Escape'); await expect(d.getByRole('dialog')).toBeHidden(); expect(await page.evaluate(() => document.activeElement!.id)).toBe('ask');
  await page.click('#ask'); await d.getByRole('combobox').click(); await page.keyboard.press('Escape'); await expect(d.getByRole('dialog', { name: 'Rename lot' })).toBeVisible(); await page.mouse.click(5, 5); await expect(d.getByRole('dialog')).toBeHidden(); await page.click('#side'); await page.locator('#drw').getByText('Show results').click(); await expect(page.locator('#drw').getByRole('dialog')).toBeHidden();
});
test('confirm, toast action, menu, popover, tooltip', async ({ page }) => {
  await page.click('#sure'); await page.locator('hk-dialog hk-button[data-close=yes]').last().click(); await page.locator('hk-alert').getByText('Undo').click(); await expect(page.getByText('Lot restored')).toBeVisible(); await expect(page.locator('hk-dialog')).toHaveCount(1);
  await page.locator('#menu hk-button').click(); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await expect(page.getByText('You chose Delete')).toBeVisible();
  await page.locator('hk-popover hk-button').click(); await expect(page.getByText('2 lots need attention')).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.getByText('2 lots need attention')).toBeHidden(); await page.locator('hk-tooltip').hover(); await expect(page.getByText('Synced 2 minutes ago')).toBeVisible();
});
test('tabs, pages, accordion, tree', async ({ page }) => {
  await page.locator('#tabs').getByRole('tab', { name: 'Details' }).focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await expect(page.getByText('Bought in October.')).toBeVisible(); await expect(page.locator('#tabs').getByRole('tab', { name: 'History' })).toBeFocused();
  await page.locator('#pages').getByLabel('Next page').click(); await page.locator('#pages').getByLabel('Page 24').click(); expect(await page.evaluate(() => (document.querySelector('#pages') as any).page)).toBe(24); await page.getByText('Do you ship abroad?').click(); await expect(page.getByText('Yes, to 30 countries.')).toBeVisible(); await expect(page.locator('hk-details').first()).not.toHaveAttribute('open');
  const t = page.locator('#tree'); await t.getByRole('tree').focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Space'); expect(await val(page, '#tree')).toEqual(['a0b0']); await expect(t.getByRole('treeitem', { name: 'Aisle 1', exact: true })).toHaveAttribute('aria-checked', 'mixed'); expect(await t.getByRole('treeitem').count()).toBeLessThan(25);
});
test('split pane and right to left', async ({ page }) => { const s = page.locator('hk-split').getByRole('separator'); await s.focus(); await page.keyboard.press('ArrowRight'); await expect(s).toHaveAttribute('aria-valuenow', '52'); await page.click('#dir'); await page.keyboard.press('Tab'); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); });
test('appearance: preset, one colour, saved, grid follows, text survives', async ({ page }) => {
  await page.locator('#form').getByLabel('Contact name').fill('keep me'); await page.click('#look'); await page.locator('[data-p=Clay]').click(); const bg = (q: string) => page.locator(q).evaluate(e => getComputedStyle(e).backgroundColor);
  await page.waitForTimeout(300); expect(await bg('#save .b')).toBe('rgb(168, 72, 42)'); const c = page.locator('[data-k=accent] #c'); await c.fill('#27407a'); await c.press('Enter'); await c.press('Tab'); await page.waitForTimeout(300); expect(await bg('#save .b')).toBe('rgb(39, 64, 122)');
  expect(await page.locator('#g .hk-root, #g > *').first().evaluate(e => getComputedStyle(e).getPropertyValue('--hk-accent').trim())).toBe('#27407a'); await expect(page.locator('#form').getByLabel('Contact name')).toHaveValue('keep me'); await page.reload(); await page.waitForTimeout(500); expect(await bg('#save .b')).toBe('rgb(39, 64, 122)');
});
test('grid element: sort and edit events', async ({ page }) => { await page.evaluate(() => document.querySelector('#g')!.addEventListener('rowschange', () => { (window as any).changed = true; })); await page.locator('#g [data-h=kilos]').click(); await expect(page.locator('#g [data-h=kilos]')).toHaveAttribute('aria-sort', 'ascending'); await page.locator('#g [data-r="0"] [data-k=kilos]').dblclick(); await page.keyboard.press('Control+A'); await page.keyboard.type('5'); await page.keyboard.press('Enter'); await expect.poll(() => page.evaluate(() => (window as any).changed)).toBe(true); });
test('plain attribute values and a visible split line', async ({ page }) => { expect(await val(page, '#dlg hk-select')).toBe('Dark'); await page.click('#ask'); await expect(page.locator('#dlg').getByRole('combobox')).toHaveValue('Dark'); const box = await page.locator('hk-split .d').evaluate(e => { const s = getComputedStyle(e); return { w: e.clientWidth, h: e.clientHeight, image: s.backgroundImage, size: s.backgroundSize }; }); expect(box).toMatchObject({ w: 11, size: '1px 100%' }); expect(box.h).toBeGreaterThan(50); expect(box.image).toContain('gradient'); });
