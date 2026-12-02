import { test } from '@playwright/test';
import 'dotenv/config';
import * as fs from 'fs';
import { LoginPage } from '../../pages/base/LoginPage';
import { CreditApplicationForm } from '../../pages/base/BucketSection';

// Read-only: daftar id combobox + radio + nama input per section (tanpa klik selain navigasi tab/sidebar).
const APP_ID = process.env.APP_ID || '01M79GW1XYEQAK97TM803HFY8F';
const PLAN: Record<string, string[]> = {
  struktur_kredit: ['Struktur Pengajuan Kredit', 'Fasilitas Kredit & Obligor'],
  data_usaha: ['Informasi badan usaha', 'Aspek usaha', 'Trade checking', 'Site visit report & QC'],
  penilaian_kelayakan: ['General eligibility criteria', 'QCA'],
};
test('probe id combobox (read-only)', async ({ page }) => {
  test.setTimeout(300000);
  const l = new LoginPage(page);
  await l.goto(); await l.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!); await l.expectLoginSuccess();
  await page.setViewportSize({ width: 1280, height: 1800 });
  const form = new CreditApplicationForm(page);
  const out: Record<string, unknown> = {};
  for (const [bucket, sections] of Object.entries(PLAN)) {
    await form.goto(APP_ID, bucket as never);
    await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(3000);
    for (const s of sections) {
      await form.sidebarItem(s).click().catch(() => {});
      await page.waitForTimeout(2500);
      out[`${bucket}__${s}`] = await page.evaluate(() => ({
        combobox: [...document.querySelectorAll('[role="combobox"]')].map(e => ({
          id: e.id, disabled: e.getAttribute('aria-disabled'), value: e.querySelector('[data-testid="dropdownsearch-placeholder"]')?.textContent?.trim() || '' })),
        radiogroups: [...document.querySelectorAll('[role="radiogroup"]')].map(e => ({
          label: document.getElementById(e.getAttribute('aria-labelledby') || '')?.textContent?.trim() || '', checked: e.querySelector('input:checked')?.parentElement?.textContent?.trim() || '' })),
        inputs: [...document.querySelectorAll('input:not([type="hidden"]):not([type="radio"]), textarea')].map(e => ({
          name: e.getAttribute('name') || '', ro: (e as HTMLInputElement).readOnly || (e as HTMLInputElement).disabled, v: (e as HTMLInputElement).value })).filter(x => x.name),
      }));
    }
  }
  fs.writeFileSync('explore-output/walk-readonly/probe-combobox-ids.json', JSON.stringify(out, null, 2));
});
