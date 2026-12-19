// Checks every code version the docs site shows:
//  - React: all snippets are written to tests/snippets/react and type-checked with tsc against the real sources;
//  - Vue: every generated single-file component is compiled with vue/compiler-sfc (hk-* as custom elements);
//  - Angular: every generated template is parsed with @angular/compiler;
//  - HTML: every script block parses as a JavaScript module.
// Needs the docs site running: npm run site. Usage: node scripts/check-snippets.mjs [baseUrl]
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileTemplate, parse } from 'vue/compiler-sfc';
import { parseTemplate } from '@angular/compiler';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = process.argv[2] ?? 'http://localhost:5193/';
const browser = await chromium.launch(), page = await browser.newPage();
await page.goto(base + '#/');
await page.waitForFunction(() => window.__docs);
const all = await page.evaluate(() => window.__docs.pages.flatMap((p, i) => p.examples.map((x, j) => ({ page: p.id, ex: x.id, code: window.__docs.code(i, j) }))));
await browser.close();

const dir = path.join(root, 'tests/snippets'); rmSync(dir, { recursive: true, force: true }); mkdirSync(path.join(dir, 'react'), { recursive: true });
const problems = []; let react = 0, vue = 0, angular = 0, html = 0;
for (const { page: p, ex, code } of all) {
  const name = `${p}__${ex}`;
  for (const v of code) {
    if (v.id === 'react') { writeFileSync(path.join(dir, 'react', `${name}.tsx`), v.code); react++; }
    if (v.id === 'vue') {
      vue++;
      const { descriptor, errors } = parse(v.code, { filename: `${name}.vue` });
      if (errors.length) { problems.push(`vue ${name}: ${errors[0].message}`); continue; }
      const t = compileTemplate({ source: descriptor.template.content, filename: `${name}.vue`, id: name, compilerOptions: { isCustomElement: tag => tag.startsWith('hk-') } });
      if (t.errors.length) problems.push(`vue ${name}: ${t.errors[0].message ?? t.errors[0]}`);
      if (/resolveComponent\("hk-/.test(t.code)) problems.push(`vue ${name}: hk-* not treated as custom elements`);
    }
    if (v.id === 'angular') {
      angular++;
      const tpl = /template: `([\s\S]*)`,\n\}\)/.exec(v.code)?.[1];
      if (!tpl) { problems.push(`angular ${name}: no template`); continue; }
      const r = parseTemplate(tpl.replace(/\\([`\\$])/g, '$1'), `${name}.html`);
      if (r.errors?.length) problems.push(`angular ${name}: ${r.errors[0].msg}`);
    }
    if (v.id === 'html') {
      html++;
      for (const m of v.code.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)) {
        try { new Function(m[1].replace(/^\s*import\s[^;]+;/gm, '')); } catch (e) { problems.push(`html ${name}: ${e.message}`); }
      }
    }
  }
}
writeFileSync(path.join(dir, 'tsconfig.json'), JSON.stringify({
  compilerOptions: {
    target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler', jsx: 'react-jsx', strict: true, skipLibCheck: true, noEmit: true,
    lib: ['ES2023', 'DOM', 'DOM.Iterable'], types: [], baseUrl: '.',
    paths: { 'harborkit': ['../../src/ui/index.ts'], 'harborkit/react': ['../../src/ui/react.ts'], 'harborkit/grid/react': ['../../src/react/index.ts'], 'harborkit/*': ['../../src/ui/*.ts'] },
  },
  include: ['react', 'env.d.ts', '../../src/css.d.ts'],
}, null, 1));
writeFileSync(path.join(dir, 'env.d.ts'), "declare module 'harborkit/styles.css';\n");
let tsc = '';
try { execFileSync(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'), '-p', path.join(dir, 'tsconfig.json')], { encoding: 'utf8' }); }
catch (e) { tsc = (e.stdout || e.message).trim(); }
console.log(`React ${react} snippets type-checked, Vue ${vue} compiled, Angular ${angular} parsed, HTML ${html} scripts parsed`);
if (tsc) { const lines = tsc.split('\n'); console.log(`tsc: ${lines.filter(l => / error TS/.test(l)).length} errors\n` + lines.slice(0, 40).join('\n')); }
for (const p of problems) console.log(' - ' + p);
process.exit(tsc || problems.length ? 1 : 0);
