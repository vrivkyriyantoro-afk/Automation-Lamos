import { test } from '@playwright/test';
import 'dotenv/config';
import * as fs from 'fs';
import { LoginPage } from '../../pages/base/LoginPage';
import { CreditApplicationForm } from '../../pages/base/BucketSection';
import { AspekUsahaSection } from '../../pages/buckets/data-usaha/AspekUsahaSection';
import { TradeCheckingSection } from '../../pages/buckets/data-usaha/TradeCheckingSection';

// Read-only diagnosa: kenapa dropdown Aspek usaha gagal dibuka & sidebar Trade checking tidak berpindah. Tidak memilih/mengisi.
const APP_ID = process.env.APP_ID || '01M79GW1XYEQAK97TM803HFY8F';
const OUT = 'explore-output/walk-readonly/diagnosa';
test('diagnosa Aspek usaha + Trade checking (read-only)', async ({ page }) => {
  test.setTimeout(240000);
  page.setDefaultTimeout(10000);
  fs.mkdirSync(OUT, { recursive: true });
  const l = new LoginPage(page);
  await l.goto(); await l.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!); await l.expectLoginSuccess();
  await page.setViewportSize({ width: 1280, height: 1800 });
  const form = new CreditApplicationForm(page);
  await form.goto(APP_ID, 'data_usaha');
  await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
  const rep: Record<string, unknown> = {};

  // 1) Aspek usaha dibuka via page object (collapsible), lalu buka satu dropdown.
  await new AspekUsahaSection(page).open().catch(e => { rep.aspekOpenErr = String(e).slice(0, 200); });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/1-aspek-terbuka.png`, fullPage: true });
  const cb = page.locator('[role="combobox"][id^="jenisProduk-"]').first();
  rep.jenisProdukInfo = await cb.evaluate(e => ({ id: e.id, disabled: e.getAttribute('aria-disabled'), expanded: e.getAttribute('aria-expanded'), visible: (e as HTMLElement).offsetParent !== null })).catch(() => 'tidak ditemukan');
  try {
    await cb.scrollIntoViewIfNeeded(); await cb.click(); await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/2-aspek-dropdown-dibuka.png` });
    rep.listboxes = await page.evaluate(() => [...document.querySelectorAll('[role="listbox"]')].map(e => ({ id: e.id, testid: e.getAttribute('data-testid'), html: e.outerHTML.slice(0, 700) })));
  } catch (e) { rep.clickErr = String(e).slice(0, 200); }
  await page.keyboard.press('Escape').catch(() => {});

  // 2) Trade checking via page object.
  await new TradeCheckingSection(page).open().catch(e => { rep.tradeOpenErr = String(e).slice(0, 200); });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/3-trade-terbuka.png`, fullPage: true });
  rep.tradeSidebar = await form.sidebarStatus('Trade checking').catch(() => '(tidak terbaca)');
  rep.tradeLabels = await page.locator('[class*="Collapsible-module_label"]').allInnerTexts();
  fs.writeFileSync(`${OUT}/diagnosa.json`, JSON.stringify(rep, null, 2));
});
