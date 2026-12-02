import { test } from '@playwright/test';
import 'dotenv/config';
import * as fs from 'fs';
import { LoginPage } from '../../pages/base/LoginPage';
import { CreditApplicationForm } from '../../pages/base/BucketSection';

// Read-only: buka tiap combobox (Escape, tidak memilih) dan baca opsinya. Juga catat radio + input per section.
const APP_ID = process.env.APP_ID || '01M79GW1XYEQAK97TM803HFY8F';
const PLAN: [string, string][] = [
  ['struktur_kredit', 'Fasilitas Kredit & Obligor'],
  ['data_usaha', 'Aspek usaha'],
  ['data_usaha', 'Trade checking'],
  ['data_usaha', 'Site visit report & QC'],
  ['penilaian_kelayakan', 'General eligibility criteria'],
  ['penilaian_kelayakan', 'QCA'],
];
test('probe opsi tahap 2 (read-only)', async ({ page }) => {
  test.setTimeout(540000);
  page.setDefaultTimeout(8000);
  const l = new LoginPage(page);
  await l.goto(); await l.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!); await l.expectLoginSuccess();
  await page.setViewportSize({ width: 1280, height: 1800 });
  const form = new CreditApplicationForm(page);
  const out: Record<string, unknown> = {};
  let bucket = '';
  for (const [b, s] of PLAN) {
    if (b !== bucket) {
      await form.goto(APP_ID, b as never);
      await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
      await page.waitForTimeout(3000); bucket = b;
    }
    await form.sidebarItem(s).click().catch(() => {});
    await page.waitForTimeout(2500);
    const ids: string[] = await page.locator('[role="combobox"][id*="-_r_"]').evaluateAll(els =>
      els.filter(e => e.getAttribute('aria-disabled') !== 'true').map(e => e.id));
    const dropdowns: Record<string, string[]> = {};
    const cap = s === 'QCA' ? 3 : 30;
    for (const id of ids.slice(0, cap)) {
      const key = id.replace(/-_r_.*$/, '').replace(/^01M[0-9A-Z]{23}_/, '');
      try {
        const cb = page.locator(`[id="${id}"]`);
        await cb.scrollIntoViewIfNeeded();
        await cb.click();
        const lb = page.locator(`[id="${id}-listbox"]`);
        await lb.locator('li button').first().waitFor({ timeout: 5000 });
        dropdowns[key] = (await lb.locator('li:not(.sticky) button').allInnerTexts()).map(x => x.trim()).slice(0, 30);
      } catch { dropdowns[key] = ['(kosong/gagal dibuka)']; }
      await page.keyboard.press('Escape').catch(() => {});
      await page.waitForTimeout(300);
    }
    // react-select (General eligibility criteria)
    const rs: Record<string, string[]> = {};
    if (s === 'General eligibility criteria') {
      const inputs = page.locator('input[id^="react-select-"][id$="-input"]');
      for (let i = 0; i < Math.min(await inputs.count(), 4); i++) {
        try { await inputs.nth(i).click({ force: true }); await page.waitForTimeout(800);
          rs[`rs${i}`] = (await page.locator('[role="option"]').allInnerTexts()).map(x => x.trim()).slice(0, 15); } catch { rs[`rs${i}`] = ['(gagal)']; }
        await page.keyboard.press('Escape').catch(() => {});
      }
    }
    const radios = await page.evaluate(() => [...document.querySelectorAll('[role="radiogroup"]')].map(e => ({
      q: document.getElementById(e.getAttribute('aria-labelledby') || '')?.textContent?.trim() || '', checked: e.querySelector('input:checked')?.parentElement?.textContent?.trim() || '',
      opts: [...e.querySelectorAll('[class*="radio-container"]')].map(x => x.textContent?.trim()) })));
    out[`${b}__${s}`] = { combobox_total: ids.length, dropdowns, rs, radios };
    fs.writeFileSync('explore-output/walk-readonly/probe-opsi-tahap2.json', JSON.stringify(out, null, 2));
  }
});
