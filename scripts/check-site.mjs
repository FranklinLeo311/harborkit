// Checks every docs example against the API read from the source:
// unknown hk-* tags, unknown attributes, unknown slots, unknown events on elements found by id,
// duplicate ids on one page and missing React snippets for scripted examples.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildApi } from './api.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const api = buildApi(root);
api.elements = Object.values(api.elements);
const byTag = new Map(api.elements.map(e => [e.tag, e]));
const out = await build({ entryPoints: [path.join(root, 'site/content/index.ts')], bundle: true, write: false, format: 'esm', platform: 'node' });
const { PAGES } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));

const GLOBAL = new Set(['id', 'class', 'hidden', 'onclick', 'style', 'slot', 'title', 'role', 'tabindex', 'dir', 'lang', 'hidden', 'wide', 'part', 'inert']);
const NATIVE_EVENTS = new Set(['click', 'input', 'change', 'keydown', 'focus', 'blur', 'submit', 'toggle', 'pointerdown']);
const problems = [];
const ids = new Set();

for (const p of PAGES) {
  if (ids.has(p.id)) problems.push(`duplicate page id ${p.id}`);
  ids.add(p.id);
  for (const t of p.tags) if (!byTag.has(t)) problems.push(`${p.id}: tag list names unknown ${t}`);
  const seen = new Map();
  for (const x of p.examples) {
    const where = `${p.id} / ${x.title}`;
    if (x.js && !x.react) problems.push(`${where}: script without React version`);
    const html = x.demo ?? x.html;
    // walk tags with a parent stack to check slots
    const stack = [];
    const re = /<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/g;
    let m;
    while ((m = re.exec(html))) {
      const [, close, tag, attrs] = m;
      if (close) { const i = stack.lastIndexOf(tag); if (i >= 0) stack.length = i; continue; }
      const el = byTag.get(tag);
      if (tag.startsWith('hk-') && !el) problems.push(`${where}: unknown element <${tag}>`);
      const parent = stack.at(-1);
      for (const a of attrs.matchAll(/([^\s=]+)(?:=("[^"]*"|'[^']*'|[^\s>]+))?/g)) {
        const name = a[1], value = a[2]?.slice(1, -1);
        if (name === 'id') { const k = value; if (seen.has(k)) problems.push(`${where}: id ${k} also in ${seen.get(k)}`); seen.set(k, x.title); }
        if (name === 'slot' && parent?.startsWith('hk-')) {
          const pe = byTag.get(parent);
          if (pe && !pe.slots.includes(value)) problems.push(`${where}: <${parent}> has no slot "${value}" (has ${pe.slots.map(s => s || '(default)').join(', ')})`);
        }
        if (!el || GLOBAL.has(name) || name.startsWith('data-') || name.startsWith('aria-')) continue;
        if (!el.props.some(pr => pr.attr === name)) problems.push(`${where}: <${tag}> has no attribute "${name}"`);
        const pr = el.props.find(q => q.attr === name);
        if (pr && pr.kind === 'j' && value && /^[[{]/.test(value)) { try { JSON.parse(value); } catch { problems.push(`${where}: bad JSON in ${tag} ${name}`); } }
      }
      if (!['img', 'input', 'br', 'hr', 'meta', 'link', 'source'].includes(tag) && !m[4]) stack.push(tag);
    }
    // events and properties on elements fetched by id
    if (x.js) {
      const tagOf = new Map([...html.matchAll(/<(hk-[\w-]+)[^>]*\sid="([^"]+)"/g)].map(q => [q[2], q[1]]));
      const vars = new Map();
      for (const q of x.js.matchAll(/(?:const|let)\s+(\w+)\s*=\s*root\.querySelector\('#([\w-]+)'\)/g)) vars.set(q[1], tagOf.get(q[2]));
      const checkUse = (tag, ev, kind) => {
        const el = byTag.get(tag); if (!el) return;
        if (kind === 'event' && !NATIVE_EVENTS.has(ev) && !el.events.some(e => e.name === ev)) problems.push(`${where}: <${tag}> never emits "${ev}"`);
        if (kind === 'prop' && !el.props.some(p => p.name === ev) && !el.methods.some(p => p.name === ev) && !el.getters.some(p => p.name === ev) && !['addEventListener', 'querySelector', 'focus', 'remove', 'scrollIntoView', 'textContent', 'append'].includes(ev)) problems.push(`${where}: <${tag}> has no member "${ev}"`);
      };
      for (const q of x.js.matchAll(/root\.querySelector\('#([\w-]+)'\)\.(\w+)(?:\('(\w+)')?/g)) {
        const tag = tagOf.get(q[1]);
        if (q[2] === 'addEventListener') checkUse(tag, q[3], 'event'); else checkUse(tag, q[2], 'prop');
      }
      for (const [v, tag] of vars) for (const q of x.js.matchAll(new RegExp(`\\b${v}\\.(\\w+)(?:\\('(\\w+)')?`, 'g'))) {
        if (q[1] === 'addEventListener') checkUse(tag, q[2], 'event'); else checkUse(tag, q[1], 'prop');
      }
      for (const q of x.js.matchAll(/ui\.(\w+)/g)) if (!api.functions.some(f => f.name === q[1])) problems.push(`${where}: ui.${q[1]} is not exported`);
    }
  }
}

// Site code: <hk-x attr> in template strings and h('hk-x', { attr }) calls.
import { readFileSync, readdirSync } from 'node:fs';
for (const f of readdirSync(path.join(root, 'site')).filter(f => f.endsWith('.ts') && f !== 'vite.config.ts')) {
  const text = readFileSync(path.join(root, 'site', f), 'utf8');
  const check = (tag, name, where) => {
    const el = byTag.get(tag); if (!el) { problems.push(`site/${f}: unknown element <${tag}>`); return; }
    if (GLOBAL.has(name) || name.startsWith('data-') || name.startsWith('aria-') || name.startsWith('on') || name.startsWith('$')) return;
    if (!el.props.some(p => p.attr === name)) problems.push(`site/${f} ${where}: <${tag}> has no attribute "${name}"`);
  };
  for (const m of text.matchAll(/<(hk-[\w-]+)((?:\s+[\w-]+(?:=(?:"[^"]*"|'[^']*'))?)*)\s*>/g)) for (const a of m[2].matchAll(/([\w-]+)(?:=(?:"[^"]*"|'[^']*'))?/g)) check(m[1], a[1], 'markup');
  for (const m of text.matchAll(/h\('(hk-[\w-]+)',\s*\{([^}]*)\}/g)) for (const a of m[2].matchAll(/(?:^|,)\s*'?([\w-]+)'?\s*:/g)) check(m[1], a[1], 'h()');
}
console.log(`${PAGES.length} pages, ${PAGES.reduce((n, p) => n + p.examples.length, 0)} examples, ${problems.length} problems`);
for (const p of problems) console.log(' - ' + p);
const covered = new Set(PAGES.flatMap(p => p.tags));
const missing = api.elements.map(e => e.tag).filter(t => !covered.has(t) && !['hk-tab'].includes(t));
if (missing.length) console.log('elements without a page: ' + missing.join(', '));
process.exit(problems.length || missing.length ? 1 : 0);
