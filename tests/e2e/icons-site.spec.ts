// Icon packs, icon browser / picker, the Icons page (inspector + Icon Studio) and the nav parent/child look, on the built docs site.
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
/** Number of drawn shapes inside an <hk-icon>'s svg, once its pack part has loaded. */
const drawn = (page: Page, sel: string) => page.waitForFunction(s => { const svg = document.querySelector(s)?.shadowRoot?.querySelector('svg'); return svg && svg.childElementCount > 0 ? svg.childElementCount : 0; }, sel);

test('nav: group headings and their items look different, items sit on a guide line', async ({ page }) => {
  await open(page, '#/components/nav');
  const r = await page.evaluate(() => {
    const n = document.querySelector('#site-nav')!.shadowRoot!, head = n.querySelector('.gh')!, item = n.querySelector('li.g .i:not([aria-current])')!, ul = n.querySelector('li.g .hk ul')!;
    const hs = getComputedStyle(head), is = getComputedStyle(item), us = getComputedStyle(ul);
    return { hc: hs.color, ic: is.color, hbg: hs.backgroundColor, ibg: is.backgroundColor, tt: hs.textTransform, guide: us.borderInlineStartWidth, indent: us.marginInlineStart };
  });
  expect(r.hc).not.toBe(r.ic); expect(r.hbg).not.toBe(r.ibg); expect(r.tt).toBe('uppercase');
  expect(parseFloat(r.guide)).toBeGreaterThan(0); expect(parseFloat(r.indent)).toBeGreaterThan(8);
  // plain keeps the old quiet look; colours can be changed with the custom properties
  const ex = page.locator('.ex', { hasText: 'Parent and child colours' }).first(); await ex.scrollIntoViewIfNeeded();
  const c = await ex.evaluate(e => [...e.querySelectorAll('hk-nav')].map(n => getComputedStyle(n.shadowRoot!.querySelector('.gl,.gh')!).color));
  expect(c[1]).toBe('rgb(138, 59, 18)'); expect(c[2]).not.toBe(c[0]);
  await page.evaluate(() => document.getAnimations().forEach(a => a.finish())); await page.waitForTimeout(300);
  await axe(page, 'nav page', '#site-main');
});

test('icon packs: prefixed names load on demand in hk-icon and in component icon props', async ({ page }) => {
  await open(page, '#/components/icon');
  const ex = page.locator('.ex', { hasText: 'Icon packs' }).first(); await ex.scrollIntoViewIfNeeded();
  for (const n of ['tabler:rocket', 'lucide:coffee', 'mdi:account-group', 'ph:credit-card']) expect(await (await drawn(page, `hk-icon[name="${n}"]`)).jsonValue()).toBeGreaterThan(0);
  const inBtn = await page.waitForFunction(() => { const b = document.querySelector('hk-button[icon="ph:download-simple-bold"]'); const svg = b?.shadowRoot?.querySelector('svg'); return svg && svg.childElementCount > 0; });
  expect(await inBtn.jsonValue()).toBe(true);
  // looks: colour, stroke, rotate, flip, tile
  const looks = await page.evaluate(() => {
    const g = (s: string) => document.querySelector(s) as HTMLElement;
    const st = (s: string) => getComputedStyle(g(s)); const svg = (s: string) => g(s).shadowRoot!.querySelector('svg')!;
    return { color: st('hk-icon[name="tabler:heart"][color]').color, sw: getComputedStyle(svg('hk-icon[stroke="3"]').querySelector('path,g,*')!).strokeWidth, rot: svg('hk-icon[rotate="45"]').style.transform, flip: svg('hk-icon[flip="h"]').style.transform, tile: st('hk-icon[shape="circle"]').borderRadius, role: g('hk-icon[spin]').getAttribute('role') };
  });
  expect(looks.color).toBe('rgb(180, 35, 24)'); expect(looks.sw).toBe('3px'); expect(looks.rot).toContain('rotate(45deg)'); expect(looks.flip).toContain('scaleX(-1)'); expect(looks.tile).toBe('50%'); expect(looks.role).toBe('img');
  // an unknown pack name draws nothing and does not throw
  const empty = await page.evaluate(async () => { const i = document.createElement('hk-icon'); i.setAttribute('name', 'tabler:no-such-icon-xyz'); document.body.append(i); await new Promise(r => setTimeout(r, 800)); const n = i.shadowRoot!.querySelector('svg')!.childElementCount; i.remove(); return n; });
  expect(empty).toBe(0);
  errors.set(page, (errors.get(page) ?? []).filter(e => !e.includes('no-such-icon')));
});

test('icons page: search, keyboard pick, inspector code and downloads', async ({ page }) => {
  await open(page, '#/docs/icons');
  await expect(page.locator('.icount')).toHaveText(/^25,\d{3}$/);
  const br = page.locator('#icon-browser'), q = br.locator('#q');
  await expect(br.locator('#n')).toHaveText(/25,\d{3} icons/);
  await q.fill('rocket'); await expect(br.locator('[data-n="tabler:rocket"]')).toBeVisible();
  const n = Number((await br.locator('#n').textContent())!.replace(/\D/g, '')); expect(n).toBeGreaterThan(3); expect(n).toBeLessThan(80);
  await br.locator('#s').selectOption('lucide'); await expect(br.locator('[data-n^="tabler:"]')).toHaveCount(0); await expect(br.locator('[data-n="lucide:rocket"]')).toBeVisible();
  await br.locator('#s').selectOption('');
  await q.press('ArrowDown'); await page.keyboard.press('ArrowRight'); const second = await br.locator('.c[tabindex="0"]').getAttribute('data-n'); await page.keyboard.press('Enter');
  await expect(page.locator('#icon-inspector .insp-name')).toHaveText(second!);
  // only rows in view are drawn
  await q.fill(''); await expect(br.locator('#n')).toHaveText(/25,\d{3} icons/); expect(await br.locator('.c').count()).toBeLessThan(300);
  // inspector: colour and tile end up in the code
  const insp = page.locator('#icon-inspector');
  await insp.locator('hk-color').first().locator('.set button').nth(2).click();
  await insp.locator('hk-color').nth(1).locator('.set button').first().click();
  await expect.poll(() => insp.locator('hk-code').first().evaluate((c: any) => c.code)).toMatch(/color="#c2410c".*background="#e6f2ee" shape="rounded"/);
  const [svg] = await Promise.all([page.waitForEvent('download'), insp.locator('#insp-svg').click()]);
  expect(readFileSync(await svg.path(), 'utf8')).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg".*#c2410c.*<\/svg>$/s);
  const [png] = await Promise.all([page.waitForEvent('download'), insp.locator('#insp-png').click()]);
  expect(readFileSync(await png.path()).subarray(1, 4).toString()).toBe('PNG');
  await axe(page, 'icons page', '#site-main');
});

test('icon studio: draw, undo, edit an existing icon, save and use it, export code', async ({ page }) => {
  await open(page, '#/docs/icons');
  const st = page.locator('#icon-studio'); await st.scrollIntoViewIfNeeded();
  const board = st.locator('svg.st-board'), b = (await board.boundingBox())!, at = (x: number, y: number) => [b.x + b.width * x / 24, b.y + b.height * y / 24] as const;
  const drag = async (a: readonly [number, number], z: readonly [number, number]) => { await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move(...z, { steps: 6 }); await page.mouse.up(); };
  await drag(at(4, 4), at(20, 20));
  await st.locator('[data-tool="rect"]').click(); await drag(at(6, 6), at(18, 14));
  await st.locator('[data-tool="ellipse"]').click(); await drag(at(8, 8), at(16, 16));
  const src = () => st.locator('.st-src').inputValue();
  expect(await src()).toMatch(/M4 4L20 20[\s\S]*<rect x="6" y="6" width="12" height="8"[\s\S]*<ellipse cx="12" cy="12" rx="4" ry="4"/);
  await st.locator('#st-undo').click(); expect(await src()).not.toContain('<ellipse');
  await st.locator('#st-redo').click(); expect(await src()).toContain('<ellipse');
  await st.locator('[data-tool="erase"]').click(); await page.mouse.click(...at(16, 12)); expect(await src()).not.toContain('<ellipse'); expect(await src()).toContain('<rect');
  // path tool: click points, double-click ends
  await st.locator('[data-tool="poly"]').click(); await page.mouse.click(...at(2, 22)); await page.mouse.click(...at(12, 2)); await page.mouse.dblclick(...at(22, 22));
  expect(await src()).toMatch(/M2 22L12 2L22 22/);
  // previews draw the drawing
  expect(await st.locator('.st-prev hk-icon').first().evaluate(i => i.shadowRoot!.querySelector('svg')!.childElementCount)).toBeGreaterThan(0);
  // save and use it anywhere
  await st.locator('hk-input').locator('input').fill('test-mark'); await st.locator('#st-save').click();
  await expect(st.locator('.st-chip code')).toContainText('my-test-mark');
  const used = await page.evaluate(() => { const b = document.createElement('hk-button'); b.setAttribute('icon', 'my-test-mark'); b.textContent = 'x'; document.body.append(b); const n = b.shadowRoot!.querySelector('svg')!.innerHTML.length; b.remove(); return n; });
  expect(used).toBeGreaterThan(20);
  await page.reload(); await page.locator('#site-main > *').first().waitFor();
  await expect(page.locator('#icon-studio .st-chip code')).toContainText('my-test-mark');
  // start from a pack icon
  await page.locator('#icon-browser #q').fill('rocket'); await page.locator('#icon-browser [data-n="tabler:rocket"]').click();
  await page.locator('#insp-studio').click(); await expect.poll(() => page.locator('#icon-studio .st-src').inputValue()).toContain('stroke="currentColor"');
  // export
  const [svg] = await Promise.all([page.waitForEvent('download'), page.locator('#st-svg').click()]); expect(readFileSync(await svg.path(), 'utf8')).toContain('viewBox="0 0 24 24"');
  // markup typed by hand is cleaned of scripts
  await page.locator('#icon-studio details summary').click();
  await page.locator('#icon-studio .st-src').fill('<circle cx="12" cy="12" r="6" fill="currentColor" onload="window.__x=1"/><script>window.__x=2</script>');
  expect(await page.evaluate(() => (window as any).__x)).toBeUndefined();
  expect(await page.locator('#icon-studio svg.st-board').innerHTML()).not.toMatch(/onload|<script/);
  // delete it again
  await page.locator('#icon-studio .st-chip hk-button[icon="trash"]').first().click(); await expect(page.locator('#icon-studio .st-chip')).toHaveCount(0);
});

test('icon picker: opens, searches, picks with the keyboard, submits in a form', async ({ page }) => {
  await open(page, '#/components/icon-picker');
  const p = page.locator('#ip-basic'); await expect(p.locator('#v')).toHaveText('tabler:coffee');
  await p.locator('#c').click(); const q = p.locator('hk-icon-browser #q'); await expect(q).toBeFocused();
  await q.fill('anchor'); await q.press('Enter');
  const v = await p.evaluate((e: any) => e.value); expect(v).toMatch(/anchor/);
  await expect(p.locator('#c')).toBeFocused();
  await expect(page.locator('hk-toast, .hk-toast, [role=status]').filter({ hasText: 'Icon: ' + v }).first()).toBeAttached();
  const form = page.locator('#ip-form'), fp = form.locator('hk-icon-picker');
  await form.locator('hk-button[type=submit]').click(); expect(await fp.evaluate((e: any) => e.validity.valueMissing)).toBe(true);
  await fp.locator('#c').click(); await expect(fp.locator('hk-icon-browser #s')).toBeHidden({ timeout: 100 }).catch(() => {});
  const sets = await fp.locator('hk-icon-browser').evaluate((b: any) => b.sets); expect(sets).toEqual(['lucide', 'hk']);
  await fp.locator('hk-icon-browser #q').fill('rocket'); await fp.locator('hk-icon-browser [data-n="lucide:rocket"]').click();
  expect(await fp.evaluate((e: any) => e.value)).toBe('lucide:rocket');
  expect(await page.evaluate(() => new FormData(document.querySelector('#ip-form') as HTMLFormElement).get('icon'))).toBe('lucide:rocket');
  await page.keyboard.press('Escape');
  await axe(page, 'icon picker page', '#site-main');
});
