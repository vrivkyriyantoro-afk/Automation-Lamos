import { test } from '@playwright/test';
import 'dotenv/config';
import * as fs from 'fs';
import { LoginPage } from '../../pages/base/LoginPage';
import { CreditApplicationForm } from '../../pages/base/BucketSection';

// READ-ONLY: buka "Pengikatan agunan ke fasilitas" dan kartu produk (tanpa Tambah/Simpan). Tidak mock.
const APP_ID = process.env.DEBITUR_TARGET || '';
const OUT = 'explore-output/agunan';

test('baca agunan yang terikat ke produk (read-only)', async ({ page }) => {
  test.setTimeout(240000);
  test.skip(!APP_ID, 'Set DEBITUR_TARGET=<App ID>.');
  fs.mkdirSync(OUT, { recursive: true });
  const gets: { u: string; body: string }[] = [];
  page.on('response', async r => {
    if (r.request().method() !== 'GET' || !/\/lossvc\//.test(r.url())) return;
    try { gets.push({ u: r.url().replace(/^.*\/lossvc/, '/lossvc'), body: (await r.text()).slice(0, 40000) }); } catch { /* tanpa body */ }
  });
  const l = new LoginPage(page);
  await l.goto(); await l.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!); await l.expectLoginSuccess();
  await page.setViewportSize({ width: 1280, height: 1600 });
  const form = new CreditApplicationForm(page);
  await form.goto(APP_ID, 'agunan');
  await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(3000);
  await page.getByText('Pengikatan agunan ke fasilitas', { exact: true }).first().click();
  await page.waitForTimeout(3000);
  fs.writeFileSync(`${OUT}/pengikatan-baca-1-${APP_ID}.txt`, await page.locator('body').innerText());
  await page.screenshot({ path: `${OUT}/pengikatan-baca-1-${APP_ID}.png`, fullPage: true });
  await page.getByText(/Produk\s*:\s*SME Umum/).first().click();
  await page.waitForTimeout(4000);
  fs.writeFileSync(`${OUT}/pengikatan-baca-2-${APP_ID}.txt`, await page.locator('body').innerText());
  await page.screenshot({ path: `${OUT}/pengikatan-baca-2-${APP_ID}.png`, fullPage: true });
  // Buka baris fasilitas (accordion) untuk melihat agunan yang terikat.
  await page.getByText(/^SME Umum - TL$/).first().click();
  await page.waitForTimeout(4000);
  fs.writeFileSync(`${OUT}/pengikatan-baca-3-${APP_ID}.txt`, await page.locator('body').innerText());
  await page.screenshot({ path: `${OUT}/pengikatan-baca-3-${APP_ID}.png`, fullPage: true });
  fs.writeFileSync(`${OUT}/pengikatan-baca-api-${APP_ID}.json`, JSON.stringify(gets, null, 2));
});
