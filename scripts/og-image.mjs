// Draws site/public/og.png (1200x630), the picture shown when a docs link is shared. Run once when the look changes.
import { chromium } from 'playwright';
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(`<body style="margin:0;width:1200px;height:630px;display:flex;flex-direction:column;justify-content:center;padding:0 90px;box-sizing:border-box;font-family:Segoe UI,system-ui,sans-serif;background:linear-gradient(135deg,#123f34,#1d6b57 60%,#2f8f74);color:#fff">
<div style="display:flex;align-items:center;gap:22px"><svg viewBox="0 0 32 32" width="84" height="84"><rect width="32" height="32" rx="8" fill="#fff"/><path d="M9 9h6v6H9zM17 9h6v6h-6zM9 17h6v6H9z" fill="#1d6b57"/><path d="M17 17h6v6h-6z" fill="#1d6b57" opacity=".55"/></svg><span style="font-size:76px;font-weight:700">HarborKit</span></div>
<p style="font-size:40px;line-height:1.25;margin:34px 0 18px;font-weight:600">Free UI components for React, Vue, Angular and HTML</p>
<p style="font-size:28px;margin:0;opacity:.9">80 accessible components · data grid · themes · MIT · npm install harborkit</p></body>`);
await p.screenshot({ path: 'site/public/og.png' }); await b.close(); console.log('site/public/og.png');
