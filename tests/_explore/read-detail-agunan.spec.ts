import { test, Page } from '@playwright/test';
import 'dotenv/config';
import * as fs from 'fs';
import { LoginPage } from '../../pages/base/LoginPage';
import { CreditApplicationForm } from '../../pages/base/BucketSection';

// READ-ONLY: menu Titik 3 > "Lihat detail" pada tiap kartu agunan. Tidak menyimpan, tidak mock.
const APP_ID = process.env.DEBITUR_TARGET || '';
const OUT = 'explore-output/agunan';

test('baca detail tiap agunan: pemilik (read-only)', async ({ page }) => {
  test.setTimeout(240000);
  test.skip(!APP_ID, 'Set DEBITUR_TARGET=<App ID>.');
  fs.mkdirSync(OUT, { recursive: true });
  const gets: { u: string; body: string }[] = [];
  page.on('response', async r => {
    if (r.request().method() !== 'GET' || !/\/lossvc\//.test(r.url())) return;
    try { gets.push({ u: r.url().replace(/^.*\/lossvc/, '/lossvc'), body: (await r.text()).slice(0, 40000) }); } catch { /* tanpa body */ }
  });
  const l = new LoginPage(page);
  await l.goto(); await l.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!); await l.expectLoginSuccess();
  await page.setViewportSize({ width: 1366, height: 1400 });
  const form = new CreditApplicationForm(page);

  const buka = async () => {
    await form.goto(APP_ID, 'agunan');
    await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(3000);
    const hdr = page.locator('[class*="Collapsible-module_div_as_button"], [role="button"]').filter({ hasText: /^Data agunan$/i }).first();
    if (!(await page.locator('text=/Daftar agunan/i').first().isVisible({ timeout: 2000 }).catch(() => false))) await hdr.click();
    await page.waitForTimeout(2000);
  };
  const judul = /F041401 - Reksadana|AN02010301 - Rumah|^[A-Z0-9]+ - /;
  for (let i = 0; i < 2; i++) {
    await buka();
    const card = page.locator('text=/F041401 - Reksadana|AN02010301 - Rumah/').nth(i);
    await card.waitFor({ state: 'visible', timeout: 25000 });
    const title = (await card.innerText()).trim();
    await card.locator('xpath=ancestor::div[contains(@class, "Collapsible") or contains(@class, "Card") or contains(@class, "card") or contains(@class, "Item") or contains(@class, "border")][1]')
      .locator('button').filter({ has: page.locator('svg') }).first().click();
    await page.waitForTimeout(800);
    await page.locator('button, [role="menuitem"]').filter({ hasText: /^Lihat detail$/i }).first().click();
    await page.waitForTimeout(5000);
    fs.writeFileSync(`${OUT}/detail-${i + 1}-${APP_ID}.txt`, `${title}\n\n` + await page.locator('body').innerText());
    await page.screenshot({ path: `${OUT}/detail-${i + 1}-${APP_ID}.png`, fullPage: true });
  }
  void judul; void (null as unknown as Page);
  fs.writeFileSync(`${OUT}/detail-api-${APP_ID}.json`, JSON.stringify(gets, null, 2));
});
