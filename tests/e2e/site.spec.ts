// The docs site, built and served like production (npm run build:site, preview on :5194).
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SITE = 'http://localhost:5194/';
const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => { const l: string[] = []; errors.set(page, l); page.on('pageerror', e => l.push(String(e))); page.on('console', m => { if (m.type() === 'error') l.push(m.text()); }); });
test.afterEach(async ({ page }) => { expect(errors.get(page)).toEqual([]); });
const open = async (page: Page, route: string) => { await page.goto(SITE + route); await page.locator('#site-main > *').first().waitFor(); await page.waitForTimeout(150); };
const prop = (page: Page, sel: string, key = 'value') => page.evaluate(([s, k]) => (document.querySelector(s) as any)[k], [sel, key]);
const axe = async (page: Page, what: string) => {
  if (!(await page.evaluate(() => !!(window as any).axe))) await page.evaluate(readFileSync('node_modules/axe-core/axe.min.js', 'utf8'));
  const r = await page.evaluate(async () => (await (window as any).axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v: any) => `${v.id}: ${v.nodes.slice(0, 3).map((n: any) => n.target.flat().join(' ') + ' ' + n.html.slice(0, 100)).join(' | ')}`));
  expect(r, what).toEqual([]);
};

test('every page opens without errors or failed examples', async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, '#/');
  const routes: string[] = await page.evaluate(() => (document.querySelector('#site-nav') as any).items.flatMap((g: any) => g.children ?? []).map((i: any) => i.href));
  expect(routes.length).toBeGreaterThan(65);
  for (const r of routes) {
    await open(page, r);
    await expect(page.locator('.ex-fail'), r).toHaveCount(0);
    await expect(page.locator('#site-main h1'), r).toBeVisible();
    expect(await page.evaluate(() => [...document.querySelectorAll('#site-main *')].filter(e => e.localName.startsWith('hk-') && !customElements.get(e.localName)).map(e => e.localName)), r).toEqual([]);
  }
});

test('accessibility: home, component pages, guides and playground in light and dark', async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const r of ['#/', '#/components', '#/components/button', '#/components/form', '#/components/select', '#/components/calendar', '#/components/list', '#/components/grid', '#/docs/getting-started', '#/docs/theming', '#/docs/icons', '#/playground']) { await open(page, r); await page.waitForTimeout(300); await axe(page, r); }
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  for (const r of ['#/', '#/components/button', '#/components/alert', '#/docs/theming']) { await open(page, r); await page.waitForTimeout(300); await axe(page, `dark ${r}`); }
  await open(page, '#/components/button'); await page.locator('#variants').getByRole('button', { name: 'Show code' }).click(); await page.evaluate(() => Promise.all((document as any).getAnimations({ subtree: true }).map((a: Animation) => a.finished.catch(() => {})))); await page.waitForTimeout(200); await axe(page, 'code open');
});

test('sidebar, top links, previous / next and not found', async ({ page }) => {
  await open(page, '#/');
  await page.locator('.links').getByRole('link', { name: 'Components' }).click();
  await expect(page.locator('#site-main h1')).toHaveText('Components');
  await page.locator('#site-nav').getByRole('link', { name: 'Date', exact: true }).click();
  await expect(page).toHaveURL(/#\/components\/date$/); await expect(page.locator('#site-main h1')).toHaveText('Date');
  await expect(page.locator('#site-nav').getByRole('link', { name: 'Date', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page).toHaveTitle('Date · HarborKit');
  await page.locator('.pn .next').click(); await expect(page.locator('#site-main h1')).toHaveText('Time');
  await page.locator('.pn .prev').click(); await expect(page.locator('#site-main h1')).toHaveText('Date');
  await open(page, '#/components/nothing-here'); await expect(page.getByText('This page is not here')).toBeVisible();
});

test('search: Ctrl+K, type, Enter opens the page; examples are searchable too', async ({ page }) => {
  await open(page, '#/');
  await page.keyboard.press('Control+k');
  const box = page.locator('#site-search').getByRole('combobox');
  await expect(box).toBeFocused();
  await box.pressSequentially('transf'); await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/components\/transfer$/); await expect(page.locator('#site-main h1')).toHaveText('Transfer');
  await page.keyboard.press('/'); await expect(box).toBeFocused(); await box.pressSequentially('12-hour'); await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/components\/time\/12-hour-clock$/);
  await expect.poll(() => page.evaluate(() => Math.round(document.getElementById('12-hour-clock')?.getBoundingClientRect().top ?? 9999))).toBeLessThan(200);
});

test('example card: code tabs for four stacks, remembered choice, copy, deep link', async ({ page, browserName }) => {
  await open(page, '#/components/button');
  const card = page.locator('#variants');
  await card.getByRole('button', { name: 'Show code' }).click();
  const tabs = card.locator('hk-tabs');
  await expect(tabs.getByRole('tab')).toHaveText(['HTML', 'React', 'Vue', 'Angular']);
  await expect(card.locator('hk-code').first()).toContainText('<hk-button>Save order</hk-button>');
  await tabs.getByRole('tab', { name: 'React' }).click();
  await expect(card.getByRole('tabpanel')).toContainText("import { Button } from 'harborkit/react'");
  await tabs.getByRole('tab', { name: 'Vue' }).click(); await expect(card.getByRole('tabpanel')).toContainText('<template>');
  await tabs.getByRole('tab', { name: 'Angular' }).click(); await expect(card.getByRole('tabpanel')).toContainText('CUSTOM_ELEMENTS_SCHEMA');
  await tabs.getByRole('tab', { name: 'React' }).click();
  // Scripted example: HTML and React only; the React tab is chosen because it was the last choice.
  // Opening the first panel moves the cards below it; wait for that before clicking the next one.
  await page.evaluate(() => Promise.all((document as any).getAnimations({ subtree: true }).map((a: Animation) => a.finished.catch(() => {}))));
  const loading = page.locator('#loading-and-disabled');
  await expect(async () => { if (!(await loading.getByRole('button', { name: 'Hide code' }).count())) await loading.getByRole('button', { name: 'Show code' }).click(); await expect(loading.locator('hk-tabs').getByRole('tab')).toHaveText(['HTML', 'React'], { timeout: 1500 }); }).toPass({ timeout: 10_000 });
  await expect(loading.getByRole('tabpanel')).toContainText('useState');
  if (browserName === 'chromium') {
    await loading.locator('.ex-a').getByRole('button', { name: 'Copy code' }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('const [busy, setBusy] = useState(false)');
    await page.locator('#tones .ex-a').getByRole('button', { name: 'Copy link' }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/#\/components\/button\/tones$/);
  }
  await page.reload(); await page.locator('#variants').getByRole('button', { name: 'Show code' }).click();
  await expect(page.locator('#variants').getByRole('tabpanel')).toContainText('harborkit/react');
  await open(page, '#/components/button/links');
  await expect.poll(() => page.evaluate(() => Math.round(document.getElementById('links')!.getBoundingClientRect().top))).toBeLessThan(150);
});

test('scripted example runs: loading button then toast', async ({ page }) => {
  await open(page, '#/components/button');
  await page.locator('#btn-save').click();
  await expect(page.locator('#btn-save')).toHaveAttribute('loading', '');
  await expect(page.locator('hk-alert', { hasText: 'Saved' })).toBeVisible();
  await expect(page.locator('#btn-save')).not.toHaveAttribute('loading', '');
});

test('API tables and keyboard table come from the source', async ({ page }) => {
  await open(page, '#/components/select');
  const api = page.locator('#api-hk-select ~ .tw').first();
  await expect(api).toContainText('searchable'); await expect(api).toContainText('options (JSON)');
  await expect(page.locator('#site-main')).toContainText('onSearch');
  await expect(page.locator('#keyboard')).toBeVisible();
  await page.locator('#site-toc').getByRole('link', { name: 'API' }).click();
  await expect.poll(() => page.evaluate(() => Math.round(document.getElementById('api')!.getBoundingClientRect().top))).toBeLessThan(160);
  await expect(page.locator('#site-toc').getByRole('link', { name: 'API' })).toHaveAttribute('aria-current', 'location');
});

test('dark mode and right-to-left are remembered', async ({ page }) => {
  await open(page, '#/components/button');
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await bg();
  await page.locator('#site-mode').click(); await expect.poll(bg).not.toBe(light);
  await page.locator('#site-dir').click(); expect(await page.evaluate(() => document.dir)).toBe('rtl');
  await page.reload(); await page.locator('#site-main h1').waitFor();
  expect(await page.evaluate(() => document.dir)).toBe('rtl'); expect(await bg()).not.toBe(light);
  expect(await page.evaluate(() => document.documentElement.dataset.mode)).toBe('dark');
  await page.locator('#site-mode').click(); await page.locator('#site-dir').click();
  await expect.poll(bg).toBe(light); expect(await page.evaluate(() => document.dir)).toBe('ltr');
});

test('theming: a preset restyles the site and the code updates', async ({ page }) => {
  await open(page, '#/docs/theming');
  const accent = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--hk-accent'));
  const before = await accent();
  const clay = page.locator('#theme-editor').getByRole('button', { name: 'Clay' });
  await clay.scrollIntoViewIfNeeded(); await page.waitForTimeout(150);
  await page.evaluate(() => Promise.all((document as any).getAnimations({ subtree: true }).filter((a: Animation) => a.effect?.getTiming().iterations !== Infinity).map((a: Animation) => a.finished.catch(() => {}))));
  await clay.click();
  await expect.poll(accent).not.toBe(before);
  await expect(page.locator('#code ~ hk-tabs hk-code').first()).toContainText('#a8482a');
  await open(page, '#/components/button');
  expect(await accent()).not.toBe(before);
  await open(page, '#/docs/theming'); await page.locator('#theme-editor').getByRole('button', { name: 'Pine' }).click();
});

test('playground: example loads, preview runs, share link restores code', async ({ page, context }) => {
  await open(page, '#/components/popconfirm');
  await page.locator('#basic').getByRole('button', { name: 'Open in playground' }).click();
  await expect(page).toHaveURL(/#\/playground\?c=/);
  const area = page.locator('.play textarea');
  await expect(area).toHaveValue(/hk-popconfirm/);
  await page.locator('.out hk-popconfirm > hk-button').click();
  await page.locator('.out hk-popconfirm').getByRole('alertdialog').getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.locator('hk-alert', { hasText: 'Deleted' })).toBeVisible();
  await area.fill('<hk-badge tone="good">Edited here</hk-badge>');
  await expect(page.locator('.out')).toContainText('Edited here');
  await page.locator('.ptools').getByText('Share').click();
  const url = page.url(); expect(url).toContain('#/playground?c=');
  const other = await context.newPage(); await other.goto(url);
  await expect(other.locator('.play textarea')).toHaveValue('<hk-badge tone="good">Edited here</hk-badge>');
  await expect(other.locator('.out')).toContainText('Edited here');
  await area.fill('<script type="module">throw new Error("boom")</script>');
  await expect(page.locator('.play .err')).toContainText('boom');
});

test('phone: menu opens in a drawer and closes after choosing', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, '#/');
  await expect(page.locator('aside.side')).toBeHidden();
  await page.locator('#site-menu').click();
  const nav = page.locator('#site-nav-m');
  await expect(nav).toBeVisible();
  await nav.getByRole('link', { name: 'Slider' }).click();
  await expect(page.locator('#site-main h1')).toHaveText('Slider');
  await expect(page.locator('#site-drawer')).not.toHaveAttribute('open', '');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('back to top appears after scrolling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '#/components/select');
  const b = page.locator('hk-back-top').getByRole('button', { name: 'Back to top' });
  await expect(b).toBeHidden();
  await page.mouse.wheel(0, 3000); await expect(b).toBeVisible();
  await b.click(); await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

test('components overview filters by text and group', async ({ page }) => {
  await open(page, '#/components');
  await page.locator('.ofind').getByRole('searchbox').fill('date');
  await expect(page.locator('.ocard').first()).toContainText('Date');
  await page.locator('.ofind').getByRole('searchbox').fill('zzzz');
  await expect(page.getByText('No components match')).toBeVisible();
  await page.locator('.ofind').getByRole('searchbox').fill('');
  await page.locator('.ochips').getByText('Feedback').click();
  await expect(page.locator('.og h2')).toHaveCount(1); await expect(page.locator('.og h2')).toContainText('Feedback');
  await expect(page).toHaveURL(/g=Feedback/);
});

test('translations and icons pages work', async ({ page, browserName }) => {
  await open(page, '#/docs/translations');
  await page.locator('.tr-demo + *, #try ~ hk-segmented').first().getByText('Español').click();
  await expect(page.locator('.tr-demo hk-select').getByRole('combobox')).toHaveAttribute('placeholder', 'Elegir');
  await page.locator('#try ~ hk-segmented').getByText('English').click();
  await expect(page.locator('.tr-demo hk-select').getByRole('combobox')).toHaveAttribute('placeholder', 'Choose');
  await open(page, '#/docs/icons');
  const br = page.locator('#icon-browser'); await expect(br.locator('#n')).toHaveText(/25,\d{3} icons/);
  await br.locator('#q').fill('zoom-in'); await expect(br.locator('[data-n="zoom-in"]')).toBeVisible();
  await br.locator('[data-n="zoom-in"]').click(); await expect(page.locator('#icon-inspector .insp-name')).toHaveText('zoom-in');
  if (browserName === 'chromium') { await page.locator('#insp-copy').click(); expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('<hk-icon name="zoom-in" size="64"></hk-icon>'); }
});

// ---- the new components, through their docs examples ---------------------------------------------
test('form: checks every field, then gives typed values', async ({ page }) => {
  await open(page, '#/components/form');
  const f = page.locator('#order');
  await f.getByRole('button', { name: 'Place order' }).click();
  await expect(f.getByText(/Please fix \d+ problems/)).toBeVisible();
  await f.getByLabel('Contact name').fill('Ada Okafor');
  await f.getByRole('textbox', { name: 'Email' }).fill('ada@example.com');
  const o = f.locator('hk-select[name=origins]').getByRole('combobox'); await o.click(); await page.getByRole('option', { name: 'Peru' }).click(); await page.keyboard.press('Escape');
  await f.getByLabel('Delivery date').fill('2027-01-05'); await page.keyboard.press('Tab');
  await f.getByText('I agree to the terms', { exact: true }).click();
  await f.getByRole('button', { name: 'Place order' }).click();
  await expect(page.locator('#order-out')).toContainText('"kilos": 12');
  const out = JSON.parse((await page.locator('#order-out').evaluate((e: any) => e.code)) as string);
  expect(out).toEqual({ name: 'Ada Okafor', email: 'ada@example.com', kilos: 12, origins: ['Peru'], due: '2027-01-05', ship: 'van', terms: true });
  await f.getByRole('button', { name: 'Clear' }).click(); await expect(f.getByLabel('Contact name')).toHaveValue('');
});

test('calendar: keyboard moves and chooses a day; months change', async ({ page }) => {
  await open(page, '#/components/calendar');
  const cal = page.locator('#cal');
  await cal.locator('[data-d="2026-12-18"]').click();
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  expect(await prop(page, '#cal')).toBe('2026-12-26');
  await cal.getByRole('button', { name: 'Next month' }).click();
  await expect(cal.locator('[data-d="2027-01-15"]')).toBeVisible();
  await expect(cal.locator('[data-d="2026-12-18"]')).toHaveCount(0);
});

test('carousel: arrows and dots change the slide', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '#/components/carousel');
  const c = page.locator('#basic hk-carousel');
  await c.getByRole('button', { name: 'Next slide' }).click();
  await expect.poll(() => c.evaluate((e: any) => e.index)).toBe(1);
  await c.getByRole('button', { name: 'Slide 3' }).click();
  await expect.poll(() => c.evaluate((e: any) => e.index)).toBe(2);
});

test('image: preview opens with zoom and paging, Escape closes', async ({ page }) => {
  await open(page, '#/components/image');
  await page.locator('#gallery hk-image').first().getByRole('button').first().click();
  const dlg = page.getByRole('dialog', { name: 'Image preview' });
  await expect(dlg).toBeVisible();
  await page.keyboard.press('+'); await page.keyboard.press('ArrowRight');
  await expect(dlg).toContainText('2 / 4');
  await page.keyboard.press('Escape'); await expect(dlg).toBeHidden();
});

test('list: 10,000 rows draw only what is in view and load more at the end', async ({ page }) => {
  await open(page, '#/components/list');
  const list = page.locator('#ls');
  await expect(list.getByText('Message 1', { exact: true })).toBeVisible();
  const drawn = await list.evaluate((e: any) => e.shadowRoot.querySelectorAll('.row, [role=option], li').length);
  expect(drawn).toBeLessThan(60);
  await list.evaluate((e: any) => { const box = e.shadowRoot.querySelector('.box'); box.scrollTop = box.scrollHeight; });
  await expect.poll(() => list.evaluate((e: any) => e.items.length), { timeout: 5000 }).toBe(10000);
});

test('time: choose in the panel, OK keeps it, Escape drops it', async ({ page }) => {
  await open(page, '#/components/time');
  const t = page.locator('#basic hk-time').first(), before = await t.evaluate((e: any) => e.value);
  await t.getByRole('button', { name: 'Choose a time' }).click();
  const pop = t.getByRole('dialog', { name: 'Choose a time' }); await expect(pop).toBeVisible();
  await pop.getByRole('listbox', { name: 'Hours' }).getByRole('option', { name: '15', exact: true }).click();
  await page.keyboard.press('Escape');
  expect(await t.evaluate((e: any) => e.value)).toBe(before);
  await t.getByRole('button', { name: 'Choose a time' }).click();
  await pop.getByRole('listbox', { name: 'Hours' }).getByRole('option', { name: '15', exact: true }).click();
  await pop.getByRole('listbox', { name: 'Minutes' }).getByRole('option', { name: '45', exact: true }).click();
  await pop.getByRole('button', { name: 'OK' }).click();
  expect(await t.evaluate((e: any) => e.value)).toBe('15:45');
  await t.getByRole('textbox').fill('7:05'); await page.keyboard.press('Tab');
  expect(await t.evaluate((e: any) => e.value)).toBe('07:05');
});

test('transfer: move items both ways', async ({ page }) => {
  await open(page, '#/components/transfer');
  const tr = page.locator('#basic hk-transfer'), before: string[] = await tr.evaluate((e: any) => [...e.value]);
  const left = tr.getByRole('listbox').first();
  const first = left.getByRole('option').first(); const name = (await first.textContent())!.trim();
  await first.click(); await tr.getByRole('button', { name: /Move to Chosen|Move to/ }).first().click();
  const after: string[] = await tr.evaluate((e: any) => [...e.value]);
  expect(after.length).toBe(before.length + 1);
  expect(name.length).toBeGreaterThan(0);
});

test('popconfirm and confirm ask before acting', async ({ page }) => {
  await open(page, '#/components/popconfirm');
  await page.locator('#pc > hk-button').click();
  const box = page.locator('#pc').getByRole('alertdialog'); await expect(box).toBeVisible();
  await expect(box).toContainText('Delete this lot?');
  await box.getByRole('button', { name: 'Cancel' }).click(); await expect(page.locator('hk-alert', { hasText: 'Kept' })).toBeVisible();
  await open(page, '#/components/confirm');
  await page.locator('#cf').click();
  const dlg = page.getByRole('dialog', { name: 'Delete this lot?' }); await expect(dlg).toBeVisible();
  await page.locator('hk-dialog hk-button[data-close=yes]').click(); await expect(page.locator('hk-alert', { hasText: 'Deleted' })).toBeVisible();
});

test('tour: steps through and finishes', async ({ page }) => {
  await open(page, '#/components/tour');
  await page.locator('#tour-go').click();
  const step = page.locator('#tour').getByRole('dialog'); await expect(step).toBeVisible();
  await expect(step).toContainText('1 / 3');
  await step.getByRole('button', { name: 'Next' }).click(); await expect(step).toContainText('2 / 3');
  await step.getByRole('button', { name: 'Back' }).click(); await expect(step).toContainText('1 / 3');
  await step.getByRole('button', { name: 'Next' }).click(); await step.getByRole('button', { name: 'Next' }).click(); await expect(step).toContainText('3 / 3');
  await step.getByRole('button', { name: 'Finish' }).click();
  await expect(step).toBeHidden();
  expect(await prop(page, '#tour', 'open')).toBe(false);
});

test('dialog: beforeclose guard asks first; drawer opens from each side', async ({ page }) => {
  await open(page, '#/components/dialog');
  await page.locator('#dg2-open').click();
  await page.keyboard.press('Escape');
  const ask = page.getByRole('dialog', { name: 'Close without saving?' }); await expect(ask).toBeVisible();
  await page.locator('hk-dialog:not(#dg2) hk-button[data-close=yes]').click();
  await expect.poll(() => prop(page, '#dg2', 'open')).toBe(false);
  await open(page, '#/components/drawer');
  for (const side of ['start', 'bottom']) { await page.locator(`#dr-${side}`).click(); await expect.poll(() => prop(page, '#dr', 'side')).toBe(side); await page.keyboard.press('Escape'); await expect.poll(() => prop(page, '#dr', 'open')).toBe(false); }
});

test('tree: 50,000 checkable items stay light; lazy children load', async ({ page }) => {
  await open(page, '#/components/tree');
  const big = page.locator('#tree-big');
  await big.getByRole('treeitem', { name: 'Aisle 1', exact: true }).click(); await page.keyboard.press('ArrowRight');
  await expect(big.getByRole('treeitem', { name: 'Shelf 1', exact: true })).toBeVisible();
  expect(await big.evaluate((e: any) => e.shadowRoot.querySelectorAll('[role=treeitem]').length)).toBeLessThan(80);
  const lazy = page.locator('#tree-lazy');
  await lazy.getByRole('treeitem', { name: 'Europe' }).click(); await page.keyboard.press('ArrowRight');
  await expect(lazy.getByRole('treeitem', { name: 'North Europe' })).toBeVisible();
});

test('data grid page: element renders rows and groups', async ({ page }) => {
  await open(page, '#/components/grid');
  await expect(page.locator('#grid-a').getByText('Lot 1', { exact: true })).toBeVisible();
  await expect(page.locator('#grid-b').getByText('Kenya').first()).toBeVisible();
  expect(await page.locator('#grid-a .hk-row').count()).toBeLessThan(60);
});

test('watermark draws, nav filters, anchor and code copy work', async ({ page, browserName }) => {
  await open(page, '#/components/watermark');
  expect(await page.locator('#basic hk-watermark').evaluate((e: any) => getComputedStyle(e.shadowRoot.querySelector('.w')).maskImage || getComputedStyle(e.shadowRoot.querySelector('.w')).webkitMaskImage)).toContain('svg');
  await open(page, '#/components/nav');
  const nav = page.locator('#nav-demo');
  await page.locator('#nav-find').getByRole('searchbox').fill('ken');
  await expect(nav.getByRole('button', { name: 'Kenya' })).toBeVisible(); await expect(nav.getByText('Dashboard')).toBeHidden();
  await page.locator('#nav-find').getByRole('searchbox').fill('zzz'); await expect(nav.getByText('No matches')).toBeVisible();
  await page.locator('#nav-find').getByRole('searchbox').fill('');
  await page.locator('#nav-small').getByRole('switch').click(); await expect(nav).toHaveAttribute('collapsed', '');
  await nav.getByRole('button', { name: 'Stock' }).click(); await expect(nav.getByRole('button', { name: 'Kenya' })).toBeVisible();
  await open(page, '#/components/code');
  if (browserName === 'chromium') { await page.locator('#basic hk-code').getByRole('button', { name: 'Copy code' }).click(); expect((await page.evaluate(() => navigator.clipboard.readText())).length).toBeGreaterThan(10); }
});

// ---- Live code, Customize, customize(), animations, new options, home, responsive ----
const codeOf = (page: Page, card: string, tab = 0) => page.evaluate(([c, i]) => (document.querySelectorAll(`#${c} .code hk-code`)[+i] as any).code as string, [card, String(tab)]);
const fire = (page: Page, sel: string, value: any) => page.evaluate(([s, v]) => { const e = document.querySelector(s) as any; e.value = v; e.dispatchEvent(new CustomEvent('change', { bubbles: true, composed: true, detail: v })); }, [sel, value] as const);

test('code follows the demo: using a control rewrites every code tab', async ({ page }) => {
  await open(page, '#/components/switch');
  const card = page.locator('section.ex').first(), id = await card.getAttribute('id');
  expect(await codeOf(page, id!)).toContain('<hk-switch label="Email me when an order ships" checked>');
  await card.locator('.demo hk-switch').first().click();
  await expect.poll(() => codeOf(page, id!)).toContain('<hk-switch label="Email me when an order ships">');
  expect(await codeOf(page, id!, 1)).not.toContain('defaultChecked={true} label="Email me');
  await expect(card).toHaveClass(/edited/);
  await card.getByRole('button', { name: 'Show code' }).click();
  await card.getByRole('button', { name: 'Back to the original' }).click();
  await expect.poll(() => codeOf(page, id!)).toContain('ships" checked>');
  await expect(card).not.toHaveClass(/edited/);
});

test('Customize panel: properties, pick in demo, style, animation, reset', async ({ page }) => {
  await open(page, '#/components/button');
  const card = page.locator('#variants');
  await card.locator('.ex-a').getByRole('button', { name: 'Customize' }).click();
  // The panel opens in a drawer on the left; the page stays usable beside it.
  const drawer = page.locator('#cz-drawer'), panel = drawer.locator('.cz'); await expect(panel).toBeVisible();
  await expect(card.locator('.code')).toBeVisible(); await expect(card).toHaveClass(/cz-card/);
  await expect(page.locator('body')).toHaveClass(/cz-open/);
  // Properties tab: variant of the first button.
  await fire(page, '#cz-drawer .cz hk-select[data-prop=variant]', 'outline');
  await expect.poll(() => codeOf(page, 'variants')).toContain('<hk-button variant="outline">Save order</hk-button>');
  expect(await page.evaluate(() => (document.querySelector('#variants .demo hk-button') as any).variant)).toBe('outline');
  expect(await codeOf(page, 'variants', 1)).toContain('<Button variant="outline">Save order</Button>');
  await expect.poll(() => panel.locator('.cz-code').evaluate((e: any) => e.code)).toContain("customize('hk-button'");
  // Pick in the demo: the click chooses the element instead of pressing it.
  await panel.getByRole('button', { name: 'Pick in the demo' }).click();
  await card.locator('.demo hk-button').nth(2).click();
  expect(await page.evaluate(() => String((document.querySelector('#cz-drawer .cz-pick') as any).value))).toBe('2');
  await expect(card.locator('.demo hk-button').nth(2)).toHaveClass(/cz-on/);
  // Style tab: a colour for this element only, and own CSS.
  await panel.getByRole('tab', { name: 'Style' }).click();
  await panel.locator('hk-color').first().evaluate((e: any) => { e.value = '#7a3cff'; e.dispatchEvent(new CustomEvent('change', { bubbles: true, composed: true, detail: e.value })); });
  await expect.poll(() => codeOf(page, 'variants')).toContain(`theme='{"accent":"#7a3cff"}'`);
  expect(await page.evaluate(() => getComputedStyle(document.querySelectorAll('#variants .demo hk-button')[2]).getPropertyValue('--hk-accent').trim())).toContain('#7a3cff');
  expect(await page.evaluate(() => getComputedStyle(document.querySelectorAll('#variants .demo hk-button')[0]).getPropertyValue('--hk-accent').trim())).not.toContain('#7a3cff');
  // Animation tab.
  await panel.getByRole('tab', { name: 'Animation' }).click();
  await fire(page, '#cz-drawer .cz hk-tab[name=anim] hk-select', 'bounce');
  await expect.poll(() => codeOf(page, 'variants')).toContain('animation="bounce"');
  // Back to the original.
  await card.getByRole('button', { name: 'Back to the original' }).click();
  await expect.poll(() => codeOf(page, 'variants')).toContain('<hk-button>Save order</hk-button>\n<hk-button variant="soft">');
  expect(await codeOf(page, 'variants')).not.toContain('bounce');
  // The same button closes it; another card's button moves it; Escape and changing page close it.
  await card.locator('.ex-a').getByRole('button', { name: 'Customize' }).click(); await expect(panel).toBeHidden(); await expect(page.locator('body')).not.toHaveClass(/cz-open/);
  await card.locator('.ex-a').getByRole('button', { name: 'Customize' }).click(); await expect(panel).toBeVisible();
  const other = page.locator('section.ex').nth(1); await other.locator('.ex-a').getByRole('button', { name: 'Customize' }).click();
  await expect(other).toHaveClass(/cz-card/); await expect(card).not.toHaveClass(/cz-card/);
  await open(page, '#/components/tag'); await expect(page.locator('#cz-drawer .cz')).toBeHidden();
});

test('customize() changes a kind everywhere, live, and can be undone; classes can be extended', async ({ page }) => {
  await open(page, '#/components/tag');
  const r = await page.evaluate(async () => {
    const g = (window as any).harborkit, tag = document.querySelector('.demo hk-tag') as any, out: any = {};
    let setups = 0;
    g.customize('hk-tag', { defaults: { icon: 'check' }, theme: { accent: '#2a62b0' }, css: ':host{font-weight:700}', setup() { setups++; } });
    await new Promise(r => setTimeout(r, 30));
    out.icon = tag.icon; out.weight = getComputedStyle(tag).fontWeight; out.accent = getComputedStyle(tag).getPropertyValue('--hk-accent').trim();
    const fresh = document.createElement('hk-tag'); fresh.textContent = 'New'; document.body.append(fresh); await new Promise(r => setTimeout(r, 30));
    out.freshIcon = (fresh as any).icon; out.setups = setups;
    const own = document.createElement('hk-tag') as any; own.setAttribute('icon', 'star'); document.body.append(own); await new Promise(r => setTimeout(r, 30)); out.own = own.icon;
    g.customize('hk-tag', null); await new Promise(r => setTimeout(r, 30));
    out.after = tag.icon; out.afterWeight = getComputedStyle(tag).fontWeight;
    // Extending a component class gives a new tag that keeps everything.
    class SaveButton extends g.HkButton { static props = { ...g.HkButton.props, message: ['s', 'Saved'] }; }
    g.define('save-button', SaveButton);
    const b = document.createElement('save-button') as any; b.setAttribute('variant', 'outline'); b.setAttribute('message', 'Order saved'); b.textContent = 'Save'; document.body.append(b);
    await new Promise(r => setTimeout(r, 30));
    out.ext = { message: b.message, variant: b.variant, hasButton: !!b.shadowRoot.querySelector('button[part=button]'), theme: 'theme' in b };
    fresh.remove(); own.remove(); b.remove();
    return out;
  });
  expect(r).toEqual({ icon: 'check', weight: '700', accent: expect.stringContaining('#2a62b0'), freshIcon: 'check', setups: expect.any(Number), own: 'star', after: '', afterWeight: expect.not.stringMatching(/^700$/), ext: { message: 'Order saved', variant: 'outline', hasButton: true, theme: true } });
  expect(r.setups).toBeGreaterThan(4); // the tags already on the page too
});

test('animations: page plays each one; overlays animate on open; reduced motion skips', async ({ page }) => {
  await open(page, '#/docs/animations');
  await expect(page.locator('.anim')).toHaveCount(11);
  await page.locator('.anim', { hasText: 'shake' }).getByRole('button', { name: 'Play', exact: true }).click();
  expect(await page.evaluate(() => document.querySelector('.anim:nth-child(10) .an-thing')!.getAnimations().length)).toBeGreaterThan(0);
  await page.locator('.cz-demo hk-select').click();
  await expect.poll(() => page.evaluate(() => (document.querySelector('.cz-demo hk-select') as any).shadowRoot.querySelector('.pop').getAnimations().length)).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Toast that slides in' }).click();
  await expect(page.locator('hk-alert', { hasText: 'Order saved' })).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.evaluate(() => (window as any).harborkit.animate(document.querySelector('.anim'), 'pop') === undefined)).toBe(true);
});

test('new options: currencies, formats, counts, status, steps, input transforms', async ({ page }) => {
  await open(page, '#/components/number');
  const nums = page.locator('#currencies .demo hk-number');
  const shown = (i: number) => nums.nth(i).evaluate((e: any) => e.shadowRoot.querySelector('input').value as string);
  expect(await shown(0)).toBe('$1,234.50');
  expect((await shown(1)).replace(/\s/g, ' ')).toBe('1.234,50 €');
  expect((await shown(2)).replace(/\s/g, ' ')).toBe('₹1,23,456.75');
  await nums.nth(3).evaluate((e: any) => { const s = e.shadowRoot.querySelector('#cur'); s.value = 'JPY'; s.dispatchEvent(new Event('change', { bubbles: true })); });
  await expect.poll(() => shown(3)).toMatch(/¥\s?100/);
  await expect.poll(() => codeOf(page, 'currencies')).toContain('currency="JPY"');
  const pct = page.locator('#percent-decimals-and-grouping hk-number').first();
  expect(await pct.evaluate((e: any) => e.shadowRoot.querySelector('input').value)).toMatch(/12\.5\s?%/);
  await open(page, '#/components/badge');
  await expect(page.locator('#counts hk-badge').nth(2)).toHaveJSProperty('count', 250);
  expect(await page.locator('#counts hk-badge').nth(2).evaluate((e: any) => e.shadowRoot.textContent)).toContain('99+');
  await open(page, '#/components/avatar');
  await expect(page.locator('#shape-colour-and-status hk-avatar').first()).toHaveAttribute('aria-label', /Ada Okafor, online/);
  await open(page, '#/components/progress');
  expect(await page.locator('#steps-stripes-and-formats hk-progress').first().evaluate((e: any) => e.shadowRoot.querySelectorAll('.on, [data-on]').length)).toBe(3);
  await open(page, '#/components/input');
  const code = page.locator('#prefix-suffix-icon-and-counter hk-input').nth(2);
  expect(await code.evaluate((e: any) => e.value)).toBe('KE-114');
  await code.evaluate((e: any) => { const i = e.shadowRoot.querySelector('input'); i.focus(); });
  await page.keyboard.press('End'); await page.keyboard.type('x');
  expect(await code.evaluate((e: any) => e.value)).toBe('KE-114X');
  expect(await code.evaluate((e: any) => e.shadowRoot.querySelector('.cnt').textContent)).toBe('7 / 8');
  await open(page, '#/components/stat');
  await expect.poll(() => page.locator('#money-percent-and-compact-numbers hk-stat').nth(3).evaluate((e: any) => e.shadowRoot.textContent)).toContain('1.3M');
  await open(page, '#/components/date');
  expect(await page.locator('#display-formats hk-date').nth(3).evaluate((e: any) => e.shadowRoot.querySelector('input').value)).toBe('2026-12-18');
  expect(await page.locator('#display-formats hk-date').nth(2).evaluate((e: any) => e.shadowRoot.querySelector('input').value)).toMatch(/vendredi 18 décembre 2026/);
});

test('home: measured comparison and an order form whose fields do not overlap', async ({ page }) => {
  await open(page, '#/');
  await expect(page.locator('.why .bars')).toHaveCount(3);
  await expect(page.locator('.why .bar')).toHaveCount(12);
  await expect(page.locator('.why')).toContainText('MUI'); await expect(page.locator('.why')).toContainText('Ant Design');
  const overlaps = await page.evaluate(() => { const r = [...document.querySelectorAll('#home-form > *')].map(e => e.getBoundingClientRect()); let n = 0; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const a = r[i], b = r[j]; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) n++; } return n; });
  expect(overlaps).toBe(0);
  await page.locator('#home-save').click();
  await expect(page.locator('hk-alert', { hasText: 'Order for 12 kg of Kenya AA placed' })).toBeVisible();
});

// Responsive: every page at phone, tablet and desktop width. No sideways scrolling, and no two
// children of a layout container (form, columns, stack, card footer) drawn on top of each other.
for (const [w, h] of [[390, 844], [768, 1024], [1440, 900]]) {
  test(`responsive ${w}px: no sideways scroll and no overlapping controls on any page`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium' && w === 768, 'tablet width runs in Chromium only');
    test.setTimeout(300_000);
    await page.setViewportSize({ width: w, height: h });
    await open(page, '#/');
    const routes: string[] = ['#/', ...await page.evaluate(() => (document.querySelector('#site-nav') as any).items.flatMap((g: any) => g.children ?? []).map((i: any) => i.href))];
    const problems: string[] = [];
    for (const r of routes) {
      await open(page, r);
      // Let late layout (fonts, code highlighting, grid sizing) settle before measuring.
      await page.waitForFunction(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, null, { timeout: 2000 }).catch(() => {});
      const p = await page.evaluate(() => {
        const out: string[] = [], vw = document.documentElement.clientWidth;
        if (document.documentElement.scrollWidth > vw + 1) {
          // Name what sticks out (boxes past the window that no scrolling parent clips).
          const up = (x: any) => x.parentElement || x.getRootNode().host, who: string[] = [];
          const walk = (r: ParentNode) => { for (const e of r.querySelectorAll('*')) { const b = e.getBoundingClientRect(); if (b.right > vw + 1) { let x = up(e), clip = false; while (x && x !== document.body) { if (getComputedStyle(x).overflowX !== 'visible') { clip = true; break; } x = up(x); } if (!clip) who.push(`${(e.getRootNode() as any).host?.localName ?? ''}>${e.localName}.${String(e.className).slice(0, 30)}`); } if (e.shadowRoot) walk(e.shadowRoot); } };
          walk(document); out.push(`page scrolls sideways: ${document.documentElement.scrollWidth} > ${vw} (${who.slice(0, 5).join(', ')})`);
        }
        const boxes = document.querySelectorAll('#site-main hk-form, #site-main hk-columns, #site-main hk-stack, #site-main .why-charts, #site-main .features, #site-main .showcase');
        for (const c of boxes) {
          const kids = [...c.children].filter(e => { const s = getComputedStyle(e); return s.display !== 'none' && s.position !== 'absolute' && s.position !== 'fixed' && s.position !== 'sticky' && !(e as HTMLElement).slot && e.getBoundingClientRect().width > 0; });
          const r = kids.map(e => e.getBoundingClientRect());
          for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) {
            const a = r[i], b = r[j], x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (x > 2 && y > 2) out.push(`overlap in <${c.localName}${c.id ? '#' + c.id : ''}> ${c.closest('section')?.id ?? ''}: <${kids[i].localName}> and <${kids[j].localName}>`);
          }
          for (const k of kids) { const b = k.getBoundingClientRect(); if (b.right > vw + 1 && !k.closest('hk-code, .table-wrap, .api, hk-tabs, hk-carousel, hk-split')) out.push(`<${k.localName}> in ${c.closest('section')?.id ?? c.localName} runs past the window (${Math.round(b.right)} > ${vw})`); }
        }
        return out;
      });
      problems.push(...p.map(x => `${r}: ${x}`));
    }
    expect(problems).toEqual([]);
  });
}
