declare module 'virtual:api' {
  const api: import('./convert').Api & { labels: string[] };
  export default api;
}
declare module '*?raw' { const text: string; export default text; }
