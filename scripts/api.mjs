// Reads src/ui and describes every element: properties, events, methods, slots and CSS parts.
// The docs site shows this, so its tables always match the code.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

const DIR = 'src/ui', LIFE = new Set(['connectedCallback', 'disconnectedCallback', 'attributeChangedCallback', 'formResetCallback', 'formDisabledCallback', 'constructor', 'refresh']);
const leading = n => { const m = /\/\*\*([\s\S]*?)\*\/\s*$/.exec(n.getSourceFile().text.slice(n.pos, n.getStart())); return m ? m[1].replace(/^\s*\* ?/gm, '').replace(/\s+/g, ' ').trim() : ''; };
const doc = n => leading(n) || ts.getJSDocCommentsAndTags(n).filter(ts.isJSDoc).map(d => (typeof d.comment === 'string' ? d.comment : (d.comment ?? []).map(c => c.text).join(''))).join(' ').replace(/\s+/g, ' ').trim();
const hidden = n => (ts.getCombinedModifierFlags(n) & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected | ts.ModifierFlags.Static)) !== 0 || n.name?.text?.startsWith('#');
const kebab = s => s.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);

export function buildApi(root = '.') {
  const classes = new Map(), consts = new Map(), tags = new Map(), functions = [], labels = new Set(), types = {};
  for (const f of readdirSync(join(root, DIR)).filter(f => f.endsWith('.ts') || f.endsWith('.tsx'))) {
    const text = readFileSync(join(root, DIR, f), 'utf8'), sf = ts.createSourceFile(f, text, ts.ScriptTarget.Latest, true), file = f.replace(/\.tsx?$/, '');
    for (const m of text.matchAll(/\bth?\('((?:[^'\\]|\\.)+)'/g)) labels.add(m[1].replace(/\\'/g, "'"));
    for (const m of text.matchAll(/define\('(hk-[\w-]+)',\s*(\w+)\)/g)) tags.set(m[1], m[2]);
    for (const m of text.matchAll(/Object\.entries\(\{([^}]+)\}\)\)\s*define\(`hk-\$\{\w+\}`/g)) for (const p of m[1].matchAll(/'?([\w-]+)'?:\s*(Hk\w+)/g)) tags.set(`hk-${p[1]}`, p[2]);
    sf.forEachChild(function visit(n) {
      if (ts.isTypeAliasDeclaration(n) && ts.isUnionTypeNode(n.type) && n.type.types.every(x => ts.isLiteralTypeNode(x) && ts.isStringLiteral(x.literal))) types[n.name.text] = n.type.types.map(x => x.literal.text);
      if (ts.isVariableStatement(n)) for (const d of n.declarationList.declarations) if (ts.isIdentifier(d.name) && d.initializer) consts.set(d.name.text, d.initializer);
      if (ts.isFunctionDeclaration(n) && n.name && ts.getCombinedModifierFlags(n) & ts.ModifierFlags.Export && doc(n)) functions.push({ name: n.name.text, file, doc: doc(n), sig: `${n.name.text}(${n.parameters.map(p => p.getText()).join(', ')})${n.type ? `: ${n.type.getText()}` : ''}` });
      if (ts.isClassDeclaration(n) && n.name) {
        const ext = n.heritageClauses?.find(h => h.token === ts.SyntaxKind.ExtendsKeyword)?.types[0].expression.getText(), members = { props: null, own: new Map(), methods: [], getters: [] };
        for (const m of n.members) {
          const name = m.name?.getText();
          if (ts.isPropertyDeclaration(m) && name === 'props' && ts.getCombinedModifierFlags(m) & ts.ModifierFlags.Static) members.props = m.initializer;
          else if (ts.isPropertyDeclaration(m) && !hidden(m) && m.type) members.own.set(name.replace(/\?$/, ''), { type: m.type.getText().replace(/\s+/g, ' '), doc: doc(m), fn: !!m.questionToken });
          else if (ts.isMethodDeclaration(m) && !hidden(m) && !LIFE.has(name)) members.methods.push({ name, doc: doc(m), sig: `${name}(${m.parameters.map(p => p.getText()).join(', ')})` });
          else if (ts.isPropertyDeclaration(m) && !hidden(m) && m.initializer && !(ts.getCombinedModifierFlags(m) & (ts.ModifierFlags.Static | ts.ModifierFlags.Ambient))) members.getters.push({ name, doc: doc(m), type: ts.isStringLiteral(m.initializer) ? 'string' : ts.isNumericLiteral(m.initializer) ? 'number' : '' });
          else if (ts.isGetAccessor(m) && !hidden(m)) members.getters.push({ name, doc: doc(m), type: m.type?.getText() ?? '' });
        }
        classes.set(n.name.text, { name: n.name.text, file, ext, doc: doc(n), text: n.getText(), ...members });
      }
    });
  }
  const chain = c => { const out = []; for (let k = classes.get(c); k; k = classes.get(k.ext)) out.push(k); return out; };
  const unwrap = e => { while (e && (ts.isAsExpression(e) || ts.isParenthesizedExpression(e) || ts.isSatisfiesExpression?.(e))) e = e.expression; return e; };
  const readProps = e => {
    e = unwrap(e); const out = new Map(); if (!e) return out;
    if (ts.isIdentifier(e)) return readProps(consts.get(e.text));
    if (ts.isPropertyAccessExpression(e) && e.name.text === 'props') return propsOf(e.expression.getText());
    if (!ts.isObjectLiteralExpression(e)) return out;
    for (const p of e.properties) {
      if (ts.isSpreadAssignment(p)) for (const [k, v] of readProps(p.expression)) out.set(k, v);
      else if (ts.isPropertyAssignment(p) && ts.isArrayLiteralExpression(p.initializer)) { const [kind, def] = p.initializer.elements; out.set(p.name.getText().replace(/['"]/g, ''), { kind: kind.getText().replace(/['"]/g, ''), def: def ? def.getText() : undefined }); }
    }
    return out;
  };
  const propsOf = c => { for (const k of chain(c)) if (k.props) return readProps(k.props); return new Map(); };
  const reactNames = new Map([...readFileSync(join(root, DIR, 'react.ts'), 'utf8').matchAll(/(\w+) = wrap<[^>]+>\('(hk-[\w-]+)'\)/g)].map(m => [m[2], m[1]]));
  // event names: emit('x'), emit(a ? 'x' : 'y'), emit(why) where why: 'x' | 'y', and say('x') in the grid element
  const emitted = all => [...all.matchAll(/this\.(?:emit|say)\(([^,)]+)/g)].flatMap(m => {
    const q = [...m[1].matchAll(/'(\w+)'/g)].map(x => x[1]); if (q.length) return q;
    const id = m[1].trim(), t = all.match(new RegExp(`\\b${id}: ((?:'\\w+'(?: \\| )?)+)`)); return t ? [...t[1].matchAll(/'(\w+)'/g)].map(x => x[1]) : [];
  });
  const KIND = { s: 'string', n: 'number', b: 'boolean', v: 'string', j: 'object' };
  const elements = {};
  for (const [tag, cls] of [...tags].sort()) {
    const ch = chain(cls), c = ch[0]; if (!c) continue;
    const find = k => { for (const x of ch) if (x.own.has(k)) return x.own.get(k); };
    const props = [...propsOf(cls)].map(([name, { kind, def }]) => { const d = find(name); return { name, attr: kebab(name), kind, type: (d?.type ?? KIND[kind]).replace(/ \| undefined$/, ''), def: def ?? (kind === 'b' ? 'false' : undefined), doc: d?.doc ?? '' }; });
    for (const x of ch) for (const [name, d] of x.own) if (d.fn && !props.some(p => p.name === name)) props.push({ name, attr: null, kind: 'fn', type: d.type, doc: d.doc });
    if (ch.some(x => x.name === 'Hk')) for (const [name, kind] of [['theme', 'j'], ['animation', 's'], ['styles', 's']]) if (!props.some(p => p.name === name)) { const d = find(name); props.push({ name, attr: name, kind, type: d?.type ?? '', doc: d?.doc ?? '', common: true }); }
    const all = ch.map(x => x.text).join('\n'), field = ch.some(x => x.name === 'Field'), seen = new Set();
    const events = [...new Set([...(field ? ['input', 'change'] : []), ...emitted(all)])].map(name => ({ name, react: `on${name.replace(/^./, s => s.toUpperCase()).replace('change', name === 'valueschange' ? 'Change' : 'change').replace('Valueschange', 'ValuesChange').replace('Beforeclose', 'BeforeClose')}` }));
    const methods = ch.flatMap(x => x.methods).filter(m => !seen.has(m.name) && seen.add(m.name)), getters = ch.flatMap(x => x.getters).filter(g => !['p', 'root'].includes(g.name) && !seen.has(g.name) && seen.add(g.name));
    const slots = [...new Set([...all.matchAll(/<slot(?: name="([\w-]+)")?>/g)].map(m => m[1] ?? '').concat(/h\('slot'\)/.test(all) ? [''] : []))];
    const parts = [...new Set([...all.matchAll(/part[=:]\s*["']([\w-]+)["']/g)].map(m => m[1]))];
    elements[tag] = { tag, cls, file: c.file, react: reactNames.get(tag) ?? null, doc: c.doc, field, props, events, methods, getters, slots, parts };
  }
  const pub = new Set(['setTheme', 'setLabels', 'registerIcons', 'iconNames', 'toast', 'confirm', 'tokenize', 'dedent', 'parseTime', 'customize', 'animate', 'define']);
  return { elements, functions: functions.filter(f => pub.has(f.name)), labels: [...labels].sort(), types };
}
if (process.argv[1]?.endsWith('api.mjs')) { const a = buildApi(); writeFileSync(process.argv[2] ?? 'dist/api.json', JSON.stringify(a, null, 1)); console.log(Object.keys(a.elements).length, 'elements,', a.functions.length, 'functions'); }
