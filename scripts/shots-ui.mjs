// Pictures of the component gallery in several looks, for checking by eye. Needs `npm run dev`.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
mkdirSync('test-results/ui', { recursive: true });
const b = await chromium.launch();
for (const [name, preset, w, scheme] of [['light', null, 1280, 'light'], ['dark', null, 1280, 'dark'], ['clay', 'Clay', 1280, 'light'], ['phone', null, 390, 'light']]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 }, colorScheme: scheme }); p.on('pageerror', e => console.log(name, String(e))); p.on('console', m => m.type() === 'error' && console.log(name, m.text()));
  await p.goto('http://localhost:5190/components.html'); await p.waitForTimeout(1500);
  if (preset) { await p.click('#look'); await p.locator(`[data-p="${preset}"]`).click(); await p.waitForTimeout(300); }
  await p.screenshot({ path: `test-results/ui/${name}.png`, fullPage: true });
  console.log(name, 'overflow', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
}
await b.close();
