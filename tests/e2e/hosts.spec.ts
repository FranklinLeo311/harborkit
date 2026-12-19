// The built package in other hosts. Needs `npm run build` first.
import { get } from 'node:http';
import { spawn, type ChildProcess } from 'node:child_process';
import { expect, test } from '@playwright/test';
import { build } from 'esbuild';
let server: ChildProcess, at = '';
test.beforeAll(async ({}, info) => {
  const opt = { bundle: true, jsx: 'automatic' as const, define: { 'process.env.NODE_ENV': '"production"', __VUE_OPTIONS_API__: 'true', __VUE_PROD_DEVTOOLS__: 'false', __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false' } };
  await build({ ...opt, entryPoints: ['tests/hosts/vue.js', 'tests/hosts/react.jsx'], outdir: 'tests/hosts/out' });
  const port = 5200 + info.workerIndex; at = `http://127.0.0.1:${port}`; server = spawn('python', ['tests/hosts/server.py', String(port)], { stdio: 'inherit' });
  await expect.poll(() => new Promise(ok => { get(at, r => { r.resume(); ok(r.statusCode); }).on('error', () => ok(0)); }), { timeout: 15000 }).toBe(200);
});
test.afterAll(() => { server?.kill(); });
let bad: string[]; test.beforeEach(({ page }) => { bad = []; page.on('pageerror', e => bad.push(e.stack ?? String(e))); }); test.afterEach(() => { expect(bad).toEqual([]); });
test('a page written in Python: theme, grid, and a normal form post', async ({ page }) => {
  await page.goto(at); await page.locator('hk-grid .hk-row').first().waitFor(); await page.locator('[data-h=kilos]').click(); await expect(page.locator('[data-h=kilos]')).toHaveAttribute('aria-sort', 'ascending');
  await page.getByLabel('Buyer').fill('Ada & Co'); await page.getByRole('combobox').click(); await page.getByRole('option', { name: 'Medium' }).click(); await page.getByRole('button', { name: 'Send' }).click(); await expect(page.getByText('Python received Ada & Co, Medium')).toBeVisible();
});
test('Vue', async ({ page }) => { await page.goto(`${at}/vue`); await expect(page.getByLabel('Name')).toHaveValue('Ada'); await page.getByLabel('Name').fill('Bo'); await page.getByRole('combobox').click(); await page.getByRole('option', { name: 'Light' }).click(); await page.getByRole('switch').click(); await expect(page.locator('#state')).toHaveText('Bo, Light, true'); });
test('React', async ({ page }) => {
  await page.goto(`${at}/react`); await page.getByLabel('Name').fill('bo'); await expect(page.getByLabel('Name')).toHaveValue('BO'); await page.getByRole('combobox').click(); await page.getByRole('option', { name: 'Light' }).click(); await page.getByLabel('Kilos').fill('50'); await page.getByLabel('Kilos').press('Tab'); await page.getByRole('switch').click(); await page.getByRole('tab', { name: 'One' }).click();
  await page.getByRole('button', { name: 'Open' }).click(); await expect(page.locator('#state')).toHaveText('BO, Light, 9, true, true, a'); await page.keyboard.press('Escape'); await expect(page.locator('#state')).toHaveText('BO, Light, 9, true, false, a');
});
