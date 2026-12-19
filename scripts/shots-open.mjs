// Close-up pictures of open popups, plus mount times. Needs `npm run dev`.
import { chromium } from '@playwright/test';
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 620 } }); p.on('pageerror', e => console.log(String(e)));
await p.goto('http://localhost:5190/components.html'); await p.waitForTimeout(1200); const shot = n => p.waitForTimeout(250).then(() => p.screenshot({ path: `test-results/ui/${n}.png` }));
await p.locator('#multi').getByRole('combobox').click(); await shot('o1'); await p.keyboard.press('Escape');
await p.locator('#range').getByLabel('Open calendar').click(); await p.locator('#range [data-d="2026-12-08"]').click(); await p.locator('#range [data-d="2026-12-17"]').hover(); await shot('o2'); await p.keyboard.press('Escape');
await p.click('#ask'); await shot('o3'); await p.keyboard.press('Escape'); await p.click('#toast'); await p.click('#menu hk-button'); await shot('o4'); await p.keyboard.press('Escape');
await p.click('#look'); await p.locator('#form').scrollIntoViewIfNeeded(); await shot('o5'); await p.locator('hk-split').scrollIntoViewIfNeeded(); await shot('o6');
for (const tag of ['hk-button', 'hk-input', 'hk-select', 'hk-date']) console.log(tag, 'x1000', (await p.evaluate(async tag => { const runs = []; for (let k = 0; k < 7; k++) { const d = document.createElement('div'); document.body.append(d); const t = performance.now(); for (let i = 0; i < 1000; i++) { const e = document.createElement(tag); e.setAttribute('label', 'Name'); d.append(e); } await new Promise(r => setTimeout(r)); d.offsetHeight; runs.push(performance.now() - t); d.remove(); } return runs.sort((a, b) => a - b)[3]; }, tag)).toFixed(0), 'ms');
await b.close();
