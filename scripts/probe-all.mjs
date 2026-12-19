// Opens Customize on every example of every component page and reports errors and examples it cannot pair.
import { chromium } from '@playwright/test';
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto('http://localhost:5193/#/components'); await p.waitForTimeout(800);
const pages = await p.$$eval('aside.side a[href^="#/components/"]', a => a.map(x => x.getAttribute('href')));
const bad = [];
for (const href of pages) {
  await p.goto('http://localhost:5193/' + href); await p.waitForTimeout(250);
  const n = await p.locator('section.ex').count();
  for (let i = 0; i < n; i++) {
    const card = p.locator('section.ex').nth(i);
    await card.locator('.cz-btn').click();
    const none = await card.locator('.cz-none').count();
    if (none) bad.push(`${href} #${i} ${await card.getAttribute('id')}`);
    await card.locator('.cz-btn').click();
  }
}
console.log('pages', pages.length, 'unpaired', bad.length); console.log(bad.join('\n'));
console.log('errors', errs.slice(0, 20));
await b.close();
