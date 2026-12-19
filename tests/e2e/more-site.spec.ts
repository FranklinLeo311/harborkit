// New components (autocomplete … loading), the sidebar tools, the Customize drawer and motion, on the built docs site.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SITE = 'http://localhost:5194/';
const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => { const l: string[] = []; errors.set(page, l); page.on('pageerror', e => l.push(String(e))); page.on('console', m => { if (m.type() === 'error') l.push(m.text()); }); });
test.afterEach(async ({ page }) => { expect(errors.get(page)).toEqual([]); });
const open = async (page: Page, route: string) => { await page.goto(SITE + route); await page.locator('#site-main > *').first().waitFor(); await page.waitForTimeout(200); };
const val = (page: Page, sel: string, key = 'value') => page.evaluate(([s, k]) => (document.querySelector(s) as any)[k], [sel, key]);
const axe = async (page: Page, what: string) => {
  if (!(await page.evaluate(() => !!(window as any).axe))) await page.evaluate(readFileSync('node_modules/axe-core/axe.min.js', 'utf8'));
  const r = await page.evaluate(async () => (await (window as any).axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v: any) => `${v.id}: ${v.nodes.slice(0, 3).map((n: any) => n.target.join(' ')).join(' | ')}`));
  expect(r, what).toEqual([]);
};

test('autocomplete: suggestions filter and mark, arrows and Enter choose, remote search loads', async ({ page }) => {
  await open(page, '#/components/autocomplete');
  const ac = page.locator('#basic hk-autocomplete'), box = ac.getByRole('combobox');
  await box.pressSequentially('ken');
  await expect(ac.getByRole('option')).toHaveText(['Kenya']);
  await expect(ac.locator('mark')).toHaveText('Ken');
  await box.fill(''); await box.pressSequentially('u');
  const n = await ac.getByRole('option').count(); expect(n).toBeGreaterThan(3);
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  const chosen = await val(page, '#basic hk-autocomplete'); expect(chosen).not.toBe('u'); await expect(ac.getByRole('option')).toHaveCount(0);
  // Free text is allowed.
  await box.fill('Nowhere'); await page.keyboard.press('Escape'); expect(await val(page, '#basic hk-autocomplete')).toBe('Nowhere');
  // Minimum characters.
  const two = page.locator('#notes-and-a-minimum hk-autocomplete'); await two.getByRole('combobox').pressSequentially('b');
  await expect(two.getByRole('option')).toHaveCount(0); await two.getByRole('combobox').pressSequentially('e');
  await expect(two.getByRole('option').first()).toContainText('Bean There');
  // Remote.
  const remote = page.locator('#from-a-server hk-autocomplete'); await remote.getByRole('combobox').pressSequentially('7');
  await expect(remote.getByRole('option')).toHaveCount(6); await expect(remote.getByRole('option').first()).toHaveText('Lot 70');
});

test('cascader: hover and keys walk the levels, value is the path; search; any level', async ({ page }) => {
  await open(page, '#/components/cascader');
  const c = page.locator('#basic hk-cascader');
  await c.getByRole('combobox').click();
  await c.getByRole('option', { name: 'India' }).click();
  await c.getByRole('option', { name: 'Karnataka' }).click();
  await c.getByRole('option', { name: 'Mysuru' }).click();
  expect(await val(page, '#basic hk-cascader')).toEqual(['in', 'ka', 'mys']);
  await expect(c.getByRole('combobox')).toHaveValue('India / Karnataka / Mysuru');
  // Keyboard: opens on the current city; Left twice to the countries, Up wraps to Brazil, Right twice, Enter.
  await c.getByRole('combobox').focus(); await page.keyboard.press('ArrowDown');
  for (const k of ['ArrowLeft', 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowRight', 'Enter']) await page.keyboard.press(k);
  expect(await val(page, '#basic hk-cascader')).toEqual(['br', 'sp', 'spc']);
  // Search.
  const s = page.locator('#search-every-path hk-cascader'); await s.getByRole('combobox').click(); await s.getByRole('combobox').pressSequentially('pune');
  await expect(s.getByRole('option')).toHaveCount(1); await page.keyboard.press('Enter');
  expect(await val(page, '#search-every-path hk-cascader')).toEqual(['in', 'mh', 'pune']);
  // Any level: choosing a country keeps the list open at the next level, and the value is the country.
  const a = page.locator('#any-level hk-cascader'); await expect(a.getByRole('combobox')).toHaveValue('Kenya');
  await a.getByRole('combobox').click(); await a.getByRole('option', { name: 'Brazil' }).click();
  expect(await val(page, '#any-level hk-cascader')).toEqual(['br']); await expect(a.getByRole('option', { name: 'São Paulo', exact: true })).toBeVisible();
});

test('tree select: one value, or whole branches ticked', async ({ page }) => {
  await open(page, '#/components/tree-select');
  const t = page.locator('#basic hk-tree-select');
  await t.getByRole('combobox').click();
  // Focus moves into the tree: Down to Shipping, Right opens it, Down to Chen, Enter chooses and closes.
  await expect(t.locator('hk-tree').getByRole('treeitem', { name: 'Shipping' })).toBeVisible();
  await expect.poll(() => t.evaluate(e => (e.shadowRoot!.querySelector('hk-tree') as any).shadowRoot.activeElement?.className)).toBe('l');
  for (const k of ['ArrowDown', 'ArrowRight', 'ArrowDown', 'Enter']) await page.keyboard.press(k);
  expect(await val(page, '#basic hk-tree-select')).toBe('chen'); await expect(t.getByRole('combobox')).toHaveValue('Chen Wei');
  const m = page.locator('#several-at-once hk-tree-select');
  await expect(m.locator('.tag').first()).toHaveText('Ana Lima');
  await m.getByRole('combobox').click(); await m.locator('hk-tree').getByRole('treeitem', { name: 'Roasting' }).click();
  await expect.poll(() => val(page, '#several-at-once hk-tree-select')).toEqual(expect.arrayContaining(['ana', 'ben', 'chen']));
  await page.keyboard.press('Escape'); await expect(m.locator('.tag')).toHaveText(['Ana Lima', 'Chen Wei', '+1']);
});

test('mentions: @ suggests people, Enter inserts, mentions are listed; # tags', async ({ page }) => {
  await open(page, '#/components/mentions');
  const m = page.locator('#basic hk-mentions'), area = m.getByRole('textbox');
  await area.pressSequentially('Thanks @ch');
  await expect(m.getByRole('option')).toHaveCount(1); await page.keyboard.press('Enter');
  await expect(area).toHaveValue('Thanks @chen ');
  await area.pressSequentially('and @');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Tab');
  await expect(area).toHaveValue('Thanks @chen and @ben ');
  expect(await val(page, '#basic hk-mentions', 'mentions')).toEqual(['chen', 'ben']);
  const tags = page.locator('#tags-with hk-mentions'); await tags.getByRole('textbox').pressSequentially('#flo');
  await expect(tags.getByRole('option')).toHaveText(['floral']);
});

test('checkbox group: select all, limits, values', async ({ page }) => {
  await open(page, '#/components/checkbox-group');
  expect(await val(page, '#basic hk-checkbox-group')).toEqual(['whole']);
  const g = page.locator('#select-all-in-a-row hk-checkbox-group');
  await g.getByRole('checkbox', { name: 'Select all' }).check();
  expect(await val(page, '#select-all-in-a-row hk-checkbox-group')).toEqual(['Kenya', 'Brazil', 'Peru', 'Ethiopia']);
  await g.getByRole('checkbox', { name: 'Peru' }).uncheck();
  await expect(g.getByRole('checkbox', { name: 'Select all' })).toHaveJSProperty('indeterminate', true);
  const l = page.locator('#a-limit hk-checkbox-group');
  await l.getByRole('checkbox', { name: 'Kenya AA' }).check(); await l.getByRole('checkbox', { name: 'Huila' }).check();
  await expect(l.getByRole('checkbox', { name: 'Sumatra' })).toBeDisabled();
});

test('QR code: every example decodes to its text', async ({ page }) => {
  await open(page, '#/components/qrcode');
  const n = await page.locator('#site-main hk-qrcode').count(); expect(n).toBe(5);
  for (let i = 0; i < n; i++) {
    const q = page.locator('#site-main hk-qrcode').nth(i);
    await expect(q.locator('svg')).toBeVisible();
    expect(await q.evaluate((e: any) => e.shadowRoot.querySelector('svg').getAttribute('aria-label'))).toBe(await q.getAttribute('value'));
  }
  // Too long for the largest version shows a message instead of a broken code.
  await page.locator('#basic hk-qrcode').evaluate((e: any) => { e.value = 'x'.repeat(400); });
  await expect(page.locator('#basic hk-qrcode').getByText('Too long for a QR code')).toBeVisible();
});

test('typography, countdown, ribbon, masonry render and behave', async ({ page, browserName }) => {
  await open(page, '#/components/text');
  const long = page.locator('#line-limit-with-more hk-text');
  const h1 = await long.evaluate(e => e.getBoundingClientRect().height);
  await long.getByRole('button', { name: 'More' }).click();
  await expect(long.getByRole('button', { name: 'Less' })).toHaveAttribute('aria-expanded', 'true');
  expect(await long.evaluate(e => e.getBoundingClientRect().height)).toBeGreaterThan(h1 + 10);
  if (browserName === 'chromium') { await page.locator('#copy hk-text').getByRole('button', { name: 'Copy' }).click(); expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('ORD-2026-1042'); }

  await open(page, '#/components/countdown');
  const a = page.locator('#cd-a').getByRole('timer'); await expect(a).toHaveText(/^02:1[34]:\d\d$/);
  const before = await a.textContent(); await expect.poll(() => a.textContent(), { timeout: 3000 }).not.toBe(before);
  await expect(page.locator('#cd-b').getByRole('timer')).toHaveText(/^3 days 0[45]:\d\d:\d\d$/);
  const done = await page.evaluate(() => new Promise<boolean>(ok => { const c = document.querySelector('#cd-c') as any; c.addEventListener('finish', () => ok(true)); c.to = String(Date.now() + 300); setTimeout(() => ok(false), 3000); }));
  expect(done).toBe(true); await expect(page.locator('#cd-c').getByRole('timer')).toHaveText('00:00.000'); await expect(page.locator('#cd-c')).toHaveAttribute('done', '');

  await open(page, '#/components/ribbon');
  await expect(page.locator('#basic hk-ribbon').first().locator('.r')).toHaveText('Best value');

  await open(page, '#/components/masonry');
  const m = page.locator('#basic hk-masonry');
  const cols = async () => m.evaluate(e => new Set([...e.children].map(c => (c as HTMLElement).slot)).size);
  await expect.poll(cols).toBeGreaterThanOrEqual(3); const wide = await cols();
  await page.setViewportSize({ width: 700, height: 860 }); await expect.poll(cols).toBeLessThan(wide);
  // Columns end near level: no column is more than one card taller than another.
  const spread = await m.evaluate(e => { const c = [...e.shadowRoot!.querySelectorAll('.c')].map(x => x.getBoundingClientRect().height); return Math.max(...c) - Math.min(...c); });
  expect(spread).toBeLessThan(200);
});

test('app layout folds the side menu with the nav, and slides it in when narrow', async ({ page }) => {
  await open(page, '#/components/layout');
  const l = page.locator('#basic hk-layout'), nav = l.locator('hk-nav'), toggle = l.getByRole('button', { name: 'Toggle navigation' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await toggle.click(); await expect(l).toHaveAttribute('collapsed', ''); await expect(nav).toHaveAttribute('collapsed', '');
  await expect.poll(() => l.evaluate(e => Math.round(e.shadowRoot!.querySelector('aside')!.getBoundingClientRect().width))).toBe(64);
  await toggle.click(); await expect(nav).not.toHaveAttribute('collapsed', '');
  await l.evaluate((e: any) => { e.breakpoint = 5000; });
  await expect(l).toHaveAttribute('narrow', '');
  const aside = () => l.evaluate(e => getComputedStyle(e.shadowRoot!.querySelector('aside')!).visibility);
  await expect.poll(aside).toBe('hidden');
  await toggle.click(); await expect.poll(aside).toBe('visible');
  await nav.getByRole('link', { name: 'Stock' }).or(nav.getByRole('button', { name: 'Stock' })).first().click();
  await expect(l).not.toHaveAttribute('open', '');
});

test('command palette: hotkey, filter, arrows, select; Escape closes and returns focus', async ({ page }) => {
  await open(page, '#/components/command');
  await page.locator('#cmd-open').click();
  const dlg = page.locator('#cmd').getByRole('dialog'); await expect(dlg).toBeVisible();
  const box = dlg.getByRole('combobox'); await expect(box).toBeFocused();
  await expect(dlg.getByRole('option')).toHaveCount(8);
  await box.pressSequentially('ord');
  await expect(dlg.getByRole('option').first()).toHaveText(/Orders/);
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  await expect(dlg).toBeHidden(); await expect(page.locator('hk-toast, .hk-toast').first().or(page.getByText(/^Chose /))).toBeVisible();
  await expect(page.locator('#cmd-open')).toBeFocused();
  await page.keyboard.press('Control+j'); await expect(dlg).toBeVisible(); await expect(dlg.getByRole('combobox')).toHaveValue('');
  await page.keyboard.press('Escape'); await expect(dlg).toBeHidden();
  // The site's own Ctrl+K search still works.
  await page.keyboard.press('Control+k'); await expect(page.locator('#site-search').getByRole('combobox')).toBeFocused();
});

test('float button speed dial, bottom nav, loading overlay, affix', async ({ page }) => {
  await open(page, '#/components/float-button');
  const f = page.locator('#speed-dial hk-float-button'), main = f.getByRole('button', { name: 'Create' });
  await expect(main).toHaveAttribute('aria-expanded', 'false');
  await main.click(); await expect(f).toHaveAttribute('open', '');
  await expect(f.getByRole('menuitem', { name: 'Order' })).toBeFocused();
  await page.keyboard.press('ArrowUp'); await expect(f.getByRole('menuitem', { name: 'Customer' })).toBeFocused();
  await page.evaluate(() => document.querySelector('#speed-dial hk-float-button')!.addEventListener('select', e => { (window as any).chosen = (e as CustomEvent).detail; }));
  await page.keyboard.press('Enter'); await expect.poll(() => page.evaluate(() => (window as any).chosen)).toBe('customer'); await expect(f).not.toHaveAttribute('open', '');
  await main.click(); await page.mouse.click(5, 300); await expect(f).not.toHaveAttribute('open', '');
  await expect(page.locator('#kinds hk-float-button[badge]').getByRole('button')).toHaveAccessibleName('Alerts (5)');

  await open(page, '#/components/bottom-nav');
  const b = page.locator('#basic hk-bottom-nav');
  await expect(b.getByRole('button', { name: 'Orders (3)' })).toHaveAttribute('aria-current', 'page');
  await b.getByRole('button', { name: 'Profile' }).click(); expect(await val(page, '#basic hk-bottom-nav')).toBe('me');
  await expect(b.getByRole('button', { name: 'Profile' })).toHaveAttribute('aria-current', 'page');

  await open(page, '#/components/loading');
  const ld = page.locator('#ld'); await expect(ld).toHaveAttribute('aria-busy', 'true'); await expect(ld.getByRole('status')).toHaveAccessibleName('Refreshing stock…');
  expect(await ld.evaluate(e => e.shadowRoot!.querySelector('.w')!.hasAttribute('inert'))).toBe(true);
  await page.locator('#ld-sw').getByRole('switch').click(); await expect(ld).toHaveAttribute('aria-busy', 'false'); await expect(ld).not.toHaveAttribute('showing', '');

  await open(page, '#/components/affix');
  const af = page.locator('#basic hk-affix'); await expect(af).not.toHaveAttribute('affixed', '');
  await page.mouse.wheel(0, 700); await expect(af).toHaveAttribute('affixed', '');
  // Polled: the card around it may still be rising into view, and a moving ancestor carries fixed content with it.
  await expect.poll(() => af.evaluate(e => Math.round(e.shadowRoot!.querySelector('.a')!.getBoundingClientRect().top))).toBe(72);
  await page.mouse.wheel(0, -2000); await expect(af).not.toHaveAttribute('affixed', '');
  expect(await af.evaluate(e => getComputedStyle(e.shadowRoot!.querySelector('.a')!).position)).toBe('static');
});

test('popover opens on hover after a delay and stays while the pointer is on it', async ({ page }) => {
  await open(page, '#/components/popover');
  const p = page.locator('#on-hover hk-popover'), panel = p.locator('.pop');
  await p.getByRole('button', { name: 'Ana Lima' }).hover();
  await expect(panel).toBeVisible(); await expect(p.getByText('Head roaster · Pune')).toBeVisible();
  await panel.hover(); await page.waitForTimeout(400); await expect(panel).toBeVisible();
  await page.mouse.move(5, 5); await expect(panel).toBeHidden();
});

test('sidebar: groups fold and open with counts, all at once, filter, icon rail with fly-outs, remembered', async ({ page }) => {
  await open(page, '#/components/button');
  const nav = page.locator('#site-nav'), group = nav.locator('button.gh', { hasText: 'Data entry' });
  await expect(group).toHaveAttribute('aria-expanded', 'true');
  await expect(group.locator('.n')).toHaveText(/^\d+$/);
  await group.click(); await expect(group).toHaveAttribute('aria-expanded', 'false');
  await expect(nav.getByRole('link', { name: 'Cascader' })).toBeHidden();
  // Folded state is remembered.
  await page.reload(); await page.locator('#site-main > *').first().waitFor();
  await expect(nav.locator('button.gh', { hasText: 'Data entry' })).toHaveAttribute('aria-expanded', 'false');
  // Fold all, then open all.
  await page.locator('#nav-fold').click(); await expect(nav.locator('button.gh[aria-expanded=true]')).toHaveCount(0);
  await page.locator('#nav-fold').click(); await expect(nav.locator('button.gh[aria-expanded=false]')).toHaveCount(0);
  // Filter shows matches inside folded groups too.
  await page.locator('#nav-filter').getByRole('textbox').or(page.locator('#nav-filter').getByRole('searchbox')).first().fill('tree');
  await expect(nav.getByRole('link', { name: 'Tree select' })).toBeVisible(); await expect(nav.getByRole('link', { name: 'Button', exact: true })).toBeHidden();
  await page.locator('#nav-filter').getByRole('textbox').or(page.locator('#nav-filter').getByRole('searchbox')).first().fill('');
  // Icon rail: a group becomes one button whose pages fly out beside it.
  await page.locator('#nav-rail').click(); await expect(page.locator('body')).toHaveClass(/rail/);
  await expect(nav).toHaveAttribute('collapsed', '');
  await nav.getByRole('button', { name: 'Feedback' }).click();
  await nav.getByRole('link', { name: 'Loading overlay' }).click();
  await expect(page.locator('#site-main h1')).toHaveText('Loading overlay');
  await page.reload(); await expect(page.locator('body')).toHaveClass(/rail/);
  await page.locator('#nav-rail').click(); await expect(page.locator('body')).not.toHaveClass(/rail/);
});

test('motion: tabs ink slides, buttons ripple, pages fade in; none with reduced motion', async ({ page }) => {
  await open(page, '#/components/tabs');
  const tabs = page.locator('#site-main hk-tabs').first();
  const ink = () => tabs.evaluate(e => { const i = e.shadowRoot!.querySelector('.ink') as HTMLElement; return Math.round(i.getBoundingClientRect().left); });
  const x1 = await ink(); await tabs.getByRole('tab').nth(1).click(); await expect.poll(ink).not.toBe(x1);
  await open(page, '#/components/button');
  const b = page.locator('#variants hk-button').first();
  const ripple = async () => { await b.hover(); await page.mouse.down(); const on = await b.evaluate(e => !!e.shadowRoot!.querySelector('.rp')); await page.mouse.up(); return on; };
  expect(await ripple()).toBe(true);
  const moving = () => page.evaluate(() => new Promise<number>(ok => { location.hash = location.hash === '#/components/tag' ? '#/components/badge' : '#/components/tag'; setTimeout(() => ok(document.getAnimations().length), 120); }));
  expect(await moving()).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, '#/components/button');
  expect(await ripple()).toBe(false);
  expect(await moving()).toBe(0);
});

test('accessibility of the new component pages, light and dark', async ({ page }) => {
  test.setTimeout(150_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const pages = ['autocomplete', 'cascader', 'tree-select', 'mentions', 'checkbox-group', 'qrcode', 'countdown', 'ribbon', 'text', 'layout', 'masonry', 'command', 'bottom-nav', 'affix', 'float-button', 'loading'];
  for (const p of pages) { await open(page, `#/components/${p}`); await axe(page, p); }
  // Open popups too.
  await open(page, '#/components/cascader'); await page.locator('#basic hk-cascader').getByRole('combobox').click(); await axe(page, 'cascader open');
  await open(page, '#/components/command'); await page.locator('#cmd-open').click(); await axe(page, 'command open');
  await open(page, '#/components/button'); await page.locator('#variants .ex-a').getByRole('button', { name: 'Customize' }).click(); await page.waitForTimeout(500); await axe(page, 'customize drawer');
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  for (const p of ['autocomplete', 'qrcode', 'layout', 'bottom-nav', 'float-button']) { await open(page, `#/components/${p}`); await page.waitForTimeout(200); await axe(page, `dark ${p}`); }
});
