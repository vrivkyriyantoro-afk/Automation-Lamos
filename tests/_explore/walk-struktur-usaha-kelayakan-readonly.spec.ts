import { test } from '@playwright/test';
import 'dotenv/config';
import * as fs from 'fs';
import { LoginPage } from '../../pages/base/LoginPage';

// Read-only: buka tab Struktur Kredit, Data Usaha, Penilaian Kelayakan lewat klik menu. Tidak ada isi/Simpan/Kirim/Hapus/upload.
const APP_ID = process.env.APP_ID || '01M79GW1XYEQAK97TM803HFY8F';
const START = `https://los-fe-lamos-sit.devs.banksinarmas.com/lamos/credit-application/${APP_ID}/create?bucket=agunan&debtorType=individual`;
const TABS = ['Struktur Kredit', 'Data Usaha', 'Penilaian Kelayakan'];
const OUT = 'explore-output/walk-readonly';

test('Walkthrough Struktur Kredit, Data Usaha, Penilaian Kelayakan (read-only)', async ({ page }) => {
  test.setTimeout(300000);
  fs.mkdirSync(OUT, { recursive: true });
  const bad: string[] = [];
  page.on('response', r => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${r.url()}`); });
  page.on('console', m => { if (m.type() === 'error') bad.push(`console.error ${m.text().slice(0, 200)}`); });

  const l = new LoginPage(page);
  await l.goto(); await l.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!); await l.expectLoginSuccess();
  await page.setViewportSize({ width: 1280, height: 1800 });
  await page.goto(START, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(6000);

  const report: Record<string, unknown> = { appId: APP_ID };
  for (const t of TABS) {
    const mark = bad.length;
    await page.getByText(t, { exact: true }).first().click();
    await page.waitForTimeout(3000);
    await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(3000);
    const slug = t.toLowerCase().replace(/[^a-z]+/g, '_');
    const text = await page.locator('body').innerText();
    await page.screenshot({ path: `${OUT}/${slug}.png`, fullPage: true });
    fs.writeFileSync(`${OUT}/${slug}.txt`, text);
    const inputs = await page.locator('input:not([type="hidden"]), textarea').evaluateAll(els =>
      els.map(e => ({ name: e.getAttribute('name') || '', placeholder: e.getAttribute('placeholder') || '', type: (e as HTMLInputElement).type, value: (e as HTMLInputElement).value || '', disabled: (e as HTMLInputElement).disabled })));
    report[slug] = { url: page.url(), chars: text.length, stillLoading: /Memuat form/.test(text), inputs: inputs.length, errors: bad.slice(mark) };
    fs.writeFileSync(`${OUT}/${slug}-inputs.json`, JSON.stringify(inputs, null, 2));
  }
  fs.writeFileSync(`${OUT}/report-struktur-usaha-kelayakan.json`, JSON.stringify(report, null, 2));
});
