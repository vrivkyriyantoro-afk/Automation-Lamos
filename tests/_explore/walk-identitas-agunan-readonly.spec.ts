import { test } from '@playwright/test';
import 'dotenv/config';
import * as fs from 'fs';
import { LoginPage } from '../../pages/base/LoginPage';

// Read-only: telusuri bucket Identitas -> Agunan -> Dokumen untuk satu App ID. Tidak ada Simpan/Kirim/Hapus/upload.
const APP_ID = process.env.APP_ID || '01M79GW1XYEQAK97TM803HFY8F';
const BASE = 'https://los-fe-lamos-sit.devs.banksinarmas.com/lamos/credit-application';
const BUCKETS = ['identitas_pengecekan', 'agunan', 'dokumen'];
const OUT = 'explore-output/walk-readonly';

test('Walkthrough bucket Identitas -> Agunan (read-only)', async ({ page }) => {
  test.setTimeout(300000);
  fs.mkdirSync(OUT, { recursive: true });
  const bad: string[] = [];
  page.on('response', r => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${r.url()}`); });
  page.on('console', m => { if (m.type() === 'error') bad.push(`console.error ${m.text().slice(0, 200)}`); });

  const l = new LoginPage(page);
  await l.goto(); await l.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!); await l.expectLoginSuccess();

  const report: Record<string, unknown> = { appId: APP_ID, buckets: {} };
  for (const b of BUCKETS) {
    const mark = bad.length;
    await page.setViewportSize({ width: 1280, height: 1800 });
    await page.goto(`${BASE}/${APP_ID}/create?bucket=${b}&debtorType=individual`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(8000);
    const text = await page.locator('body').innerText();
    await page.screenshot({ path: `${OUT}/${b}.png`, fullPage: true });
    fs.writeFileSync(`${OUT}/${b}.txt`, text);
    (report.buckets as Record<string, unknown>)[b] = { url: page.url(), chars: text.length, errors: bad.slice(mark) };
  }
  fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
});
