import { test, Page } from '@playwright/test';
import 'dotenv/config';
import * as fs from 'fs';
import { LoginPage } from '../../pages/base/LoginPage';
import { BucketSection, BucketId, CreditApplicationForm } from '../../pages/base/BucketSection';
import { RadioGroup } from '../../pages/controls/FormControls';
import { AspekUsahaSection } from '../../pages/buckets/data-usaha/AspekUsahaSection';
import { TradeCheckingSection } from '../../pages/buckets/data-usaha/TradeCheckingSection';
import { GeneralEligibilityCriteriaSection } from '../../pages/buckets/penilaian-kelayakan/GeneralEligibilityCriteriaSection';
import { QcaSection } from '../../pages/buckets/penilaian-kelayakan/QcaSection';

// MENULIS ke SIT (izin user). Data dummy. TIDAK menekan Kirim/Lanjutkan/Hapus. Upload: PNG 1x1 buatan sendiri (scratchpad).
const APP_ID = process.env.APP_ID || '01M79GW1XYEQAK97TM803HFY8F';
const FOTO = process.env.FOTO_UJI!; // path PNG dummy
const OUT = 'explore-output/walk-readonly/fill-tahap3';

class SiteVisitSection extends BucketSection {
  readonly bucket: BucketId = 'data_usaha';
  readonly title = 'Site visit report & QC';
  readonly sidebarTitle = 'Site visit report & QC';
}

test('Tahap 3: perbaiki Trade checking, Site visit, General eligibility', async ({ page }) => {
  test.setTimeout(600000);
  page.setDefaultTimeout(15000);
  fs.mkdirSync(OUT, { recursive: true });
  const writes: { m: string; u: string; s?: number }[] = [];
  page.on('request', r => { if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(r.method()) && /\/lossvc\//.test(r.url())) writes.push({ m: r.method(), u: r.url().replace(/^.*\/lossvc/, '/lossvc').replace(/01M[0-9A-Z]{23}/g, '<id>') }); });
  page.on('response', r => { if (r.request().method() === 'GET') return; const w = writes.find(x => x.s === undefined && r.url().includes(x.u.split('<id>')[0].slice(-12))); if (w) w.s = r.status(); });
  const hasil: Record<string, unknown> = {};
  const save = () => fs.writeFileSync(`${OUT}/hasil.json`, JSON.stringify({ appId: APP_ID, writes, hasil }, null, 2));
  const mark = () => writes.length;

  const l = new LoginPage(page);
  await l.goto(); await l.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!); await l.expectLoginSuccess();
  await page.setViewportSize({ width: 1280, height: 1800 });
  const form = new CreditApplicationForm(page);
  const bukaBucket = async (b: BucketId) => {
    await form.goto(APP_ID, b);
    await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(2500);
  };

  // --- 1) Trade checking: radio "Ada informasi negatif?" -> "Tidak ada"
  try {
    const m0 = mark();
    await bukaBucket('data_usaha');
    const tc = await new TradeCheckingSection(page).open();
    await page.waitForTimeout(1500);
    const opts = await page.getByRole('radiogroup', { name: 'Ada informasi negatif?' }).locator('[class*="radio-container"]').allInnerTexts();
    await new RadioGroup(page, 'Ada informasi negatif?').select('Tidak ada');
    await page.keyboard.press('Escape').catch(() => {});
    await page.screenshot({ path: `${OUT}/1-trade-checking.png`, fullPage: true });
    await new AspekUsahaSection(page).open(); // pindah section -> autosave
    await page.waitForTimeout(3000);
    hasil['Trade checking'] = { opsiRadio: opts, writes: writes.slice(m0), root: !!tc };
  } catch (e) { hasil['Trade checking'] = { ERROR: String(e).slice(0, 250) }; }
  save();

  // --- 2) Site visit: PIC debitur, Lokasi kunjungan, upload 5 dokumen wajib (eksterior sudah ada; foto tambahan opsional)
  try {
    const m0 = mark();
    const sv = await new SiteVisitSection(page).open();
    await page.waitForTimeout(1500);
    const inputs = await sv.root.locator('input:not([type="file"])').evaluateAll(els =>
      els.map(e => ({ name: e.getAttribute('name') || '', ph: e.getAttribute('placeholder') || '', v: (e as HTMLInputElement).value })));
    const kosong = sv.root.locator('input:not([type="file"])').filter({ has: page.locator(':scope') });
    // PIC debitur & Lokasi kunjungan: input teks kosong ber-placeholder "Masukkan..." selain "rekan lainnya"
    const targets = sv.root.locator('input[placeholder^="Masukkan"]:not([placeholder*="rekan"])');
    const n = await targets.count();
    const isi = ['MUCHAMMAD TAUFAN', 'Jakarta Pusat'];
    for (let i = 0; i < Math.min(n, 2); i++) { await targets.nth(i).fill(isi[i]); }
    const files = sv.root.locator('input[type="file"]');
    const nf = await files.count();
    const diupload: number[] = [];
    for (let i = 1; i <= 5 && i < nf; i++) { await files.nth(i).setInputFiles(FOTO); diupload.push(i); await page.waitForTimeout(1500); }
    await page.keyboard.press('Escape').catch(() => {});
    await page.screenshot({ path: `${OUT}/2-site-visit.png`, fullPage: true });
    await new AspekUsahaSection(page).open();
    await page.waitForTimeout(3000);
    hasil['Site visit'] = { inputs, targetsDitemukan: n, fileInputs: nf, diupload, writes: writes.slice(m0), kosong: !!kosong };
  } catch (e) { hasil['Site visit'] = { ERROR: String(e).slice(0, 250) }; }
  save();

  // --- 3) General eligibility: baris 2 -> Pass, lalu BENAR-BENAR pindah section (buka QCA) dan cek ada PUT
  try {
    const m0 = mark();
    await bukaBucket('penilaian_kelayakan');
    const gec = await new GeneralEligibilityCriteriaSection(page).open();
    await page.waitForTimeout(1500);
    const sebelum = await gec.criteria.result(2).catch(() => '(tidak terbaca)');
    await gec.criteria.setResult(2, 'Pass');
    const sesudah = await gec.criteria.result(2).catch(() => '(tidak terbaca)');
    await page.screenshot({ path: `${OUT}/3-gec-diisi.png`, fullPage: true });
    await new QcaSection(page).open(); // meninggalkan section
    await page.waitForTimeout(4000);
    hasil['General eligibility'] = { baris2Sebelum: sebelum, baris2Sesudah: sesudah, writesSetelahPindahSection: writes.slice(m0) };
  } catch (e) { hasil['General eligibility'] = { ERROR: String(e).slice(0, 250) }; }
  save();

  // --- Verifikasi setelah muat ulang
  for (const [bucket, titles] of [['data_usaha', ['Informasi badan usaha', 'Aspek usaha', 'Trade checking', 'Site visit report & QC']], ['penilaian_kelayakan', ['Knock-out criteria', 'General eligibility criteria', 'QCA']]] as const) {
    await bukaBucket(bucket);
    const st: Record<string, string> = {};
    for (const t of titles) st[t] = await form.sidebarStatus(t).catch(() => '(tidak terbaca)');
    hasil[`STATUS_${bucket}`] = st;
    await page.screenshot({ path: `${OUT}/status-${bucket}.png`, fullPage: true });
    save();
  }
});
