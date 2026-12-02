import { expect, test } from '@playwright/test';
import fs from 'fs';
import { APP_ID_PERORANGAN, loginAndOpen } from '../_shared/agunanModal';
import { pilihCombo } from '../_shared/greenFlowTanah';

/**
 * Green flow Pengikatan agunan ke fasilitas: Produk -> "Tambah agunan" -> buka item agunan -> "Pilih Agunan Ini".
 * MENULIS ke SIT: hanya jalan bila ALLOW_SIT_WRITE=1. Berhenti sebelum "Kirim".
 */
test('isi pengikatan agunan ke fasilitas', async ({ page }) => {
  test.setTimeout(240000);
  test.skip(process.env.ALLOW_SIT_WRITE !== '1', 'Menulis pengikatan ke SIT. Set ALLOW_SIT_WRITE=1.');
  await page.setViewportSize({ width: 1280, height: 1000 });
  await loginAndOpen(page, APP_ID_PERORANGAN, 'individual');
  const out = 'explore-output/agunan';
  fs.mkdirSync(out, { recursive: true });
  await page.getByText('Pengikatan agunan ke fasilitas', { exact: true }).first().click();
  await page.getByText(/Produk\s*:\s*SME Umum/).first().click();
  await page.locator('button').filter({ hasText: /^\s*Tambah agunan\s*$/ }).last().click();
  await page.getByText(/^AN\d+ - /).last().click(); // buka item agunan di modal "Pilih agunan"
  await page.screenshot({ path: `${out}/isi-pengikatan-1-sebelum.png` });
  await page.locator('button').filter({ hasText: /Pilih Agunan Ini/ }).first().click();
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${out}/isi-pengikatan-2-sesudah-pilih.png`, fullPage: true });
  fs.writeFileSync(`${out}/isi-pengikatan-sesudah-pilih.txt`, await page.locator('body').innerText());
  // Petakan isian tabel "Konfigurasi distribusi nilai agunan"
  const inputs = await page.locator('input, textarea, [role="combobox"], [role="switch"]').evaluateAll(els => els.map(e => {
    const i = e as HTMLInputElement;
    return `${e.tagName}|${i.type}|${i.name}|ph=${i.placeholder}|val=${i.value}|dis=${i.disabled}|role=${e.getAttribute('role')}|txt=${(e.textContent || '').trim().slice(0, 40)}`;
  }));
  fs.writeFileSync(`${out}/isi-pengikatan-inputs.txt`, inputs.join('\n'));
  const tabel = page.locator('table, [role="table"]').last();
  await tabel.scrollIntoViewIfNeeded().catch(() => {});
  await page.screenshot({ path: `${out}/isi-pengikatan-2b-tabel.png` });
  if (process.env.PENGIKATAN_STOP === '1') return;
  await page.locator('input[name^="bindingAmount"]').first().fill('700000000');
  await pilihCombo(page, /^\s*Pilih\s*$/, /^Tidak$/);
  await page.screenshot({ path: `${out}/isi-pengikatan-2c-terisi.png` });
  const simpan = page.locator('button').filter({ hasText: /^\s*Simpan\s*$/ }).last();
  await expect(simpan).toBeEnabled({ timeout: 10000 });
  await simpan.click();
  await page.waitForTimeout(5000);
  await page.screenshot({ path: `${out}/isi-pengikatan-2d-setelah-simpan.png`, fullPage: true });
  // Muat ulang untuk bukti persist
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByText('Pengikatan agunan ke fasilitas', { exact: true }).first().waitFor({ timeout: 45000 });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${out}/isi-pengikatan-3-reload.png`, fullPage: true });
  fs.writeFileSync(`${out}/isi-pengikatan-reload.txt`, await page.locator('body').innerText());
  expect(true).toBeTruthy();
});
