import { test } from '@playwright/test';
import fs from 'fs';
import { APP_ID_PERORANGAN, loginAndOpen } from '../_shared/agunanModal';

/** Eksplorasi READ-ONLY: status Data Agunan setelah reload + isi section "Pengikatan agunan ke fasilitas". */
test('explore pengikatan agunan ke fasilitas', async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1280, height: 1000 });
  await loginAndOpen(page, APP_ID_PERORANGAN, 'individual');
  await page.getByText('Pengikatan agunan ke fasilitas', { exact: true }).first().waitFor({ timeout: 45000 });
  await page.waitForTimeout(3000);
  const out = 'explore-output/agunan';
  fs.mkdirSync(out, { recursive: true });
  const log: string[] = [];
  await page.screenshot({ path: `${out}/pengikatan-0-data-agunan.png`, fullPage: true });
  log.push('--- body setelah reload ---', (await page.locator('body').innerText()).slice(0, 1500));
  await page.getByText('Pengikatan agunan ke fasilitas', { exact: true }).first().click();
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${out}/pengikatan-1.png`, fullPage: true });
  log.push('--- body pengikatan ---', await page.locator('body').innerText());
  const btns = await page.locator('button:visible').allInnerTexts();
  log.push('--- buttons ---', btns.map(b => b.replace(/\s+/g, ' ')).join(' | '));
  // Buka kartu produk (hanya melihat, tanpa simpan)
  await page.getByText(/Produk\s*:\s*SME Umum/).first().click();
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${out}/pengikatan-2-produk.png`, fullPage: true });
  log.push('--- setelah klik produk ---', await page.locator('body').innerText());
  log.push('URL: ' + page.url());
  // Buka modal "Tambah agunan" di kartu produk (hanya melihat; ditutup tanpa simpan)
  await page.locator('button').filter({ hasText: /^\s*Tambah agunan\s*$/ }).last().click();
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${out}/pengikatan-3-tambah-agunan.png`, fullPage: true });
  log.push('--- modal tambah agunan (pengikatan) ---', await page.locator('body').innerText());
  await page.getByText('AN020101 - Tanah', { exact: true }).last().click();
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${out}/pengikatan-4-item-terbuka.png`, fullPage: true });
  log.push('--- item agunan dibuka ---', await page.locator('body').innerText());
  log.push('INPUTS: ' + (await page.locator('input:visible, textarea:visible').evaluateAll(els => els.map(e => `${(e as HTMLInputElement).type}|${(e as HTMLInputElement).name}|${(e as HTMLInputElement).placeholder}|${(e as HTMLInputElement).value}`))).join(' ;; '));
  log.push('BUTTONS: ' + (await page.locator('button:visible').allInnerTexts()).map(b => b.replace(/\s+/g, ' ')).join(' | '));
  fs.writeFileSync(`${out}/pengikatan-explore.txt`, log.join('\n'));
});
