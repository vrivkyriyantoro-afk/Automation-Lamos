import { test, Page } from '@playwright/test';
import 'dotenv/config';
import * as fs from 'fs';
import { LoginPage } from '../../pages/base/LoginPage';
import { CreditApplicationForm } from '../../pages/base/BucketSection';
import { Dropdown, RadioGroup } from '../../pages/controls/FormControls';

// MENULIS ke SIT (izin user: "lanjutkan isi"). Data dummy. TIDAK menekan Kirim/Lanjutkan/Hapus.
// Catatan: id combobox di SIT kini `<key>-_r_N_` (bukan `<key>-rN`), jadi Dropdown.constructor bawaan tidak menemukannya.
const APP_ID = process.env.APP_ID || '01M79GW1XYEQAK97TM803HFY8F';
const OUT = 'explore-output/walk-readonly/fill-tahap1';

const dd = (page: Page, key: string) => Dropdown.fromLocator(page.locator(`[role="combobox"][id^="${key}-"]`).first());
const fill = async (page: Page, name: string, v: string) => {
  const el = page.locator(`input[name="${name}"], textarea[name="${name}"]`).first();
  await el.scrollIntoViewIfNeeded();
  await el.fill(v);
};
const kosong = async (page: Page, name: string) =>
  !(await page.locator(`input[name="${name}"], textarea[name="${name}"]`).first().inputValue().catch(() => 'x'));

test('Tahap 1: isi Struktur Pengajuan Kredit + Informasi Badan Usaha', async ({ page }) => {
  test.setTimeout(480000);
  page.setDefaultTimeout(15000);
  fs.mkdirSync(OUT, { recursive: true });
  const writes: { m: string; u: string; s?: number; body?: string }[] = [];
  page.on('request', r => {
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(r.method()) || !/\/lossvc\//.test(r.url())) return;
    writes.push({ m: r.method(), u: r.url().replace(/^.*\/lossvc/, '/lossvc'), body: (r.postData() || '').slice(0, 3000) });
  });
  page.on('response', r => {
    if (r.request().method() === 'GET') return;
    const w = writes.find(x => x.s === undefined && r.url().includes(x.u));
    if (w) w.s = r.status();
  });
  const save = () => fs.writeFileSync(`${OUT}/hasil.json`, JSON.stringify({ appId: APP_ID, writes, verify }, null, 2));
  const verify: Record<string, unknown> = {};

  const l = new LoginPage(page);
  await l.goto(); await l.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!); await l.expectLoginSuccess();
  await page.setViewportSize({ width: 1280, height: 1800 });
  const form = new CreditApplicationForm(page);

  // Izin user: modal "Ubah data?" (dampak ke skema bunga, agunan, RPC) dikonfirmasi "Lanjutkan Ubah". Dihitung untuk laporan.
  let konfirmasiUbah = 0;
  await page.addLocatorHandler(page.getByText('Ubah data?', { exact: true }), async () => {
    konfirmasiUbah++;
    await page.getByText('Lanjutkan Ubah', { exact: true }).last().click(); // overlay aria-hidden: getByRole tidak menemukan
  });

  // Rekam kondisi Agunan/Pengikatan SEBELUM (untuk menilai dampak "Ubah data").
  const snapAgunan = async (tag: string) => {
    await form.goto(APP_ID, 'agunan');
    await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(4000);
    fs.writeFileSync(`${OUT}/agunan-${tag}.txt`, await page.locator('body').innerText());
  };
  await snapAgunan('sebelum-run-ini'); // pembanding ASLI (sebelum perubahan apa pun): agunan-sebelum-ASLI.txt

  // --- Struktur Pengajuan Kredit
  await form.goto(APP_ID, 'struktur_kredit');
  await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
  await form.sidebarItem('Struktur Pengajuan Kredit').click();
  await page.waitForTimeout(2500);
  const F = 'products.0.facility.0';
  await dd(page, `${F}.submissionType`).select('Pengajuan Baru');
  await fill(page, `${F}.finalPlafon`, '500000000');
  await fill(page, `${F}.finalTenorMonths`, '36');
  await page.waitForTimeout(1500);
  await dd(page, `${F}.usagePurpose`).select('Modal Kerja');
  await fill(page, `${F}.usageDescription`, 'Tambahan modal kerja usaha (data uji otomatis)');
  await fill(page, `${F}.interestSchema.0.effectiveRatePA`, '10');
  await fill(page, `${F}.interestSchema.0.flateRatePA`, '5');
  await fill(page, `${F}.creditFee.0.percentage`, '1');
  await fill(page, `${F}.creditFee.1.percentage`, '0.2');
  await page.screenshot({ path: `${OUT}/1-struktur-terisi.png`, fullPage: true });

  // --- Informasi Badan Usaha (hanya field yang masih kosong; yang sudah terisi tidak diubah)
  await form.openBucket('data_usaha');
  await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
  await form.sidebarItem('Informasi badan usaha').click();
  await page.waitForTimeout(2500);
  const U = 'usahaArray.0';
  await dd(page, `${U}.bentukUsaha`).select('Perseorangan');
  if (await kosong(page, `${U}.nomorIzinBerusaha`)) await fill(page, `${U}.nomorIzinBerusaha`, '1234567890123');
  for (const [q, a] of [['Ada Izin Lainnya?', 'Tidak'], ['Apakah lokasi usaha tetap?', 'Ya'], ['Apakah status usaha sewa?', 'Tidak'], ['Tempat usaha memiliki parkir?', 'Ya']]) {
    await new RadioGroup(page, q).select(a);
  }
  if (await kosong(page, `${U}.dataUsaha.0.picName`)) await fill(page, `${U}.dataUsaha.0.picName`, 'MUCHAMMAD TAUFAN');
  // Opsi kategori terbukti (probe 2026-11-27): Service | Service (Hotel) | Construction | Lainnya | Manufacturing | Trading.
  await dd(page, `${U}.dataUsaha.0.kategori`).select('Service');
  await page.waitForTimeout(1500); // segmen/sektor diduga bergantung pada kategori (belum terbukti)
  await dd(page, `${U}.dataUsaha.0.segmen`).select(/./);
  await dd(page, `${U}.dataUsaha.0.sektorEkonomi`).select(/./);
  await page.screenshot({ path: `${OUT}/2-data-usaha-terisi.png`, fullPage: true });

  // Pindah section agar autosave terkirim, lalu muat ulang dan verifikasi.
  await form.sidebarItem('Aspek usaha').click().catch(() => {});
  await page.waitForTimeout(3000);
  save();

  for (const [bucket, sections] of [['struktur_kredit', ['Struktur Pengajuan Kredit', 'Fasilitas Kredit & Obligor', 'Ringkasan Pengajuan']], ['data_usaha', ['Informasi badan usaha', 'Aspek usaha']]] as const) {
    await form.goto(APP_ID, bucket);
    await page.getByText('Memuat form').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(3000);
    const status: Record<string, string> = {};
    for (const s of sections) status[s] = await form.sidebarStatus(s).catch(() => '(tidak terbaca)');
    await form.sidebarItem(sections[0]).click().catch(() => {});
    await page.waitForTimeout(2500);
    const fields = await page.evaluate(() => [
      ...[...document.querySelectorAll('input:not([type="hidden"]):not([type="radio"]), textarea')].map(e => ({ name: e.getAttribute('name') || '', value: (e as HTMLInputElement).value || '' })),
      ...[...document.querySelectorAll('[role="combobox"]')].map(e => ({ name: e.id.replace(/-_r_.*$/, ''), value: e.querySelector('[data-testid="dropdownsearch-placeholder"]')?.textContent?.trim() || '' })),
    ].filter(f => f.name));
    verify[bucket] = { status, fields };
    await page.screenshot({ path: `${OUT}/3-verifikasi-${bucket}.png`, fullPage: true });
    save();
  }
  await snapAgunan('sesudah');
  verify.konfirmasiUbah = konfirmasiUbah;
  save();
});
