// Installs the packed tarball in an empty project and uses it as a customer would. Run `npm run build` first.
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'hk-consumer-')), run = (c, cwd = dir) => execSync(c, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
try {
  const tgz = run(`npm pack --silent --pack-destination "${dir}"`, process.cwd()).trim().split('\n').pop();
  writeFileSync(join(dir, 'package.json'), '{"name":"consumer","private":true,"type":"module"}');
  writeFileSync(join(dir, 'a.tsx'), `import { DataGrid, type Column } from 'harborkit/grid/react';\nimport { Button, Input, Select } from 'harborkit/react';\nimport { setTheme, type HkSelect } from 'harborkit';\nimport 'harborkit/date';\nimport 'harborkit/grid';\nimport { GridStore } from 'harborkit/grid/core';\nimport 'harborkit/styles.css';\nimport { nativeTheme } from 'harborkit/native';\nexport const rn: number = nativeTheme({ accent: '#123456' }, 'dark').controlHeight;\nexport const P = () => <Button prefix="x" />;\nconst c: Column<{ id: number }>[] = [{ key: 'id', type: 'number' }];\nexport const A = () => <DataGrid rows={[{ id: 1 }]} columns={c} />;\nexport const n: number = new GridStore({ columns: c }).count;\nexport const B = () => <><Select multiple options={['a']} value={['a']} onChange={v => v} /><Button variant="soft">Go</Button></>;\nexport const v = (s: HkSelect) => { s.options = ['x']; setTheme({ accent: '#123456' }); };\n// @ts-expect-error unknown variants must be rejected\nexport const C = () => <Button variant="huge" />;\n// @ts-expect-error unknown column types must be rejected, which proves the types are really loaded\nexport const bad: Column = { key: 'x', type: 'nope' };\n`);
  writeFileSync(join(dir, 's.cjs'), `const bad = []; console.error = (...a) => bad.push(a.join(' '));\nconst { renderToString } = require('react-dom/server'), React = require('react'), { DataGrid } = require('harborkit/grid/react'), ui = require('harborkit/react'); require('harborkit');\nif (!renderToString(React.createElement(ui.Button, null, 'Go')).includes('<hk-button>Go')) process.exit(1);\nif (!renderToString(React.createElement(DataGrid, { rows: [{ id: 1 }], columns: [{ key: 'id' }] })).includes('hk-scroller') || bad.length) { process.stdout.write(bad.join('\\n')); process.exit(1); }`);
  for (const react of ['18', '19']) {
    run(`npm i ./${tgz} react@${react} react-dom@${react} @types/react@${react} typescript@5.9`);
    for (const m of ['esnext --moduleResolution bundler', 'nodenext --moduleResolution nodenext']) run(`npx tsc --noEmit --strict --jsx react-jsx --target es2022 --module ${m} a.tsx`);
    run('node s.cjs'); run(`node -e "Promise.all(['harborkit','harborkit/react','harborkit/select','harborkit/grid'].map(x => import(x)))"`); run(`node -e "import('harborkit/grid/core').then(m => { if (!m.GridStore) process.exit(1) })"`); run(`node -e "if (require('harborkit/native').nativeTheme().colors.accent !== '#1d6b57') process.exit(1); import('harborkit/native').then(m => { if (m.nativeTheme({ mode: 'dark' }).mode !== 'dark') process.exit(1) })"`);
    console.log(`React ${react}: types (bundler, nodenext), CommonJS, ES module and server rendering work`);
  }
} catch (e) { console.error(e.stdout || e.message); process.exitCode = 1; } finally { rmSync(dir, { recursive: true, force: true }); }
