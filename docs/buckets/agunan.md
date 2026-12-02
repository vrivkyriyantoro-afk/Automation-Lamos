# KARTU BUCKET — Agunan (`agunan`)

> **Pemilik:** `qa-step-mapper`. **Pembaca:** semua agent QA. Baca SEBELUM menulis/menjalankan test Agunan.
> Status flow ada di `docs/flows/agunan.md` (indeks: `docs/GREEN_FLOWS.md`). Kartu ini menyimpan peta step, rule form, dan gate. Tanpa bukti = "tidak terbukti". Istilah domain (LTV/CC/LM, Titik 3, Draft/Final): skill `anthropic-skills:lending-domain`.

Terakhir diperbarui: **2026-11-27** (flow pengikatan fasilitas + hapus draf didaftarkan); sebelumnya 2026-11-24 (disusun dari `docs/flows/agunan.md` dan riwayat; belum ada pemetaan ulang field-per-field baru di sesi ini).

## 1. Identitas bucket

- Bucket id `agunan` (dulu tercatat `collateral`; alias di `pages/base/BucketSection.ts:18-19`). URL: `.../create?bucket=agunan&debtorType=individual|business`.
- Page object: `pages/buckets/agunan/` belum berisi page object (lihat README di sana); test memakai helper `tests/bucketAgunan/_shared/agunanModal.ts` dan helper per spec.
- Varian: **Perorangan** (`01M4F7TNSCSHEDB5G3WTSP7HDY`) dan **Badan Usaha** (`01M482PRSVH5ZMTVZX5QH0VDNZ`). Perilaku keduanya berbeda di Step 3 (lihat 4).
- Story: epic LP-5685; S2CML-4889 (search), 4890 (form Step 1), 4941 (edit), 4948/4949 (Step 3 kepemilikan), 5419/5420/5445 (Step 1 pembanding, Step 2, cash collateral), 6018 (ikon), 6020 (load latest data).

## 2. Alur dan peta step

```
Halaman bucket Agunan → "+ Agunan" (modal pencarian)
  → pilih "Jenis agunan" + isi nomor agunan → "Cari" (aktif hanya bila jenis + nomor terisi)
     ├─ ditemukan di CLS → agunan existing (BLOCKED di SIT, tidak ada data CLS)
     └─ "Data tidak ditemukan" → tombol "+ Agunan Baru" → form 3 step
          Step 1 Informasi umum (+ Data Pembanding, Penilaian LPA)
          Step 2 Data tambahan agunan
          Step 3 Informasi kepemilikan
Kartu agunan tersimpan → Titik 3 → Ubah / Hapus agunan
```

Bukti: `GF-AGUNAN-TAMBAH-SEARCH`, `GF-AGUNAN-AGUNAN-BARU`, `agunanModal.ts:25-44`.

## 3. Rule form

### 3.1 Pencarian (modal "+ Agunan")
- Cari disabled sampai jenis + nomor terisi. Nomor fiktif → "Data tidak ditemukan" + "+ Agunan Baru".
- Konflik: Cari pernah tetap disabled (`agunanModal.ts:38`, TC-4948-08).

### 3.2 Step 1 Informasi umum
- Default step; status **Belum Lengkap**. **Simpan disabled** dan **Simpan draft aktif** selama belum lengkap (TC-4890-01/02/03/11). Klik Simpan draft **menulis ke SIT** → hanya di App ID uji dan atas izin user.
- Field per modul: `tests/bucketAgunan/_umum/modul2-informasi-umum`, `modul3-pengikatan`, `modul4-alamat`. Daftar field lengkap tidak diulang di sini (tidak ada probe tersimpan terbaru).
- **Data Pembanding:** tombol `+ Data Pembanding` **disabled setelah 10 record** (TC-04-43, 2026-10-31); jenis Tanah. Hapus pembanding tanpa konfirmasi = defect (`tests/bucketAgunan/S2CML-5419/bug/LAPORAN_DEFECT_Hapus_Data_Pembanding.md`).
- **Penilaian:** radio LPA Ya/Tidak (Gotcha 13); Tipe penilaian Internal/KJPP. Rasio agunan (LTV/CC/LM): rumus di skill lending-domain; defect Sisa Nilai 0 di `tests/bucketAgunan/S2CML-4889/bug/LAPORAN_DEFECT_S2CML-4889_Sisa_Nilai_0.md`.

### 3.3 Step 2 Data tambahan
- Tab "Data tambahan agunan" (`navigateToStep2`, `modul7-data-tambahan.spec.ts:39-69`). Isi bergantung jenis agunan.
- **Cabang Cash Collateral (jenis F15):** radio `isCollateralStoredAtBsim` true/false → `GET /lossvc/v1/cif?number=<CIF>&jenisAgunanCode=…`. Rekening ada di F09/F15, kosong di F10/F11. CIF uji di `.env` (`CIF_VALID_1`, `CIF_VALID_2`). Deposito F11 BLOCKED (butuh CIF dengan rekening deposito).

### 3.4 Step 3 Informasi kepemilikan
- Dropdown **Kategori** (nama kategori pemilik). Perorangan: 001, 002, 005 ("Pemilik Anggunan" typo SIT), 008, 009, 010. Bukti kepemilikan disabled "Otomatis terisi dari data tambahan agunan".
- Kategori 005/008 → pilih tipe kepemilikan **Individu | Non Individu** (sesuai Doc; matriks lama "Perorangan/Badan Usaha" sudah dikoreksi, MISMATCH-03 ditutup 2026-12-01). Form SLIK baru muncul untuk entitas baru; file SLIK ada batas ukuran (TC-4949-18 buffer >50MB gagal) dan input tidak `multiple` (TC-4949-19).
- Auto-fill kategori 001 dari Identitas: **STALE** (lolos 2026-11-01, gagal 2026-11-17; tergantung App ID Identitas Lengkap).
- **Badan Usaha:** kategori 006/007 tampil; SIT menampilkan `001 - Calon Debitur`, bukan `003 - Debitur` (MISMATCH-01); kategori 006 tidak merender "Hubungan dengan Debitur" (MISMATCH-02).

## 4. Gate dan aturan lintas bucket

- Step 3 membutuhkan Identitas Lengkap? **Tidak terbukti.** Run 2026-11-17 di `01M4F7` (Identitas belum lengkap) membuka Step 3 tanpa dialog gating. TC-4890-06 dugaan PASS palsu (locator longgar, `s2cml-4890.spec.ts:202-204`).
- Daftar nama pemilik di Step 3 dimuat dari Identitas (S2CML-4948); butuh Identitas berisi entitas. App ID Identitas Lengkap terbukti: `01M83AP5FKPHB1D3E2QS8P015Z` (belum dicek Agunan di sana).
- `01M22NAB4RXT92Y56AJ5VBQT75` Identitas completed tetapi 0 agunan: tidak bisa untuk flow yang butuh agunan tersimpan (edit, ikon, load latest).

## 5. Gotcha khusus bucket

- ID kartu: berformat `ID:` (Gotcha 15, tombol Titik 3 di-scope ke kartu lewat badge `ID:`) atau `QA-xxxx` (tidak berlaku).
- Viewport 1280x1000 untuk Step 3.
- Kartu uji di-hardcode `F041401 - Reksadana` dan `F15 - Setoran Jaminan` (`s2cml-4941.spec.ts:92`).
- `agunanModal.ts` memakai `DEBITUR_TARGET`/`DEBITUR_BU_TARGET`; bila env diisi, varian BU bisa membuka App ID perorangan.
- Spec yang hanya punya bukti riwayat (tanpa JSON run): 5419, `modul8-kepemilikan-agunan`, `modul6-penilaian-lpa`, `s2cml-4890-batch2`. `run-history/*.json` berdurasi <1 dtk = hasil `--list`, bukan bukti.

## 5b. Aturan checklist (Definition of Done) — sumber Jira, dibaca 2026-11-27

Cara baca: tiap aturan = satu pernyataan yang bisa dicek ke SIT. Kolom **Bukti** hanya terisi bila sudah dicek di SIT (App ID `01M7VT0M7QEHB7EJ92SCWDJQD3`, 2026-11-27). Selain itu "tidak terbukti".

Sidebar bucket punya 2 item, hasilnya naik ke tab **Agunan** (centang hijau):
`Data Agunan` (level agunan) → `Pengikatan agunan ke fasilitas` (level fasilitas) → tab Agunan.

| ID | Aturan | Sumber | Bukti |
|----|--------|--------|-------|
| DOD-01 | Agunan hanya jadi **Final** bila validasi Submit lolos: semua mandatory terisi (data point sheet 6019) | S2CML-6019 AC "Level Detail Agunan" | Final tersimpan (TC-4890-13, `PUT …/forms/collaterals?status=FINAL`) |
| DOD-02 | Jenis Agunan + Bukti Kepemilikan harus unik (CLS dan pengajuan ini); duplikat → simpan diblokir, form tetap terbuka | S2CML-6019 | Penolakan duplikat tercatat di `greenFlowTanah.ts` (komentar); AC lengkap tidak diuji |
| DOD-03 | Bukti Kepemilikan wajib hanya bila Status Agunan = Tersedia; Indent boleh kosong | S2CML-6019 | tidak terbukti (hanya Tersedia dicoba) |
| DOD-04 | **Data Agunan Lengkap** = minimal 1 agunan tersimpan **dan 0 draf** | teks banner SIT | ✅ 2026-11-27: 2 draf + 0 final = Belum Lengkap; hapus draf + 1 final = Lengkap |
| DOD-05 | Bucket Agunan terverifikasi bila SEMUA fasilitas Struktur Kredit terpetakan ke ≥1 agunan | S2CML-6019 skenario 1 | ✅ 2026-11-27 `cek-checklist-agunan.spec.ts`: 1 produk, 0 "Belum dijamin", tab Agunan ✓ (tab ✗ saat belum ada pengikatan); 🟡 belum diuji dengan banyak fasilitas |
| DOD-06 | …dan semua rasio (LTV/CC/LM) produk > 0 | S2CML-6019 skenario 2 | ❌ **KONFLIK** (spec: `KONFLIK`): appraisal "Masih menunggu nilai final"/Rp 0 (rasio mestinya 0) tetapi tab Agunan ✓; PRD tidak memuat syarat "> 0", jadi perlu klarifikasi BA |
| DOD-07 | Fasilitas baru tanpa agunan → centang bucket hilang, submit AO diblokir; AO bisa re-mapping | S2CML-6019 | tidak terbukti (butuh ubah Struktur Kredit) |
| DOD-08 | Banner/status fasilitas dari threshold tabel parameter LTV/CC/LM; beda threshold → pakai yang paling aman | S2CML-4991 | tidak terbukti |
| DOD-09 | Produk SME Umum: parameter digabung, total agunan dan plafon sama | S2CML-5382 | tidak terbukti |

Status story (2026-11-27): 6019, 4991, 5382 = **In SIT** (backbone `ANALISA_BACKBONE_LP-5685.md` masih menulis "Ready to SIT"). S2CML-4983 = Dropped (diganti 6019). FE sudah validasi data, BE mengembalikan error bila data kurang (komentar Jira).

### Tambahan dari PRD "LAMOS - SME Origination - Phase 2" (Confluence page 1351385092, dibaca 2026-11-27)

| ID | Aturan PRD | Bagian PRD | Catatan |
|----|-----------|------------|---------|
| PRD-01 | Centang bucket tampil bila semua field wajib agunan terisi **dan** validasi sistem (Appraisal dan Mapping) terpenuhi | Story #1 Scenario 2 "Data Completion Indicator" | "Mapping" tidak dirinci |
| PRD-02 | Validasi service hanya jalan saat Submit; sukses → data Bucket Agunan terkunci; ubah data → validasi ulang | Story #11 | centang hilang saat edit: tersirat, tidak eksplisit |
| PRD-03 | Cek cakupan fasilitas (LTV/CC/LM) baru berlaku setelah SEMUA agunan terverifikasi | Story #11 | |
| PRD-04 | Hapus agunan hanya bila tidak dipakai produk/fasilitas; konfirmasi wajib dengan alasan | Story #10 | ⚠ SIT: dialog "Hapus agunan?" tanpa kolom alasan (draf tanpa pengikatan; perlu klarifikasi BA) |
| PRD-05 | Banner "Dijamin namun Beresiko" (merah) / "Dijamin penuh dan aman" (hijau) dari threshold dinamis per Produk x Jenis Agunan | Story #2, #9 | tidak ada syarat rasio > 0 |
| PRD-06 | Rumus: LTV (SDT, SME Umum), CC (Back to Back), LM (SCF, KAPI), dibulatkan 2 desimal | "6C - Collateral" AC 2 | sama dengan Jira 4991 |
| PRD-07 | LPA diunggah manual di Document Checklist per agunan; "LPA tersedia: Ya" → data point LPA wajib | Story #4 | |
| PRD-08 | Kategori pemilik 005/008: field SLIK editable dan wajib sebelum final submission | Story #6 | |
| PRD-09 | Struktur Kredit campuran → alur Fixed Asset (SME Umum, SDT) berlaku untuk seluruh pengajuan | "Fixed vs Non-Fixed Asset" | |

**Selisih Jira vs PRD (perlu klarifikasi BA):**
1. Jira 6019 menulis syarat "semua fasilitas terpetakan" dan "semua rasio > 0". PRD tidak memuat keduanya secara literal: hanya "Appraisal dan Mapping" dan banner threshold. Syarat "rasio > 0" (DOD-06) hanya ada di Jira.
2. "Data Agunan Lengkap = ≥1 agunan tersimpan + 0 draf" dan label "Lengkap/Belum Lengkap/Perlu input sebagai penyimpangan" tidak ada di PRD (nol kemunculan kata "Lengkap"); sumbernya hanya teks UI SIT.
3. Nilai threshold LTV/CC/LM tidak ada di PRD. Kandidat sumber (belum dibuka): Confluence page 1440514078 (Kode Sandi Agunan ke Konfigurasi Produk), 1519321098 (Matriks Mapping Agunan by Product), 1768751204 (Struktur Data Bucket Agunan).
4. PRD menyebut "Bucket Jaminan - Form Daftar Jaminan SME Phase 1" sebagai bucket wajib; hubungannya dengan "Bucket Agunan" tidak dijelaskan.

**Cek otomatis:** `npx playwright test tests/bucketAgunan/_umum/cek-checklist-agunan.spec.ts --headed` (`DEBITUR_TARGET=<App ID>`, read-only) menulis `explore-output/agunan/cek-checklist-<APP_ID>.md` dengan status per aturan (OK/GAGAL/KONFLIK/TIDAK DIUJI). Gotcha: centang tab = `div[role="tab"]#<kunci> .badge svg` (kunci: `identitas_pengecekan`, `struktur_kredit`, `data_usaha`, `penilaian_kelayakan`, `agunan`); jangan cari lewat teks karena teks yang sama ada di `<option>` dropdown mobile. Status sidebar baru stabil ±6 dtk setelah load.

**Alur pengisian sampai tercentang (terbukti 2026-11-27):** hapus draf (menu Titik 3 → Hapus agunan → Hapus) → `+ Agunan` Tanah green flow Step 1-3 → Simpan (Final) → sidebar `Pengikatan agunan ke fasilitas` → klik kartu produk → `Tambah agunan` → buka item → `Pilih Agunan Ini` → isi `bindingAmount` (nominal) + dropdown Pengaruh arus kas → `Simpan`. Spec: `tests/bucketAgunan/_umum/hapus-draft-agunan.spec.ts`, `isi-pengikatan-fasilitas.spec.ts`.

Flow terdaftar: `GF-AGUNAN-PENGIKATAN-FASILITAS` (LOLOS 2026-11-27; gate `ALLOW_SIT_WRITE=1`, berhenti sebelum Kirim; prasyarat >=1 Final + 0 draf; bindingAmount 700000000 + arus kas "Tidak"; item masih "Perlu input sebagai penyimpangan", tab Penyimpangan tidak diisi) dan `GF-AGUNAN-HAPUS-DRAFT` (`DRAFT_HAPUS`, `HAPUS_CONFIRM=1`). Gotcha hapus: dialog "Hapus agunan?" bukan `role=dialog` (h2 + tombol `Batalkan|Hapus` biasa); klik tombol svg PERTAMA di kartu (titik tiga). `cek-checklist-agunan.spec.ts` = pengecek read-only (verifikasi, bukan green flow). Detail: `docs/flows/agunan.md`.

## 6. Konflik dan celah terbuka

Lihat `GREEN_FLOWS.md` bagian "Celah terbuka" dan kolom Konflik tiap entri di `docs/flows/agunan.md`. Tambahan: daftar field per step belum dipetakan ulang secara terstruktur (rule wajib/opsional per field Agunan: **tidak terbukti** di kartu ini; sumber: spec modul2-4).
