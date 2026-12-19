import { h } from '../src/ui/base';
import { toast } from '../src/ui';
export { h };

export const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
/** Inline text: `code`, **bold**, *italic* and [links](#/x). Everything else is escaped. */
export const fmt = (s: string) => {
  // Code spans first, kept aside so * and [ ] inside them stay as written.
  const codes: string[] = [];
  return esc(s)
    .replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`)
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>')
    .replace(/\[([^\]]+)\]\((#\/[^)\s]*|https:\/\/[^)\s]+)\)/g, (_, t, u) => `<a href="${u}"${u.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`)
    .replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[+i]}</code>`);
};

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** An element from an HTML string (trusted, site-authored). */
export function html(markup: string): HTMLElement { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstElementChild as HTMLElement; }

export async function copy(text: string, what = 'Copied') {
  try { await navigator.clipboard.writeText(text); toast(what, { tone: 'good' }); } catch { toast('Could not copy. Select the text and press Ctrl+C.', { tone: 'warn' }); }
}

/** Heading with an id and a link sign that copies its address. */
export function heading(level: 2 | 3, id: string, text: string): HTMLElement {
  const el = h(`h${level}`, { id, class: 'hd' }, text);
  el.append(h('a', { class: 'hl', href: `#${id}`, 'aria-label': `Link to ${text}`, onclick: (e: Event) => { e.preventDefault(); const url = deepLink(id); history.replaceState(null, '', url); copy(url, 'Link copied'); } }, '#'));
  return el;
}

/** Address of a section on the current page: `#/components/button/<id>`. */
export const deepLink = (id: string) => location.href.split('#')[0] + location.hash.split('/').slice(0, 3).join('/') + '/' + id;

/** A table from rows of HTML strings. */
export function table(head: string[], rows: string[][], cls = ''): HTMLElement {
  return html(`<div class="tw"><table class="${cls}"><thead><tr>${head.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
}

/** A tiny Markdown renderer for the changelog and the guides: headings, lists, code blocks, paragraphs. */
export function markdown(md: string): DocumentFragment {
  const f = document.createDocumentFragment(); const lines = md.replace(/\r/g, '').split('\n'); let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (l.startsWith('```')) { const lang = l.slice(3).trim(), buf: string[] = []; i++; while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]); i++; const c = h('hk-code', { language: lang || 'sh' }); (c as any).code = buf.join('\n'); f.append(c); continue; }
    const m = /^(#{1,4})\s+(.*)/.exec(l); if (m) { const n = Math.min(4, m[1].length + 1); f.append(n <= 3 ? heading(n as 2 | 3, slug(m[2]), m[2]) : html(`<h4>${fmt(m[2])}</h4>`)); i++; continue; }
    if (/^\s*[-*]\s+/.test(l)) { const ul = h('ul'); while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { const li = h('li'); li.innerHTML = fmt(lines[i].replace(/^\s*[-*]\s+/, '')); ul.append(li); i++; } f.append(ul); continue; }
    if (!l.trim()) { i++; continue; }
    const buf: string[] = []; while (i < lines.length && lines[i].trim() && !/^(#|```|\s*[-*]\s)/.test(lines[i])) buf.push(lines[i++]);
    const p = h('p'); p.innerHTML = fmt(buf.join(' ')); f.append(p);
  }
  return f;
}

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Demo boxes lay children out in a wrapping row; block-level children (cards, grids, stacks) take the full width. */
export function markFull(box: HTMLElement) {
  // Flex items are always blockified, so read each child's own display with the box briefly in block layout.
  // Our own elements say their display in their class's CSS (WebKit can report a host as inline until its next style pass);
  // plain elements are read with the box briefly in block layout, once the box is on the page.
  const own = (c: Element) => { const k = customElements.get(c.localName) as any; return k?.css === undefined ? undefined : /:host\{[^}]*display:(block|flex|grid)/.test(k.css); };
  const ro = new ResizeObserver(() => {
    if (!box.isConnected) return; ro.disconnect();
    box.style.display = 'block'; const full = [...box.children].filter(c => own(c) ?? /^(block|flex|grid|table|list-item)$/.test(getComputedStyle(c).display)); box.style.display = ''; for (const c of full) c.classList.add('full');
  });
  ro.observe(box);
}
