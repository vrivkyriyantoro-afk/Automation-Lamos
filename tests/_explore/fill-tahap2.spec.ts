import { test, Page } from '@playwright/test';
import 'dotenv/config';
import * as fs from 'fs';
import { LoginPage } from '../../pages/base/LoginPage';
import { BucketSection, BucketId, CreditApplicationForm } from '../../pages/base/BucketSection';
import { Dropdown } from '../../pages/controls/FormControls';
import { FasilitasKreditObligorSection } from '../../pages/buckets/struktur-kredit/FasilitasKreditObligorSection';
import { AspekUsahaSection } from '../../pages/buckets/data-usaha/AspekUsahaSection';
import { TradeCheckingSection } from '../../pages/buckets/data-usaha/TradeCheckingSection';
import { GeneralEligibilityCriteriaSection } from '../../pages/buckets/penilaian-kelayakan/GeneralEligibilityCriteriaSection';
import { QcaSection } from '../../pages/buckets/penilaian-kelayakan/QcaSection';

// MENULIS ke SIT (izin user: "lanjutkan isi"). Data dummy generik. TIDAK menekan Kirim/Lanjutkan/Hapus. Tidak ada upload file.
const APP_ID = process.env.APP_ID || '01M79GW1XYEQAK97TM803HFY8F';
const OUT = 'explore-output/walk-readonly/fill-tahap2';

class SiteVisitSection extends BucketSection {
  readonly bucket: BucketId = 'data_usaha';
  readonly title = 'Site visit report & QC';
  readonly sidebarTitle = 'Site visit report & QC';
}

const nilaiTeks = (name: string): string | null => {
  const n = name.toLowerCase();
  if (/phone|telepon|telephone|hp$/.test(n)) return '081234567890';
  if (/postal|kodepos/.test(n)) return '10140';
  if (/(^|\.)(rt|rw)$/.test(n)) return '001';
  if (/^top$|tempo|days|hari/.test(n)) return '30';
  if (/amount|nominal|plafond|outstanding|volume|omset|modal|jumlah|total|nilai/.test(n)) return '1000000';
  if (/duration|lama|bulan|month/.test(n)) return '12';
  if (/date|tanggal/.test(n)) return null; // ditangani sebagai tanggal
  if (/time/.test(n)) return '10:00';
  return 'Data uji otomatis';
};

async function isiGenerik(page: Page, log: string[]) {
  for (let pass = 1; pass <= 3; pass++) {
    let changed = 0;
    // radio yang belum dipilih -> "Tidak"
    const groups = page.getByRole('radiogroup');
    for (let i = 0; i < await groups.count(); i++) {
      const g = groups.nth(i);
      if (await g.locator('input:checked').count()) continue;
      const q = ((await g.getAttribute('aria-labelledby').then(id => id ? page.locator(`[id="${id}"]`).textContent() : '')) || '').trim();
      await g.locator('[class*="radio-container"]').filter({ hasText: /^\s*Tidak\s*$/ }).locator('input[type="radio"]').check({ force: true }).catch(() => {});
      log.push(`radio "${q}" = Tidak`); changed++;
    }
    // combobox kosong -> opsi pertama
    const ids: string[] = await page.locator('[role="combobox"][id*="-_r_"]').evaluateAll(els =>
      els.filter(e => e.getAttribute('aria-disabled') !== 'true' && /^(Pilih|Masukkan)/.test(e.querySelector('[data-testid="dropdownsearch-placeholder"]')?.textContent?.trim() || '')).map(e => e.id));
    for (const id of ids) {
      try { await Dropdown.fromLocator(page.locator(`[id="${id}"]`)).select(/./);
        const v = await page.locator(`[id="${id}"] [data-testid="dropdownsearch-placeholder"]`).textContent();
        log.push(`dropdown ${id.replace(/-_r_.*$/, '')} = ${v?.trim()}`); changed++; await page.waitForTimeout(700);
      } catch { log.push(`dropdown ${id.replace(/-_r_.*$/, '')} GAGAL`); await page.keyboard.press('Escape').catch(() => {}); }
    }
    // react-select (General eligibility): pilih Pass
    const rs = page.locator('input[id^="react-select-"][id$="-input"]');
    for (let i = 0; i < await rs.count(); i++) {
      const wrap = rs.nth(i).locator('xpath=ancestor::div[contains(@class,"control") or contains(@class,"container")][1]');
      if (/Pass|Fail/.test((await wrap.innerText().catch(() => '')) || '')) continue;
      try { await rs.nth(i).click({ force: true }); await page.getByRole('option', { name: 'Pass', exact: true }).first().click({ timeout: 4000 });
        log.push(`react-select #${i} = Pass`); changed++; } catch { log.push(`react-select #${i} GAGAL`); await page.keyboard.press('Escape').catch(() => {}); }
    }
    // input/textarea kosong
    const names: { name: string; type: string }[] = await page.locator('input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]):not([type="file"]), textarea').evaluateAll(els =>
      els.filter(e => !(e as HTMLInputElement).readOnly && !(e as HTMLInputElement).disabled && !(e as HTMLInputElement).value && e.getAttribute('name') && !e.closest('[role="combobox"]'))
         .map(e => ({ name: e.getAttribute('name') || '', type: (e as HTMLInputElement).type })));
    for (const f of names) {
      const el = page.locator(`input[name="${f.name}"], textarea[name="${f.name}"]`).first();
      try {
        await el.scrollIntoViewIfNeeded();
        const v = nilaiTeks(f.name);
        if (v === null) { await el.click(); await el.fill('27 Nov 2026'); await el.press('Enter'); log.push(`tanggal ${f.name} = 27 Nov 2026`); }
        else if (/^(amount|nominal|plafond|outstanding|volume)/i.test(f.name) || /currency/.test(f.type)) { await el.pressSequentially(v.replace(/\D/g, '')); log.push(`angka ${f.name} = ${v}`); }
        else { await el.fill(v); log.push(`teks ${f.name} = ${v}`); }
        changed++;
      } catch { log.push(`input ${f.name} GAGAL`); }
    }
    if (!changed) break;
    await page.waitForTimeout(1200);
  }
}

test('Tahap 2: isi Obligor, Aspek usaha, Trade checking, Site visit, GEC, QCA', async ({ page }) => {
  test.setTimeout(1500000);
  page.setDefaultTimeout(15000);
  fs.mkdirSync(OUT, { recursive: true });
  const writes: { m: string; u: string; s?: number }[] = [];
  page.on('request', r => { if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(r.method()) && /\/lossvc\//.test(r.url())) writes.push({ m: r.method(), u: r.url().replace(/^.*\/lossvc/, '/lossvc').replace(/01M[0-9A-Z]{23}/g, '<id>') }); });
  page.on('response', r => { if (r.request().method() === 'GET') return; const w = writes.find(x => x.s === undefined && r.url().includes(x.u.replace(/<id>/g, '').slice(0, 20))); if (w) w.s = r.status(); });
  let konfirmasiUbah = 0;
  await page.addLocatorHandler(page.getByText('Ubah data?', { exact: true }), async () => { konfirmasiUbah++; await page.getByText('Lanjutkan Ubah', { exact: true }).last().click(); });

  const hasil: Record<string, unknown> = {};
  const save = () => fs.writeFileSync(`${OUT}/hasil.json`, JSON.stringify({ appId: APP_ID, konfirmasiUbah, writes, hasil }, null, 2));

  const l = new LoginPage(page);
  await l.goto(); await l.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!); await l.expectLoginSuccess();
  await page.setViewportSize({ width: 1280, height: 1800 });
  const form = new CreditApplicationForm(page);

  const PLAN: { bucket: BucketId; make: (p: Page) => BucketSection; sidebar: string }[] = [
    { bucket: 'struktur_kredit', make: p => new FasilitasKreditObligorSection(p), sidebar: 'Fasilitas Kredit & Obligor' },
    { bucket: 'data_usaha', make: p => new AspekUsahaSection(p), sidebar: 'Aspek usaha' },
    { bucket: 'data_usaha', make: p => new TradeCheckingSection(p), sidebar: 'Trade checking' },
    { bucket: 'data_usaha', make: p => new SiteVisitSection(p), sidebar: 'Site visit report & QC' },
    { bucket: 'penilaian_kelayakan', make: p => new GeneralEligibilityCriteriaSection(p), sidebar: 'General eligibility criteria' },
    { bucket: 'penilaian_kelayakan', make: p => new QcaSection(p), sidebar: 'QCA' },
  ];
  for (const s of PLAN) {
    const log: string[] = [];
    try {
      await form.goto(APP_ID, s.bucket);
      await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
      await page.waitForTimeout(2500);
      await s.make(page).open();
      await page.waitForTimeout(2000);
      await isiGenerik(page, log);
      await page.screenshot({ path: `${OUT}/${s.sidebar.replace(/\W+/g, '_')}.png`, fullPage: true });
      // pindah section agar autosave terkirim
      await form.sidebarItem(s.sidebar).click().catch(() => {});
      await page.waitForTimeout(3000);
    } catch (e) { log.push('ERROR: ' + String(e).slice(0, 220)); }
    hasil[s.sidebar] = { log };
    save();
  }
  // Verifikasi setelah muat ulang: status sidebar tiap section
  for (const [bucket, titles] of [['struktur_kredit', ['Struktur Pengajuan Kredit', 'Fasilitas Kredit & Obligor', 'Ringkasan Pengajuan']], ['data_usaha', ['Informasi badan usaha', 'Aspek usaha', 'Trade checking', 'Site visit report & QC']], ['penilaian_kelayakan', ['Knock-out criteria', 'General eligibility criteria', 'QCA']]] as const) {
    await form.goto(APP_ID, bucket);
    await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(3000);
    const st: Record<string, string> = {};
    for (const t of titles) st[t] = await form.sidebarStatus(t).catch(() => '(tidak terbaca)');
    (hasil as Record<string, unknown>)[`STATUS_${bucket}`] = st;
    await page.screenshot({ path: `${OUT}/status-${bucket}.png`, fullPage: true });
    save();
  }
});
