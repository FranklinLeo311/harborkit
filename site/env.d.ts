declare module 'virtual:api' {
  const api: import('./convert').Api & { labels: string[] };
  export default api;
}
declare module '*?raw' { const text: string; export default text; }
/** Package version, set by site/vite.config.ts from package.json. */
declare const __HK_VERSION__: string;
