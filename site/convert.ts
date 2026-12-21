// Turns an example's HTML into the same example for React, Vue and Angular, using the API read from the source.
import type { Example } from './content';

export interface ApiProp { name: string; attr: string; kind: string; type: string; def?: string; doc: string }
export interface ApiElement { tag: string; cls: string; file: string; react: string | null; doc: string; field: boolean; props: ApiProp[]; events: { name: string; react: string }[]; methods: { name: string; doc: string; sig: string }[]; getters: { name: string; doc: string; type: string }[]; slots: string[]; parts: string[] }
export interface Api { elements: Record<string, ApiElement>; functions: { name: string; file: string; doc: string; sig: string }[]; types: Record<string, string[]> }

const VOID = new Set(['img', 'input', 'br', 'hr', 'meta', 'link', 'source', 'col', 'wbr']);
const IDENT = /^[A-Za-z_$][\w$]*$/;
const camel = (s: string) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

/** A JSON value printed as a short JavaScript literal: single quotes, bare keys. */
export function literal(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(literal).join(', ')}]`;
  if (v && typeof v === 'object') { const e = Object.entries(v); return e.length ? `{ ${e.map(([k, x]) => `${IDENT.test(k) ? k : `'${k}'`}: ${literal(x)}`).join(', ')} }` : '{}'; }
  if (typeof v === 'string') return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  return String(v);
}

function parse(html: string): Node[] { const t = document.createElement('template'); t.innerHTML = html; return [...t.content.childNodes]; }
const json = (s: string) => { try { return { ok: true, v: JSON.parse(s) }; } catch { return { ok: false, v: s }; } };

type Out = { lines: string[] };
/** Prints nodes as markup with a per-dialect attribute and text printer. Short elements stay on one line. */
function print(nodes: Node[], depth: number, out: Out, attrs: (el: Element) => string[], text: (s: string) => string, name: (el: Element) => string, selfClose: boolean) {
  const pad = '  '.repeat(depth);
  for (const n of nodes) {
    if (n.nodeType === Node.TEXT_NODE) { const s = n.textContent!.replace(/\s+/g, ' ').trim(); if (s) out.lines.push(pad + text(s)); continue; }
    if (n.nodeType !== Node.ELEMENT_NODE) continue;
    const el = n as Element, tag = name(el), a = attrs(el), open = `<${tag}${a.length ? ' ' + a.join(' ') : ''}`;
    const kids = [...el.childNodes].filter(c => c.nodeType === Node.ELEMENT_NODE || c.textContent!.trim());
    if (VOID.has(el.localName)) { out.lines.push(pad + open + (selfClose ? ' />' : '>')); continue; }
    if (!kids.length) { out.lines.push(pad + (selfClose ? `${open} />` : `${open}></${tag}>`)); continue; }
    if (kids.length === 1 && kids[0].nodeType === Node.TEXT_NODE && (open.length + kids[0].textContent!.length) < 110) { out.lines.push(`${pad}${open}>${text(kids[0].textContent!.replace(/\s+/g, ' ').trim())}</${tag}>`); continue; }
    out.lines.push(pad + open + '>'); print(kids, depth + 1, out, attrs, text, name, selfClose); out.lines.push(`${pad}</${tag}>`);
  }
}

const styleObject = (s: string) => `{{ ${s.split(';').map(p => p.trim()).filter(Boolean).map(p => { const i = p.indexOf(':'), k = p.slice(0, i).trim(), v = p.slice(i + 1).trim(); const key = k.startsWith('--') ? `'${k}'` : camel(k); return `${key}: ${/^-?\d+(\.\d+)?$/.test(v) ? v : literal(v)}`; }).join(', ')} }${/(^|;)\s*--/.test(s) ? ' as React.CSSProperties' : ''}}`;
const NATIVE_REACT: Record<string, string> = { class: 'className', for: 'htmlFor', tabindex: 'tabIndex', readonly: 'readOnly', maxlength: 'maxLength', colspan: 'colSpan', autofocus: 'autoFocus' };

export function toReact(html: string, api: Api): string {
  const used = new Set<string>(), nodes = parse(html);
  const name = (el: Element) => { const e = api.elements[el.localName]; if (e?.react) { used.add(e.react); return e.react; } return el.localName; };
  const attrs = (el: Element) => [...el.attributes].map(({ name: n, value: v }) => {
    if (n === 'style') return `style=${styleObject(v)}`;
    const e = api.elements[el.localName], p = e?.props.find(q => q.attr === n);
    if (!e) return `${NATIVE_REACT[n] ?? n}=${literal(v).replace(/^'|'$/g, '"').replace(/\\'/g, "'")}`.replace(/^(\w+)=""$/, '$1');
    if (!p) { if (n === 'wide') return 'wide'; return n === 'class' ? `className="${v}"` : n === 'tabindex' ? `tabIndex={${v}}` : `${n}="${v}"`; }
    const emitsChange = e.events.some(x => x.name === 'change');
    const prop = n === 'value' && emitsChange ? 'defaultValue' : n === 'checked' && emitsChange ? 'defaultChecked' : p.name;
    if (p.kind === 'b') return v === 'false' ? `${prop}={false}` : prop;
    if (p.kind === 'n' && v.trim() !== '' && !isNaN(+v)) return `${prop}={${+v}}`;
    if (p.kind === 'j') { const j = json(v); if (j.ok && typeof j.v !== 'string') return `${prop}={${literal(j.v)}}`; }
    return `${prop}="${v.replace(/"/g, '&quot;')}"`;
  });
  const text = (s: string) => s.replace(/[{}<>]/g, c => `{'${c}'}`);
  const out: Out = { lines: [] }, roots = nodes.filter(n => n.nodeType === Node.ELEMENT_NODE || n.textContent!.trim());
  print(nodes, roots.length > 1 ? 3 : 2, out, attrs, text, name, true);
  const body = roots.length > 1 ? ['    <>', ...out.lines, '    </>'] : out.lines;
  const fromKit = [...used].filter(u => u !== 'DataGrid').sort();
  return [fromKit.length ? `import { ${fromKit.join(', ')} } from 'harborkit/react';` : `import 'harborkit';`, '', 'export default function Example() {', '  return (', ...body, '  );', '}'].join('\n');
}

export function toVue(html: string, api: Api): string {
  const attrs = (el: Element) => [...el.attributes].map(({ name: n, value: v }) => {
    const p = api.elements[el.localName]?.props.find(q => q.attr === n);
    if (p?.kind === 'j') { const j = json(v); if (j.ok && typeof j.v !== 'string') return `:${n}="${literal(j.v).replace(/"/g, '&quot;')}"`; }
    if (p?.kind === 'n' && v.trim() !== '' && !isNaN(+v)) return `:${n}="${+v}"`;
    return v === '' ? n : `${n}="${v.replace(/"/g, '&quot;')}"`;
  });
  const out: Out = { lines: [] }; print(parse(html), 1, out, attrs, s => s.replace(/\{\{/g, '{ {'), el => el.localName, false);
  return ['<script setup>', "// vite.config: vue({ template: { compilerOptions: { isCustomElement: tag => tag.startsWith('hk-') } } })", `import 'harborkit';${html.includes('<hk-grid') ? "\nimport 'harborkit/grid';" : ''}`, '</script>', '', '<template>', ...out.lines, '</template>'].join('\n');
}

export function toAngular(html: string, api: Api): string {
  const attrs = (el: Element) => [...el.attributes].map(({ name: n, value: v }) => {
    const p = api.elements[el.localName]?.props.find(q => q.attr === n);
    if (p?.kind === 'j') { const j = json(v); if (j.ok && typeof j.v !== 'string') return `[${p.name}]="${literal(j.v).replace(/"/g, '&quot;')}"`; }
    if (p?.kind === 'n' && v.trim() !== '' && !isNaN(+v)) return `[${p.name}]="${+v}"`;
    return v === '' ? n : `${n}="${v.replace(/"/g, '&quot;')}"`;
  });
  const text = (s: string) => s.replace(/[{}@]/g, c => `&#${c.charCodeAt(0)};`);
  const out: Out = { lines: [] }; print(parse(html), 3, out, attrs, text, el => el.localName, false);
  const tpl = out.lines.join('\n').replace(/[`\\]/g, c => '\\' + c).replace(/\$\{/g, '\\${');
  return [`import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';`, `import 'harborkit';${html.includes('<hk-grid') ? "\nimport 'harborkit/grid';" : ''}`, '', '@Component({', "  selector: 'app-example',", '  standalone: true,', '  schemas: [CUSTOM_ELEMENTS_SCHEMA],', '  template: `', tpl, '  `,', '})', 'export class ExampleComponent {}'].join('\n');
}

/** Plain HTML with a module script: `root.` becomes `document.` and `ui.x` becomes an import. */
export function toHtml(x: Example): string {
  const grid = x.html.includes('<hk-grid') ? "\n  import 'harborkit/grid';" : '';
  if (!x.js) return `${x.html}\n\n<script type="module">\n  import 'harborkit';${grid}\n</script>`;
  const names = [...new Set([...x.js.matchAll(/\bui\.(\w+)/g)].map(m => m[1]))].sort();
  const js = x.js.replace(/\broot\./g, 'document.').replace(/\bui\.(\w+)/g, '$1');
  return `${x.html}\n\n<script type="module">\n  import ${names.length ? `{ ${names.join(', ')} } from ` : ''}'harborkit';${grid}\n${js.split('\n').map(l => (l ? '  ' + l : l)).join('\n')}\n</script>`;
}

/** Every code version of one example; Vue and Angular only for examples without a script. */
export function versions(x: Example, api: Api): { id: string; label: string; lang: string; code: string }[] {
  const list = [{ id: 'html', label: 'HTML', lang: 'html', code: toHtml(x) }, { id: 'react', label: 'React', lang: 'tsx', code: x.react ?? toReact(x.html, api) }];
  if (!x.js) list.push({ id: 'vue', label: 'Vue', lang: 'html', code: toVue(x.html, api) }, { id: 'angular', label: 'Angular', lang: 'ts', code: toAngular(x.html, api) });
  return list;
}
