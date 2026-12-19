// Checks the static search-engine pages on a running site (default the preview on :5194):
// each path URL serves its own title/canonical/static text, then the app takes over the same page with no errors.
import { chromium } from 'playwright';
const base = process.argv[2] || 'http://localhost:5194';
const b = await chromium.launch(); const results = [];
for (const route of (process.argv[3] || ',components/,components/button/,components/datepicker/,components/grid/,docs/theming/,playground/,nope/missing').split(',')) {
  const raw = await (await fetch(`${base}/${route}`)).text();
  const p = await b.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const resp = await p.goto(`${base}/${route}`); await p.waitForSelector('#site-main > *');
  const r = await p.evaluate(() => ({ url: location.pathname + location.hash, title: document.title, seoLeft: !!document.getElementById('seo'), h1: document.querySelector('#site-main h1')?.textContent?.trim() }));
  results.push({ route, status: resp.status(), staticTitle: raw.match(/<title>([^<]*)/)?.[1], canonical: raw.match(/rel="canonical" href="([^"]*)/)?.[1], staticH1: raw.match(/<div id="seo"[^>]*><h1>([^<]*)/)?.[1], ...r, errs });
  await p.close();
}
await b.close(); console.table(results.map(r => ({ route: r.route, status: r.status, seoLeft: r.seoLeft, h1: r.h1, errs: r.errs.length ? r.errs.join(' | ').slice(0, 80) : 0 })));
