import { test, expect, Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { DataPenjaminForm, PersonalGuaranteeData } from '../../../pages/buckets/identitas/PenjaminForms';
import {
  robustLogin, bukaBucket, pindahBucket, bacaAgunan, bandingkan, cap, capPendukung, initEviden, DIR, SnapAgunan,
} from './_helpers';

/**
 * S2CML-5905 - Edge cases dampak Bucket Identitas -> Bucket Agunan (TIDAK berdampak): TC-5905-01, 02, 06.
 * Menulis ke SIT (ALLOW_SIT_WRITE=1). TC-06 menghapus Penjamin ERIN + pasangan (izin user eksplisit, PERMANEN).
 * Jalankan per TC: -g "TC-5905-01" dst. Urutan WAJIB 01, 02, 06. Tidak menekan Lanjutkan/Kirim. Tanpa mock/intercept.
 * Eviden: tests/bucketIdentitas/S2CML-5905/eviden/ (png + manifest.jsonl), dirakit oleh scripts/evidence/build_evidence_docx.py.
 */
const DUMMY_FILE = path.resolve(__dirname, '../../../fixtures/files/dummy-identitas.pdf');
const NIK_BARU = '3276020602850001'; // MUCHAMMAD TAUFAN (fixtures/entities/penjamin-perorangan-menikah.json), dipakai sebagai penjamin baru Belum Menikah
const NIK_ERIN = '3205335802980003';

const TC = {
  '01': {
    id: 'TC-5905-01',
    case: 'TC-5905-01 – Validasi tambah entitas di Bucket Identitas tidak mengubah Bucket Agunan',
    expected: 'Status agunan, checklist Form Data Agunan, dan checklist Bucket Agunan sama seperti sebelum tambah entitas.',
  },
  '02': {
    id: 'TC-5905-02',
    case: 'TC-5905-02 – Validasi edit data entitas tanpa ganti entitas tidak mengubah Bucket Agunan',
    expected: 'Status agunan dan seluruh checklist tidak berubah.',
  },
  '06': {
    id: 'TC-5905-06',
    case: 'TC-5905-06 – Validasi hapus entitas yang bukan pemilik agunan tidak mengubah agunan',
    expected: 'Agunan milik entitas A tetap Final; checklist tidak berubah.',
  },
} as const;

const ringkas = (s: SnapAgunan) => `Data Agunan=${s.statusDataAgunan}, Pengikatan=${s.statusPengikatan}, agunan Final=${s.daftarFinal}, draf=${s.draf}, produk=${s.produk}, "Belum dijamin"=${s.belumDijamin}, appraisal=${s.totalAppraisal}, tab centang=${Object.entries(s.tab).filter(([, v]) => v).map(([k]) => k).join('/') || '-'}`;

function simpanJson(nama: string, data: unknown) {
  fs.writeFileSync(path.join(DIR, nama), JSON.stringify(data, null, 1));
}

async function sidebarStatus(page: Page) {
  return page.locator('aside button').evaluateAll(els => els.map(e => (e as HTMLElement).innerText.replace(/\s+/g, ' ').trim()).filter(t => /Lengkap|Sudah diisi/.test(t)));
}

async function bukaDataPenjamin(page: Page) {
  await bukaBucket(page, 'identitas_pengecekan');
  const form = new DataPenjaminForm(page, 0);
  await page.locator('aside button').filter({ hasText: /^Data penjamin/ }).first().click();
  await form.root.waitFor({ state: 'visible', timeout: 20000 });
  if (!(await form.isExpanded())) await form.header.click();
  // data dimuat async: tunggu jumlah kartu stabil
  let prev = -1, stabil = 0;
  for (let i = 0; i < 20 && stabil < 3; i++) {
    await page.waitForTimeout(1000);
    const n = await form.root.locator('[role="combobox"][id^="typeGuarantee"]').count();
    stabil = n === prev && n > 0 ? stabil + 1 : 0;
    prev = n;
  }
  return form;
}

const kartuCount = (form: DataPenjaminForm) => form.root.locator('[role="combobox"][id^="typeGuarantee"]').count();
const nikAda = async (form: DataPenjaminForm, nik: string) =>
  (await form.root.locator('input[name="personalGuarantee.wni.identityNumber"]').evaluateAll((els, v) => els.some(e => (e as HTMLInputElement).value === v), nik));

/** Scroll kartu ke-index ke atas viewport lalu screenshot (eviden langkah). */
async function scrollKartu(form: DataPenjaminForm, idx: number) {
  const tipe = form.root.locator('[role="combobox"][id^="typeGuarantee"]').nth(idx);
  await tipe.evaluate((el: HTMLElement) => el.scrollIntoView({ block: 'start' }));
  await form.page.evaluate(() => window.scrollBy(0, -140));
  await form.page.waitForTimeout(600);
}


/** Dialog "Edit data ini? ... harus melakukan pengecekan ulang" muncul bila data section sudah melewati pengecekan. Konfirmasi "Lanjutkan Edit". */
async function lanjutkanEdit(page: Page, shot?: string) {
  const btn = page.locator('button').filter({ hasText: /^\s*Lanjutkan Edit\s*$/ }).last(); // getByRole tidak menemukan tombol dialog (overlay aria-hidden)
  if (await btn.waitFor({ state: 'visible', timeout: 4000 }).then(() => true).catch(() => false)) {
    if (shot) await capPendukung(page, shot);
    console.log('[dialog] "Edit data ini?" muncul, Lanjutkan Edit diklik');
    await btn.click();
    await page.waitForTimeout(1500);
    return true;
  }
  return false;
}

/** Ikon hapus kartu penjamin = svg lucide-trash-2 di header kartu (bukan <button>). Dialog konfirmasi "Hapus" menyusul. */
async function hapusKartu(page: Page, form: DataPenjaminForm, nomor: number, shotPrefix: string) {
  const heading = form.root.getByText(new RegExp(`^Penjamin ${nomor}$`)).first();
  await heading.scrollIntoViewIfNeeded();
  const header = heading.locator('xpath=ancestor::div[@role="button"][1]');
  await header.locator('svg.lucide-trash-2').first().click();
  await page.waitForTimeout(1500);
  await lanjutkanEdit(page, `${shotPrefix}-dialog-edit.png`);
  const hapus = page.locator('button:visible').filter({ hasText: /^\s*Hapus\s*$/ }).last();
  await hapus.waitFor({ state: 'visible', timeout: 10000 });
  await capPendukung(page, `${shotPrefix}-dialog-hapus.png`);
  await hapus.click();
  await page.waitForTimeout(3500);
}

/** Buka kunci field (ikon pensil di sampingnya) bila terkunci setelah pengecekan. */
async function bukaKunci(page: Page, field: import('@playwright/test').Locator) {
  const terkunci = async () => (await field.isDisabled({ timeout: 5000 }).catch(() => false)) || (await field.getAttribute('aria-disabled', { timeout: 5000 }).catch(() => null)) === 'true';
  if (!(await terkunci())) return;
  await field.scrollIntoViewIfNeeded();
  const pensil = field.locator('xpath=ancestor::*[.//button][1]').locator('button').last();
  await pensil.click();
  await lanjutkanEdit(page);
  await page.waitForTimeout(800);
}

/** Lengkapi kartu penjamin baru: centang "Sama dengan alamat sesuai KTP" dan pastikan Foto KTP terunggah (field wajib; tanpa ini Data penjamin "Belum Lengkap"). */
async function lengkapiKartuBaru(page: Page, form: DataPenjaminForm, nomor: number) {
  const heading = form.root.getByText(new RegExp(`^Penjamin ${nomor}$`)).first();
  await heading.scrollIntoViewIfNeeded();
  const card = heading.locator('xpath=ancestor::div[@role="button"][1]/parent::*');
  const cb = card.locator('input[data-testid="checkbox"]').first();
  if (!(await cb.isChecked())) { await cb.check({ force: true }); await page.waitForTimeout(800); }
  const sudahAdaFile = (await card.getByText('dummy-identitas.pdf').count()) > 0;
  if (!sudahAdaFile) { await card.locator('input[type="file"]').first().setInputFiles(DUMMY_FILE); await page.waitForTimeout(3000); }
  console.log(`[lengkapi] Penjamin ${nomor}: checkbox domisili=${await cb.isChecked()}, file KTP ada=${(await card.getByText('dummy-identitas.pdf').count()) > 0}`);
}

test.describe.configure({ mode: 'serial', timeout: 300000 });
test.beforeAll(() => { initEviden(); });

test('TC-5905-01 - tambah entitas baru tidak mengubah Bucket Agunan', async ({ page }) => {
  const t = TC['01'];
  const baseDir = path.join(DIR, 'baseline-awal');
  const adaBaseline = fs.existsSync(path.join(baseDir, 'TC-5905-01-snapshot-sebelum.json'));
  await robustLogin(page);
  let sebelum: SnapAgunan;
  if (adaBaseline) {
    // Baseline "sebelum" diambil pada run pertama, sebelum ada perubahan data (dialog "Lanjutkan Edit" belum pernah dikonfirmasi saat itu)
    sebelum = JSON.parse(fs.readFileSync(path.join(baseDir, 'TC-5905-01-snapshot-sebelum.json'), 'utf-8'));
  } else {
    await bukaBucket(page, 'agunan');
    sebelum = await bacaAgunan(page, `${t.id}-agunan-sebelum`);
    simpanJson(`${t.id}-snapshot-sebelum.json`, sebelum);
    await cap(page, `${t.id}-prekondisi.png`, { tc: t.case, label: 'Prekondisi: Bucket Agunan sebelum', step: 'Prekondisi: Application punya agunan Final/Draft. Catat status & checklist agunan.', result: `Sesuai. Kondisi awal tercatat: ${ringkas(sebelum)}.` });
  }

  // Langkah 1
  let form = await bukaDataPenjamin(page);
  // Bersihkan kartu penjamin KOSONG sisa percobaan debug (bukan bagian TC): kartu ke-4+ dengan Nomor KTP kosong
  for (let g = 0; g < 3; g++) {
    const n = await kartuCount(form);
    if (n <= 3) break;
    const ktp = form.root.locator('input[name="personalGuarantee.wni.identityNumber"]');
    const kosong = (await ktp.count()) < n - 1 || (await ktp.last().inputValue()) === '';
    if (!kosong) break;
    console.log(`[bersih] hapus kartu kosong Penjamin ${n}`);
    await hapusKartu(page, form, n, `${t.id}-bersih`);
    form = await bukaDataPenjamin(page);
  }
  const awal = await kartuCount(form);
  if (!adaBaseline) {
    await scrollKartu(form, 0);
    await cap(page, `${t.id}-step-1.png`, { tc: t.case, label: 'buka bucket identitas', step: 'Buka Bucket Identitas dan Pengecekan', result: `Sesuai. Bucket Identitas dan Pengecekan terbuka, section Data penjamin menampilkan ${awal} penjamin.` });
  }
  simpanJson(`${t.id}-identitas-sidebar-sebelum-aksi.json`, await sidebarStatus(page));

  // Langkah 2: tambah penjamin perorangan baru (Belum Menikah) dan simpan (autosave saat meninggalkan section)
  if (!(await nikAda(form, NIK_BARU))) {
    expect(awal).toBe(3);
    for (let k = 0; k < 3 && (await kartuCount(form)) === awal; k++) {
      await form.btnTambahPenjamin.scrollIntoViewIfNeeded();
      await form.btnTambahPenjamin.click();
      await lanjutkanEdit(page, `${t.id}-step-2-dialog-edit.png`);
      await page.waitForTimeout(4000); // toast "Gagal menambahkan penjamin" pernah muncul (SIT): ulangi klik bila kartu belum bertambah
    }
    await expect.poll(() => kartuCount(form), { timeout: 20000 }).toBe(awal + 1);
    // Indeks field personalGuarantee.* dihitung di antara kartu perorangan saja (kartu 3 = badan usaha): kartu baru = perorangan ke-3 (indeks 2)
    const pIdx = 2;
    const baru = new DataPenjaminForm(page, pIdx);
    const tipeTeks = await form.root.locator('[role="combobox"][id^="typeGuarantee"]').nth(awal).innerText();
    if (!/Personal Guarantee/i.test(tipeTeks)) await baru.pilihTipe('Personal Guarantee');
    await bukaKunci(page, baru.field('personalGuarantee.wni.identityNumber'));
    await bukaKunci(page, form.root.locator('[role="combobox"][id^="personalGuarantee.maritalStatus"]').nth(pIdx));
    const d: PersonalGuaranteeData = {
      kewarganegaraan: 'WNI', nomorKtp: NIK_BARU, namaLengkap: 'MUCHAMMAD TAUFAN', jenisKelamin: 'Laki-Laki',
      tempatLahir: 'DEPOK', tanggalLahir: '1985-02-06', statusPerkawinan: 'Belum Menikah', namaIbuKandung: 'SUDARMIYATI',
      npwp: NIK_BARU, nomorHp: '081327595761', domisiliSamaDenganKtp: false, fileKtp: DUMMY_FILE,
      alamatKtp: { alamat: 'Jl. Kebon Kacang Raya No. 10', rt: '003', rw: '004', provinsi: 'DKI JAKARTA', kota: 'KOTA ADM. JAKARTA PUSAT', kecamatan: 'TANAH ABANG', kelurahan: 'KEBON KACANG', kodePos: '10240' },
    };
    await baru.fillPersonal(d);
  }
  // pastikan kartu baru lengkap (juga bila kartu sudah ada dari run sebelumnya yang belum lengkap)
  await lengkapiKartuBaru(page, form, 4);
  await scrollKartu(form, 3);
  await capPendukung(page, `${t.id}-step-2-form-terisi.png`);
  // simpan: autosave terkirim saat meninggalkan section
  await page.locator('aside button').filter({ hasText: /^Referensi/ }).first().click();
  await page.waitForTimeout(5000);
  // verifikasi tersimpan lewat muat ulang
  const form2 = await bukaDataPenjamin(page);
  const akhir = await kartuCount(form2);
  const tersimpan = await nikAda(form2, NIK_BARU);
  await scrollKartu(form2, 3);
  await cap(page, `${t.id}-step-2.png`, { tc: t.case, label: 'tambah entitas tersimpan', scrollTo: form2.root.locator('[role="combobox"][id^="typeGuarantee"]').nth(3), step: 'Tambah entitas baru dan simpan', result: tersimpan && akhir === 4 ? `Sesuai. Penjamin 4 (MUCHAMMAD TAUFAN, Belum Menikah) tersimpan; setelah muat ulang daftar penjamin = ${akhir}.` : `Tidak sesuai. Entitas baru tidak ditemukan setelah muat ulang (jumlah penjamin ${akhir}).` });
  simpanJson(`${t.id}-identitas-sidebar-sesudah.json`, await sidebarStatus(page));
  expect(tersimpan).toBe(true);

  // Langkah 3: Bucket Agunan (SESUDAH)
  await pindahBucket(page, 'agunan');
  const sesudah = await bacaAgunan(page, `${t.id}-agunan-sesudah`);
  simpanJson(`${t.id}-snapshot-sesudah.json`, sesudah);
  const beda = bandingkan(sebelum, sesudah);
  await page.locator('button').filter({ hasText: 'Data Agunan' }).first().click();
  await page.waitForTimeout(3000);
  await cap(page, `${t.id}-step-3.png`, { tc: t.case, label: 'bucket agunan sesudah', step: 'Buka Bucket Agunan', expected: t.expected,
    result: beda.length === 0 ? `Sesuai. Bucket Agunan identik dengan sebelumnya: ${ringkas(sesudah)}.` : `Tidak sesuai. Perbedaan: ${beda.join('; ')}.` });
  console.log('[TC-01] sebelum:', ringkas(sebelum), '\n[TC-01] sesudah:', ringkas(sesudah), '\n[TC-01] beda:', beda);
  expect(beda).toEqual([]);
});

test('TC-5905-02 - edit data non-kritis entitas tidak mengubah Bucket Agunan', async ({ page }) => {
  const t = TC['02'];
  await robustLogin(page);
  await bukaBucket(page, 'agunan');
  const sebelum = await bacaAgunan(page, `${t.id}-agunan-sebelum`);
  simpanJson(`${t.id}-snapshot-sebelum.json`, sebelum);
  await cap(page, `${t.id}-prekondisi.png`, { tc: t.case, label: 'Prekondisi: Bucket Agunan sebelum', step: 'Prekondisi: Sama dengan TC-01. Entitas existing tidak berubah status pernikahan.', result: `Sesuai. Kondisi awal tercatat: ${ringkas(sebelum)}.` });

  const form = await bukaDataPenjamin(page);
  await scrollKartu(form, 0);
  await cap(page, `${t.id}-step-1.png`, { tc: t.case, label: 'buka bucket identitas', step: 'Buka Bucket Identitas dan Pengecekan', result: 'Sesuai. Bucket Identitas dan Pengecekan terbuka, section Data penjamin tampil.' });

  // Langkah 2: edit alamat KTP penjamin 1 (TEGAR JATI WICAKSONO), status pernikahan tidak disentuh
  const alamat = form.field('personalGuarantee.identityAddress.indonesia.address');
  const lama = await alamat.inputValue();
  const baru = lama.endsWith('No. 12') ? lama : lama.replace(/No\. 10$/, 'No. 12');
  await alamat.scrollIntoViewIfNeeded();
  await alamat.click();
  await lanjutkanEdit(page, `${t.id}-step-2-dialog-edit.png`);
  await alamat.fill(baru);
  await alamat.blur();
  await scrollKartu(form, 0);
  await capPendukung(page, `${t.id}-step-2-form-diedit.png`);
  await page.locator('aside button').filter({ hasText: /^Referensi/ }).first().click();
  await page.waitForTimeout(5000);
  const form2 = await bukaDataPenjamin(page);
  const nilai = await form2.field('personalGuarantee.identityAddress.indonesia.address').inputValue();
  await scrollKartu(form2, 0);
  await cap(page, `${t.id}-step-2.png`, { tc: t.case, label: 'edit alamat tersimpan', step: 'Edit data non-kritis entitas (mis. alamat) dan simpan', result: nilai === baru ? `Sesuai. Alamat KTP penjamin 1 berubah dari "${lama}" menjadi "${nilai}" dan bertahan setelah muat ulang.` : `Tidak sesuai. Alamat setelah muat ulang "${nilai}", diharapkan "${baru}".` });
  expect(nilai).toBe(baru);

  await pindahBucket(page, 'agunan');
  const sesudah = await bacaAgunan(page, `${t.id}-agunan-sesudah`);
  simpanJson(`${t.id}-snapshot-sesudah.json`, sesudah);
  const beda = bandingkan(sebelum, sesudah);
  await page.locator('button').filter({ hasText: 'Data Agunan' }).first().click();
  await page.waitForTimeout(3000);
  await cap(page, `${t.id}-step-3.png`, { tc: t.case, label: 'bucket agunan sesudah', step: 'Buka Bucket Agunan', expected: t.expected,
    result: beda.length === 0 ? `Sesuai. Bucket Agunan identik dengan sebelumnya: ${ringkas(sesudah)}.` : `Tidak sesuai. Perbedaan: ${beda.join('; ')}.` });
  console.log('[TC-02] beda:', beda);
  expect(beda).toEqual([]);
});

test('TC-5905-06 - hapus entitas bukan pemilik agunan (ERIN) tidak mengubah agunan', async ({ page }) => {
  const t = TC['06'];
  await robustLogin(page);
  await bukaBucket(page, 'agunan');
  const sebelum = await bacaAgunan(page, `${t.id}-agunan-sebelum`);
  simpanJson(`${t.id}-snapshot-sebelum.json`, sebelum);
  await cap(page, `${t.id}-prekondisi.png`, { tc: t.case, label: 'Prekondisi: Bucket Agunan sebelum', step: 'Prekondisi: Ada entitas B (ERIN) yang bukan pemilik agunan mana pun. Agunan milik entitas A, status Final.', result: `Sesuai. Kondisi awal tercatat: ${ringkas(sebelum)}.` });

  const form = await bukaDataPenjamin(page);
  const awal = await kartuCount(form);
  await scrollKartu(form, 0);
  await cap(page, `${t.id}-step-1.png`, { tc: t.case, label: 'buka bucket identitas', step: 'Buka Bucket Identitas dan Pengecekan', result: `Sesuai. Bucket Identitas dan Pengecekan terbuka, Data penjamin menampilkan ${awal} penjamin.` });

  // Langkah 2: hapus Penjamin ERIN (beserta pasangan). Verifikasi kartu yang dituju benar-benar ERIN.
  if (await nikAda(form, NIK_ERIN)) {
    const idx = await form.root.locator('input[name="personalGuarantee.wni.identityNumber"]').evaluateAll((els, v) => els.findIndex(e => (e as HTMLInputElement).value === v), NIK_ERIN);
    expect(idx).toBeGreaterThanOrEqual(0);
    await capPendukung(page, `${t.id}-step-2-sebelum-hapus.png`);
    await hapusKartu(page, form, idx + 1, `${t.id}-step-2`);
    await page.locator('aside button').filter({ hasText: /^Referensi/ }).first().click();
    await page.waitForTimeout(5000);
  }
  const form2 = await bukaDataPenjamin(page);
  const akhir = await kartuCount(form2);
  const erinAda = await nikAda(form2, NIK_ERIN);
  await scrollKartu(form2, 0);
  await cap(page, `${t.id}-step-2.png`, { tc: t.case, label: 'hapus entitas B', step: 'Hapus entitas B', result: !erinAda ? `Sesuai. Penjamin ERIN (beserta pasangan) tidak lagi ada setelah muat ulang; jumlah penjamin ${awal} -> ${akhir}.` : 'Tidak sesuai. ERIN masih ada setelah dihapus.' });
  expect(erinAda).toBe(false);

  await pindahBucket(page, 'agunan');
  const sesudah = await bacaAgunan(page, `${t.id}-agunan-sesudah`);
  simpanJson(`${t.id}-snapshot-sesudah.json`, sesudah);
  const beda = bandingkan(sebelum, sesudah);
  await page.locator('button').filter({ hasText: 'Data Agunan' }).first().click();
  await page.waitForTimeout(3000);
  await cap(page, `${t.id}-step-3.png`, { tc: t.case, label: 'bucket agunan sesudah', step: 'Buka Bucket Agunan', expected: t.expected,
    result: beda.length === 0 ? `Sesuai. Agunan tetap Final dan checklist tidak berubah: ${ringkas(sesudah)}.` : `Tidak sesuai. Perbedaan: ${beda.join('; ')}.` });
  console.log('[TC-06] beda:', beda);
  expect(beda).toEqual([]);
});

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
