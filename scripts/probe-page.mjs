// Open a docs page, optionally click things, and screenshot the window. Usage: node scripts/probe-page.mjs <hash> <out.png> [width] [click selectors...]
import { chromium } from '@playwright/test';
const [hash, out, w = '1440', ...clicks] = process.argv.slice(2);
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +w, height: 900 } });
const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto('http://localhost:5193/' + hash); await p.waitForTimeout(900);
for (const c of clicks) { await p.locator(c).first().click(); await p.waitForTimeout(600); }
await p.screenshot({ path: out }); console.log('errors', errs); await b.close();
