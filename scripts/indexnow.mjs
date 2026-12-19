// Tells IndexNow search engines (Bing, Yandex, Seznam, Naver...) that the docs pages changed, so they crawl them soon.
// Run after deploying the site: npm run seo:submit. Reads site-dist/urls.json written by scripts/seo.mjs.
// Google does not use IndexNow: submit https://<site>/sitemap.xml once in Google Search Console instead.
import { readFileSync } from 'node:fs';

const { site, key, urls } = JSON.parse(readFileSync(new URL('../site-dist/urls.json', import.meta.url), 'utf8'));
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(site).host, key, keyLocation: `${site}/${key}.txt`, urlList: urls }),
});
console.log(`IndexNow: ${urls.length} URLs -> HTTP ${res.status} ${res.status === 200 || res.status === 202 ? '(accepted)' : await res.text()}`);
