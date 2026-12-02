import { test } from '@playwright/test';
import 'dotenv/config';
import * as fs from 'fs';
import { LoginPage } from '../../pages/base/LoginPage';
import { CreditApplicationForm } from '../../pages/base/BucketSection';
import { Dropdown } from '../../pages/controls/FormControls';

// Read-only: baca opsi dropdown (buka lalu Escape, tidak memilih).
const APP_ID = process.env.APP_ID || '01M79GW1XYEQAK97TM803HFY8F';
const U = 'usahaArray.0';
test('probe opsi dropdown Data Usaha (read-only)', async ({ page }) => {
  test.setTimeout(240000);
  page.setDefaultTimeout(15000);
  const l = new LoginPage(page);
  await l.goto(); await l.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!); await l.expectLoginSuccess();
  await page.setViewportSize({ width: 1280, height: 1800 });
  const form = new CreditApplicationForm(page);
  await form.goto(APP_ID, 'data_usaha');
  await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
  await form.sidebarItem('Informasi badan usaha').click();
  await page.waitForTimeout(2500);
  const out: Record<string, string[]> = {};
  for (const k of [`${U}.bentukUsaha`, `${U}.dataUsaha.0.kategori`, `${U}.dataUsaha.0.segmen`, `${U}.dataUsaha.0.sektorEkonomi`]) {
    try { out[k] = (await Dropdown.fromLocator(page.locator(`[role="combobox"][id^="${k}-"]`).first()).options()).slice(0, 40); }
    catch (e) { out[k] = ['(gagal: ' + String(e).slice(0, 80) + ')']; }
    await page.keyboard.press('Escape').catch(() => {});
  }
  fs.writeFileSync('explore-output/walk-readonly/probe-opsi-data-usaha.json', JSON.stringify(out, null, 2));
});
