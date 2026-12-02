# Green flow — AGUNAN

> Bagian dari registry [GREEN_FLOWS.md](../GREEN_FLOWS.md) (aturan, status, fakta data uji, peta dependensi ada di sana). Pemilik: `qa-step-mapper`. Satu entri = satu flow `GF-<BUCKET>-<NAMA>`.

### GF-AGUNAN-TAMBAH-SEARCH
- **Status:** LOLOS (2026-10-28 Modul 1 5/5; terbaru 2026-11-18 lewat `openStep3Kepemilikan` di 11 test, `run-history/2026-11-18T01-45-56-960Z.json`; modul7 TC-4889-49..53 `2026-11-18T08-25-41-763Z.json`)
- **Prasyarat:** GF-COMMON-BUKA-BUCKET (`agunan`)
- **Data uji:** Perseorangan `01M4F7TNSCSHEDB5G3WTSP7HDY`, Badan Usaha `01M482PRSVH5ZMTVZX5QH0VDNZ`
- **Langkah:**
  1. Klik `+ Agunan`: `getByRole('button', { name: /Agunan/ }).filter({ hasText: /^\s*Agunan\s*$/ })`
  2. Buka dropdown "Pilih jenis agunan" → pilih opsi (mis. `Tanah`)
  3. Isi `input[placeholder*="nomor" i]` dengan nomor dummy unik
  4. Klik `Cari` (aktif hanya bila jenis + nomor terisi)
- **Helper:** `tests/bucketAgunan/_shared/agunanModal.ts:25-39`
- **Hasil:** nomor fiktif → "Data tidak ditemukan" + tombol `+ Agunan Baru`.
- **Konflik:** tombol Cari pernah tetap disabled di `agunanModal.ts:38` (TC-4948-08, 2026-11-17). `s2cml-4889.spec.ts:16` varian BU memakai `DEBITUR_TARGET||01M482…`; bila env diisi, varian BU membuka App ID perorangan.

### GF-AGUNAN-AGUNAN-BARU
- **Status:** LOLOS (2026-10-28 TC-04-06, riwayat lama di `docs/history/` (cari tanggalnya); 2026-11-18 run 4949)
- **Prasyarat:** GF-AGUNAN-TAMBAH-SEARCH (nomor fiktif)
- **Langkah:** klik `button, [role="button"]` berteks `Agunan Baru` → form 3-step terbuka di Step 1 | `agunanModal.ts:41-44`
- **Tutup aman:** Escape lalu `button.mantine-Modal-close` / `Close` / `Kembali` | `agunanModal.ts:51-58`

### GF-AGUNAN-STEP1-INFORMASI-UMUM
- **Status:** LOLOS (2026-10-30, TC-4890-01/02/03/11, path lama `tests/bucketAgunan/s2cml-4890.spec.ts`; App ID run itu tidak terbukti)
- **Prasyarat:** GF-AGUNAN-AGUNAN-BARU
- **Isi:** default step, status `Belum Lengkap`; Simpan disabled & Simpan draft aktif saat belum lengkap. Field per modul: `modul2-informasi-umum`, `modul3-pengikatan`, `modul4-alamat` (`tests/bucketAgunan/perseorangan/`).
- **Helper:** `navigateToFormAgunanBaru` di `tests/bucketAgunan/S2CML-4890/s2cml-4890-perseorangan.spec.ts:43`

### GF-AGUNAN-STEP1-DATA-PEMBANDING
- **Status:** LOLOS (2026-10-30 `modul5-data-pembanding.spec.ts` 4 passed, riwayat lama di `docs/history/` (cari tanggalnya); 2026-10-31 TC-04-43 1 passed)
- **Prasyarat:** GF-AGUNAN-STEP1-INFORMASI-UMUM (jenis Tanah)
- **Data uji:** `DEBITUR_TARGET||01M4F7…` (modul5:12); App ID run 10-30 tidak terbukti.
- **Langkah:** `navigateToFormAgunanBaru` modul5:42 → `openTambahDataPembanding` :85-99 → `fillDataPembanding` :101. Alternatif: `addPembanding` `s2cml-5419.spec.ts:112`.
- **Konflik:** suite 5419 **tidak terbukti** jalan: riwayat 2026-11-17 mencatat "18 lulus, 2 gagal" sekaligus "tidak dijalankan di SIT", dan semua `run-history` 5419 hanya `--list`. Defect hapus pembanding tanpa konfirmasi: `tests/bucketAgunan/S2CML-5419/bug/LAPORAN_DEFECT_Hapus_Data_Pembanding.md`.

### GF-AGUNAN-STEP1-PENILAIAN-LPA
- **Status:** LOLOS (2026-10-31 `modul6-penilaian-agunan.spec.ts` 6 passed, riwayat lama di `docs/history/` (cari tanggalnya))
- **Prasyarat:** GF-AGUNAN-AGUNAN-BARU
- **Data uji:** `DEBITUR_TARGET||01M4F7…` (modul6-penilaian-agunan.spec.ts:26)
- **Langkah:** `navigateToPenilaianSection` modul6-penilaian-agunan.spec.ts:39 (Tanah → Cari fiktif → Agunan Baru → seksi Penilaian). Radio LPA Ya/Tidak (Gotcha 13), Tipe penilaian Internal/KJPP.
- **Konflik:** duplikat `modul6-penilaian-lpa.spec.ts` tanpa bukti run → BELUM DICOBA.

### GF-AGUNAN-STEP2-DATA-TAMBAHAN
- **Status:** LOLOS (5420: `run-history/2026-11-16T14-06-25-410Z.json` TC-5420-01 passed; 5445 2026-11-22: hanya riwayat + eviden, tanpa JSON run)
- **Prasyarat:** GF-AGUNAN-AGUNAN-BARU (pilih jenis sesuai skenario)
- **Data uji:** 5420 `APP_ID_5420||01M5TYDZSJFK7J66ZDK2YHRCZ9` (juga pernah `01M79GW1XYEQAK97TM803HFY8F`); 5445 `01M4F7…` (banner URL di `tests/bucketAgunan/S2CML-5445/eviden/`).
- **Langkah:** klik tab `button, [role="tab"]` berteks `Data tambahan agunan` | `navigateToStep2` `modul7-data-tambahan.spec.ts:39-69`; `openStep2` `s2cml-5420.spec.ts:115`.
- **Cabang Cash Collateral (CIF):** jenis F15 → radio `input[name="isCollateralStoredAtBsim"][value="true|false"]` + `check({ force: true })` → `GET /lossvc/v1/cif?number=<CIF>&jenisAgunanCode=…`. CIF uji di `.env` (`CIF_VALID_1`, `CIF_VALID_2`); rekening ada di F09/F15, kosong di F10/F11.
- **BLOCKED:** deposito F11 (TC-5445-13/14) butuh CIF dengan rekening deposito; agunan CLS (TC-5420-06) → lihat GF-AGUNAN-EXISTING-CLS.

### GF-AGUNAN-STEP3-KEPEMILIKAN
- **Status:** LOLOS untuk navigasi + dropdown kategori (2026-11-18 TC-4949-01..04, `run-history/2026-11-18T01-45-56-960Z.json`; 2026-11-17 TC-4948-01/eks05/eks07/eks17/eks18, `run-history/2026-11-17T02-13-35-008Z.json`)
- **Prasyarat:** GF-AGUNAN-AGUNAN-BARU. **GF-IDENTITAS-LENGKAP tidak terbukti diperlukan** untuk membuka Step 3: run 2026-11-17 di `01M4F7` (Identitas belum lengkap) membuka Step 3 tanpa dialog gating.
- **Data uji:** `APP_ID_PERORANGAN = DEBITUR_TARGET || 01M4F7TNSCSHEDB5G3WTSP7HDY` (`agunanModal.ts:4`). Viewport 1280x1000.
- **Langkah:** `loginAndOpen` `agunanModal.ts:13-19` → `openStep3Kepemilikan` :25-49 (selalu jenis Tanah) → `bacaOpsiKategori` :104-110 / `pilihKategori` :113-130.
- **Isi:** opsi perorangan 001, 002, 005 "Pemilik Anggunan" (typo SIT), 008, 009, 010 (`tc-4948-18-options.png`). Bukti kepemilikan disabled "Otomatis terisi dari data tambahan agunan" (`tc-4948-17-after.png`).
- **Konflik:**
  - TC-4890-06 "gating Identitas memblokir Step 3" (2026-10-30): App ID run tidak bisa dipastikan (tanpa eviden tersimpan) dan locator `div, [role=dialog]` + `hasText /identitas.*lengkap/` + `.first()` (`s2cml-4890.spec.ts:202-204`) bisa cocok dengan teks tab/stepper → **dugaan PASS palsu**.
  - Bukti "Modul 8 4/4" merujuk file yang sudah dihapus; `modul8-kepemilikan-agunan.spec.ts` sekarang tanpa bukti run. Klaim "28/28" usang: 4948 = 11 passed / 4 failed (2026-11-17), 4949 = 11 passed / 9 failed-timeout (2026-11-18).
  - TC-4948-10 [eks 15]: keterangan "Pasangan dari …" tidak tampil (2026-11-17).

### GF-AGUNAN-STEP3-AUTOFILL-001
- **Status:** STALE. Lolos 2026-11-01 (`explore-output/logs/run-all3.log:104,180,184`: nama + NIK terisi); gagal 2026-11-17 (TC-4948-08 [eks 19], TC-4948-12 [eks 20], auto-fill `[]`).
- **Prasyarat:** GF-AGUNAN-STEP3-KEPEMILIKAN + GF-IDENTITAS-LENGKAP
- **Data uji:** run lolos kemungkinan di `01M22NAB4RXT92Y56AJ5VBQT75` (Identitas completed; inferensi visual, bukan URL). Run gagal di `01M4F7`.
- **Langkah:** `pilihKategori(page,'001')` → `snapshotInputs` `agunanModal.ts:88-95`.
- **Konflik:** tidak ada env khusus; `DEBITUR_IDENTITAS_LENGKAP` (`s2cml-4890-batch2.spec.ts:280`) tidak ada di `.env`. `01M22NAB` punya 0 agunan, jadi tidak bisa dipakai untuk flow yang butuh agunan tersimpan.

### GF-AGUNAN-STEP3-SLIK-005-008
- **Status:** LOLOS sebagian (2026-11-18, `s2cml-4949-slik-new-identity.spec.ts` + `s2cml-4949-slik-remaining.spec.ts`). Passed: 01–06, 09–11, 16, 18; TC-07 passed setelah fix (`explore-output/logs/run-4949-07.log`). Gagal/timeout: 12, 13, 14 (opsi Penjamin tidak ada), 15 (`Jual/Beli`), 17, 19 (buffer >50MB), 20 (input tidak `multiple`); TC-08 gagal login. Belum ada satu run utuh 20 hijau.
- **Prasyarat:** GF-AGUNAN-STEP3-KEPEMILIKAN
- **Data uji:** `APP_ID_PERORANGAN` (`01M4F7`)
- **Langkah:** `pilihKategori('005'|'008')` → `pilihTipeKepemilikan('Individu'|'Non Individu')` `agunanModal.ts:158-173` | `bukaForm` `s2cml-4949-slik-remaining.spec.ts:33-38`. Eviden: `slik-005-individu.png`, `slik-005-non-individu.png`, `slik-008-*.png`.
- **Label:** `Individu`/`Non Individu` sudah sesuai Doc dan matriks (MISMATCH-03 ditutup 2026-12-01, bukan defect). Placeholder PIC terduplikasi (kandidat bug).

### GF-AGUNAN-BU-STEPPER
- **Status:** LOLOS (2026-11-01 `tests/bucketAgunan/S2CML-4890/s2cml-4890-badan-usaha.spec.ts` 2 passed, `explore-output/logs/run-bu-stepper.log`)
- **Prasyarat:** GF-COMMON-BUKA-BUCKET (`agunan`, `debtorType=business`)
- **Data uji:** `01M482PRSVH5ZMTVZX5QH0VDNZ` di-hardcode (`badanUsaha/s2cml-4890.spec.ts:18`)
- **Langkah:** `navigateToFormAgunanBaru` `badanUsaha/s2cml-4890.spec.ts:47` → 3 step (TC-4890-02 :80), navigasi paralel (TC-4890-03 :106).

### GF-AGUNAN-BU-STEP3-KEPEMILIKAN
- **Status:** LOLOS (2026-11-17 TC-4948-04, [eks 08], [eks 09], [eks 13], [eks 16], `run-history/2026-11-17T02-13-35-008Z.json`)
- **Prasyarat:** GF-AGUNAN-BU-STEPPER (helper sama dengan GF-AGUNAN-STEP3-KEPEMILIKAN)
- **Data uji:** `APP_ID_BADAN_USAHA = DEBITUR_BU_TARGET || 01M482PRSVH5ZMTVZX5QH0VDNZ` (`agunanModal.ts:5`)
- **Langkah:** `loginAndOpen(page, APP_ID_BADAN_USAHA, 'business')` → `openStep3Kepemilikan` → `pilihKategori('006'|'007'|'001')`.
- **Isi:** 006/007 tampil; SIT menampilkan `001 - Calon Debitur`, bukan `003 - Debitur` (MISMATCH-01). Kategori 006 tidak merender "Hubungan dengan Debitur" (MISMATCH-02, `run-all3.log:124`).
- **BLOCKED:** skenario "badan usaha tanpa pengurus" (LEGACY-4890-BU-03 / TC-4948-05 [eks 08]); App ID punya 1 pengurus (`run-all3.log:25`).

### GF-AGUNAN-SIMPAN-DRAFT
- **Status tombol:** LOLOS (TC-4890-11 2026-10-30 `s2cml-4890.spec.ts:224`; BU TC-4890-11 `run-4890bu.log`; TC-4941-08 draft disabled pada FINAL 2026-11-12)
- **Status klik Simpan draft:** LOLOS (2026-11-24, TC-4890-09 & 10, `ALLOW_SIT_WRITE=1`, `s2cml-4890-batch2.spec.ts`; App `01M79GW1XYEQAK97TM803HFY8F`). Toast: "Pengajuan berhasil disimpan sebagai draf." (hilang < 1 dtk); `PUT /lossvc/v1/sme/loans/<id>/forms/collaterals` 200; modal tertutup sendiri. TC-4890-15 `test.fixme` (teks CSV "Draft Saved Successfully" tidak sama dengan SIT).
- **Prasyarat:** GF-AGUNAN-AGUNAN-BARU
- **Catatan:** klik draft **menulis data ke SIT**; hanya di App ID khusus uji dan atas izin user.

### GF-AGUNAN-EXISTING-CLS
- **Status:** BLOCKED (TC-5420-06 skip; TC-4889-09 `test.skip` `[GAP DATA CLS]` `s2cml-4889.spec.ts:272-273`; `POST /lossvc/v1/existing-collaterals` → `items: []`, `tests/bucketAgunan/S2CML-5419/eviden/summary.txt`)
- **Prasyarat:** GF-AGUNAN-TAMBAH-SEARCH dengan nomor agunan CLS nyata
- **Data uji:** tidak ada; butuh nomor agunan CLS dari tim (COL-2026-501 tidak ditemukan).

### GF-AGUNAN-EDIT-EXISTING
- **Status:** LOLOS (2026-11-12, 11 passed / 1 skipped, 12 TC, riwayat lama di `docs/history/` (cari tanggalnya))
- **Prasyarat:** GF-COMMON-BUKA-BUCKET + agunan FINAL tersimpan
- **Data uji:** `TARGET_APP_ID_AGUNAN || 01M4F7TNSCSHEDB5G3WTSP7HDY`. Kartu di-hardcode `F041401 - Reksadana|F15 - Setoran Jaminan` (`s2cml-4941.spec.ts:92`).
- **Langkah:** tombol Titik 3 di-scope ke kartu (anchor badge `ID:`, Gotcha 15) → menu `Ubah` → modal "Ubah agunan" 3-step terisi | `bukaMenuTitik3` / `bukaModalUbah` `s2cml-4941.spec.ts:91-112`
- **Catatan:** `qa-anomaly-judge` mencatat TC-4941-06 sebagai PASS palsu.

### GF-AGUNAN-EDIT-DRAFT
- **Status:** BELUM DICOBA (TC-4941-07 `test.skip(true)` `s2cml-4941.spec.ts:270`)
- **Prasyarat:** GF-AGUNAN-EDIT-EXISTING + agunan berstatus Draft
- **Konflik:** komentar skip menyebut "seluruh agunan FINAL", padahal `01M4F7` tampak punya 1 draft (`tests/bucketAgunan/S2CML-6018/eviden/TC-6018-04-step-1.png` "Draf agunan (1)"; `GET …/collaterals?status=DRAFT` → 1 HOUSING di `tests/bucketAgunan/S2CML-5419/eviden/summary.txt`). Skip tidak pernah dicoba ulang.

### GF-AGUNAN-HAPUS
- **Status:** menu "Hapus agunan" terlihat → LOLOS (TC-4941-02 `s2cml-4941.spec.ts:164-168`, 2026-11-12); aksi hapus → BELUM DICOBA (tidak ada spec)
- **Prasyarat:** GF-AGUNAN-EDIT-EXISTING (menu Titik 3)

### GF-AGUNAN-LOAD-LATEST-DATA
- **Status:** LOLOS (2026-11-12 versi 8 TC: 7 passed + BU 1 passed, riwayat lama di `docs/history/` (cari tanggalnya)). Spec dirampingkan jadi 6 TC pada 2026-11-13 dan belum dijalankan ulang (`run-history` 2026-11-13 hanya `--list`).
- **Prasyarat:** GF-COMMON-BUKA-BUCKET + agunan tersimpan (Draft + Final)
- **Data uji:** `APP_ID_6020 || 01M6ZA0CWY9Q33Y031ZRGKFB4E` (`s2cml-6020.spec.ts:17`). ID kartu berformat `QA-xxxx` tanpa `ID:` → Gotcha 15 tidak berlaku.
- **Langkah:** `navigateBucket` `s2cml-6020.spec.ts:41-48` → `ensureDataAgunanOpen` :50-61.

### GF-AGUNAN-ICON-KARTU
- **Status:** LOLOS (2026-11-12 `validasi-icon-agunan.spec.ts` 4 passed; eviden `tests/bucketAgunan/S2CML-6018/eviden/` dari `01M4F7`)
- **Prasyarat:** GF-COMMON-BUKA-BUCKET + kartu Reksadana dan Setoran Jaminan tersimpan
- **Data uji:** `DEBITUR_TARGET||01M4F7…` (`validasi-icon-agunan.spec.ts:21`). Harus `01M4F7`; `01M22NAB` punya 0 agunan.
- **Langkah:** `ensureDataAgunanOpen` `validasi-icon-agunan.spec.ts:52` → `img` `/assets/agunan-image/{housing,vehicle,document,cash}.svg` 48x48.

### GF-AGUNAN-PENGIKATAN-FASILITAS
- **Status:** LOLOS (2026-11-27, `ALLOW_SIT_WRITE=1`, `tests/bucketAgunan/_umum/isi-pengikatan-fasilitas.spec.ts`; App `01M7VT0M7QEHB7EJ92SCWDJQD3`). Hasil: produk tidak lagi "Belum dijamin", tab Agunan bercentang (diverifikasi `cek-checklist-agunan.spec.ts`).
- **Prasyarat:** GF-COMMON-BUKA-BUCKET (individual) + Data Agunan punya >=1 agunan **Final** (GF-AGUNAN-AGUNAN-BARU via GF Tanah `tests/bucketAgunan/_shared/greenFlowTanah.ts`) dan **0 draf** (bila ada draf: GF-AGUNAN-HAPUS-DRAFT).
- **Gate:** MENULIS ke SIT; spec `test.skip` bila `ALLOW_SIT_WRITE` != `1`. Berhenti sebelum "Kirim". `PENGIKATAN_STOP=1` berhenti sebelum isi nilai (hanya petakan input).
- **Langkah:** (`isi-pengikatan-fasilitas.spec.ts:17-41`)
  1. `loginAndOpen(page, APP_ID_PERORANGAN, 'individual')` (`_shared/agunanModal`), viewport 1280x1000
  2. sidebar teks exact "Pengikatan agunan ke fasilitas"
  3. klik kartu `/Produk\s*:\s*SME Umum/`
  4. tombol `^Tambah agunan$` (last)
  5. di modal "Pilih agunan" klik item `/^AN\d+ - /` (last) lalu tombol "Pilih Agunan Ini"
  6. isi `input[name^="bindingAmount"]` (first) = `700000000`
  7. combo arus kas: `pilihCombo(page, /^\s*Pilih\s*$/, /^Tidak$/)` (`greenFlowTanah.ts`)
  8. tombol `^Simpan$` (last), harus enabled; tunggu 5 dtk; reload untuk bukti persist
- **Helper:** `loginAndOpen`, `APP_ID_PERORANGAN` (`agunanModal.ts`), `pilihCombo` (`greenFlowTanah.ts`).
- **Bukti:** run 2026-11-27 (sesi QA, laporan user); eviden `explore-output/agunan/isi-pengikatan-*.png|txt` (`isi-pengikatan-3-reload.txt` = hasil setelah reload).
- **Catatan:** item Pengikatan masih berlabel "Perlu input sebagai penyimpangan" (appraisal "menunggu nilai final"); tab Penyimpangan **tidak diisi** di flow ini. Nilai 700000000 dan "Tidak" adalah pilihan spec, bukan rule terbukti.
- **Verifikasi (bukan green flow):** `tests/bucketAgunan/_umum/cek-checklist-agunan.spec.ts`, read-only, menulis `explore-output/agunan/cek-checklist-<APP_ID>.md`.
- **Konflik:** DOD-06 (rasio > 0) KONFLIK dengan tab Agunan bercentang; lihat kartu agunan 5b.

### GF-AGUNAN-HAPUS-DRAFT
- **Status:** LOLOS (2026-11-27, `tests/bucketAgunan/_umum/hapus-draft-agunan.spec.ts`, `DRAFT_HAPUS`, `HAPUS_CONFIRM=1`; App `01M7VT0M7QEHB7EJ92SCWDJQD3`: 2 draf + 0 final = Belum Lengkap, setelah hapus draf + 1 final = Lengkap). Pendukung GF-AGUNAN-PENGIKATAN-FASILITAS; mengisi celah aksi hapus di GF-AGUNAN-HAPUS.
- **Prasyarat:** GF-COMMON-BUKA-BUCKET (individual), bagian "Draf agunan (N)" tampil.
- **Gate:** DESTRUKTIF. `DRAFT_HAPUS="88299,83899"` (bukti pemilikan/nomor di kartu; kosong = skip). Tanpa `HAPUS_CONFIRM=1` berhenti di dialog + screenshot.
- **Langkah:** (`hapus-draft-agunan.spec.ts:19-48`) tunggu `/Draf agunan \(\d+\)/` -> cari kartu (div terdalam berisi teks target + "Tampilkan informasi lengkap" + `button:has(svg)`) -> pastikan teks kartu memuat target dan bukan "SHM UJI" -> klik tombol svg **pertama** di kartu (titik tiga) -> menu "Hapus agunan" -> dialog "Hapus agunan?" -> tombol `^Hapus$` (last) -> kartu hilang.
- **Gotcha:** dialog "Hapus agunan?" **bukan `role=dialog`** (judul `h2`), tombol `Batalkan | Hapus` adalah `<button>` biasa. Tombol titik tiga = tombol svg PERTAMA di kartu. Tanpa kolom alasan (lihat PRD-04 di kartu).
