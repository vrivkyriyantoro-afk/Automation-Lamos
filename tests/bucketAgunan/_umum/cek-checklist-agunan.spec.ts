import { test } from '@playwright/test';
import fs from 'fs';
import { APP_ID_PERORANGAN, loginAndOpen } from '../_shared/agunanModal';

/**
 * Cek checklist bucket Agunan (READ-ONLY, tidak menulis ke SIT).
 * Aturan: docs/buckets/agunan.md bagian 5b (DOD-xx dari Jira, PRD-xx dari PRD Phase 2).
 * Laporan: explore-output/agunan/cek-checklist-<APP_ID>.md  (status per aturan: OK / GAGAL / KONFLIK / TIDAK DIUJI).
 */
const TAB: Record<string, string> = {
  'Identitas dan Pengecekan': 'identitas_pengecekan', 'Struktur Kredit': 'struktur_kredit', 'Data Usaha': 'data_usaha',
  'Penilaian Kelayakan': 'penilaian_kelayakan', 'Agunan': 'agunan',
};

type Hasil = { id: string; aturan: string; status: 'OK' | 'GAGAL' | 'KONFLIK' | 'TIDAK DIUJI'; bukti: string };

test('cek checklist bucket agunan (read-only)', async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1280, height: 1000 });
  await loginAndOpen(page, APP_ID_PERORANGAN, 'individual');
  await page.getByText('Pengikatan agunan ke fasilitas', { exact: true }).first().waitFor({ timeout: 45000 });
  await page.waitForTimeout(6000); // status sidebar diperbarui terlambat setelah load (diamati 2026-11-27)

  const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
  const bodyData = norm(await page.locator('body').innerText());
  const jumlah = (re: RegExp) => Number(bodyData.match(re)?.[1] ?? -1);
  const nFinal = jumlah(/Daftar agunan \((\d+)\)/);
  const nDraf = bodyData.match(/Draf agunan \((\d+)\)/) ? jumlah(/Draf agunan \((\d+)\)/) : 0;

  const sidebar = async (nama: string) => {
    const t = norm(await page.locator('button').filter({ hasText: nama }).first().innerText());
    return t.replace(nama, '').trim();
  };
  const statusData = await sidebar('Data Agunan');

  // Centang tab: ada <svg> di samping teks tab
  // Tab asli = div[role="tab"]#<kunci bucket>; centang = <div class="badge"><svg> di dalamnya.
  // (Jangan cari lewat teks: teks yang sama juga ada di <option> dropdown versi mobile.)
  const centang: Record<string, boolean> = {};
  for (const [nama, kunci] of Object.entries(TAB)) {
    centang[nama] = (await page.locator(`div[role="tab"]#${kunci} .badge svg`).count()) > 0;
  }

  // Halaman Pengikatan (hanya melihat)
  await page.getByText('Pengikatan agunan ke fasilitas', { exact: true }).first().click();
  await page.waitForTimeout(3000);
  const statusPengikatan = await sidebar('Pengikatan agunan ke fasilitas');
  const pengikatan = norm(await page.locator('body').innerText());
  const nProduk = (pengikatan.match(/Produk\s*:/g) || []).length;
  const nBelumDijamin = (pengikatan.match(/Belum dijamin/g) || []).length;
  const banner = (pengikatan.match(/Dijamin namun Beresiko|Dijamin penuh dan aman/g) || []).join(', ') || '-';
  const appraisal = pengikatan.match(/Total nilai appraisal yang dapat diagunkan\s*(Rp\S*\s*[\d.]+|Masih menunggu nilai final|Rp-)/)?.[1] ?? '?';
  const appraisalNol = /Masih menunggu nilai final|Rp-|Rp\S*\s*0$/.test(appraisal);
  await page.screenshot({ path: `explore-output/agunan/cek-checklist-${APP_ID_PERORANGAN}.png`, fullPage: true });

  const h: Hasil[] = [];
  const ada = (b: boolean) => (b ? 'OK' : 'GAGAL') as Hasil['status'];

  // DOD-04: Lengkap <=> >=1 final dan 0 draf
  const harusLengkap = nFinal >= 1 && nDraf === 0;
  h.push({ id: 'DOD-04', aturan: 'Data Agunan Lengkap = ≥1 agunan tersimpan dan 0 draf', status: ada(harusLengkap === /^Lengkap$/.test(statusData)),
    bukti: `final=${nFinal}, draf=${nDraf}, status sidebar="${statusData}"` });
  // DOD-05: semua produk terpetakan
  h.push({ id: 'DOD-05', aturan: 'Semua fasilitas/produk terpetakan ke ≥1 agunan', status: nProduk === 0 ? 'TIDAK DIUJI' : ada(nBelumDijamin === 0),
    bukti: `produk=${nProduk}, "Belum dijamin"=${nBelumDijamin}, status Pengikatan="${statusPengikatan}"` });
  // Konsistensi centang tab Agunan dengan status sidebar
  const tabAgunan = centang['Agunan'];
  const harusCentang = /^Lengkap$/.test(statusData) && nBelumDijamin === 0 && nProduk > 0;
  h.push({ id: 'DOD-05b', aturan: 'Tab Agunan bercentang bila Data Agunan Lengkap dan semua produk terpetakan', status: ada(tabAgunan === harusCentang),
    bukti: `tab Agunan centang=${tabAgunan}, diharapkan=${harusCentang}` });
  // DOD-06: rasio > 0 (konflik bila appraisal 0 tetapi tab bercentang)
  h.push({ id: 'DOD-06', aturan: 'Semua rasio LTV/CC/LM > 0 (hanya di Jira; tidak ada di PRD)', status: appraisalNol && tabAgunan ? 'KONFLIK' : appraisalNol ? 'OK' : 'TIDAK DIUJI',
    bukti: `total appraisal="${appraisal}", banner="${banner}", tab centang=${tabAgunan}` });
  for (const [id, a] of [['DOD-02', 'Duplikat Jenis Agunan + Bukti Kepemilikan ditolak'], ['DOD-03', 'Bukti Kepemilikan opsional bila Status Indent'],
    ['DOD-07', 'Fasilitas baru tanpa agunan → centang hilang'], ['DOD-08', 'Banner dari threshold dinamis'], ['DOD-09', 'SME Umum: parameter digabung']]) {
    h.push({ id, aturan: a, status: 'TIDAK DIUJI', bukti: 'butuh tulis data / ubah Struktur Kredit / tabel threshold (bukan read-only)' });
  }

  const md = [
    `# Cek checklist Agunan — ${APP_ID_PERORANGAN} — ${new Date().toISOString()}`,
    `Tab centang: ${Object.entries(centang).map(([k, v]) => `${k}=${v ? '✓' : '–'}`).join(', ')}`, '',
    '| ID | Aturan | Status | Bukti |', '|----|--------|--------|-------|',
    ...h.map(r => `| ${r.id} | ${r.aturan} | ${r.status} | ${r.bukti} |`),
  ].join('\n');
  fs.writeFileSync(`explore-output/agunan/cek-checklist-${APP_ID_PERORANGAN}.md`, md);
  console.log(md);
});
