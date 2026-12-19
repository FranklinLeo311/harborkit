// Opens every page of the docs site, reports console errors and failed examples, and saves screenshots.
// Usage: node scripts/shots-site.mjs [baseUrl] [routes...]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:5193/';
const out = 'test-results/site'; mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(`[${page.url().split('#')[1]}] ${m.text()}`); });
page.on('pageerror', e => errors.push(`[${page.url().split('#')[1]}] ${e.message}`));
await page.goto(base + '#/');
await page.waitForSelector('#site-nav', { state: 'attached' });
const ids = await page.evaluate(() => [...document.querySelector('#site-nav').items.flatMap(g => g.children ?? [])].map(i => i.href));
const routes = process.argv.slice(3).length ? process.argv.slice(3) : ['#/', ...ids];
const shots = new Set(['#/', '#/components', '#/components/button', '#/components/form', '#/components/grid', '#/docs/theming', '#/playground', '#/components/calendar', '#/components/select', '#/docs/getting-started', '#/docs/icons']);
for (const r of routes) {
  const t0 = Date.now();
  await page.goto(base + r); await page.waitForTimeout(350);
  const fails = await page.locator('.ex-fail').count();
  if (fails) errors.push(`[${r}] ${fails} example(s) failed: ${await page.locator('.ex-fail').first().textContent()}`);
  const ms = Date.now() - t0;
  if (shots.has(r) || process.argv.slice(3).length) await page.screenshot({ path: `${out}/${r.replace(/[#/]+/g, '_').replace(/^_|_$/g, '') || 'home'}.png`, fullPage: false });
  console.log(`${r.padEnd(36)} ${ms} ms`);
}
console.log(errors.length ? `\n${errors.length} errors:\n` + errors.join('\n') : '\nno errors');
await browser.close();
