// Same screen in HarborKit (React and plain HTML), MUI and Ant Design: production bundle size and mount time.
// Usage: node bench/compare/kit/run.mjs   (build HarborKit first: npm run build)
import { chromium } from '@playwright/test';
import { build, preview } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync, brotliCompressSync } from 'node:zlib';
const root = new URL('.', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1'), KITS = ['hkhtml', 'hk', 'mui', 'antd'], out = join(root, 'dist');
const sizes = {};
for (const k of KITS) {
  await build({ root, base: './', logLevel: 'error', plugins: [react()], resolve: { dedupe: ['react', 'react-dom'] }, build: { outDir: join(out, k), emptyOutDir: true, rollupOptions: { input: join(root, `${k}.html`) } } });
  const files = readdirSync(join(out, k, 'assets')).filter(f => /\.(js|css)$/.test(f)).map(f => readFileSync(join(out, k, 'assets', f)));
  const sum = g => files.reduce((n, b) => n + g(b).length, 0) / 1024;
  sizes[k] = { raw: sum(b => b), gzip: sum(gzipSync), brotli: sum(brotliCompressSync) };
}
const srv = await preview({ root, logLevel: 'error', preview: { port: 5196, strictPort: true } });
const browser = await chromium.launch({ args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] }), med = a => [...a].sort((x, y) => x - y)[a.length >> 1], time = {};
for (const n of [200, 1000]) for (let round = 0; round < 7; round++) for (const k of round % 2 ? [...KITS].reverse() : KITS) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await p.goto(`http://localhost:5196/${k}/${k}.html?n=${n}`); await p.waitForFunction('window.mounted', null, { timeout: 60000 });
  const r = await p.evaluate(async () => {
    // Elements inside shadow roots count too, so web components are not flattered.
    const count = root => [...root.querySelectorAll('*')].reduce((n, e) => n + 1 + (e.shadowRoot ? count(e.shadowRoot) : 0), 0);
    window.gc?.(); await new Promise(r => setTimeout(r, 50)); window.gc?.();
    return { mount: window.mounted, nodes: count(document), heap: performance.memory?.usedJSHeapSize / 1048576 };
  });
  for (const [m, v] of Object.entries(r)) ((time[`${m} ${n}`] ??= {})[k] ??= []).push(v);
  await p.close();
}
const result = { date: new Date().toISOString().slice(0, 10), browser: `Chromium ${browser.version()}`, versions: Object.fromEntries(['antd', '@mui/material', 'react', 'react-dom'].map(p => [p, JSON.parse(readFileSync(join(root, '..', 'node_modules', p, 'package.json'))).version])), harborkit: JSON.parse(readFileSync(join(root, '../../../package.json'))).version,
  sizes: Object.fromEntries(Object.entries(sizes).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([m, x]) => [m, +x.toFixed(1)]))])),
  runtime: Object.fromEntries(Object.entries(time).map(([m, v]) => [m, Object.fromEntries(Object.entries(v).map(([k, a]) => [k, +med(a).toFixed(1)]))])) };
console.log(JSON.stringify(result, null, 2));
writeFileSync(join(root, '../../../site/bench.json'), JSON.stringify(result, null, 2));
await browser.close(); await new Promise(r => srv.httpServer.close(r)); process.exit(0);
