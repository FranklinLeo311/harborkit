import { build } from 'esbuild';
import { execSync } from 'node:child_process';
import { globSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { brotliCompressSync, gzipSync } from 'node:zlib';
rmSync('dist', { recursive: true, force: true });
// CSS lives in template strings here, so shrink it before the JavaScript is minified.
const tightCss = { name: 'tight-css', setup(b) {
  b.onLoad({ filter: /src[\\/]ui[\\/]\w+\.ts$/ }, a => ({ loader: 'ts', contents: readFileSync(a.path, 'utf8').replace(/`[^`]*\{[^`]*:[^`]*\}[^`]*`/g, s => (/[;{][a-z-]+:[^`]*\}/.test(s) && !s.includes('=>') && !s.includes('<') ? s.replace(/\n\s*/g, '') : s)) }));
} };
const base = { bundle: true, minify: true, target: 'es2022', jsx: 'automatic', charset: 'ascii' }, external = ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime'], client = { js: '"use client";' };
for (const [name, entry] of [['react', 'src/react/index.ts'], ['core', 'src/core/index.ts'], ['native', 'src/native/index.ts']])
  for (const format of ['esm', 'cjs']) await build({ ...base, entryPoints: [entry], outfile: `dist/${name}/index.${format === 'esm' ? 'js' : 'cjs'}`, format, external, banner: name === 'react' ? client : {} });
await build({ ...base, entryPoints: ['src/styles.css'], outfile: 'dist/styles.css' });
// Components: separate files that share their common code, so a page loads only what it imports.
const PARTS = ['index', 'display', 'inputs', 'choices', 'select', 'date', 'overlays', 'navigation', 'appearance', 'layout', 'shell', 'code', 'data', 'pickers', 'form', 'guide', 'more', 'icons', 'extra', 'app', 'json', 'review'];
await build({ ...base, plugins: [tightCss], entryPoints: [...PARTS.map(p => `src/ui/${p}.ts`), 'src/ui/react.ts'], outdir: 'dist/ui', format: 'esm', splitting: true, chunkNames: 'shared-[hash]', external });
for (const n of ['index', 'react']) await build({ ...base, plugins: [tightCss], entryPoints: [`src/ui/${n}.ts`], outfile: `dist/ui/${n}.cjs`, format: 'cjs', external });
writeFileSync('dist/ui/react.js', '"use client";' + readFileSync('dist/ui/react.js', 'utf8'));
await build({ ...base, plugins: [tightCss], entryPoints: ['src/ui/index.ts'], outfile: 'dist/harborkit.js', format: 'iife', globalName: 'HarborKit' });
// The grid element carries Preact instead of React, so it runs on any page.
const alias = { react: 'preact/compat', 'react-dom': 'preact/compat', 'react-dom/client': 'preact/compat/client', 'react/jsx-runtime': 'preact/jsx-runtime' }, grid = { ...base, entryPoints: ['src/ui/grid.tsx'], alias };
const gridCss = { name: 'css', setup(b) { b.onResolve({ filter: /\?inline$/ }, () => ({ path: 'grid-css', namespace: 'css' })); b.onLoad({ filter: /./, namespace: 'css' }, () => ({ loader: 'text', contents: readFileSync('dist/styles.css', 'utf8') })); } };
await build({ ...grid, plugins: [gridCss], outfile: 'dist/ui/grid.js', format: 'esm' });
await build({ ...grid, plugins: [gridCss], outfile: 'dist/harborkit-grid.js', format: 'iife' });
execSync('npx tsc -p tsconfig.build.json', { stdio: 'inherit' });
// Full file names in the type files, so every TypeScript module setting can follow them.
for (const f of globSync('dist/**/*.d.ts')) writeFileSync(f, readFileSync(f, 'utf8').replace(/(from |import\(|import )(['"])(\.[^'"]*)\2/g, (_, pre, q, path) => {
  const dir = statSync(join(dirname(f), path), { throwIfNoEntry: false })?.isDirectory();
  return `${pre}${q}${path}${dir ? '/index' : ''}.js${q}`;
}));
/** Bytes a page downloads for one entry: the file and every shared file it imports. */
const total = (f, seen = new Set()) => { if (seen.has(f)) return []; seen.add(f); const s = readFileSync(f, 'utf8'); return [readFileSync(f), ...[...s.matchAll(/(?:from|import)\s*"(\.\/[^"]+)"/g)].flatMap(m => total(join(dirname(f), m[1]), seen))]; };
const kb = n => (n / 1024).toFixed(1).padStart(6);
console.log('                        raw   gzip  brotli  (kB)');
for (const f of ['react/index.js', 'core/index.js', 'native/index.js', 'styles.css', ...PARTS.map(p => `ui/${p}.js`), 'ui/react.js', 'ui/grid.js', 'harborkit.js', 'harborkit-grid.js']) { const p = total(join('dist', f)), sum = g => p.reduce((n, b) => n + g(b).length, 0); console.log(f.padEnd(20), kb(sum(b => b)), kb(sum(gzipSync)), kb(sum(brotliCompressSync))); }
