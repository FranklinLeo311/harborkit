// Converts every sample of the HarborQuery page to every database with the shipped copy of harborquery. Run: node scripts/check-queries.mjs
import { build } from 'esbuild'; import { readFileSync } from 'node:fs';
const b = await build({ entryPoints: ['site/content/queries.ts'], bundle: true, format: 'esm', write: false });
const { SAMPLES, SHOP, DATABASES, QUERY_VERSION } = await import('data:text/javascript;base64,' + Buffer.from(b.outputFiles[0].text).toString('base64'));
const HQ = new Function(readFileSync(`site/public/harborquery/harborquery-${QUERY_VERSION}.js`, 'utf8') + ';return HarborQuery')();
let bad = 0;
for (const s of SAMPLES) for (const { value: to } of DATABASES) {
  try { const r = HQ.convert(s.code, { from: s.from, to, schema: SHOP }), w = r.notes.filter(n => n.level === 'warning'); if (w.length && to === s.to) { bad++; console.log(`${s.id} -> ${to}: ${w.map(n => n.message).join('; ')}`); } if (process.argv[2] === s.id || (process.argv[2] === '--show' && to === s.to)) console.log(`\n--- ${s.id} -> ${to}\n${r.code}\n${r.notes.map(n => `[${n.level}] ${n.message}`).join('\n')}`); }
  catch (e) { bad++; console.log(`${s.id} -> ${to}: ${e.message}`); }
}
console.log(`${SAMPLES.length} samples x ${DATABASES.length} databases, ${bad} problems`); process.exitCode = bad ? 1 : 0;
