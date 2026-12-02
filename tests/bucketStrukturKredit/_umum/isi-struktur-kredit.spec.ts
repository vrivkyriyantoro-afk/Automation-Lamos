import { test, Page } from '@playwright/test';
import 'dotenv/config';
import * as fs from 'fs';
import { LoginPage } from '../../../pages/base/LoginPage';
import { CreditApplicationForm } from '../../../pages/base/BucketSection';
import { Dropdown } from '../../../pages/controls/FormControls';

/**
 * Green flow (kandidat) GF-STRUKTUR-KREDIT-ISI: isi bucket Struktur Kredit sampai tercentang.
 * Sumber nilai: tests/_explore/fill-tahap1-struktur-usaha.spec.ts (Struktur Pengajuan Kredit) dan
 * fill-tahap2.spec.ts (Fasilitas Kredit & Obligor). Produk TL, Pengajuan Baru, plafon 500 jt, tenor 36.
 * MENULIS ke SIT: hanya jalan bila ALLOW_SIT_WRITE=1. Tidak menekan Kirim/Lanjutkan/Hapus.
 * App ID: env DEBITUR_TARGET.
 */
const APP_ID = process.env.DEBITUR_TARGET || '';
const OUT = 'explore-output/struktur-kredit';

const dd = (page: Page, key: string) => Dropdown.fromLocator(page.locator(`[role="combobox"][id^="${key}-"]`).first());
const fill = async (page: Page, name: string, v: string) => {
  const el = page.locator(`input[name="${name}"], textarea[name="${name}"]`).first();
  await el.scrollIntoViewIfNeeded();
  await el.fill(v);
};

test('isi Struktur Kredit (Struktur Pengajuan + Fasilitas Kredit & Obligor)', async ({ page }) => {
  test.setTimeout(480000);
  page.setDefaultTimeout(15000);
  test.skip(process.env.ALLOW_SIT_WRITE !== '1', 'Menulis ke SIT. Set ALLOW_SIT_WRITE=1.');
  test.skip(!APP_ID, 'Set DEBITUR_TARGET=<App ID>.');
  fs.mkdirSync(OUT, { recursive: true });

  const l = new LoginPage(page);
  await l.goto(); await l.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!); await l.expectLoginSuccess();
  await page.setViewportSize({ width: 1280, height: 1800 });
  const form = new CreditApplicationForm(page);

  // Modal "Ubah data?" (dampak ke skema bunga/agunan) dikonfirmasi "Lanjutkan Ubah".
  let konfirmasiUbah = 0;
  await page.addLocatorHandler(page.getByText('Ubah data?', { exact: true }), async () => {
    konfirmasiUbah++;
    await page.getByText('Lanjutkan Ubah', { exact: true }).last().click();
  });

  // --- Struktur Pengajuan Kredit
  await form.goto(APP_ID, 'struktur_kredit');
  await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
  await form.sidebarItem('Struktur Pengajuan Kredit').click();
  await page.waitForTimeout(2500);
  const F = 'products.0.facility.0';
  // Jenis fasilitas harus dipilih dulu: field skema bunga dan biaya baru muncul setelahnya.
  await dd(page, `${F}.facilityType`).select('TL');
  await page.waitForTimeout(1500);
  await dd(page, `${F}.submissionType`).select('Pengajuan Baru');
  await fill(page, `${F}.finalPlafon`, '500000000');
  await fill(page, `${F}.finalTenorMonths`, '36');
  await page.waitForTimeout(1500);
  await dd(page, `${F}.usagePurpose`).select('Modal Kerja');
  await fill(page, `${F}.usageDescription`, 'Tambahan modal kerja usaha (data uji otomatis)');
  await fill(page, `${F}.interestSchema.0.effectiveRatePA`, '10');
  await fill(page, `${F}.interestSchema.0.flateRatePA`, '5');
  await fill(page, `${F}.creditFee.0.percentage`, '1');
  await fill(page, `${F}.creditFee.1.percentage`, '0.2');
  await page.screenshot({ path: `${OUT}/1-struktur-pengajuan-terisi.png`, fullPage: true });

  // --- Fasilitas Kredit & Obligor (combobox kosong -> opsi pertama, input kosong -> nilai uji)
  await form.sidebarItem('Fasilitas Kredit & Obligor').click();
  await page.waitForTimeout(3000);
  const ids: string[] = await page.locator('[role="combobox"][id*="-_r_"]').evaluateAll(els =>
    els.filter(e => e.getAttribute('aria-disabled') !== 'true' && /^(Pilih|Masukkan)/.test(e.querySelector('[data-testid="dropdownsearch-placeholder"]')?.textContent?.trim() || '')).map(e => e.id));
  for (const id of ids) {
    await Dropdown.fromLocator(page.locator(`[id="${id}"]`)).select(/./).catch(() => page.keyboard.press('Escape'));
    await page.waitForTimeout(700);
  }
  const kosong: string[] = await page.locator('input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]), textarea').evaluateAll(els =>
    els.filter(e => !(e as HTMLInputElement).readOnly && !(e as HTMLInputElement).disabled && !(e as HTMLInputElement).value && e.getAttribute('name') && !e.closest('[role="combobox"]'))
      .map(e => e.getAttribute('name') || ''));
  for (const name of kosong) {
    const el = page.locator(`input[name="${name}"], textarea[name="${name}"]`).first();
    if (/plafond|outstanding|amount|nominal/i.test(name)) await el.pressSequentially('1000000').catch(() => {});
    else await el.fill('Data uji otomatis').catch(() => {});
  }
  await page.screenshot({ path: `${OUT}/2-fasilitas-obligor-terisi.png`, fullPage: true });

  // Pindah section agar autosave terkirim, lalu muat ulang dan catat status.
  await form.sidebarItem('Struktur Pengajuan Kredit').click().catch(() => {});
  await page.waitForTimeout(3000);
  await form.goto(APP_ID, 'struktur_kredit');
  await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(3000);
  const status: Record<string, string> = {};
  for (const s of ['Struktur Pengajuan Kredit', 'Fasilitas Kredit & Obligor', 'Ringkasan Pengajuan']) {
    status[s] = await form.sidebarStatus(s).catch(() => '(tidak terbaca)');
  }
  await page.screenshot({ path: `${OUT}/3-status-setelah-reload.png`, fullPage: true });
  fs.writeFileSync(`${OUT}/hasil-${APP_ID}.json`, JSON.stringify({ appId: APP_ID, konfirmasiUbah, status }, null, 2));
  console.log('STATUS', JSON.stringify(status));
});
