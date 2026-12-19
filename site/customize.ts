// Live code for an example: the code tabs follow what people do in the demo, and the Customize panel
// changes any element's properties, style and animation, writing each change back into the code.
import api from 'virtual:api';
import { ANIMATIONS, THEME_SPEC, iconNames } from '../src/ui/base';
import type { ApiElement, ApiProp } from './convert';
import { h } from './util';

const isHk = (e: Element) => e.localName.startsWith('hk-') && !!api.elements[e.localName];
const hkIn = (root: ParentNode) => [...root.querySelectorAll('*')].filter(isHk);

/** Markup that keeps the example's own layout, with attributes written the way people write them. */
export function serialize(tpl: HTMLTemplateElement): string {
  return tpl.innerHTML
    .replace(/ ([\w-]+)=""/g, ' $1')
    .replace(/ ([\w-]+)="([^"]*&quot;[^"]*)"/g, (all, k, v) => (v.includes("'") ? all : ` ${k}='${v.replace(/&quot;/g, '"')}'`));
}

/** Keeps a parsed copy of the example's markup in step with the live elements. */
export class LiveSource {
  tpl = document.createElement('template'); map = new Map<Element, Element>(); changed = false; private box?: HTMLElement;
  constructor(public html: string, private onChange: (html: string) => void) { this.tpl.innerHTML = html; }
  /** Call right after the markup is drawn, before the example's script runs. */
  bind(box: HTMLElement) {
    const live = hkIn(box), src = hkIn(this.tpl.content); this.map.clear();
    if (live.length !== src.length) return;
    live.forEach((el, i) => this.map.set(el, src[i]));
    if (this.box === box) return; this.box = box;
    // Values people choose: `change` from every field, `currencychange` from a number with a currency picker.
    for (const type of ['change', 'currencychange']) box.addEventListener(type, e => { const el = e.composedPath().find(n => n instanceof Element && this.map.has(n)) as Element | undefined; if (el) this.follow(el); });
  }
  elements() { return [...this.map.keys()]; }
  /** After someone used the element: copy its current value into the code. */
  follow(el: Element) {
    const e = api.elements[el.localName], any = el as any; if (!e) return;
    const check = e.props.some(q => q.name === 'checked');
    for (const k of ['value', 'checked', 'page', 'current', 'index', 'position', 'open', 'currency']) {
      const p = e.props.find(q => q.name === k); if (!p || (check && k === 'value')) continue;
      const v = any[k]; this.write(el, p, p.kind === 'b' ? !!v : v, true);
    }
    this.emit();
  }
  /** Write one property into the code (and, unless `codeOnly`, onto the element). */
  write(el: Element, p: ApiProp, v: any, codeOnly = false) {
    const src = this.map.get(el); if (!src) return; const any = el as any;
    if (!codeOnly) any[p.name] = v;
    if (p.kind === 'b') { if (v) src.setAttribute(p.attr, ''); else src.removeAttribute(p.attr); }
    else if (v === undefined || v === null || v === '' || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)) src.removeAttribute(p.attr);
    else src.setAttribute(p.attr, typeof v === 'object' ? JSON.stringify(v) : String(v));
  }
  emit() { const html = serialize(this.tpl); this.changed = html !== this.html; this.onChange(html); }
}

// ---- the panel ----------------------------------------------------------------
const STYLE_KEYS = ['accent', 'onAccent', 'text', 'muted', 'surface', 'line', 'edge', 'danger', 'radius', 'controlRadius', 'controlHeight', 'fontSize', 'font', 'shadow', 'duration'];
const literal = (type: string): string[] | null => {
  const t = type.replace(/\s*\|\s*undefined$/, '').trim();
  if (api.types[t]) return api.types[t];
  const parts = t.split('|').map(s => s.trim());
  return parts.length > 1 && parts.every(s => /^'[^']*'$/.test(s)) ? parts.map(s => s.slice(1, -1)).filter(Boolean) : null;
};
const label = (el: Element) => { const e = el as any, txt = (e.label || e.heading || e.text || e.name || el.textContent || '').trim().replace(/\s+/g, ' '); return `<${el.localName}>${txt ? ` ${txt.slice(0, 28)}${txt.length > 28 ? '…' : ''}` : ''}`; };

function control(p: ApiProp, value: any, set: (v: any) => void): HTMLElement {
  const opts = literal(p.type), common = { label: p.name, size: 'sm', 'data-prop': p.name, title: p.doc || undefined };
  let el: any;
  if (p.kind === 'b') { el = h('hk-switch', { ...common }); el.checked = !!value; el.addEventListener('change', (e: Event) => { if (e.target === el) set(el.checked); }); return el; }
  if (opts) { el = h('hk-select', { ...common, clearable: true, placeholder: p.def ? `Default (${p.def.replace(/'/g, '')})` : 'Default' }); el.options = opts; el.value = value ?? ''; }
  else if (/icon/i.test(p.name) && p.kind === 's') { el = h('hk-select', { ...common, searchable: true, clearable: true, placeholder: 'No icon' }); el.options = iconNames(); el.value = value ?? ''; }
  else if (p.kind === 'n' || (p.kind === 'j' && typeof value === 'number')) { el = h('hk-number', { ...common }); el.value = value ?? null; }
  else if (p.kind === 'j' || (p.kind === 'v' && value !== null && typeof value === 'object')) {
    el = h('hk-textarea', { ...common, rows: 2, class: 'json', hint: 'JSON' }); el.value = value === undefined || value === null ? '' : JSON.stringify(value);
    el.addEventListener('change', (e: Event) => { if (e.target !== el) return; const t = String(el.value).trim(); if (!t) { el.error = ''; return set(undefined); } try { const v = JSON.parse(t); el.error = ''; set(v); } catch { el.error = 'Not valid JSON yet'; } });
    return el;
  } else { el = h('hk-input', { ...common, clearable: true }); el.value = value ?? ''; }
  el.addEventListener('change', (e: Event) => { if (e.target === el) set(el.value); });
  return el;
}

export function customizer(src: LiveSource, demo: HTMLElement, onClose: () => void): HTMLElement {
  const els = src.elements(), panel = h('div', { class: 'cz', role: 'region', 'aria-label': 'Customize this example' });
  if (!els.length) { panel.append(h('p', { class: 'cz-none' }, 'This example builds its elements in code, so change them in the playground.')); return panel; }
  const pick = h('hk-select', { label: 'Element', size: 'sm', class: 'cz-pick' }) as any;
  pick.options = els.map((e, i) => ({ value: String(i), label: label(e) }));
  const picking = h('hk-button', { variant: 'outline', size: 'sm', icon: 'search', pressed: 'false' }, 'Pick in the demo');
  void onClose;
  const body = h('div', { class: 'cz-body' }), out = h('hk-code', { language: 'js', label: 'The same for every element of this kind', class: 'cz-code' }) as any;
  panel.append(h('p', { class: 'cz-lead' }, 'Changes show at once in the demo and in its code.'), h('div', { class: 'cz-top' }, pick, picking), body, out);
  // Start on the first real control rather than a layout wrapper.
  let cur: Element = els.find(e => !['hk-stack', 'hk-columns', 'hk-split', 'hk-form'].includes(e.localName)) ?? els[0];
  const props = (e: ApiElement) => e.props.filter(p => p.kind !== 'fn' && !(p as any).common && p.name !== 'name');
  const explain = () => {
    const e = api.elements[cur.localName], any = cur as any, srcEl = src.map.get(cur)!, defaults: Record<string, any> = {};
    for (const p of props(e)) if (p.name !== 'value' && srcEl.hasAttribute(p.attr) && p.kind !== 'j') defaults[p.name] = p.kind === 'b' ? true : p.kind === 'n' ? Number(srcEl.getAttribute(p.attr)) : srcEl.getAttribute(p.attr);
    const o: Record<string, any> = {}; if (Object.keys(defaults).length) o.defaults = defaults; if (any.theme && Object.keys(any.theme).length) o.theme = any.theme; if (any.styles) o.css = any.styles; if (any.animation) o.animation = any.animation;
    out.code = `import { customize } from 'harborkit';\n\n// Every <${cur.localName}> on the page starts like this one.\ncustomize('${cur.localName}', ${JSON.stringify(o, null, 2)});`;
  };
  const draw = () => {
    const e = api.elements[cur.localName], any = cur as any; body.replaceChildren();
    const tabs = h('hk-tabs', { class: 'cz-tabs' });
    const grid = h('div', { class: 'cz-grid' });
    for (const p of props(e)) grid.append(control(p, any[p.name], v => { src.write(cur, p, v); src.emit(); explain(); }));
    // Style: a theme for this element only, and CSS inside it.
    const style = h('div', { class: 'cz-grid' }), theme = { ...(any.theme ?? {}) };
    const setTheme = () => { const p = e.props.find(q => q.name === 'theme')!; src.write(cur, p, Object.keys(theme).length ? { ...theme } : undefined); src.emit(); explain(); };
    for (const k of STYLE_KEYS) {
      const f = (THEME_SPEC as any)[k]; if (!f) continue; let c: any;
      if (f.kind === 'color') { c = h('hk-color', { label: k, size: 'sm', placeholder: f.value }); c.value = theme[k] ?? ''; }
      else if (f.kind === 'number') { c = h('hk-number', { label: k, size: 'sm', min: f.min, max: f.max, step: f.step ?? 1, unit: f.unit ?? '', placeholder: String(f.value) }); c.value = theme[k] ?? null; }
      else if (f.kind === 'choice') { c = h('hk-select', { label: k, size: 'sm', clearable: true, placeholder: `Default (${f.value})` }); c.options = f.options; c.value = theme[k] ?? ''; }
      else { c = h('hk-input', { label: k, size: 'sm', clearable: true, placeholder: 'Default' }); c.value = theme[k] ?? ''; }
      c.addEventListener('change', (ev: Event) => { if (ev.target !== c) return; const v = c.value; if (v === '' || v === null || v === undefined) delete theme[k]; else theme[k] = v; setTheme(); });
      style.append(c);
    }
    const css = h('hk-textarea', { label: 'Your own CSS inside this element', rows: 3, class: 'json wide', hint: e.parts.length ? `Parts you can also style from outside with ::part(): ${e.parts.join(', ')}` : '', placeholder: e.parts.length ? `[part=${e.parts[0]}] { letter-spacing: .04em; }` : ':host { outline: 2px dashed hotpink; }' }) as any;
    css.value = any.styles ?? '';
    css.addEventListener('change', (ev: Event) => { if (ev.target !== css) return; src.write(cur, e.props.find(q => q.name === 'styles')!, css.value); src.emit(); explain(); });
    style.append(css);
    // Animation.
    const anim = h('div', { class: 'cz-grid' }), name = h('hk-select', { label: 'Animation', size: 'sm', clearable: true, placeholder: 'None' }) as any;
    name.options = Object.keys(ANIMATIONS); name.value = any.animation ?? '';
    const play = h('hk-button', { size: 'sm', variant: 'outline', icon: 'play', onclick: () => any.play?.(name.value || undefined) }, 'Play');
    name.addEventListener('change', (ev: Event) => { if (ev.target !== name) return; src.write(cur, e.props.find(q => q.name === 'animation')!, name.value); src.emit(); explain(); any.play?.(); });
    const opens = (customElements.get(cur.localName) as any)?.opens;
    anim.append(name, h('div', { class: 'cz-play' }, play), h('p', { class: 'cz-note wide' }, opens ? 'This element plays its animation each time its panel opens. Open it to see.' : 'Plays when the element is added to the page, and when play() is called.'));
    tabs.append(h('hk-tab', { label: 'Properties', name: 'props' }, grid), h('hk-tab', { label: 'Style', name: 'style' }, style), h('hk-tab', { label: 'Animation', name: 'anim' }, anim));
    body.append(tabs); explain();
    demo.querySelectorAll('.cz-on').forEach(x => x.classList.remove('cz-on')); cur.classList.add('cz-on');
  };
  pick.value = String(els.indexOf(cur));
  pick.addEventListener('change', (e: Event) => { if (e.target !== pick) return; cur = els[+pick.value] ?? els[0]; draw(); });
  // Pick mode: hover outlines elements; a click chooses one instead of using it.
  let on = false;
  const hover = (e: Event) => { const el = e.composedPath().find(n => n instanceof Element && src.map.has(n)) as Element | undefined; demo.querySelectorAll('.cz-hover').forEach(x => x.classList.remove('cz-hover')); el?.classList.add('cz-hover'); };
  const choose = (e: Event) => { const el = e.composedPath().find(n => n instanceof Element && src.map.has(n)) as Element | undefined; if (!el) return; e.preventDefault(); e.stopPropagation(); cur = el; pick.value = String(els.indexOf(el)); draw(); stop(); };
  const stop = () => { on = false; picking.setAttribute('pressed', 'false'); demo.classList.remove('cz-picking'); demo.removeEventListener('pointerover', hover); demo.removeEventListener('click', choose, true); demo.querySelectorAll('.cz-hover').forEach(x => x.classList.remove('cz-hover')); };
  picking.addEventListener('click', () => { if (on) return stop(); on = true; picking.setAttribute('pressed', 'true'); demo.classList.add('cz-picking'); demo.addEventListener('pointerover', hover); demo.addEventListener('click', choose, true); });
  draw();
  (panel as any).cleanup = () => { stop(); demo.querySelectorAll('.cz-on').forEach(x => x.classList.remove('cz-on')); };
  return panel;
}
