import { test } from '@playwright/test';
import 'dotenv/config';
import * as fs from 'fs';
import { LoginPage } from '../../pages/base/LoginPage';

// Read-only: klik tiap section sidebar, catat field wajib/state tombol, buka dropdown hanya untuk membaca opsi (Escape, tidak memilih).
// Tidak ada isi/Simpan/Kirim/Hapus/upload.
const APP_ID = process.env.APP_ID || '01M79GW1XYEQAK97TM803HFY8F';
const BASE = `https://los-fe-lamos-sit.devs.banksinarmas.com/lamos/credit-application/${APP_ID}/create`;
const OUT = 'explore-output/walk-readonly/sections';
const PLAN: Record<string, string[]> = {
  struktur_kredit: ['Struktur Pengajuan Kredit', 'Fasilitas Kredit & Obligor', 'Ringkasan Pengajuan'],
  data_usaha: ['Informasi badan usaha', 'Aspek usaha', 'Trade checking', 'Site visit report & QC'],
  penilaian_kelayakan: ['Knock-out criteria', 'General eligibility criteria', 'QCA'],
};

test('Eksplor section Struktur Kredit, Data Usaha, Penilaian Kelayakan (read-only)', async ({ page }) => {
  test.setTimeout(600000);
  fs.mkdirSync(OUT, { recursive: true });
  const bad: string[] = [];
  page.on('response', r => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${r.url()}`); });
  const writes: string[] = [];
  page.on('request', r => { if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(r.method())) writes.push(`${r.method()} ${r.url()}`); });

  const l = new LoginPage(page);
  await l.goto(); await l.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!); await l.expectLoginSuccess();
  await page.setViewportSize({ width: 1280, height: 1800 });

  const report: Record<string, unknown> = { appId: APP_ID };
  for (const [bucket, sections] of Object.entries(PLAN)) {
    await page.goto(`${BASE}?bucket=${bucket}&debtorType=individual`, { waitUntil: 'domcontentloaded' });
    await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(4000);
    for (const s of sections) {
      const mark = bad.length;
      const slug = `${bucket}__${s.toLowerCase().replace(/[^a-z]+/g, '_')}`;
      await page.getByText(s, { exact: true }).first().click({ force: true }).catch(() => {});
      await page.waitForTimeout(2500);
      const text = await page.locator('body').innerText();
      await page.screenshot({ path: `${OUT}/${slug}.png`, fullPage: true });
      fs.writeFileSync(`${OUT}/${slug}.txt`, text);

      const buttons = await page.locator('button').evaluateAll(els =>
        els.map(e => ({ text: (e.textContent || '').trim().slice(0, 40), disabled: (e as HTMLButtonElement).disabled })).filter(b => b.text));
      const fields = await page.locator('input:not([type="hidden"]), textarea').evaluateAll(els =>
        els.map(e => ({ name: e.getAttribute('name') || '', ph: e.getAttribute('placeholder') || '', type: (e as HTMLInputElement).type, value: (e as HTMLInputElement).value || '', disabled: (e as HTMLInputElement).disabled, readonly: (e as HTMLInputElement).readOnly })));

      // Baca opsi dropdown ("Pilih ..."), maksimal 10 per section, tanpa memilih.
      const dropdowns: Record<string, string[]> = {};
      // Ambil label sekali di awal (tanpa menunggu elemen), lalu klik per label dengan timeout pendek.
      const labels = (await page.getByText(/^Pilih /).evaluateAll(els => els.map(e => (e.textContent || '').trim()))).slice(0, 10);
      for (let i = 0; i < labels.length; i++) {
        const label = labels[i];
        try {
          await page.getByText(label, { exact: true }).first().click({ timeout: 3000 });
          await page.waitForTimeout(1200);
          const opts = (await page.getByRole('option').allInnerTexts()).map(x => x.trim()).filter(Boolean).slice(0, 40);
          dropdowns[`${i}:${label}`] = opts;
        } catch { dropdowns[`${i}:${label}`] = ['(gagal dibuka)']; }
        await page.keyboard.press('Escape').catch(() => {});
        await page.waitForTimeout(400);
      }
      report[slug] = { url: page.url(), chars: text.length, buttons, fields: fields.length, dropdowns, errors: bad.slice(mark) };
      fs.writeFileSync(`${OUT}/${slug}-fields.json`, JSON.stringify(fields, null, 2));
      report.writeRequests = writes;
      fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2)); // tulis per section agar tidak hilang bila timeout
    }
  }
  report.writeRequests = writes; // bukti: harus kosong kecuali GET-only
  fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
});
