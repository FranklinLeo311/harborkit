import { Hk, define, h, icon, t } from './base';

/** [kind, text]. Kinds: c comment, s string, k keyword, n number, t tag, a attribute, f function, '' plain. */
export type Token = [string, string];
const JS = 'import|from|export|default|const|let|var|function|return|if|else|for|of|in|while|do|new|class|extends|async|await|try|catch|finally|throw|typeof|instanceof|type|interface|as|this|null|undefined|true|false|void|switch|case|break|continue|static|declare|readonly|public|private|protected|implements|enum|satisfies|package|func|fn|pub|use|impl|struct|let|mut|var|using|namespace|string|int|bool';
const PY = 'def|class|return|if|elif|else|for|in|while|import|from|as|with|try|except|finally|raise|lambda|None|True|False|and|or|not|is|pass|yield|async|await|self';
const RULES: Record<string, RegExp> = {
  js: new RegExp(String.raw`(?<c>\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(?<s>'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|\x60(?:\\.|[^\x60\\])*\x60)|(?<t></?[A-Za-z][\w.-]*)|(?<k>\b(?:${JS})\b)|(?<n>\b\d[\d_.]*\b)|(?<a>\b[\w-]+(?==[{"']))|(?<f>\b[A-Za-z_$][\w$]*(?=\())`, 'g'),
  css: /(?<c>\/\*[\s\S]*?\*\/)|(?<s>'[^'\n]*'|"[^"\n]*")|(?<k>@[\w-]+|!important)|(?<a>--?[\w-]+(?=\s*:(?!:))|\b[a-z-]+(?=\s*:\s*[^;{}]*[;}]))|(?<n>#[0-9a-fA-F]{3,8}\b|-?\b\d*\.?\d+(?:px|em|rem|%|ms|s|deg|vh|vw|dvh|fr)?\b)/g,
  json: /(?<a>"(?:\\.|[^"\\])*"(?=\s*:))|(?<s>"(?:\\.|[^"\\])*")|(?<k>\b(?:true|false|null)\b)|(?<n>-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)/g,
  py: new RegExp(String.raw`(?<c>#[^\n]*)|(?<s>"""[\s\S]*?"""|'''[\s\S]*?'''|[rbf]?"(?:\\.|[^"\\\n])*"|[rbf]?'(?:\\.|[^'\\\n])*')|(?<k>\b(?:${PY})\b)|(?<n>\b\d[\d_.]*\b)|(?<f>\b[A-Za-z_]\w*(?=\())`, 'g'),
  sh: /(?<c>(?:^|\s)#[^\n]*)|(?<s>"(?:\\.|[^"\\])*"|'[^']*')|(?<k>^\s*[\w./-]+|(?<=[|&;]\s*)[\w./-]+)|(?<a>\s--?[\w-]+)/gm,
};
const ALIAS: Record<string, string> = { ts: 'js', tsx: 'js', jsx: 'js', javascript: 'js', typescript: 'js', vue: 'html', xml: 'html', svelte: 'html', python: 'py', bash: 'sh', shell: 'sh', cs: 'js', java: 'js', go: 'js', rust: 'js', php: 'js' };
function byRule(src: string, re: RegExp): Token[] {
  const out: Token[] = []; let at = 0;
  for (const m of src.matchAll(re)) { const kind = Object.entries(m.groups!).find(([, v]) => v !== undefined)?.[0] ?? ''; if (m.index! > at) out.push(['', src.slice(at, m.index)]); out.push([kind, m[0]]); at = m.index! + m[0].length; }
  if (at < src.length) out.push(['', src.slice(at)]); return out;
}
function markup(src: string): Token[] {
  const out: Token[] = [], add = (k: string, s: string) => { if (s) out.push([k, s]); }, attr = /\s+|([^\s=>/"']+)(?:(\s*=\s*)("[^"]*"|'[^']*'|[^\s>]+))?|\/?>/y; let i = 0;
  while (i < src.length) {
    if (src.startsWith('<!--', i)) { const e = src.indexOf('-->', i), j = e < 0 ? src.length : e + 3; add('c', src.slice(i, j)); i = j; continue; }
    const m = /^<\/?([A-Za-z][\w:.-]*)/.exec(src.slice(i, i + 100));
    if (!m) { const j = src.indexOf('<', i + 1), k = j < 0 ? src.length : j; add('', src.slice(i, k)); i = k; continue; }
    add('t', m[0]); i += m[0].length; const name = m[1].toLowerCase(), closing = m[0][1] === '/';
    while (i < src.length) {
      attr.lastIndex = i; const a = attr.exec(src); if (!a) { add('', src[i]); i++; continue; }
      i += a[0].length; if (!a[1] && a[0].endsWith('>')) { add('t', a[0]); break; }
      if (a[1]) { add('a', a[1]); if (a[2]) { add('', a[2]); add('s', a[3]); } } else add('', a[0]);
    }
    if (!closing && (name === 'script' || name === 'style')) { const e = src.toLowerCase().indexOf(`</${name}`, i), j = e < 0 ? src.length : e; out.push(...tokenize(src.slice(i, j), name === 'script' ? 'js' : 'css')); i = j; }
  }
  return out;
}
/** Split code into coloured pieces. Languages: html, vue, js, ts, jsx, tsx, css, json, py, sh, and C-like ones roughly. */
export function tokenize(code: string, lang = 'html'): Token[] { const l = ALIAS[lang] ?? lang; return l === 'html' ? markup(code) : RULES[l] ? byRule(code, RULES[l]) : [['', code]]; }
/** Remove the indent shared by every line, and blank lines at either end. */
export function dedent(s: string) { const lines = s.replace(/\t/g, '  ').split('\n'); while (lines.length && !lines[0].trim()) lines.shift(); while (lines.length && !lines[lines.length - 1].trim()) lines.pop(); const n = Math.min(...lines.filter(l => l.trim()).map(l => l.match(/^ */)![0].length)); return lines.map(l => l.slice(n)).join('\n'); }

/** Code block with colours, optional line numbers and a copy button. */
export class HkCode extends Hk {
  static props = { code: ['s'], language: ['s', 'html'], numbers: ['b'], nocopy: ['b'], label: ['s'], wrap: ['b'] } as any;
  static css = `:host{display:block;position:relative;--k:light-dark(#8b2fc9,#d2a8ff);--s:light-dark(#0b7340,#9fd8a8);--t:light-dark(#b42318,#ff9b85);--a:light-dark(#8a5500,#f2c56b);--n:light-dark(#a14400,#f8ad7f);--f:light-dark(#1f5cc0,#8fb8ff)}
.top{display:flex;align-items:center;min-height:36px;padding:0 48px 0 16px;font-size:.88em;font-weight:600;color:var(--hk-muted);border-bottom:1px solid var(--hk-line)}.top:empty{display:none}
pre{margin:0;padding:16px 18px;overflow:auto;font:13px/1.7 ui-monospace,"Cascadia Code",Consolas,monospace;tab-size:2;color:var(--hk-text);background:color-mix(in srgb,var(--hk-text) 3.5%,var(--hk-surface));border-radius:inherit;scrollbar-width:var(--hk-scroll,thin)}:host([wrap]) pre{white-space:pre-wrap;overflow-wrap:anywhere}
.l{display:block;min-height:1.7em}:host([numbers]) pre{counter-reset:l}:host([numbers]) .l::before{counter-increment:l;content:counter(l);display:inline-block;width:2.6em;margin-inline-end:14px;text-align:end;color:var(--hk-muted);opacity:.7;user-select:none}
.k{color:var(--k)}.s{color:var(--s)}.t{color:var(--t)}.a{color:var(--a)}.n{color:var(--n)}.f{color:var(--f)}.c{color:var(--hk-muted);font-style:italic}
.cp{position:absolute;top:6px;inset-inline-end:6px;display:grid;place-items:center;width:32px;height:32px;border-radius:var(--hk-control-radius);color:var(--hk-muted);background:var(--hk-surface);border:1px solid var(--hk-line);opacity:.85}.cp:hover{color:var(--hk-text);opacity:1}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}`;
  declare code: string; /** html, js, ts, jsx, tsx, css, json, py or sh. */ declare language: string; declare numbers: boolean; declare nocopy: boolean; /** Caption above the code, such as a file name. */ declare label: string; declare wrap: boolean;
  private seen?: MutationObserver;
  protected build() {
    this.root.innerHTML = `<div class="top"></div><pre part="code" tabindex="0"><code></code></pre><button class="cp" type="button"></button><span class="sr" role="status"></span>`;
    const b = this.$('.cp'); b.append(icon('copy')); b.setAttribute('aria-label', t('Copy code'));
    b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(this.text); b.replaceChildren(icon('check')); this.$('.sr').textContent = t('Copied'); this.emit('copied'); } catch { this.$('.sr').textContent = t('Could not copy'); } setTimeout(() => { b.replaceChildren(icon('copy')); this.$('.sr').textContent = ''; }, 1600); });
  }
  /** The code as plain text. */
  get text() { return this.code || dedent(this.textContent ?? ''); }
  protected mounted() { this.seen = new MutationObserver(() => this.refresh()); this.seen.observe(this, { childList: true, characterData: true, subtree: true }); }
  protected unmounted() { this.seen?.disconnect(); }
  protected update() {
    let line = h('span', { class: 'l' }); const lines = [line];
    for (const [k, s] of tokenize(this.text, this.language)) s.split('\n').forEach((part, i) => { if (i) lines.push(line = h('span', { class: 'l' })); if (part) line.append(k ? h('span', { class: k }, part) : part); });
    this.$('code').replaceChildren(...lines); this.$('.top').textContent = this.label; this.$('.cp').hidden = this.nocopy; this.$('pre').setAttribute('aria-label', this.label || t('Code'));
  }
}
define('hk-code', HkCode);
