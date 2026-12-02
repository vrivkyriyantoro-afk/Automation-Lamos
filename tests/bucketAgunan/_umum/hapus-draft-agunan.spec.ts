import { expect, Locator, Page, test } from '@playwright/test';
import fs from 'fs';
import { APP_ID_PERORANGAN, loginAndOpen } from '../_shared/agunanModal';

/**
 * Hapus draf agunan berdasarkan bukti pemilikan/nomor di kartu (DRAFT_HAPUS="88299,83899").
 * DESTRUKTIF: hanya klik konfirmasi bila HAPUS_CONFIRM=1. Tanpa itu berhenti di dialog + screenshot.
 */
const TARGETS = (process.env.DRAFT_HAPUS || '').split(',').map(s => s.trim()).filter(Boolean);
const out = 'explore-output/agunan';

/** Kartu = ancestor terdekat dari teks target yang punya tombol ikon (titik 3) dan hanya memuat SATU kartu. */
function kartu(page: Page, teks: string): Locator {
  // div terdalam yang memuat teks target + link "Tampilkan informasi lengkap" + tombol ikon (last = terdalam)
  return page.locator('div').filter({ hasText: teks }).filter({ hasText: /Tampilkan informasi lengkap/ })
    .filter({ has: page.locator('button:has(svg)') }).last();
}

test('hapus draf agunan', async ({ page }) => {
  test.setTimeout(240000);
  test.skip(!TARGETS.length, 'Set DRAFT_HAPUS');
  fs.mkdirSync(out, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 1000 });
  await loginAndOpen(page, APP_ID_PERORANGAN, 'individual');
  await page.getByText(/Draf agunan \(\d+\)/).first().waitFor({ timeout: 45000 });

  for (const t of TARGETS) {
    const k = kartu(page, t);
    await k.scrollIntoViewIfNeeded();
    // Pastikan kartu hanya berisi draf target ini (bukan agunan lain)
    const isi = (await k.innerText()).replace(/\s+/g, ' ');
    console.log(`KARTU[${t}]: ${isi}`);
    expect(isi).toContain(t);
    expect(isi).not.toContain('SHM UJI');
    await k.locator('button:has(svg)').first().click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${out}/hapus-${t}-menu.png` });
    await page.locator('button, [role="menuitem"]').filter({ hasText: /Hapus agunan/i }).first().click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/hapus-${t}-dialog.png` });
    if (process.env.HAPUS_CONFIRM !== '1') return;
    // Dialog "Hapus agunan?" bukan role=dialog; tombolnya <button> biasa (Batalkan | Hapus).
    await expect(page.locator('h2').filter({ hasText: 'Hapus agunan?' })).toHaveCount(1, { timeout: 10000 });
    await page.locator('button').filter({ hasText: /^\s*Hapus\s*$/ }).last().click();
    await page.waitForTimeout(3000);
    await expect(page.getByText(t, { exact: true })).toHaveCount(0, { timeout: 15000 });
    await page.screenshot({ path: `${out}/hapus-${t}-selesai.png` });
  }
});
