import { test } from '@playwright/test';
import fs from 'fs';
import { LoginPage } from '../../../pages/base/LoginPage';

/** READ-ONLY: cari nomor pengajuan (NOMOR_PENGAJUAN) di daftar credit-application, catat baris + link/App ID. */
test('cari nomor pengajuan', async ({ page }) => {
  test.setTimeout(180000);
  const nomor = process.env.NOMOR_PENGAJUAN!;
  await page.setViewportSize({ width: 1280, height: 1000 });
  const login = new LoginPage(page);
  await login.goto();
  await login.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!);
  await login.expectLoginSuccess();
  await page.goto('https://los-fe-lamos-sit.devs.banksinarmas.com/lamos/credit-application', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(5000);
  const out = 'explore-output/agunan';
  fs.mkdirSync(out, { recursive: true });
  const log: string[] = [];
  const cari = page.locator('input[placeholder*="cari" i], input[type="search"]').first();
  if (await cari.count()) {
    await cari.fill(nomor);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(4000);
  } else log.push('KOTAK CARI TIDAK DITEMUKAN');
  await page.screenshot({ path: `${out}/cari-nomor-pengajuan.png`, fullPage: true });
  log.push((await page.locator('body').innerText()).slice(0, 3000));
  const links = await page.locator('a[href*="credit-application/"]').evaluateAll(as => as.map(a => (a as HTMLAnchorElement).href));
  log.push('LINKS: ' + links.slice(0, 20).join(' | '));
  // Buka baris target (hanya melihat): klik titik tiga baris -> catat menu, lalu klik ID baris -> catat URL
  const baris = page.locator('tr').filter({ hasText: nomor }).first();
  if (await baris.count()) {
    await baris.locator('button:has(svg)').last().click();
    await page.waitForTimeout(1000);
    log.push('MENU: ' + (await page.locator('[role="menu"], [role="menuitem"]').allInnerTexts()).join(' | '));
    await page.screenshot({ path: `${out}/cari-nomor-pengajuan-menu.png` });
    await page.getByText('Lanjutkan pengajuan', { exact: true }).first().click();
    await page.waitForURL(/credit-application\/[0-9A-Z]{26}/, { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(4000);
    log.push('URL SETELAH KLIK: ' + page.url());
    await page.screenshot({ path: `${out}/cari-nomor-pengajuan-buka.png` });
  }
  fs.writeFileSync(`${out}/cari-nomor-pengajuan.txt`, log.join('\n'));
});
