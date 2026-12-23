import { test, expect } from '@playwright/test';

// Static search-engine pages written by scripts/seo.mjs: own title, description, canonical and text;
// the app then opens the same page on its hash route and removes the static copy.
const SITE = 'http://localhost:5194';
for (const [route, title] of [['components/button/', 'Button component for React, Vue, Angular and HTML'], ['docs/theming/', 'Theming'], ['components/', 'All 97 UI components']]) {
  test(`seo page ${route}`, async ({ page, request }) => {
    const raw = await (await request.get(`${SITE}/${route}`)).text();
    expect(raw).toContain(`<title>${title}`);
    expect(raw).toMatch(/<meta name="description" content="[^"]{60,160}">/);
    expect(raw).toContain(`<link rel="canonical" href="https://harborkit.vercel.app/${route.replace(/\/$/, '')}">`);
    expect(raw).toContain('application/ld+json');
    expect(raw).toMatch(/<div id="seo" class="seo"><h1>/);
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${SITE}/${route}`);
    await expect(page.locator('#site-main h1')).toBeVisible();
    expect(new URL(page.url()).hash).toBe('#/' + route.replace(/\/$/, ''));
    await expect(page.locator('#seo')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('sitemap lists every page; robots points to it', async ({ request }) => {
  const map = await (await request.get(`${SITE}/sitemap.xml`)).text();
  expect(map.match(/<loc>/g)?.length).toBeGreaterThanOrEqual(90);
  expect(map).toContain('<loc>https://harborkit.vercel.app/components/grid</loc>');
  expect(await (await request.get(`${SITE}/robots.txt`)).text()).toContain('Sitemap: https://harborkit.vercel.app/sitemap.xml');
});
