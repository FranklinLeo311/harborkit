// Find what makes a page scroll sideways (unclipped boxes past the window). Usage: node scripts/probe-overflow.mjs <browser> <hash> [width]
import * as pw from '@playwright/test';
const [name = 'webkit', hash = '#/components/grid', width = '390'] = process.argv.slice(2);
const b = await pw[name].launch(), p = await b.newPage({ viewport: { width: +width, height: 844 } });
await p.goto('http://localhost:5193/#/components/tree'); await p.waitForTimeout(400);
await p.goto('http://localhost:5193/' + hash); await p.locator('#site-main > *').first().waitFor(); await p.waitForTimeout(150);
const f = () => p.evaluate(() => {
  const vw = document.documentElement.clientWidth, o = [];
  const up = x => x.parentElement || x.getRootNode().host;
  const walk = r => { for (const e of r.querySelectorAll('*')) { const b = e.getBoundingClientRect(); if (b.right > vw + 1) { let x = up(e), clip = false; while (x && x !== document.body) { if (getComputedStyle(x).overflowX !== 'visible') { clip = true; break; } x = up(x); } if (!clip) o.push(`${e.getRootNode().host?.tagName ?? 'doc'}>${e.tagName}.${String(e.className).slice(0, 40)} ${Math.round(b.left)}-${Math.round(b.right)}`); } if (e.shadowRoot) walk(e.shadowRoot); } };
  walk(document); return document.documentElement.scrollWidth + '\n' + o.slice(0, 12).join('\n');
});
console.log(await f()); await p.waitForTimeout(2000); console.log(await f()); await b.close();
