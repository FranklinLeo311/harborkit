import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
// @ts-expect-error plain JavaScript build script
import { buildApi } from '../scripts/api.mjs';

const here = import.meta.dirname, root = resolve(here, '..');

/** `virtual:api`: the API read from src/ui, rebuilt when a component file changes. */
function api(): Plugin {
  const id = '\0virtual:api';
  return {
    name: 'harborkit-api',
    resolveId: s => (s === 'virtual:api' ? id : undefined),
    load: s => (s === id ? `export default ${JSON.stringify(buildApi(root))};` : undefined),
    handleHotUpdate({ file, server }) {
      if (!file.replace(/\\/g, '/').includes('/src/ui/')) return;
      const m = server.moduleGraph.getModuleById(id); if (m) server.moduleGraph.invalidateModule(m);
    },
  };
}

export default defineConfig({
  root: here,
  // Absolute asset paths, so the static pages in sub-folders (scripts/seo.mjs) load the same files.
  base: '/',
  define: { __HK_VERSION__: JSON.stringify(JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).version) },
  plugins: [api()],
  server: { port: 5193, strictPort: true },
  preview: { port: 5194, strictPort: true },
  build: { outDir: resolve(root, 'site-dist'), emptyOutDir: true, /* keeps light-dark() as written: the rewritten form lost the code colours */ cssTarget: ['chrome123', 'firefox120', 'safari17.5'], chunkSizeWarningLimit: 1200 },
});
