// Screenshot one element of a docs page. Usage: node scripts/probe-shot.mjs <hash> <selector> <out.png> [width] [click-selector]
import { chromium } from '@playwright/test';
const [hash, sel, out, w = '1440', click] = process.argv.slice(2);
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +w, height: 1000 } });
await p.goto('http://localhost:5193/' + hash); await p.waitForTimeout(900);
if (click) { await p.locator(click).first().click(); await p.waitForTimeout(400); }
await p.locator(sel).first().screenshot({ path: out }); await b.close();
