import { test } from '@playwright/test';
import 'dotenv/config';
import { LoginPage } from '../../../pages/base/LoginPage';
import { CreditApplicationForm } from '../../../pages/base/BucketSection';
import { DataPenjaminForm } from '../../../pages/buckets/identitas/PenjaminForms';

/** PROBE read-only: buka Data penjamin, gulir ke daftar pengurus Penjamin 3, screenshot, biarkan browser terbuka 60 dtk. */
test('Lihat daftar pengurus Penjamin 3 di browser', async ({ page }) => {
  test.setTimeout(3 * 60 * 1000);
  await page.setViewportSize({ width: 1280, height: 1800 });
  page.on('response', async r => {
    if (/shareholders/.test(r.url())) {
      console.log(`[NET] ${r.request().method()} ${r.status()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`);
      console.log('[NET] body:', (await r.text().catch(() => '')).slice(0, 600));
    }
  });
  const login = new LoginPage(page);
  await login.goto();
  await login.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!);
  await login.expectLoginSuccess();
  await new CreditApplicationForm(page).goto(process.env.APPLICATION_ID_PENJAMIN_LP!, 'identitas_pengecekan');
  await new DataPenjaminForm(page, 0).open();
  await page.waitForTimeout(8000); // daftar dimuat async
  const heading = page.getByText('Data pengurus dan pemegang saham').first();
  await heading.scrollIntoViewIfNeeded();
  await page.screenshot({ path: test.info().outputPath('daftar-pengurus.png') });
  const rows = await page.locator('table tbody tr').allInnerTexts();
  console.log('Baris tabel pengurus:', JSON.stringify(rows.map(r => r.replace(/\s+/g, ' ').trim())));
  console.log('Peringatan "Wajib menambahkan" tampil:', await page.getByText('Wajib menambahkan setidaknya 1 pengurus').isVisible().catch(() => false));
  await page.waitForTimeout(60000);
});
