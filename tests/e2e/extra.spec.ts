// Chart, sortable list, kanban, signature pad, rich text editor and image cropper, on the built docs site.
import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';

const SITE = process.env.HK_SITE ?? 'http://localhost:5194/';
const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => { const l: string[] = []; errors.set(page, l); page.on('pageerror', e => l.push(String(e))); page.on('console', m => { if (m.type() === 'error') l.push(m.text()); }); });
test.afterEach(async ({ page }) => { expect(errors.get(page)).toEqual([]); });
const open = async (page: Page, route: string) => { await page.goto(SITE + route); await page.locator('#site-main > *').first().waitFor(); await page.waitForTimeout(300); };
const val = (page: Page, sel: string, key = 'value') => page.evaluate(([s, k]) => (document.querySelector(s) as any)[k], [sel, key]);
// link-in-text-block is off: it flags the site's own heading anchors, not the components.
/** aria-label of the element focused inside `host`'s shadow root. */
const focused = (l: Locator) => l.evaluate(e => e.shadowRoot!.activeElement?.getAttribute('aria-label') ?? (document.activeElement as HTMLElement)?.innerText ?? '');
const axe = async (page: Page, what: string) => {
  if (!(await page.evaluate(() => !!(window as any).axe))) await page.evaluate(readFileSync('node_modules/axe-core/axe.min.js', 'utf8'));
  const r = await page.evaluate(async () => (await (window as any).axe.run(document.querySelector('#site-main'), { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'], rules: { 'link-in-text-block': { enabled: false } } })).violations.map((v: any) => `${v.id}: ${v.nodes.slice(0, 3).map((n: any) => n.target.join(' ')).join(' | ')}`));
  expect(r, what).toEqual([]);
};
/** Drag with the mouse in small steps, as a person would, to a point worked out from `target`'s box once both are in view. */
type Box = { x: number; y: number; width: number; height: number };
async function drag(page: Page, from: Locator, target: Locator, at: (b: Box) => { x: number; y: number }) {
  await from.scrollIntoViewIfNeeded();
  const b = (await from.boundingBox())!, to = at((await target.boundingBox())!), x0 = b.x + b.width / 2, y0 = b.y + b.height / 2;
  await page.mouse.move(x0, y0); await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(x0 + ((to.x - x0) * i) / 12, y0 + ((to.y - y0) * i) / 12);
  await page.waitForTimeout(50); await page.mouse.up();
}

test('chart: tooltip on hover, legend hides a series, keyboard walks the points, table for screen readers', async ({ page }) => {
  await open(page, '#/components/chart');
  const c = page.locator('#line hk-chart'), pts = c.locator('circle.pt');
  await expect(pts).toHaveCount(24);
  await pts.nth(3).hover();
  const tip = c.locator('.tip'); await expect(tip).toBeVisible(); await expect(tip).toContainText('Wk 4'); await expect(tip).toContainText('Kenya'); await expect(tip).toContainText('380 kg');
  await c.getByRole('button', { name: 'Brazil' }).click();
  await expect(c.getByRole('button', { name: 'Brazil' })).toHaveAttribute('aria-pressed', 'false'); await expect(pts).toHaveCount(16);
  await pts.nth(3).hover(); await expect(tip).not.toContainText('Brazil');
  await c.getByRole('button', { name: 'Brazil' }).click(); await expect(pts).toHaveCount(24);
  // Keyboard: one tab stop, arrows move along a series and across series.
  await pts.first().focus(); expect(await focused(c)).toBe('Kenya, Wk 1: 320 kg');
  await page.keyboard.press('ArrowRight'); expect(await focused(c)).toBe('Kenya, Wk 2: 340 kg');
  await page.keyboard.press('ArrowUp'); expect(await focused(c)).toBe('Brazil, Wk 2: 490 kg');
  await page.keyboard.press('End'); expect(await focused(c)).toBe('Brazil, Wk 8: 620 kg');
  await expect(tip).toContainText('Wk 8');
  expect(await c.locator('circle.pt[tabindex="0"]').count()).toBe(1);
  await expect(c.locator('table caption')).toHaveText('Kilos roasted per week'); await expect(c.locator('table tbody tr')).toHaveCount(3);
  // Bars, stacked bars, pie and donut.
  const bars = page.locator('#bars hk-chart'); await expect(bars.first().locator('rect.pt')).toHaveCount(12); await expect(bars.nth(1).locator('.lg')).toBeHidden();
  const pie = page.locator('#pie-and-donut hk-chart').first(); await pie.locator('path.sl').first().hover(); await expect(pie.locator('.tip')).toContainText('51%');
  await pie.getByRole('button', { name: '250 g' }).click(); await expect(pie.locator('path.sl')).toHaveCount(3);
  await expect(page.locator('#pie-and-donut hk-chart').nth(1).locator('.tot')).toHaveText('1,500 kg');
  await expect(page.locator('#sparkline hk-chart').first().locator('.cap')).toBeHidden();
  await axe(page, 'chart page');
});

test('chart: redraws on resize and on new data, and animation respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '#/components/chart');
  const c = page.locator('#line hk-chart');
  expect(await c.evaluate(e => e.shadowRoot!.querySelector('svg')!.classList.contains('anim'))).toBe(false);
  const w0 = await c.evaluate(e => +e.shadowRoot!.querySelector('svg')!.viewBox.baseVal.width);
  await c.evaluate(e => { (e as HTMLElement).style.setProperty('width', '300px', 'important'); (e as HTMLElement).style.setProperty('flex', 'none', 'important'); }); await page.waitForTimeout(200);
  const w1 = await c.evaluate(e => +e.shadowRoot!.querySelector('svg')!.viewBox.baseVal.width); expect(w1).toBeLessThan(w0); expect(w1).toBeLessThanOrEqual(300);
  await c.evaluate(e => { (e as any).data = { labels: ['a', 'b'], series: [{ name: 'X', values: [1, 2] }] }; }); await page.waitForTimeout(50);
  await expect(c.locator('circle.pt')).toHaveCount(2); await expect(c.locator('.lg button')).toHaveCount(0);
});

test('sortable: keyboard lift, move and drop with announcements; mouse drag; handle only', async ({ page }) => {
  await open(page, '#/components/sortable');
  const s = page.locator('#basic hk-sortable');
  await s.evaluate(e => e.addEventListener('change', ev => { (window as any).__so = (ev as CustomEvent).detail; }));
  await s.locator('[data-id=kenya]').focus();
  await page.keyboard.press('Space'); await expect(s.locator('[role=status]')).toContainText('picked up');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await expect(s.locator('[role=status]')).toContainText('position 3 of 4');
  await page.keyboard.press('Space');
  expect(await val(page, '#basic hk-sortable', 'order')).toEqual(['huila', 'cerrado', 'kenya', 'sumatra']);
  const d = await page.evaluate(() => { const x = (window as any).__so; return { order: x.order, from: x.from, to: x.to }; }); expect(d).toEqual({ order: ['huila', 'cerrado', 'kenya', 'sumatra'], from: 0, to: 2 });
  await expect(s.locator('[role=status]')).toContainText('dropped at position 3');
  expect(await page.evaluate(() => (document.activeElement as HTMLElement).dataset.id)).toBe('kenya');
  // Escape puts it back.
  await page.keyboard.press('Space'); await page.keyboard.press('Home'); await page.keyboard.press('Escape');
  expect(await val(page, '#basic hk-sortable', 'order')).toEqual(['huila', 'cerrado', 'kenya', 'sumatra']);
  // Mouse: drag Ethiopia below Colombia.
  const r = page.locator('#read-the-order hk-sortable');
  await drag(page, r.locator('[data-id=ethiopia]'), r.locator('[data-id=colombia]'), b => ({ x: b.x + b.width / 2, y: b.y + b.height - 4 }));
  await expect(page.locator('#so-out')).toHaveText('Order: kenya, colombia, ethiopia');
  // With a handle, dragging the text does nothing; the grip drags.
  const hs = page.locator('#with-a-handle hk-sortable'), rows = hs.locator(':scope > div'), first = await rows.first().textContent();
  await drag(page, rows.first().getByText('Weigh'), rows.nth(2), b => ({ x: b.x + b.width / 2, y: b.y + b.height - 2 }));
  expect(await rows.first().textContent()).toBe(first);
  await drag(page, rows.first().locator('.grip'), rows.nth(2), b => ({ x: b.x + 20, y: b.y + b.height - 2 }));
  expect(await rows.first().textContent()).not.toBe(first);
  await axe(page, 'sortable page');
});

test('kanban: keyboard moves between columns, respects the limit, mouse drag fires move and change', async ({ page }) => {
  await open(page, '#/components/kanban');
  const k = page.locator('#basic hk-kanban'), live = k.locator('[role=status]');
  const cards = (col: string) => k.locator(`.col[data-col=${col}] .card`);
  await expect(k.locator('.col[data-col=roasting] .n')).toHaveText('1/2');
  await k.locator('.card[data-id=l121]').focus();
  await page.keyboard.press('Space'); await expect(live).toContainText('picked up in To roast');
  await page.keyboard.press('ArrowRight'); await expect(live).toContainText('Roasting, position 2 of 2');
  await page.keyboard.press('Space');
  await expect(cards('roasting')).toHaveCount(2); await expect(k.locator('.col[data-col=roasting] .n')).toHaveText('2/2');
  const cols = await val(page, '#basic hk-kanban', 'columns'); expect(cols[1].cards.map((c: any) => c.id)).toEqual(['l114', 'l121']);
  // Roasting is full now: another card cannot go in.
  await k.locator('.card[data-id=l118]').focus(); await page.keyboard.press('Space'); await page.keyboard.press('ArrowRight');
  await expect(live).toContainText('Roasting is full'); await page.keyboard.press('Escape'); await expect(cards('todo')).toHaveCount(2);
  // Up and Down within a column, then drop.
  await k.locator('.card[data-id=l118]').focus(); await page.keyboard.press('Space'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Space');
  expect((await val(page, '#basic hk-kanban', 'columns'))[0].cards.map((c: any) => c.id)).toEqual(['l122', 'l118']);
  // Not lifted, arrows only move focus.
  await page.keyboard.press('ArrowUp'); expect(await k.evaluate(e => (e.shadowRoot!.activeElement as HTMLElement).dataset.id)).toBe('l122');
  // Mouse drag in the second board.
  const s = page.locator('#save-the-moves hk-kanban');
  await s.evaluate(e => e.addEventListener('change', ev => { (window as any).__kb = (ev as CustomEvent).detail; }));
  await drag(page, s.locator('.card[data-id=o1]'), s.locator('.col[data-col=done] .card').first(), b => ({ x: b.x + b.width / 2, y: b.y + b.height + 10 }));
  await expect(page.locator('#kb-out')).toHaveText('Order 1042: new → done, position 2');
  expect(await page.evaluate(() => (window as any).__kb.map((c: any) => c.cards.map((x: any) => x.id)))).toEqual([['o2'], ['o0', 'o1']]);
  // A move can be refused.
  await s.evaluate(e => e.addEventListener('move', ev => ev.preventDefault()));
  await drag(page, s.locator('.card[data-id=o1]'), s.locator('.col[data-col=new] .card').first(), b => ({ x: b.x + b.width / 2, y: b.y + b.height + 10 }));
  await expect(s.locator('.col[data-col=done] .card')).toHaveCount(2);
  await axe(page, 'kanban page');
});

test('signature: drawing sets a PNG value, undo and clear empty it, SVG export, form value', async ({ page }) => {
  await open(page, '#/components/signature');
  const sg = page.locator('#basic hk-signature'), c = sg.locator('canvas'), b = (await c.boundingBox())!;
  expect(await val(page, '#basic hk-signature')).toBe('');
  await expect(sg.getByRole('button', { name: 'Undo' })).toBeDisabled();
  await page.mouse.move(b.x + 40, b.y + 100); await page.mouse.down();
  for (let i = 1; i <= 20; i++) await page.mouse.move(b.x + 40 + i * 12, b.y + 100 + Math.sin(i / 2) * 30);
  await page.mouse.up();
  const v = await val(page, '#basic hk-signature'); expect(v).toMatch(/^data:image\/png;base64,/); expect(v.length).toBeGreaterThan(500);
  expect(await sg.evaluate(e => (e as any).toSVG())).toMatch(/^<svg[^>]*>.*<path d="M[\d. ]+Q/);
  expect(await sg.evaluate(e => (e as any).validity.valid)).toBe(true);
  await sg.getByRole('button', { name: 'Undo' }).click(); expect(await val(page, '#basic hk-signature')).toBe('');
  expect(await sg.evaluate(e => (e as any).validity.valueMissing)).toBe(true);
  // A dot is a stroke too; Clear removes all.
  await page.mouse.click(b.x + 60, b.y + 60); expect(await val(page, '#basic hk-signature')).toMatch(/^data:image\/png/);
  await sg.getByRole('button', { name: 'Clear' }).click(); expect(await val(page, '#basic hk-signature')).toBe('');
  // The scripted example shows the PNG.
  const pad = page.locator('#sg-save canvas'); await pad.scrollIntoViewIfNeeded(); const p = (await pad.boundingBox())!;
  await page.mouse.move(p.x + 30, p.y + 60); await page.mouse.down(); await page.mouse.move(p.x + 200, p.y + 90, { steps: 10 }); await page.mouse.up();
  await page.locator('#sg-png').click(); await expect(page.locator('#sg-img')).toBeVisible();
  expect(await page.locator('#sg-img').evaluate(i => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(100);
  await axe(page, 'signature page');
});

test('editor: sanitises set and pasted HTML, toolbar formats, value is clean HTML', async ({ page, browserName }) => {
  await open(page, '#/components/editor');
  const safe = await val(page, '#ed-safe');
  expect(safe).not.toMatch(/onerror|javascript:|<img/i); expect(safe).toContain('href="https://example.com"'); expect(safe).toContain('click me');
  await expect(page.locator('#ed-out')).toHaveText(safe);
  // Setting a value never runs it.
  await page.evaluate(() => { (document.querySelector('#ed-safe') as any).value = '<p>x<img src="nope" onerror="window.__xss=1"><script>window.__xss=2</script><a href=" JaVa&#x09;script:window.__xss=3">y</a><b onclick="x()">bold</b></p>'; });
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
  expect(await val(page, '#ed-safe')).toBe('<p>xy<strong>bold</strong></p>');
  // Paste is cleaned too. (Firefox gives a made-up paste event an empty clipboard, so this part runs in Chromium and WebKit.)
  const area = page.locator('#ed-safe [contenteditable]');
  if (browserName !== 'firefox') {
    await area.click(); await page.keyboard.press('Control+End');
    await area.evaluate(a => { const d = new DataTransfer(); d.setData('text/html', '<p>pasted <img src=x onerror="window.__xss=4"><a href="javascript:alert(1)">bad</a> <em>ok</em></p>'); a.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); });
    await page.waitForTimeout(300); expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
    const after = await val(page, '#ed-safe'); expect(after).toContain('pasted'); expect(after).toContain('<em>ok</em>'); expect(after).not.toMatch(/onerror|javascript:|<img/i);
  }
  // Typing with the toolbar.
  const ed = page.locator('#fewer-buttons hk-editor'), box = ed.locator('[contenteditable]');
  await expect(ed.locator('.bar button')).toHaveCount(4);
  await box.click(); await page.keyboard.type('Ring twice');
  expect(await val(page, '#fewer-buttons hk-editor')).toBe('<p>Ring twice</p>');
  await page.keyboard.press('Control+a'); await ed.getByRole('button', { name: 'Bold' }).click();
  expect(await val(page, '#fewer-buttons hk-editor')).toBe('<p><strong>Ring twice</strong></p>');
  await expect(ed.getByRole('button', { name: 'Bold' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('End'); await page.keyboard.press('Enter'); await ed.getByRole('button', { name: 'Bulleted list' }).click(); await page.keyboard.type('Gate 4');
  expect(await val(page, '#fewer-buttons hk-editor')).toMatch(/<ul><li>.*Gate 4.*<\/li><\/ul>/);
  // A link through the link box; javascript: links are refused.
  await page.keyboard.press('Shift+Home'); await ed.getByRole('button', { name: 'Link' }).click();
  await ed.locator('.lk input').fill('javascript:alert(1)'); await page.keyboard.press('Enter');
  expect(await val(page, '#fewer-buttons hk-editor')).not.toContain('<a');
  await page.keyboard.press('Shift+Home'); await page.keyboard.press('Control+k'); await ed.locator('.lk input').fill('https://example.com/gate'); await page.keyboard.press('Enter');
  expect(await val(page, '#fewer-buttons hk-editor')).toContain('<a href="https://example.com/gate" rel="noopener noreferrer">');
  // Toolbar arrows.
  await ed.getByRole('button', { name: 'Bold' }).focus(); await page.keyboard.press('ArrowRight');
  expect(await ed.evaluate(e => e.shadowRoot!.activeElement!.getAttribute('aria-label'))).toBe('Italic');
  await axe(page, 'editor page');
});

test('cropper: square box, crop size, keyboard move and resize, zoom and rotate', async ({ page }) => {
  await open(page, '#/components/cropper');
  const cr = page.locator('#cr-sq'); await expect.poll(() => cr.evaluate(e => (e as any).box.width)).toBeGreaterThan(0);
  const box0 = await cr.evaluate(e => (e as any).box); expect(box0.width).toBe(box0.height); expect(box0.rotation).toBe(0);
  const full = await cr.evaluate(e => { const c = (e as any).crop(); return [c.width, c.height]; }); expect(Math.abs(full[0] - full[1])).toBeLessThanOrEqual(1); expect(full[0]).toBeGreaterThan(300);
  expect(await cr.evaluate(e => { const c = (e as any).crop({ width: 160 }); return [c.width, c.height]; })).toEqual([160, 160]);
  // The cropped pixels are the picture, not empty.
  expect(await cr.evaluate(e => { const c = (e as any).crop({ width: 20 }), d = c.getContext('2d').getImageData(0, 0, 20, 20).data; let a = 0; for (let i = 3; i < d.length; i += 4) a += d[i]; return a / 400; })).toBe(255);
  await page.locator('#cr-go').click(); await expect(page.locator('#cr-out')).toBeVisible();
  expect(await page.locator('#cr-out').evaluate(i => [(i as HTMLImageElement).naturalWidth, (i as HTMLImageElement).naturalHeight])).toEqual([160, 160]);
  // Keyboard: arrows move the box; arrows on a corner resize and keep it square.
  await cr.evaluate(e => e.addEventListener('change', ev => { (window as any).__cr = (ev as CustomEvent).detail; }));
  await cr.locator('.box').focus(); await page.keyboard.press('Shift+ArrowLeft');
  const moved = await cr.evaluate(e => (e as any).box); expect(moved.x).toBeLessThan(box0.x); expect(await page.evaluate(() => (window as any).__cr.x)).toBe(moved.x);
  await cr.locator('.h.se').focus(); for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowLeft');
  const small = await cr.evaluate(e => (e as any).box); expect(small.width).toBeLessThan(moved.width); expect(small.width).toBe(small.height);
  // Mouse: drag a corner.
  await drag(page, cr.locator('.h.nw'), cr.locator('.h.nw'), h => ({ x: h.x - 30, y: h.y - 5 }));
  const big = await cr.evaluate(e => (e as any).box); expect(big.width).toBeGreaterThan(small.width); expect(big.width).toBe(big.height);
  // Zoom in: the same box covers fewer picture pixels.
  await cr.locator('input[type=range]').fill('2'); const z = await cr.evaluate(e => (e as any).box); expect(z.width).toBeLessThan(big.width * 0.7);
  await cr.getByRole('button', { name: 'Rotate' }).click(); await expect.poll(() => cr.evaluate(e => (e as any).box.rotation)).toBe(90);
  const turned = await cr.evaluate(e => { const c = (e as any).crop(); return [c.width, c.height]; }); expect(Math.abs(turned[0] - turned[1])).toBeLessThanOrEqual(1);
  // 16:9 example, already turned.
  const wide = page.locator('#free-shape-and-wide hk-cropper').nth(1); await expect.poll(() => wide.evaluate(e => (e as any).box.width)).toBeGreaterThan(0);
  const wb = await wide.evaluate(e => (e as any).box); expect(Math.abs(wb.width / wb.height - 16 / 9)).toBeLessThan(0.03); expect(wb.rotation).toBe(90);
  await axe(page, 'cropper page');
});

// 0.4.1: a long drop-down list must show that it goes on (half a row peeks + edge shadow), never end cleanly between rows;
// <hk-chart fill> must take the height of its box.
test('select list shows half a row and a scroll cue when there are more options; chart fill takes the box height', async ({ page }) => {
  await open(page, '');
  await page.evaluate(async () => {
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:20px;top:20px;width:300px;z-index:99999;background:#fff';
    const sel = document.createElement('hk-select') as any; sel.id = 'cue-sel'; sel.options = Array.from({ length: 12 }, (_, i) => `Option ${i + 1}`);
    const chartBox = document.createElement('div'); chartBox.style.cssText = 'height:420px;display:flex;flex-direction:column';
    const chart = document.createElement('hk-chart') as any; chart.type = 'bar'; chart.fill = true; chart.legend = 'none';
    chart.data = { labels: ['a', 'b', 'c'], series: [{ name: 's', values: [1, 2, 3] }] };
    chart.id = 'fill-chart'; chartBox.append(chart); box.append(sel, chartBox); document.body.append(box);
  });
  await page.locator('#cue-sel').getByRole('combobox').click();
  await page.waitForTimeout(300);
  const m = await page.evaluate(() => {
    const sel = document.querySelector('#cue-sel') as any, chart = document.querySelector('#fill-chart') as any;
    const list = sel.shadowRoot.querySelector('[role=listbox]') as HTMLElement;
    const plot = chart.shadowRoot.querySelector('.plot') as HTMLElement;
    return { h: list.clientHeight, more: list.scrollHeight - list.clientHeight, bg: getComputedStyle(list).backgroundImage, plot: plot.clientHeight };
  });
  expect(m.more).toBeGreaterThan(0);
  expect(m.h % 34, 'a partly shown row must peek below the last whole row').toBeGreaterThanOrEqual(12);
  expect(m.bg).toContain('gradient');
  expect(m.plot).toBeGreaterThan(300);
});
