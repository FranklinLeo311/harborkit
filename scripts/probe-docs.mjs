// Screenshot docs pages from the dev server and report console errors. Usage: node scripts/probe-docs.mjs id [id...]
import { chromium } from '@playwright/test';
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
for (const id of process.argv.slice(2)) {
  await p.goto('http://localhost:5193/#/' + id); await p.waitForTimeout(900);
  await p.screenshot({ path: `tests/shots/probe-${id.replace(/\W/g, '_')}.png`, fullPage: true });
}
console.log('errors', errs); await b.close();
