// App layout presets, the layout builder, hk-navbar, hk-navrail and the full-height hk-nav, on the built docs site.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SITE = process.env.SITE ?? 'http://localhost:5194/';
const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => { const l: string[] = []; errors.set(page, l); page.on('pageerror', e => l.push(String(e))); page.on('console', m => { if (m.type() === 'error') l.push(m.text()); }); });
test.afterEach(async ({ page }) => { expect(errors.get(page)).toEqual([]); });
const open = async (page: Page, route: string) => { await page.goto(SITE + route); await page.locator('#site-main > *').first().waitFor(); await page.waitForTimeout(200); };
const axe = async (page: Page, what: string, include?: string) => {
  if (!(await page.evaluate(() => !!(window as any).axe))) await page.evaluate(readFileSync('node_modules/axe-core/axe.min.js', 'utf8'));
  const r = await page.evaluate(async inc => (await (window as any).axe.run(inc ? { include: [inc] } : document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v: any) => `${v.id}: ${v.nodes.slice(0, 3).map((n: any) => n.target.join(' ')).join(' | ')}`), include);
  expect(r, what).toEqual([]);
};
/** Boxes of the layout's regions, relative to the layout. */
const regions = (page: Page, sel: string) => page.locator(sel).evaluate(l => {
  const r = l.getBoundingClientRect(), s = l.shadowRoot!, box = (q: string) => { const e = s.querySelector(q) as HTMLElement; if (!e || e.hidden || getComputedStyle(e).display === 'none') return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.left - r.left), y: Math.round(b.top - r.top), w: Math.round(b.width), h: Math.round(b.height) }; };
  return { header: box('header'), rail: box('.r'), sider: box('aside'), main: box('main'), aside: box('.x'), footer: box('footer'), bottom: box('.bt'), width: Math.round(r.width) };
});

test('layout presets place the regions', async ({ page }) => {
  await open(page, '#/components/layouts');
  // sidebar: header over menu and content, footer under
  let r = await regions(page, '#sidebar hk-layout');
  expect(r.header!.w).toBe(r.width); expect(r.sider!.x).toBe(0); expect(r.main!.x).toBeGreaterThanOrEqual(r.sider!.w); expect(r.footer!.y).toBeGreaterThan(r.main!.y);
  // sidebar-right: menu at the end
  r = await regions(page, '#sidebar-on-the-right hk-layout'); expect(r.sider!.x).toBeGreaterThan(r.main!.x);
  // top: no side menu, a hk-navbar in the header
  r = await regions(page, '#top-bar-only hk-layout'); expect(r.sider).toBeNull(); expect(r.main!.x).toBe(0);
  await expect(page.locator('#top-bar-only hk-navbar')).toBeVisible();
  // rail-sidebar: rail down the whole left edge, header beside it
  r = await regions(page, '#rail-and-sidebar hk-layout'); expect(r.rail!.x).toBe(0); expect(r.rail!.y).toBe(0); expect(r.header!.x).toBe(r.rail!.w); expect(r.sider!.x).toBe(r.rail!.w);
  // holy grail: menu, content, second column side by side; header and footer full width
  r = await regions(page, '#holy-grail hk-layout'); expect(r.sider!.x).toBeLessThan(r.main!.x); expect(r.aside!.x).toBeGreaterThan(r.main!.x); expect(r.footer!.w).toBe(r.width);
  // dashboard: rail and a tinted content area
  r = await regions(page, '#dashboard hk-layout'); expect(r.rail!.h).toBeGreaterThan(r.main!.h - 1); expect(r.header!.x).toBe(r.rail!.w);
  const tint = await page.locator('#dashboard hk-layout').evaluate(l => getComputedStyle(l.shadowRoot!.querySelector('main')!).backgroundColor);
  expect(tint).not.toBe('rgba(0, 0, 0, 0)');
  // split: list 280 wide (set), no fold button on wide screens
  r = await regions(page, '#master-and-detail hk-layout'); expect(r.sider!.w).toBe(280);
  await expect(page.locator('#master-and-detail hk-layout').getByRole('button', { name: 'Toggle navigation' })).toBeHidden();
  // docs: table of contents on the right
  r = await regions(page, '#documentation hk-layout'); expect(r.aside!.x).toBeGreaterThan(r.main!.x);
  // boxed: at most max-width wide, centred
  r = await regions(page, '#centred-box hk-layout'); expect(r.header!.w).toBeLessThanOrEqual(641); expect(Math.abs(r.header!.x - (r.width - r.header!.x - r.header!.w))).toBeLessThan(3);
  // full: content only, no padding
  r = await regions(page, '#full-screen hk-layout'); expect(r.header).toBeNull(); expect(r.footer).toBeNull(); expect(r.main!.w).toBe(r.width);
  // mobile: top bar, bottom bar, side menu slides in
  r = await regions(page, '#phone hk-layout'); expect(r.bottom!.y).toBeGreaterThan(r.main!.y); await expect(page.locator('#phone hk-layout')).toHaveAttribute('narrow', '');
  // gap: regions become cards
  const card = await page.locator('#cards-gap-and-density hk-layout').evaluate(l => getComputedStyle(l.shadowRoot!.querySelector('main')!).borderTopLeftRadius);
  expect(parseFloat(card)).toBeGreaterThan(0);
  await axe(page, 'layouts page', '#site-main');
});

test('layout builder: options change the preview and the code', async ({ page }) => {
  await open(page, '#/components/layouts');
  const b = page.locator('#layout-builder'), html = () => b.locator('#lb-html').evaluate((c: any) => c.code as string), lay = b.locator('#lb-frame hk-layout');
  await expect(lay).toBeVisible(); expect(await html()).toContain('<hk-layout');
  const set = (id: string, v: any) => page.evaluate(([id, v]) => { const e = document.querySelector(id) as any; e.value = v; e.dispatchEvent(new CustomEvent('change', { detail: v, bubbles: true })); }, [id, v]);
  await set('#lb-preset', 'holy-grail');
  await expect(lay).toHaveAttribute('preset', 'holy-grail'); expect(await html()).toContain('preset="holy-grail"'); expect(await html()).toContain('slot="aside"');
  await expect(lay.locator('hk-navbar')).toBeVisible();
  // a switch
  await b.locator('#lb-footer').getByRole('switch').click(); await expect.poll(html).not.toContain('slot="footer"');
  // a slider
  await page.evaluate(() => { const s = document.querySelector('#lb-gap') as any; s.value = 12; s.dispatchEvent(new CustomEvent('input', { detail: 12, bubbles: true })); });
  await expect.poll(html).toContain('gap="12"'); await expect(lay).toHaveAttribute('gap', '12');
  // React code follows
  const react = await b.locator('#lb-react').evaluate((c: any) => c.code as string);
  expect(react).toContain("from 'harborkit/react'"); expect(react).toContain('<Layout preset="holy-grail"'); expect(react).toContain('gap={12}');
  // phone preview folds the layout
  await set('#lb-preset', 'dashboard'); await expect(lay.locator('hk-navrail')).toBeVisible();
  await set('#lb-device', 'phone'); await expect(page.locator('#lb-frame hk-layout')).toHaveAttribute('narrow', '');
  await set('#lb-preset', 'boxed'); await expect(b.locator('#lb-max')).not.toHaveAttribute('disabled', '');
});

test('navbar: arrows move, Enter/Space/Down open, Escape closes, change fires', async ({ page }) => {
  await open(page, '#/components/navbar');
  const bar = page.locator('#basic hk-navbar'), pop = () => bar.evaluate(b => b.shadowRoot!.querySelector('.pop')!.matches(':popover-open'));
  const focused = () => bar.evaluate(b => (b.shadowRoot!.activeElement as HTMLElement | null)?.textContent?.trim());
  await bar.getByRole('button', { name: 'Home' }).focus();
  await page.keyboard.press('ArrowRight'); expect(await focused()).toBe('Coffee');
  await page.keyboard.press('Enter'); expect(await pop()).toBe(true); expect(await focused()).toBe('Single origin');
  await page.keyboard.press('ArrowDown'); expect(await focused()).toBe('Blends');
  await page.keyboard.press('Escape'); expect(await pop()).toBe(false); expect(await focused()).toBe('Coffee');
  await page.keyboard.press('ArrowDown'); expect(await pop()).toBe(true); await page.keyboard.press('Escape');
  await page.keyboard.press(' '); expect(await pop()).toBe(true); await page.keyboard.press('Escape');
  await expect(bar.getByRole('button', { name: 'Coffee' })).toHaveAttribute('aria-expanded', 'false');
  await page.evaluate(() => { (window as any).__got = []; document.querySelector('#basic hk-navbar')!.addEventListener('change', e => (window as any).__got.push((e as CustomEvent).detail)); });
  await bar.getByRole('button', { name: 'Learn' }).click(); await bar.getByRole('button', { name: 'Roasting' }).click();
  expect(await page.evaluate(() => (window as any).__got)).toEqual(['roasting']);
  await expect(bar.getByRole('button', { name: 'Learn' })).toHaveClass(/on/);
  // More menu when the links do not fit
  const more = page.locator('#more-menu hk-navbar');
  await expect(more.getByRole('button', { name: 'More' })).toBeVisible();
  await more.getByRole('button', { name: 'More' }).click();
  await expect(more.locator('.pop .mi').first()).toBeVisible();
  await page.keyboard.press('Escape');
  // phone: menu button opens the side panel with the same items
  const phone = page.locator('#on-a-phone hk-navbar');
  await expect(phone).toHaveAttribute('narrow', '');
  await phone.getByRole('button', { name: 'Open menu' }).click();
  const dlg = phone.locator('dialog'); await expect(dlg).toBeVisible();
  await dlg.locator('hk-nav').getByRole('button', { name: 'About' }).click();
  await expect(dlg).toBeHidden(); expect(await phone.evaluate((b: any) => b.value)).toBe('about');
  await axe(page, 'navbar page', '#site-main');
});

test('navrail: pill marks the page, badges, fly-out by keyboard, bottom items', async ({ page }) => {
  await open(page, '#/components/navrail');
  const rail = page.locator('#basic hk-navrail');
  await expect(rail.locator('[aria-current=page]')).toContainText('Orders');
  await expect(rail.getByRole('button', { name: 'Orders (4)' })).toBeVisible();
  await expect(rail.getByRole('button', { name: 'Settings' })).toBeVisible();
  const y = await rail.evaluate(r => { const b = r.shadowRoot!.querySelector('.bot')!.getBoundingClientRect(), t = r.shadowRoot!.querySelector('.top')!.getBoundingClientRect(); return b.top - t.bottom; });
  expect(y).toBeGreaterThan(20); // pinned to the bottom
  await rail.getByRole('button', { name: 'Home' }).focus();
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  const pop = rail.locator('.pop'); await expect(pop).toBeVisible(); await expect(pop.locator('.mi').first()).toBeFocused();
  await page.keyboard.press('Enter'); await expect(pop).toBeHidden();
  expect(await rail.evaluate((r: any) => r.value)).toBe('sales');
  await expect(rail.getByRole('button', { name: 'Reports' })).toHaveClass(/on/);
  await axe(page, 'navrail page', '#site-main');
});

test('nav: header and footer slots make a full-height bar', async ({ page }) => {
  await open(page, '#/components/nav');
  const nav = page.locator('#full-height-bar hk-nav');
  await expect(nav).toHaveAttribute('framed', '');
  const r = await nav.evaluate(n => { const s = n.shadowRoot!, host = n.getBoundingClientRect(), ft = s.querySelector('.ft')!.getBoundingClientRect(), menu = s.querySelector('nav')!; return { gap: host.bottom - ft.bottom, scrolls: menu.scrollHeight > menu.clientHeight, over: getComputedStyle(menu).overflowY }; });
  expect(r.gap).toBeLessThan(4); expect(r.over).toBe('auto');
});

test('app layout page: presets, rail swaps for the bottom bar when narrow', async ({ page }) => {
  await open(page, '#/components/layout');
  const l = page.locator('#rail-and-bottom-bar hk-layout');
  await expect(l.locator('hk-navrail')).toBeVisible(); await expect(l.locator('hk-bottom-nav')).toBeHidden();
  await expect(l.locator('[slot=footer]')).toBeHidden();
  await l.evaluate((e: any) => { e.breakpoint = 5000; });
  await expect(l.locator('hk-bottom-nav')).toBeVisible(); await expect(l.locator('hk-navrail')).toBeHidden();
  const p = page.locator('#presets-and-options hk-layout'); const r = await regions(page, '#presets-and-options hk-layout');
  expect(r.sider!.x).toBeGreaterThan(r.aside!.x); await expect(p).toHaveAttribute('gapped', '');
});
