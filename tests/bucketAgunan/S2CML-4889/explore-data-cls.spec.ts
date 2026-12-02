import { test, expect } from '@playwright/test';
import 'dotenv/config';
import * as fs from 'fs';
import { LoginPage } from '../../../pages/base/LoginPage';

// EKSPLORASI READ-ONLY: cari data CLS di modal Tambah Agunan, baca hasil, TIDAK menekan Lanjutkan / tidak menambah agunan.
const APP_ID = process.env.DEBITUR_TARGET || '01M4F7TNSCSHEDB5G3WTSP7HDY';
const URL = `https://los-fe-lamos-sit.devs.banksinarmas.com/lamos/credit-application/${APP_ID}/create?bucket=agunan&debtorType=individual`;

const DATA: { id: string; nomor: string; kandidat: string[] }[] = [
  { id: 'CLSA202607275166', nomor: 'COL-2026-503', kandidat: ['F041401', 'F0419', 'F09', 'F10', 'F11', 'F15', 'F2099 - Aset Keuangan Lainnya'] },
  { id: 'CLSA202607275421', nomor: 'COL-2026-0504', kandidat: ['AN020299 - Aset Tetap dan Inventaris Lainnya', 'AN020202', 'AN999901'] },
  { id: 'CLSA202607274780', nomor: 'COL-2026-0501', kandidat: ['AN020203 - Kendaraan', 'AN020203 - Kendaraan - Dump Truck', 'AN020203 - Kendaraan - Crane'] },
  { id: 'CLSA202607274780', nomor: 'COL-2026-501', kandidat: ['AN020203 - Kendaraan'] },
  { id: 'CLSA202609081557', nomor: 'CLSA202609081557', kandidat: ['AN020203 - Kendaraan - Dump Truck', 'AN020203 - Kendaraan - Crane', 'AN020202 - Mesin - Excavator'] },
  { id: 'CLSA202607214705', nomor: 'COL-2026-042', kandidat: ['F0419', 'F09', 'F10', 'F11', 'F15', 'AN02010301', 'AN020101'] },
];

test('Eksplorasi data CLS (read-only)', async ({ page }, testInfo) => {
  test.setTimeout(900000);
  const login = new LoginPage(page);
  await login.goto();
  await login.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!);
  await login.expectLoginSuccess();

  const hasil: any[] = [];
  let apiTerakhir: any = null;
  page.on('response', async (r) => {
    if (/existing-collaterals/.test(r.url()) && r.request().method() === 'POST') {
      apiTerakhir = await r.json().catch(() => null);
    }
  });

  for (const d of DATA) {
    const rec: any = { id: d.id, nomor: d.nomor, dicoba: [] };
    for (const kand of d.kandidat) {
      try {
        await page.goto(URL, { waitUntil: 'domcontentloaded' });
        const btnTambah = page.getByRole('button', { name: /Agunan/ }).filter({ hasText: /^\s*Agunan\s*$/ }).first();
        await btnTambah.waitFor({ timeout: 45000 });
        await btnTambah.click();
        const dialog = page.locator('div').filter({ has: page.locator('h2:has-text("Tambah agunan")') }).last();
        await dialog.waitFor({ timeout: 20000 });
        await dialog.getByText(/Pilih jenis agunan/i).first().click();
        const listbox = page.locator('[role="listbox"]:visible').first();
        await listbox.locator('li button').first().waitFor({ timeout: 15000 });
        const opsi = (await listbox.locator('li:not(.sticky) button').allInnerTexts()).map((t) => t.trim());
        const idx = opsi.findIndex((t) => t.includes(kand));
        if (idx < 0) { rec.dicoba.push(`${kand}: tidak ada di dropdown`); continue; }
        await listbox.locator('li:not(.sticky) button').nth(idx).click();
        await dialog.getByPlaceholder(/nomor/i).first().fill(d.nomor);
        const btnCari = dialog.locator('button:has-text("Cari")').first();
        await expect(btnCari).toBeEnabled({ timeout: 10000 });
        await btnCari.click();
        await page.waitForTimeout(5000);
        const kartu = dialog.getByText(new RegExp(`${d.id}|${d.nomor}`)).first();
        if (!(await kartu.count())) { rec.dicoba.push(`${opsi[idx]}: tidak ditemukan`); await page.keyboard.press('Escape'); continue; }
        rec.jenisDipilih = opsi[idx];
        rec.dialogSetelahCari = (await dialog.innerText()).replace(/\s+/g, ' ').slice(0, 500);
        await kartu.click();
        await page.waitForTimeout(8000);
        rec.dialogSetelahPilih = (await dialog.innerText()).replace(/\s+/g, ' ').slice(0, 900);
        const lanjut = page.locator('button:visible').filter({ hasText: /^\s*Lanjutkan\s*$/ });
        rec.lanjutkan = (await lanjut.count()) ? ((await lanjut.first().isDisabled()) ? 'disabled' : 'aktif') : 'tidak ada';
        await page.keyboard.press('Escape');
        break;
      } catch (e: any) {
        rec.dicoba.push(`${kand}: error ${String(e.message).slice(0, 80)}`);
      }
    }
    hasil.push(rec);
  }
  fs.mkdirSync('explore-output/agunan', { recursive: true });
  fs.writeFileSync('explore-output/agunan/data-cls-4889-c.json', JSON.stringify(hasil, null, 2), 'utf-8');
});
