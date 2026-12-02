import { test } from '@playwright/test';
import 'dotenv/config';
import * as fs from 'fs';
import { LoginPage } from '../../pages/base/LoginPage';
import { CreditApplicationForm } from '../../pages/base/BucketSection';

// READ-ONLY: hanya membuka bucket dan merekam respons GET /lossvc/ yang dikirim aplikasi. Tidak menulis, tidak mock.
const APP_ID = process.env.DEBITUR_TARGET || '';
const OUT = 'explore-output/identitas';

test('baca daftar entitas dan pemilik agunan (read-only)', async ({ page }) => {
  test.setTimeout(240000);
  test.skip(!APP_ID, 'Set DEBITUR_TARGET=<App ID>.');
  fs.mkdirSync(OUT, { recursive: true });
  const gets: { u: string; s: number; body: string }[] = [];
  page.on('response', async r => {
    if (r.request().method() !== 'GET' || !/\/lossvc\//.test(r.url())) return;
    try { gets.push({ u: r.url().replace(/^.*\/lossvc/, '/lossvc'), s: r.status(), body: (await r.text()).slice(0, 60000) }); } catch { /* respons tanpa body */ }
  });
  const l = new LoginPage(page);
  await l.goto(); await l.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!); await l.expectLoginSuccess();
  await page.setViewportSize({ width: 1280, height: 1800 });
  const form = new CreditApplicationForm(page);
  for (const bucket of ['identitas_pengecekan', 'agunan'] as const) {
    await form.goto(APP_ID, bucket);
    await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(6000);
    fs.writeFileSync(`${OUT}/teks-${bucket}-${APP_ID}.txt`, await page.locator('body').innerText());
  }
  fs.writeFileSync(`${OUT}/api-get-${APP_ID}.json`, JSON.stringify(gets, null, 2));
});
