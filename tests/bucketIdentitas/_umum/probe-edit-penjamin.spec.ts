import { test } from '@playwright/test';
import 'dotenv/config';
import { LoginPage } from '../../../pages/base/LoginPage';
import { CreditApplicationForm } from '../../../pages/base/BucketSection';
import { DataPenjaminForm } from '../../../pages/buckets/identitas/PenjaminForms';

/** PROBE read-only: klik ikon pensil di Nomor KTP penjamin 1, rekam dialog yang muncul, TIDAK mengonfirmasi. */
test('Probe ikon Edit penjamin setelah pengecekan', async ({ page }) => {
  test.setTimeout(5 * 60 * 1000);
  const login = new LoginPage(page);
  await login.goto();
  await login.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!);
  await login.expectLoginSuccess();
  await new CreditApplicationForm(page).goto(process.env.APPLICATION_ID_PENJAMIN_LP!, 'identitas_pengecekan');
  const form = new DataPenjaminForm(page, 0);
  await form.open();

  const ktp = page.locator('input[name="personalGuarantee.wni.identityNumber"]').first();
  await ktp.scrollIntoViewIfNeeded();
  // naik sampai ancestor yang memuat tombol (ikon pensil)
  const row = ktp.locator('xpath=ancestor::*[.//button][1]');
  const buttons = row.locator('button');
  console.log('Jumlah tombol di baris Nomor KTP:', await buttons.count());
  await buttons.last().click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: test.info().outputPath('probe-edit-dialog.png'), fullPage: false });
  const txt = await page.locator('body').innerText();
  const i = txt.search(/ubah|edit|konfirmasi|yakin|alasan|pengecekan ulang/i);
  console.log('Teks sekitar dialog:', i >= 0 ? txt.slice(Math.max(0, i - 200), i + 500).replace(/\n+/g, ' | ') : '(tidak ditemukan)');
  console.log('KTP disabled setelah klik pensil:', await ktp.isDisabled());
});
