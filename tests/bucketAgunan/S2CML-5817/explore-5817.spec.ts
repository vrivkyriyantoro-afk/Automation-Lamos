import { test } from '@playwright/test';
import fs from 'fs';
import { APP_ID_PERORANGAN, loginAndOpen } from '../_shared/agunanModal';

/**
 * Eksplorasi READ-ONLY S2CML-5817 (skenario 8, 9, 24 + keadaan terkini tab Pengikatan).
 * TIDAK klik "Simpan"/"Pilih Agunan Ini"-lalu-Simpan, tidak mengisi nilai. Keluar lewat "Kembali".
 */
test('explore 5817: keadaan pengikatan, picker, Simpan disabled, opsi arus kas', async ({ page }) => {
  test.setTimeout(240000);
  await page.setViewportSize({ width: 1280, height: 1000 });
  await loginAndOpen(page, APP_ID_PERORANGAN, 'individual');
  const out = 'explore-output/agunan/5817';
  fs.mkdirSync(out, { recursive: true });
  const log: string[] = [];
  const snap = async (nama: string) => {
    await page.screenshot({ path: `${out}/${nama}.png`, fullPage: true });
    log.push(`--- ${nama} ---`, (await page.locator('body').innerText()).split('\n').filter(l => l.trim()).join('\n'));
    log.push('BUTTONS: ' + (await page.locator('button:visible').evaluateAll(els => els.map(e => `${(e.textContent || '').replace(/\s+/g, ' ').trim()}[dis=${(e as HTMLButtonElement).disabled}]`))).join(' | '));
  };

  await page.getByText('Pengikatan agunan ke fasilitas', { exact: true }).first().waitFor({ timeout: 45000 });
  await page.waitForTimeout(3000);
  await page.getByText('Pengikatan agunan ke fasilitas', { exact: true }).first().click();
  await page.waitForTimeout(3000);
  await snap('1-tab-pengikatan');

  await page.getByText(/Produk\s*:\s*SME Umum/).first().click();
  await page.waitForTimeout(3000);
  await snap('2-produk-dibuka');

  // Picker "Tambah agunan"
  await page.locator('button').filter({ hasText: /^\s*Tambah agunan\s*$/ }).last().click();
  await page.waitForTimeout(3000);
  await snap('3-picker');
  log.push('PICKER aria-disabled/disabled items: ' + (await page.locator('[aria-disabled="true"], [disabled]').count()));

  // Buka item, lihat tabel konfigurasi (tanpa Pilih Agunan Ini dulu = hanya detail)
  await page.getByText(/^AN\d+ - /).last().click();
  await page.waitForTimeout(2500);
  await snap('4-item-terbuka');

  // Skenario 9: setelah "Pilih Agunan Ini", cek Simpan sebelum Pengaruh arus kas dipilih
  const pilih = page.locator('button').filter({ hasText: /Pilih Agunan Ini/ }).first();
  if (await pilih.isVisible().catch(() => false)) {
    await pilih.click();
    await page.waitForTimeout(4000);
    await snap('5-config-awal');
    log.push('INPUTS: ' + (await page.locator('input:visible, textarea:visible').evaluateAll(els => els.map(e => `${(e as HTMLInputElement).name}|type=${(e as HTMLInputElement).type}|val=${(e as HTMLInputElement).value}|dis=${(e as HTMLInputElement).disabled}`))).join(' ;; '));
    // buka dropdown Pengaruh arus kas, catat opsinya, tutup tanpa memilih
    const combo = page.locator('[role="combobox"]:visible').first();
    if (await combo.isVisible().catch(() => false)) {
      await combo.click();
      await page.waitForTimeout(1500);
      log.push('OPSI ARUS KAS: ' + (await page.locator('[role="listbox"]:visible li').allInnerTexts()).join(' | '));
      await page.screenshot({ path: `${out}/6-opsi-arus-kas.png` });
      await page.keyboard.press('Escape');
    }
  }
  fs.writeFileSync(`${out}/explore-5817.txt`, log.join('\n'));
});
