import { chromium } from '@playwright/test';
import { preview, build } from 'vite';
const root = new URL('.', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1');
await build({ root, logLevel: 'error', resolve: { dedupe: ['react', 'react-dom'] } }); const srv = await preview({ root, preview: { port: 5195 } });
const b = await chromium.launch(), med = a => a.sort((x, y) => x - y)[a.length >> 1], out = {};
for (let round = 0; round < 7; round++) for (const grid of round % 2 ? ['mui', 'harborkit'] : ['harborkit', 'mui']) {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); await p.goto(`http://localhost:5195/?grid=${grid}&n=100000`); await p.waitForFunction('window.mounted'); await p.waitForTimeout(300);
  const r = await p.evaluate(async () => {
    const paint = () => new Promise(r => requestAnimationFrame(() => setTimeout(r))), time = async f => { const t = performance.now(); f(); await paint(); return performance.now() - t; }, res = { mount: mounted };
    res['sort number'] = await time(() => act.sort('c4')); await new Promise(r => setTimeout(r, 200)); res['sort text'] = await time(() => act.sort('name')); await new Promise(r => setTimeout(r, 200)); res['filter text'] = await time(() => act.filter('99')); await new Promise(r => setTimeout(r, 200));
    const el = document.querySelector('.hk-scroller') ?? document.querySelector('.MuiDataGrid-virtualScroller'); let work = 0, k = 0; for (; k < 60; k++) { const t = performance.now(); el.scrollTop = (k % 30) * 100; await paint(); work += performance.now() - t; } res['scroll step'] = work / k; return res;
  });
  for (const k in r) ((out[k] ??= {})[grid] ??= []).push(r[k]); await p.close();
}
console.table(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { harborkit: +med(v.harborkit).toFixed(1), 'mui community': +med(v.mui).toFixed(1) }])));
await b.close(); await new Promise(r => srv.httpServer.close(r)); process.exit(0);
