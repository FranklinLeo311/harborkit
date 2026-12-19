// Shadow DOM node count per HarborKit element on the kit page (to find heavy components).
import { chromium } from '@playwright/test';
import { preview } from 'vite';
const root = new URL('.', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1');
const srv = await preview({ root, logLevel: 'error', preview: { port: 5196 } }), b = await chromium.launch(), p = await b.newPage();
await p.goto('http://localhost:5196/hkhtml/hkhtml.html?n=1'); await p.waitForFunction('window.mounted');
console.log(await p.evaluate(() => { const count = r => [...r.querySelectorAll('*')].reduce((n, e) => n + 1 + (e.shadowRoot ? count(e.shadowRoot) : 0), 0); const o = {}; for (const e of document.querySelectorAll('div > [aria-label], div > hk-tag, div > hk-button')) o[e.localName] = { n: count(e.shadowRoot), html: e.shadowRoot.innerHTML.slice(0, 900) }; return o; }));
await b.close(); srv.httpServer.close(); process.exit(0);
