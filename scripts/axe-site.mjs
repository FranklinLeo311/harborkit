// Runs axe on docs pages and prints every violation. Usage: node scripts/axe-site.mjs [baseUrl] [routes...]
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const base = process.argv[2] ?? 'http://localhost:5193/';
const routes = process.argv.slice(3).length ? process.argv.slice(3) : ['#/', '#/components', '#/components/button', '#/components/form', '#/components/select', '#/components/calendar', '#/components/list', '#/components/grid', '#/docs/getting-started', '#/docs/theming', '#/docs/icons', '#/playground'];
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
for (const dark of [false, true]) {
  await p.emulateMedia({ colorScheme: dark ? 'dark' : 'light', reducedMotion: 'reduce' });
  for (const r of routes) {
    await p.goto(base + r); await p.waitForTimeout(500);
    if (!(await p.evaluate(() => !!window.axe))) await p.evaluate(readFileSync('node_modules/axe-core/axe.min.js', 'utf8'));
    const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(v => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 3).map(n => n.target.flat().join(' ') + ' :: ' + n.html.slice(0, 140) + (n.any[0]?.message ? ' :: ' + n.any[0].message.slice(0, 140) : '')).join('\n      ')}`));
    if (v.length) console.log(`${dark ? 'dark ' : ''}${r}\n  ${v.join('\n  ')}`);
  }
}
await b.close(); console.log('done');
