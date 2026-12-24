// Search-engine pages for the docs site. Runs after `vite build` (npm run build:site).
// The app routes on the hash (#/components/button), which search engines do not index, so this writes one static
// HTML page per route (components/button/index.html ...) with its own title, description, canonical link, social
// tags, structured data and the page text (intro, when to use, every example's code, the attribute table).
// The app starts on top of it: site/main.ts moves to the hash route and removes the static copy (#seo).
// Also writes sitemap.xml, robots.txt, 404.html and the IndexNow key file.
//
// Usage: node scripts/seo.mjs [--site https://harborkit.vercel.app]
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { buildApi } from './api.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'site-dist');
const arg = process.argv.indexOf('--site');
const SITE = (arg > 0 ? process.argv[arg + 1] : process.env.HK_SITE_URL || 'https://harborkit.vercel.app').replace(/\/$/, '');
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const REPO = (pkg.repository?.url || '').replace(/^git\+/, '').replace(/\.git$/, '');
// IndexNow key: a public value that proves the site owner asked for the pages to be crawled (Bing, Yandex, Seznam...).
const INDEXNOW_KEY = 'b7c1f3e2a94d4e0c9f6a2d8e5b1c7a43';
// Search Console ownership codes (public values; keep them, or the sites lose their verification).
// HK_GOOGLE_VERIFY / HK_BING_VERIFY override them, for example for a different domain.
const GOOGLE_VERIFY = process.env.HK_GOOGLE_VERIFY ?? 'xOEW_SKSMVMKJ9ovk7nqsGrkqWMkKVAEPosEFR4alFY';
const BING_VERIFY = process.env.HK_BING_VERIFY ?? '';

const api = buildApi(root);
const bundled = await build({ entryPoints: [path.join(root, 'site/content/index.ts')], bundle: true, write: false, format: 'esm', platform: 'node' });
const { PAGES, GROUPS } = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const queries = await build({ entryPoints: [path.join(root, 'site/content/queries.ts')], bundle: true, format: 'esm', write: false });
const { SAMPLES } = await import('data:text/javascript;base64,' + Buffer.from(queries.outputFiles[0].text).toString('base64'));
// The guide list lives in site/docs.ts, which needs a browser; read the ids and titles from its source.
const DOCS = [...readFileSync(path.join(root, 'site/docs.ts'), 'utf8').matchAll(/\{ id: '([\w-]+)', title: '([^']+)'/g)].map(m => ({ id: m[1], title: m[2] }));
const DOC_TEXT = {
  'getting-started': 'Install HarborKit from npm or a script tag and use its 97 UI components in React, Vue, Angular, Svelte or plain HTML in a few minutes.',
  theming: 'Theme HarborKit with CSS variables or setTheme(): colours, dark mode, fonts, sizes, density, radius and shadows, with a live theme editor.',
  customizing: 'Change any HarborKit component: default props per component with customize(), CSS parts, slots, custom icons and your own components on the Hk base class.',
  animations: 'Turn animations on or off per component: entrance effects, ripples, springs and page transitions, respecting prefers-reduced-motion.',
  mobile: 'Use HarborKit in mobile apps: responsive components, touch sizes, Capacitor and React Native theming with nativeTheme.',
  translations: 'Translate every HarborKit label, format numbers, dates and currencies per locale, and switch to right-to-left layouts.',
  icons: 'The built-in HarborKit icon set: names, sizes, colours, and how to add your own SVG icons.',
  accessibility: 'HarborKit accessibility: keyboard support, ARIA roles, focus handling and WCAG AA colour contrast in light and dark mode.',
  changelog: 'What changed in each HarborKit release.',
};

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = s => String(s ?? '').replace(/`([^`]+)`/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const clip = (s, n = 158) => { s = plain(s); return s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)).replace(/[,.;:]$/, '') + '…'; };
const url = route => SITE + (route ? '/' + route : '/');
const link = (route, text) => `<a href="/${route}">${esc(text)}</a>`;

// The plain app page from vite. Kept as 404.html (not indexed) so running this script again starts from it, not from
// a page it already filled; Vercel serves 404.html for unknown paths, and the app then shows its own page.
const notFound = path.join(out, '404.html');
const template = existsSync(notFound) ? readFileSync(notFound, 'utf8').replace(/\n  <meta name="robots" content="noindex">/, '') : readFileSync(path.join(out, 'index.html'), 'utf8');
writeFileSync(notFound, template.replace('</head>', '  <meta name="robots" content="noindex">\n</head>'));
const HOME_TITLE = 'HarborKit: free UI component library for React, Vue, Angular and HTML';
const HOME_DESC = 'Free, fast MIT UI component library: 97 accessible web components with React wrappers and a virtualised data grid. Works in React, Vue, Angular, Svelte and plain HTML. No dependencies.';

/** One page: the built index.html with this route's head tags and static body. */
function render({ route, title, desc, body, ld, type = 'article' }) {
  const canonical = url(route);
  const head = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    `<link rel="canonical" href="${canonical}">`,
    `<meta name="robots" content="index,follow,max-image-preview:large">`,
    `<meta property="og:type" content="${type}">`, `<meta property="og:site_name" content="HarborKit">`,
    `<meta property="og:title" content="${esc(title)}">`, `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${canonical}">`, `<meta property="og:image" content="${SITE}/og.png">`,
    `<meta property="og:image:width" content="1200">`, `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`, `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(desc)}">`, `<meta name="twitter:image" content="${SITE}/og.png">`,
    ...(GOOGLE_VERIFY ? [`<meta name="google-site-verification" content="${esc(GOOGLE_VERIFY)}">`] : []),
    ...(BING_VERIFY ? [`<meta name="msvalidate.01" content="${esc(BING_VERIFY)}">`] : []),
    `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
  ].join('\n  ');
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta name="description"[^>]*>/, '')
    .replace('</head>', `  ${head}\n</head>`)
    .replace('<div id="site"></div>', `<div id="seo" class="seo">${body}${footer()}</div>\n  <div id="site"></div>`);
  const file = path.join(out, route, 'index.html');
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, html);
  return canonical;
}

const crumbs = list => ({ '@type': 'BreadcrumbList', itemListElement: list.map(([name, route], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url(route) })) });
const install = `<h2>Install</h2><pre><code>npm install harborkit</code></pre><pre><code>&lt;script src="https://unpkg.com/harborkit/dist/harborkit.js"&gt;&lt;/script&gt;</code></pre>`;
function footer() {
  return `<nav aria-label="All pages"><h2>Components</h2>${GROUPS.map(g => `<h3>${esc(g)}</h3><ul>${PAGES.filter(p => p.group === g).map(p => `<li>${link(`components/${p.id}`, p.title)}</li>`).join('')}</ul>`).join('')}
<h2>Guides</h2><ul>${DOCS.map(d => `<li>${link(`docs/${d.id}`, d.title)}</li>`).join('')}<li>${link('playground', 'Playground')}</li><li>${link('harborquery', 'HarborQuery: SQL and MongoDB query converter')}</li></ul>
<p>HarborKit ${esc(pkg.version)} · MIT licence · <a href="https://www.npmjs.com/package/harborkit">npm</a>${REPO ? ` · <a href="${REPO}">GitHub</a>` : ''}</p></nav>`;
}
const software = {
  '@type': 'SoftwareSourceCode', name: 'HarborKit', description: HOME_DESC, url: url(''), codeRepository: REPO || undefined,
  programmingLanguage: ['TypeScript', 'JavaScript', 'HTML', 'CSS'], runtimePlatform: ['Browser', 'React', 'Vue', 'Angular', 'Svelte'],
  license: 'https://opensource.org/licenses/MIT', version: pkg.version, author: { '@type': 'Person', name: pkg.author },
  keywords: (pkg.keywords || []).join(', '), offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
};

const urls = [];
// Home.
const count = Object.keys(api.elements).length;
urls.push(render({
  route: '', title: HOME_TITLE, desc: HOME_DESC, type: 'website',
  ld: { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebSite', name: 'HarborKit', url: url('') }, software] },
  body: `<h1>HarborKit: free UI components for every framework</h1>
<p>${esc(HOME_DESC)}</p>
<ul><li>${count} accessible components: buttons, inputs, selects, date pickers, tables, tree, tabs, dialogs, drawers, toasts, charts and more.</li>
<li>One package for React, Vue, Angular, Svelte and plain HTML, built on standard web components.</li>
<li>Small and fast: no dependencies, tree-shakable modules, virtualised lists and a data grid for large data.</li>
<li>Configurable: themes, dark mode, density, animations, translations and right-to-left layouts.</li>
<li>Free for commercial use under the MIT licence.</li></ul>${install}`,
}));
// All components.
urls.push(render({
  route: 'components', title: `All ${PAGES.length} UI components · HarborKit`, desc: clip(`Browse all ${PAGES.length} HarborKit UI components by group: ${GROUPS.join(', ')}. Live examples and code for HTML, React, Vue and Angular.`),
  ld: { '@context': 'https://schema.org', '@graph': [{ '@type': 'CollectionPage', name: 'HarborKit components', url: url('components') }, crumbs([['HarborKit', ''], ['Components', 'components']])] },
  body: `<h1>All HarborKit components</h1>${GROUPS.map(g => `<h2>${esc(g)}</h2><ul>${PAGES.filter(p => p.group === g).map(p => `<li>${link(`components/${p.id}`, p.title)}: ${esc(plain(p.intro))}</li>`).join('')}</ul>`).join('')}`,
}));
// One page per component.
for (const p of PAGES) {
  const route = `components/${p.id}`, els = p.tags.map(t => api.elements[t]).filter(Boolean);
  const name = `${p.title} component`;
  const props = els.map(e => e.props?.length ? `<h3>&lt;${esc(e.tag)}&gt; attributes${e.react ? ` (React: &lt;${esc(e.react)}&gt;)` : ''}</h3><table><thead><tr><th>Attribute</th><th>Type</th><th>Default</th></tr></thead><tbody>${e.props.map(q => `<tr><td>${esc(q.attr || q.name)}</td><td>${esc(q.type)}</td><td>${esc(q.def ?? '')}</td></tr>`).join('')}</tbody></table>` : '').join('');
  urls.push(render({
    route, title: `${p.title} component for React, Vue, Angular and HTML · HarborKit`,
    desc: clip(`Free ${p.title} UI component for React, Vue, Angular and HTML. ${plain(p.intro)}`),
    ld: { '@context': 'https://schema.org', '@graph': [{ '@type': 'TechArticle', headline: `${name} - HarborKit`, description: clip(p.intro, 300), url: url(route), about: software.name, proficiencyLevel: 'Beginner', isPartOf: { '@type': 'WebSite', name: 'HarborKit', url: url('') } }, crumbs([['HarborKit', ''], ['Components', 'components'], [p.title, route]])] },
    body: `<h1>${esc(p.title)}</h1><p>${esc(plain(p.intro))}</p>
${p.tags.length ? `<p>Elements: ${p.tags.map(t => `<code>&lt;${esc(t)}&gt;</code>`).join(', ')}${els.some(e => e.react) ? `. React: ${els.filter(e => e.react).map(e => `<code>${esc(e.react)}</code>`).join(', ')} from <code>harborkit/react</code>` : ''}.</p>` : ''}
${p.when?.length ? `<h2>When to use</h2><ul>${p.when.map(w => `<li>${esc(plain(w))}</li>`).join('')}</ul>` : ''}
<h2>Examples</h2>${p.examples.map(x => `<h3 id="${esc(x.id)}">${esc(x.title)}</h3><p>${esc(plain(x.text))}</p><pre><code>${esc(x.html)}</code></pre>`).join('\n')}
${props ? `<h2>API</h2>${props}` : ''}${install}`,
  }));
}
// Guides.
for (const d of DOCS) {
  const route = `docs/${d.id}`;
  urls.push(render({
    route, title: `${d.title} · HarborKit UI components`, desc: clip(DOC_TEXT[d.id] || `${d.title} guide for the HarborKit UI component library.`),
    ld: { '@context': 'https://schema.org', '@graph': [{ '@type': 'TechArticle', headline: `${d.title} - HarborKit`, url: url(route) }, crumbs([['HarborKit', ''], ['Docs', 'docs/getting-started'], [d.title, route]])] },
    body: `<h1>${esc(d.title)}</h1><p>${esc(DOC_TEXT[d.id] || '')}</p>${d.id === 'getting-started' ? install : ''}`,
  }));
}
urls.push(render({
  route: 'playground', title: 'Playground: try HarborKit components live · HarborKit', desc: 'Edit HarborKit markup and see the components update live in the browser, then copy the code for HTML, React, Vue or Angular.',
  ld: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'HarborKit playground', url: url('playground') },
  body: '<h1>Playground</h1><p>Edit HarborKit markup and see the result live.</p>',
}));
urls.push(render({
  route: 'harborquery', title: 'SQL to MongoDB, MySQL, PostgreSQL and Snowflake query converter · HarborQuery', desc: 'Free online query converter for SQL Server, MySQL, PostgreSQL, Snowflake and MongoDB, in every direction. Joins, grouping and window functions, in your browser.',
  ld: { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'HarborQuery', url: url('harborquery'), applicationCategory: 'DeveloperApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } },
  body: `<h1>Query converter</h1><p>Convert queries between SQL Server, MySQL, PostgreSQL, Snowflake and MongoDB, in every direction. It runs in your browser: your query is not sent anywhere and not executed.</p><h2>Samples</h2>${SAMPLES.map(s => `<h3>${esc(s.title)}</h3><p>${esc(s.text)}</p><pre><code>${esc(s.code)}</code></pre>`).join('')}<h2>Install</h2><pre><code>npm install harborquery</code></pre>`,
}));

const today = new Date().toISOString().slice(0, 10);
writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${u}</loc><lastmod>${today}</lastmod><priority>${u === url('') ? '1.0' : u.includes('/components/') ? '0.8' : '0.6'}</priority></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
writeFileSync(path.join(out, `${INDEXNOW_KEY}.txt`), INDEXNOW_KEY);
writeFileSync(path.join(out, 'urls.json'), JSON.stringify({ site: SITE, key: INDEXNOW_KEY, urls }, null, 1));
console.log(`seo: ${urls.length} pages, sitemap.xml, robots.txt for ${SITE}`);
