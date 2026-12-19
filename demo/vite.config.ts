import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
const here = import.meta.dirname;
export default defineConfig({ plugins: [react()], base: './', build: { outDir: '../demo-dist', emptyOutDir: true, rollupOptions: { input: { main: resolve(here, 'index.html'), components: resolve(here, 'components.html') } } } });
