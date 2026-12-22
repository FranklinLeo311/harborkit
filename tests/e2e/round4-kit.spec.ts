// Notification centre, session timeout, user menu and key tips, on the built docs site, in every browser.
import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';

const SITE = process.env.SITE ?? 'http://localhost:5194/';
const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => { const l: string[] = []; errors.set(page, l); page.on('pageerror', e => l.push(String(e))); page.on('console', m => { if (m.type() === 'error') l.push(m.text()); }); });
test.afterEach(async ({ page }) => { expect(errors.get(page)).toEqual([]); });
const open = async (page: Page, route: string) => { await page.goto(SITE + route); await page.locator('#site-main > *').first().waitFor(); await page.waitForTimeout(250); };
const settle = async (page: Page) => { await page.waitForTimeout(150); await page.evaluate(() => Promise.all((document as any).getAnimations({ subtree: true }).filter((a: Animation) => a.effect?.getTiming().iterations !== Infinity).map((a: Animation) => a.finished.catch(() => {})))); };
const axe = async (page: Page, what: string, include: string) => {
  await settle(page);
  if (!(await page.evaluate(() => !!(window as any).axe))) await page.evaluate(readFileSync('node_modules/axe-core/axe.min.js', 'utf8'));
  const r = await page.evaluate(async inc => (await (window as any).axe.run({ include: [inc] }, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v: any) => `${v.id}: ${v.nodes.slice(0, 3).map((n: any) => n.target.join(' ') + ' ' + n.html.slice(0, 90)).join(' | ')}`), include);
  expect(r, what).toEqual([]);
};
/** Records events of the element at `sel` in window.__ev. */
const record = (page: Page, sel: string, types: string[]) => page.evaluate(([s, t]) => { const w = window as any; w.__ev = []; const el = document.querySelector(s as string)!; for (const k of t as string[]) el.addEventListener(k, (e: Event) => w.__ev.push([k, JSON.parse(JSON.stringify((e as CustomEvent).detail ?? null))])); }, [sel, types] as const);
const events = (page: Page) => page.evaluate(() => (window as any).__ev as [string, any][]);
const shadowText = (l: Locator, q: string) => l.evaluate((e, s) => e.shadowRoot!.querySelector(s)?.textContent ?? null, q);
const badge = (l: Locator) => l.evaluate(e => { const c = e.shadowRoot!.querySelector<HTMLElement>('.count')!; return c.hidden ? '' : c.textContent; });
const rows = (l: Locator) => l.locator('li.row');

test('notifications: badge, tabs, type filter, expand, row actions, bulk actions, keyboard and events', async ({ page }) => {
  await open(page, '#/components/notifications');
  const nc = page.locator('#basic hk-notifications'), bell = nc.locator('button.bell');
  await nc.evaluate(e => e.scrollIntoView({ block: 'start' }));
  expect(await badge(nc)).toBe('3');
  await expect(bell).toHaveAttribute('aria-label', 'Notifications, 3 unread');
  await record(page, '#basic hk-notifications', ['open', 'close', 'change', 'itemclick']);
  await bell.click();
  const panel = nc.getByRole('dialog', { name: 'Notifications' });
  await expect(panel).toBeVisible();
  await expect(bell).toHaveAttribute('aria-expanded', 'true');
  await expect(nc.getByRole('tab', { name: /All/ })).toBeFocused();
  await expect(rows(nc)).toHaveCount(5);
  // Pinned first, then newest first.
  await expect(rows(nc).first()).toContainText('Storage almost full');
  // Tabs with the keyboard.
  await page.keyboard.press('ArrowLeft');
  await expect(nc.getByRole('tab', { name: /Unread/ })).toHaveAttribute('aria-selected', 'true');
  await expect(nc.getByRole('tab', { name: /Unread/ })).toBeFocused();
  await expect(rows(nc)).toHaveCount(3);
  await page.keyboard.press('End');
  await expect(nc.getByRole('tab', { name: /Pinned/ })).toHaveAttribute('aria-selected', 'true');
  await expect(rows(nc)).toHaveCount(1);
  await page.keyboard.press('Home'); await page.keyboard.press('ArrowRight');
  await expect(nc.getByRole('tab', { name: /^All/ })).toHaveAttribute('aria-selected', 'true');
  // Type filter.
  await nc.getByRole('button', { name: 'Billing', exact: true }).click();
  await expect(rows(nc)).toHaveCount(2);
  await expect(nc.getByRole('button', { name: 'Billing', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await nc.getByRole('button', { name: 'All types' }).click();
  await expect(rows(nc)).toHaveCount(5);
  // Long text folds and opens.
  const long = rows(nc).filter({ hasText: 'Maya Chen' });
  const clamped = () => long.locator('p.tx').evaluate(p => p.classList.contains('cl'));
  expect(await clamped()).toBe(true);
  await long.getByRole('button', { name: 'Show more' }).click();
  expect(await clamped()).toBe(false);
  await expect(long.getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true');
  // Arrow keys move between titles.
  await rows(nc).first().locator('.ti').focus();
  await page.keyboard.press('ArrowDown');
  await expect(rows(nc).nth(1).locator('.ti')).toBeFocused();
  // Row actions: read, pin, remove.
  const exp = rows(nc).filter({ hasText: 'Your export is ready' });
  await exp.hover(); await exp.getByRole('button', { name: 'Mark as read' }).click();
  expect(await badge(nc)).toBe('2');
  await expect(exp.getByRole('button', { name: 'Mark as unread' })).toBeVisible();
  await exp.hover(); await exp.getByRole('button', { name: 'Pin' }).click();
  await expect(exp.getByRole('button', { name: 'Pin' })).toHaveAttribute('aria-pressed', 'true');
  await expect(nc.getByRole('tab', { name: /Pinned/ }).locator('.tn')).toHaveText('2');
  const sam = rows(nc).filter({ hasText: 'Sam Okafor' });
  await sam.hover(); await sam.getByRole('button', { name: 'Remove' }).click();
  await expect(rows(nc)).toHaveCount(4);
  // A title that is a button: itemclick, and it becomes read.
  await rows(nc).filter({ hasText: 'Maya Chen' }).locator('button.ti').click();
  expect(await badge(nc)).toBe('1');
  let ev = await events(page);
  expect(ev.map(e => e[0])).toEqual(['open', 'change', 'change', 'change', 'itemclick', 'change']);
  expect(ev.find(e => e[0] === 'itemclick')![1].title).toBe('Maya Chen commented on "Spring launch plan"');
  const last = ev.at(-1)![1] as any[];
  expect(last).toHaveLength(4);
  expect(last.find(i => i.id === 1)).toMatchObject({ read: true, pinned: true });
  // Mark all read, then the Unread tab is empty.
  await nc.getByRole('button', { name: 'Mark all read' }).click();
  expect(await badge(nc)).toBe('');
  await expect(bell).toHaveAttribute('aria-label', 'Notifications');
  await nc.getByRole('tab', { name: /Unread/ }).click();
  await expect(nc.getByText('You are all caught up')).toBeVisible();
  await expect(nc.getByRole('button', { name: 'Mark all read' })).toBeDisabled();
  // Clear all keeps pinned ones on the All tab.
  await nc.getByRole('tab', { name: /^All/ }).click();
  await nc.getByRole('button', { name: 'Clear all' }).click();
  await expect(rows(nc)).toHaveCount(2);
  await nc.getByRole('tab', { name: /Pinned/ }).click();
  await nc.getByRole('button', { name: 'Clear all' }).click();
  await expect(nc.getByText('Nothing pinned')).toBeVisible();
  // Escape closes and focus goes back to the bell.
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(bell).toBeFocused();
  ev = await events(page);
  expect(ev.at(-1)![0]).toBe('close');
  expect(await nc.evaluate((e: any) => e.items.length)).toBe(0);
  // Click outside closes too.
  await bell.click(); await expect(panel).toBeVisible();
  await page.mouse.click(5, 300); await expect(panel).toBeHidden();
});

test('notifications: drawer mode, live add() with pulse and announcement, 99+ and empty states', async ({ page }) => {
  await open(page, '#/components/notifications');
  const dr = page.locator('#in-a-side-drawer hk-notifications');
  await dr.locator('button.bell').click();
  const dlg = dr.locator('dialog');
  await expect(dlg).toBeVisible();
  expect(await dlg.evaluate(d => d.matches(':modal'))).toBe(true);
  await expect(dr.getByRole('tab', { name: /Unread/ })).toHaveAttribute('aria-selected', 'true');
  const box = await dlg.boundingBox(), vw = page.viewportSize()!.width;
  expect(Math.round(box!.x + box!.width)).toBeGreaterThanOrEqual(vw - 1);
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  expect(await dr.evaluate((e: any) => e.open)).toBe(false);
  await dr.locator('button.bell').click(); await expect(dlg).toBeVisible();
  await dr.getByRole('button', { name: 'Close' }).click(); await expect(dlg).toBeHidden();

  const live = page.locator('#nt-live');
  expect(await badge(live)).toBe('2');
  await page.locator('#nt-add').click();
  expect(await badge(live)).toBe('3');
  await expect(live.locator('[role=status]')).toHaveText('New notification: Invoice 1043 was paid');
  await page.locator('#nt-add').click();
  await expect(live.locator('[role=status]')).toHaveText('New notification: Priya shared "Q3 budget" with you');
  await page.locator('#nt-read').click();
  expect(await badge(live)).toBe('');
  await live.locator('button.bell').click();
  await expect(rows(live).first()).toContainText('Priya shared');
  await expect(rows(live).first().locator('time')).toHaveText('Just now');
  await rows(live).first().locator('.ti').click();
  await expect(page.locator('#nt-log')).toHaveText('Opened: Priya shared "Q3 budget" with you');
  await page.keyboard.press('Escape');

  const many = page.locator('#nt-many');
  expect(await badge(many)).toBe('99+');
  await expect(many.locator('button.bell')).toHaveAttribute('aria-label', 'Inbox, 140 unread');
  const empty = page.locator('#empty-and-large-counts hk-notifications').first();
  await empty.locator('button.bell').click();
  await expect(empty.getByText('No notifications yet')).toBeVisible();
  await empty.getByRole('tab', { name: /Unread/ }).click();
  await expect(empty.getByText('You are all caught up')).toBeVisible();
  await page.keyboard.press('Escape');
});

test('session timeout: idle timer, ring countdown, focus trap, Escape stays, activity resets, expire', async ({ page }) => {
  await page.clock.install();
  await open(page, '#/components/session-timeout');
  await record(page, '#st-short', ['warn', 'stay', 'logout', 'expire']);
  const st = page.locator('#st-short'), dlg = st.getByRole('alertdialog');
  await st.evaluate((e: any) => { e.disabled = false; e.reset(); });
  await page.clock.runFor(8_000);
  await expect(dlg).toBeHidden();
  await page.clock.runFor(3_000);
  await expect(dlg).toBeVisible();
  await expect(dlg.getByRole('heading', { name: 'Still with us?' })).toBeVisible();
  await expect(dlg).toContainText(/Logging you out in 1[45] seconds/);
  await expect(st.locator('hk-button.stay')).toBeFocused();
  await page.clock.runFor(5_000);
  await expect(dlg).toContainText(/Logging you out in (9|10) seconds/);
  const n = Number((await shadowText(st, '.n'))!.match(/\d+/)![0]); expect(n).toBeGreaterThanOrEqual(9); expect(n).toBeLessThanOrEqual(10);
  const off = await st.evaluate(e => parseFloat((e.shadowRoot!.querySelector('.pr') as SVGElement).style.strokeDashoffset));
  expect(off).toBeGreaterThan(80); // about a third of the ring has run out
  // Focus stays inside: Tab and Shift+Tab move between the two buttons only.
  await page.keyboard.press('Tab'); await expect(st.locator('hk-button.out')).toBeFocused();
  await page.keyboard.press('Tab'); await expect(st.locator('hk-button.stay')).toBeFocused();
  await page.keyboard.press('Shift+Tab'); await expect(st.locator('hk-button.out')).toBeFocused();
  // Activity while the warning shows does not close it.
  await page.mouse.move(300, 300); await page.mouse.move(320, 320);
  await expect(dlg).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  expect((await events(page)).map(e => e[0])).toEqual(['warn', 'stay']);
  expect((await events(page))[1][1]).toEqual({ source: 'user' });
  // Activity starts the idle time again.
  await page.clock.runFor(7_000);
  await page.locator('#st-state').hover(); await page.mouse.move(10, 400);
  await page.clock.runFor(7_000);
  await expect(dlg).toBeHidden();
  await page.clock.runFor(4_000);
  await expect(dlg).toBeVisible();
  // Running out: expire, and the page reacts.
  await page.clock.runFor(16_000);
  await expect(dlg).toBeHidden();
  expect((await events(page)).map(e => e[0])).toEqual(['warn', 'stay', 'warn', 'expire']);
  await expect(page.locator('#st-state')).toContainText('Signed out');
  // After expiring nothing more happens until reset().
  await page.clock.runFor(60_000);
  await expect(dlg).toBeHidden();
});

test('session timeout: warn() for demos, Stay signed in and Log out buttons, disabled stops the timer', async ({ page }) => {
  await page.clock.install();
  await open(page, '#/components/session-timeout');
  const st = page.locator('#st-demo'), dlg = st.getByRole('alertdialog');
  await page.clock.fastForward(1_000_000);
  await expect(dlg).toBeHidden(); // disabled
  await page.locator('#st-show').click();
  await expect(dlg).toBeVisible();
  await expect(dlg).toContainText('Logging you out in 45 seconds');
  expect(await st.evaluate((e: any) => [e.warning, e.remaining])).toEqual([true, 45]);
  await dlg.getByRole('button', { name: 'Stay signed in' }).click();
  await expect(dlg).toBeHidden(); await expect(page.locator('#st-log')).toHaveText('Stayed signed in');
  await expect(page.locator('#st-show')).toBeFocused();
  await page.locator('#st-show').click();
  await dlg.getByRole('button', { name: 'Log out' }).click();
  await expect(dlg).toBeHidden(); await expect(page.locator('#st-log')).toHaveText('Logged out');
});

test('session timeout: tabs with the same channel share activity, Stay signed in and Log out', async ({ context }) => {
  const a = await context.newPage(), b = await context.newPage();
  for (const p of [a, b]) { errors.set(p, []); p.on('pageerror', e => errors.get(p)!.push(String(e))); await open(p, '#/components/session-timeout'); }
  const sel = '#every-tab-at-once hk-session-timeout';
  const on = (p: Page) => p.locator(sel).evaluate((e: any) => { e.disabled = false; e.reset(); const w = window as any; w.__ev = []; for (const k of ['stay', 'logout', 'warn']) e.addEventListener(k, (ev: CustomEvent) => w.__ev.push([k, ev.detail])); });
  await on(a); await on(b);
  const dlgB = b.locator(sel).getByRole('alertdialog'), dlgA = a.locator(sel).getByRole('alertdialog');
  // Activity in A closes the warning in B.
  await b.locator(sel).evaluate((e: any) => e.warn());
  await expect(dlgB).toBeVisible();
  await a.bringToFront(); await a.keyboard.press('Shift');
  await expect(dlgB).toBeHidden();
  expect(await b.locator(sel).evaluate((e: any) => e.warning)).toBe(false);
  // Stay signed in in A closes B's warning and B hears it came from another tab.
  await a.waitForTimeout(1100);
  for (const p of [a, b]) await p.locator(sel).evaluate((e: any) => e.warn());
  await expect(dlgA).toBeVisible(); await expect(dlgB).toBeVisible();
  await dlgA.getByRole('button', { name: 'Stay signed in' }).click();
  await expect(dlgB).toBeHidden();
  expect(await events(b)).toContainEqual(['stay', { source: 'tab' }]);
  // Log out in A logs B out too.
  for (const p of [a, b]) await p.locator(sel).evaluate((e: any) => e.warn());
  await dlgA.getByRole('button', { name: 'Log out' }).click();
  await expect(dlgB).toBeHidden();
  await expect.poll(() => events(b)).toContainEqual(['logout', { source: 'tab' }]);
  expect(await events(a)).toContainEqual(['logout', { source: 'user' }]);
  for (const p of [a, b]) expect(errors.get(p)).toEqual([]);
  await a.close(); await b.close();
});

test('user menu: avatar trigger, panel details, keyboard, select event, focus back, navbar slot', async ({ page }) => {
  await open(page, '#/components/user-menu');
  const um = page.locator('#basic hk-user-menu'), tr = um.getByRole('button', { name: 'Account: Alex Morgan, Online' });
  await um.evaluate(e => e.scrollIntoView({ block: 'start' }));
  await expect(tr).toHaveAttribute('aria-haspopup', 'menu');
  expect(await shadowText(um, '#a1')).toBe('AM');
  expect(await um.evaluate(e => (e.shadowRoot!.querySelector('#a1') as HTMLElement).style.getPropertyValue('--c'))).toMatch(/^var\(--hk-(accent|info|good|warn)\)$/);
  await record(page, '#basic hk-user-menu', ['open', 'close', 'select']);
  await tr.click();
  const menu = um.getByRole('menu', { name: 'Account' });
  await expect(menu).toBeVisible();
  await expect(um.locator('.co')).toHaveText('Northwind Studio');
  await expect(um.locator('.n2')).toHaveText('Alex Morgan');
  await expect(um.locator('.em')).toHaveText('alex.morgan@example.com');
  await expect(um.locator('.rl')).toHaveText('Admin');
  await expect(menu.getByRole('menuitem')).toHaveText(['Your profile', 'Settings', 'Billing', 'Help and support', 'Sign out']);
  await expect(menu.getByRole('separator')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden(); await expect(tr).toBeFocused();
  // Keyboard opening puts focus on the first or last item.
  await page.keyboard.press('Enter');
  await expect(menu.getByRole('menuitem', { name: 'Your profile' })).toBeFocused();
  await page.keyboard.press('ArrowDown'); await expect(menu.getByRole('menuitem', { name: 'Settings' })).toBeFocused();
  await page.keyboard.press('End'); await expect(menu.getByRole('menuitem', { name: 'Sign out' })).toBeFocused();
  await page.keyboard.press('ArrowDown'); await expect(menu.getByRole('menuitem', { name: 'Your profile' })).toBeFocused();
  await page.keyboard.press('ArrowUp'); await expect(menu.getByRole('menuitem', { name: 'Sign out' })).toBeFocused();
  await page.keyboard.press('Home'); await expect(menu.getByRole('menuitem', { name: 'Your profile' })).toBeFocused();
  await page.keyboard.press('h'); await expect(menu.getByRole('menuitem', { name: 'Help and support' })).toBeFocused();
  await page.keyboard.press('Escape'); await expect(tr).toBeFocused();
  await page.keyboard.press('ArrowUp'); await expect(menu.getByRole('menuitem', { name: 'Sign out' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(menu).toBeHidden(); await expect(tr).toBeFocused();
  const ev = await events(page);
  expect(ev.map(e => e[0])).toEqual(['open', 'close', 'open', 'close', 'open', 'select', 'close']);
  expect(ev[5][1]).toMatchObject({ value: 'signout', danger: true });
  // Tab leaves and closes.
  await page.keyboard.press('Enter'); await page.keyboard.press('Tab'); await expect(menu).toBeHidden();
  // Mouse: choose an item, the page hears it.
  const f = page.locator('#um-demo');
  await f.locator('button.tr').click();
  await f.getByRole('menuitem', { name: 'Billing' }).click();
  await expect(page.locator('#um-log')).toHaveText('You chose Billing');
  await expect(f.locator('button.tr')).toBeFocused();
  // Clicking outside closes.
  await f.locator('button.tr').click(); await expect(f.getByRole('menu')).toBeVisible();
  await page.mouse.click(5, 400); await expect(f.getByRole('menu')).toBeHidden();
  // In the navbar's actions slot: on the bar, beside the bell.
  const bar = page.locator('#in-a-navigation-bar hk-navbar'), inBar = bar.locator('hk-user-menu');
  await expect(inBar).toHaveAttribute('slot', 'actions');
  const [bb, ub, nb] = await Promise.all([bar.boundingBox(), inBar.boundingBox(), bar.locator('hk-notifications').boundingBox()]);
  expect(ub!.y).toBeGreaterThanOrEqual(bb!.y); expect(ub!.y + ub!.height).toBeLessThanOrEqual(bb!.y + bb!.height);
  expect(ub!.x).toBeGreaterThan(nb!.x);
  expect(Math.abs((ub!.y + ub!.height / 2) - (nb!.y + nb!.height / 2))).toBeLessThan(3);
  await inBar.locator('button.tr').click();
  await expect(inBar.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  // Picture and name, with extra content.
  const pic = page.locator('#picture-name-and-extra-content hk-user-menu');
  await expect(pic.locator('.nm')).toBeVisible();
  expect(await pic.evaluate(e => !!e.shadowRoot!.querySelector('#a1 img'))).toBe(true);
  await pic.locator('button.tr').click();
  await expect(pic.getByRole('switch', { name: 'Dark mode' })).toBeVisible();
  await page.keyboard.press('Escape');
});

test('user menu: select event carries the item', async ({ page }) => {
  await open(page, '#/components/user-menu');
  await record(page, '#basic hk-user-menu', ['select']);
  const um = page.locator('#basic hk-user-menu');
  await um.locator('button.tr').click();
  await um.getByRole('menuitem', { name: 'Sign out' }).click();
  expect(await events(page)).toEqual([['select', { label: 'Sign out', icon: 'external', value: 'signout', danger: true }]]);
});

test('key tips: badges while Alt is held, Alt+key clicks or focuses, conflicts, hidden targets, list and help', async ({ page }) => {
  const warns: string[] = []; page.on('console', m => { if (m.type() === 'warning') warns.push(m.text()); });
  await open(page, '#/components/keytips');
  await page.locator('#toolbar-and-fields').evaluate(e => e.scrollIntoView({ block: 'start' }));
  await page.locator('#kt-log').click();
  const tipKeys = () => page.evaluate(() => [...document.querySelectorAll('hk-keytips')].flatMap(k => [...k.shadowRoot!.querySelectorAll('.tip')].map(t => t.textContent)));
  await page.keyboard.down('Alt');
  await expect.poll(tipKeys).toEqual(['S', 'P', 'U', 'N', 'E', 'R']); // Delete is disabled, Ctrl+Shift tips stay hidden
  const save = page.locator('#kt-save');
  const tipBox = async () => page.evaluate(() => document.querySelector('hk-keytips')!.shadowRoot!.querySelector<HTMLElement>('.tip')!.getBoundingClientRect().toJSON());
  const sb = (await save.boundingBox())!, t1 = await tipBox();
  expect(Math.abs(t1.left - sb.x)).toBeLessThan(16); expect(Math.abs(t1.top - sb.y)).toBeLessThan(14);
  // Follows scrolling.
  await page.evaluate(() => scrollBy(0, 60)); await page.waitForTimeout(120);
  const t2 = await tipBox(); expect(Math.round(t1.top - t2.top)).toBeGreaterThan(50);
  await page.keyboard.up('Alt');
  await expect.poll(tipKeys).toEqual([]);
  await expect(save).toHaveAttribute('aria-keyshortcuts', 'Alt+S');
  // Alt+S clicks Save.
  await page.keyboard.press('Alt+s');
  await expect(page.locator('#kt-log')).toContainText('Saved at');
  // Alt+N focuses the field; while typing, a registered key still works and others are left alone.
  await page.keyboard.press('Alt+n');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('data-keytip'))).toBe('N');
  await page.keyboard.type('Ana');
  await page.keyboard.press('Alt+q');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('data-keytip'))).toBe('N');
  await page.keyboard.press('Alt+e');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('data-keytip'))).toBe('E');
  expect(await page.locator('[data-keytip=N]').evaluate((e: any) => e.value)).toBe('Ana');
  // Disabled targets never run.
  await page.keyboard.press('Alt+x');
  // Hidden targets are skipped.
  await page.locator('[data-keytip=U]').evaluate(e => { (e as HTMLElement).hidden = true; });
  let list = await page.evaluate(() => (customElements.get('hk-keytips') as any).list().map((t: any) => t.modifier + '+' + t.key + ' ' + t.label));
  // Page order; the docs put examples in two columns, so the third region may come before the second.
  expect(list.slice(0, 4)).toEqual(['alt+S Save', 'alt+P Preview', 'alt+N Name', 'alt+E Email']);
  expect([...list].sort()).toEqual(['alt+R Refresh the list', 'ctrl-shift+B Bold', 'ctrl-shift+I Italic', 'ctrl-shift+L Add a link', 'alt+S Save', 'alt+P Preview', 'alt+N Name', 'alt+E Email'].sort());
  await page.locator('[data-keytip=U]').evaluate(e => { (e as HTMLElement).hidden = false; });
  // Two elements with one key: the first visible wins and the console says so once.
  await page.evaluate(() => { const b = document.createElement('button'); b.textContent = 'Second save'; b.dataset.keytip = 's'; b.id = 'kt-dup'; b.onclick = () => { (window as any).__dup = true; }; document.querySelector('#toolbar-and-fields hk-keytips hk-stack')!.append(b); });
  await page.locator('#kt-log').evaluate(e => { e.textContent = ''; });
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Alt+s'); await page.keyboard.press('Alt+s');
  await expect(page.locator('#kt-log')).toContainText('Saved at');
  expect(await page.evaluate(() => (window as any).__dup ?? false)).toBe(false);
  expect(warns.filter(w => w.includes('"S"'))).toHaveLength(1);
  // Alt+/ shows the list; Escape closes it.
  await page.keyboard.press('Alt+Slash');
  const help = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await expect(help).toBeVisible();
  await expect(help.getByRole('row')).toHaveCount(1 + 9 + 1);
  await expect(help).toContainText('Refresh the list');
  await page.keyboard.press('Escape'); await expect(help).toBeHidden();
  // The help() method and a list of your own.
  await page.locator('#kt-open').click(); await expect(help).toBeVisible(); await page.keyboard.press('Escape');
  await page.locator('#kt-read').click();
  await expect(page.locator('#kt-out')).toContainText('alt+R  Refresh the list');
  // Ctrl+Shift region: its letters show only with Ctrl+Shift, and the key clicks.
  await page.evaluate(() => { for (const b of document.querySelectorAll('#ctrl-and-shift hk-button')) b.addEventListener('click', () => { (window as any).__ctrl = b.textContent; }); });
  await page.keyboard.down('Control'); await page.keyboard.down('Shift');
  await expect.poll(tipKeys).toEqual(['B', 'I', 'L']);
  await page.keyboard.press('KeyI');
  await page.keyboard.up('Shift'); await page.keyboard.up('Control');
  expect(await page.evaluate(() => (window as any).__ctrl)).toBe('Italic');
  await expect.poll(tipKeys).toEqual([]);
  // disabled turns it off.
  await page.locator('#toolbar-and-fields hk-keytips').evaluate((e: any) => { e.disabled = true; });
  await page.locator('#kt-log').evaluate(e => { e.textContent = ''; });
  await page.keyboard.press('Alt+s');
  await expect(page.locator('#kt-log')).toHaveText('');
});

test('round 4 pages pass the accessibility checks in light and dark, with panels open', async ({ page }) => {
  test.setTimeout(120_000);
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    for (const r of ['notifications', 'session-timeout', 'user-menu', 'keytips']) { await open(page, `#/components/${r}`); await axe(page, `${scheme} ${r}`, '.exs'); }
    await open(page, '#/components/notifications');
    await page.locator('#basic hk-notifications button.bell').click();
    await page.locator('#basic hk-notifications').getByRole('button', { name: 'Show more' }).click();
    await axe(page, `${scheme} notifications panel`, '#basic hk-notifications');
    await page.keyboard.press('Escape');
    await page.locator('#in-a-side-drawer hk-notifications button.bell').click();
    await axe(page, `${scheme} notifications drawer`, '#in-a-side-drawer hk-notifications');
    await page.keyboard.press('Escape');
    await open(page, '#/components/session-timeout');
    await page.locator('#st-show').click();
    await axe(page, `${scheme} session warning`, '#st-demo');
    await page.keyboard.press('Escape');
    await open(page, '#/components/user-menu');
    await page.locator('#basic hk-user-menu button.tr').click();
    await axe(page, `${scheme} user menu`, '#basic hk-user-menu');
    await page.keyboard.press('Escape');
    await open(page, '#/components/keytips');
    await page.locator('#kt-open').click();
    await axe(page, `${scheme} shortcut list`, '#kt-help');
    await page.keyboard.press('Escape');
  }
});

test('reduced motion: panels, warning and tips still show fully', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '#/components/notifications');
  await page.locator('#nt-add').click();
  await page.locator('#nt-live button.bell').click();
  const op = (l: Locator, q: string) => l.evaluate((e, s) => getComputedStyle(e.shadowRoot!.querySelector(s)!).opacity, q);
  await settle(page);
  expect(await op(page.locator('#nt-live'), '.pop')).toBe('1');
  expect(await op(page.locator('#nt-live'), '.count')).toBe('1');
  await open(page, '#/components/session-timeout');
  await page.locator('#st-show').click(); await settle(page);
  expect(await op(page.locator('#st-demo'), 'dialog')).toBe('1');
  await page.keyboard.press('Escape');
  await open(page, '#/components/keytips');
  await page.locator('#kt-log').click(); await page.keyboard.down('Alt'); await settle(page);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('hk-keytips')!.shadowRoot!.querySelector('.tip')!).opacity)).toBe('1');
  await page.keyboard.up('Alt');
});
