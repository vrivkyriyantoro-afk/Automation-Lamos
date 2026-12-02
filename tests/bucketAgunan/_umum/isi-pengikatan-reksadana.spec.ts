import { expect, test } from '@playwright/test';
import fs from 'fs';
import { loginAndOpen } from '../_shared/agunanModal';
import { pilihCombo } from '../_shared/greenFlowTanah';

/**
 * Varian GF-AGUNAN-PENGIKATAN-FASILITAS: ikat agunan tertentu (default Reksadana F041401) ke produk,
 * di samping agunan yang sudah terikat. Dipakai menyiapkan data TC-5905-03/07 (2 agunan terikat).
 * MENULIS ke SIT: hanya jalan bila ALLOW_SIT_WRITE=1. Berhenti sebelum "Kirim". App ID: env DEBITUR_TARGET.
 * Env: AGUNAN_JUDUL (regex judul item di modal "Pilih agunan"), BINDING_AMOUNT (default 700000000).
 */
const JUDUL = new RegExp(process.env.AGUNAN_JUDUL || 'F041401 - Reksadana');
const NOMINAL = process.env.BINDING_AMOUNT || '700000000';
const OUT = 'explore-output/agunan';

test('ikat agunan tambahan ke produk (pengikatan fasilitas)', async ({ page }) => {
  test.setTimeout(240000);
  test.skip(process.env.ALLOW_SIT_WRITE !== '1', 'Menulis pengikatan ke SIT. Set ALLOW_SIT_WRITE=1.');
  const appId = process.env.DEBITUR_TARGET;
  test.skip(!appId, 'Set DEBITUR_TARGET=<App ID>.');
  await page.setViewportSize({ width: 1280, height: 1400 });
  await loginAndOpen(page, appId!, 'individual');
  fs.mkdirSync(OUT, { recursive: true });
  await page.getByText('Pengikatan agunan ke fasilitas', { exact: true }).first().click();
  await page.getByText(/Produk\s*:\s*SME Umum/).first().click();
  fs.writeFileSync(`${OUT}/ikat-sebelum-${appId}.txt`, await page.locator('body').innerText());
  await page.locator('button').filter({ hasText: /^\s*Tambah agunan\s*$/ }).last().click();
  await page.getByText(JUDUL).last().click();
  await page.locator('button').filter({ hasText: /Pilih Agunan Ini/ }).first().click();
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${OUT}/ikat-1-setelah-pilih-${appId}.png`, fullPage: true });
  // Isi hanya input nominal yang masih kosong (baris agunan baru); baris Rumah yang sudah terikat tidak disentuh.
  const kosong = page.locator('input[name^="bindingAmount"]').and(page.locator(':not([value]), [value=""]'));
  const inputBaru = (await kosong.count()) ? kosong.first() : page.locator('input[name^="bindingAmount"]').last();
  await inputBaru.fill(NOMINAL);
  await pilihCombo(page, /^\s*Pilih\s*$/, /^Tidak$/);
  await page.screenshot({ path: `${OUT}/ikat-2-terisi-${appId}.png`, fullPage: true });
  const simpan = page.locator('button').filter({ hasText: /^\s*Simpan\s*$/ }).last();
  await expect(simpan).toBeEnabled({ timeout: 10000 });
  await simpan.click();
  await page.waitForTimeout(5000);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByText('Pengikatan agunan ke fasilitas', { exact: true }).first().waitFor({ timeout: 45000 });
  await page.waitForTimeout(3000);
  await page.getByText('Pengikatan agunan ke fasilitas', { exact: true }).first().click();
  await page.getByText(/Produk\s*:\s*SME Umum/).first().click();
  await page.getByText(/^SME Umum - TL$/).first().click();
  await page.waitForTimeout(3000);
  fs.writeFileSync(`${OUT}/ikat-sesudah-${appId}.txt`, await page.locator('body').innerText());
  await page.screenshot({ path: `${OUT}/ikat-3-sesudah-reload-${appId}.png`, fullPage: true });
});
