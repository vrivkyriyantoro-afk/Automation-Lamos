# PROJECT CONTEXT — automation-lamos

> Konteks stabil proyek untuk semua LLM / agent dan developer. Riwayat sesi ada di **[PROJECT_HISTORY.md](PROJECT_HISTORY.md)** (10 entri terbaru) dan arsip bulanan di `docs/history/`.
> **Hemat token:** jangan baca seluruh file. Cukup **2.3 Konvensi DOM**, **5. Gotcha**, **7. Status & TODO**; bagian lain hanya bila perlu (cari dengan grep).
> Aturan update ada di **[AGENTS.md](AGENTS.md)**. Perbarui **7. Status & TODO**, **2.1 tabel bucket**, dan **5. Gotcha** bila berubah.

Terakhir diperbarui: **2026-11-25**

## 1. Ringkasan proyek

Test automation (Playwright + TypeScript) untuk **LAMOS** (Loan Application Management / Origination System) Bank Sinarmas, lingkungan **SIT**:

- App: `https://los-fe-coreloan-sit.devs.banksinarmas.com/`
- Login SSO (redirect ke `access-sit` / `auth-broker` / `kratos`), ditangani `pages/LoginPage.ts`
- Halaman utama yang diotomasi: **Buat pengajuan kredit**
  `/lamos/credit-application/<applicationId>/create?bucket=<bucketId>&debtorType=individual`
- Application ID yang dipakai saat explore: `01M483P7DDHBV41Z5QPV0FM8Q9` (debitur individual, data sudah sebagian terisi)

Konfigurasi di `.env`: `BASE_URL`, `LAMOS_USERNAME`, `LAMOS_PASSWORD`, `DOC_UPLOAD_DIR`, `DEBITUR_TARGET`.
**Jangan menyalin isi `.env` (kredensial) ke prompt / file lain.**

Stack: `@playwright/test ^1.63`, `dotenv`, TypeScript dikompilasi oleh Playwright (tidak ada `tsconfig.json`; TypeScript tidak terpasang sebagai dependency).

### 1.1 Rekap Cakupan Test Case per Story (verifikasi 2026-11-02)

> ⚠️ **Cara hitung jumlah TC**: hitung dari **kolom `Test Case ID`**, BUKAN jumlah baris file CSV. Banyak sel berisi teks multi-baris sehingga `wc -l` / `Measure-Object -Line` memberi angka yang jauh lebih besar dan menyesatkan.
> Perintah benar:
> ```powershell
> Import-Csv "exports\<file>.csv" | Where-Object { $_.'Test Case ID' -match '^TC-' } | Measure-Object | Select-Object Count
> ```

| Story | Modul | Status Jira (live 2026-11-02) | Jumlah TC | Rentang ID | Spec | Otomasi |
|---|---|---|---|---|---|---|
| `S2CML-4889` | Add Collaterals Part 1 (Search CLS) | In Development | **18** | `TC-4889-01` s.d `-18` | ✅ | ✅ |
| `S2CML-4890` | Add Collaterals Part 2 (Stepper & Save) | In Development | **25** | `TC-4890-01` s.d `-22` + `TC-4890-BU-01` s.d `-BU-03` | ✅ | ✅ |
| `S2CML-4941` | Edit Agunan Existing | In SIT | **12** | `TC-4941-01` s.d `-12` | ✅ | ✅ |
| `S2CML-4948` | Kepemilikan — Load Bucket Identity | In Development | **20** | `TC-4948-01` s.d `-20` | ✅ tasks | ✅ |
| `S2CML-4949` | Kepemilikan — New Data Identitas | In SIT | **20** | `TC-4949-01` s.d `-20` | ✅ tasks | ✅ |
| `S2CML-5419` | Detailing Informasi Umum | In SIT | **30** | `TC-5419-01` s.d `-30` | ✅ | 🟡 penomoran masih `TC-4889-xx` |
| `S2CML-5420` | Data Tambahan Agunan — **non** Cash Collateral | Ready to SIT | **16** | `TC-5420-01` s.d `-16` | ✅ | 🟡 (2026-11-16: 12 Passed, 1 Skipped, 3 Failed = dugaan defect TC-04/11/14; klaim 14 Passed 2026-11-13 PASS palsu) |
| `S2CML-5445` | Data Tambahan Agunan — Cash Collateral (CIF) | Ready to SIT | **15** | `TC-5445-01` s.d `-15` | ✅ | 🟡 parsial (2026-11-22: FE CIF sudah deploy; TC-05 dugaan defect, TC-08 konflik AC, TC-13/14 butuh CIF deposito) |
| `S2CML-6018` | Summary Agunan (Validasi Icon vs Figma) | In SIT | **4** | `TC-6018-01` s.d `-04` | ✅ | ✅ |
| `S2CML-6020` | Load Latest Data Agunan | In SIT | **6** | `TC-6020-01` s.d `-06` | ✅ | ✅ (Perseorangan) |
| | | **TOTAL** | **166** | | | |

Catatan: `fixtures/TemplateAutomateLamos - Sheet1.csv` (83 baris) adalah **sheet tracking eksekusi**, bukan sumber jumlah TC resmi. Sumber resmi = file di `exports/`.

> **Pemisahan scope Cash Collateral (2026-11-02)**: `S2CML-5420` judulnya eksplisit *non* Cash Collateral dan AC-nya tidak memuat CIF, sehingga 11 TC Cash Collateral di dalamnya dipindah ke `S2CML-5445`. Lima di antaranya dibuang karena duplikat dengan TC hasil renomori `TC-4889-54..61`. Hasil: `S2CML-5420` 27 → 16 TC, `S2CML-5445` 14 TC. Skrip: `scripts/split_5420_cash_collateral.py` dan `scripts/dedupe_5445.py`.

---

## 2. Struktur aplikasi (hasil explore)

### 2.1 Bucket (tab) — `[role="tab"]`, `id` = bucket id

| Bucket id | Judul tab | Folder page object | Status |
|---|---|---|---|
| `identitas_pengecekan` | Identitas dan Pengecekan | `pages/bucketIdentitas/` | ✅ generated + smoke test lolos |
| `struktur_kredit` | Struktur Kredit | `pages/bucketStrukturKredit/` | ✅ generated |
| `penilaian_kelayakan` | Penilaian Kelayakan | `pages/bucketPenilaianKelayakan/` | ✅ generated |
| `data_usaha` | Data Usaha | `pages/bucketDataUsaha/` | ✅ generated |
| `agunan` (dulu tercatat `collateral`) | Agunan | `pages/bucketAgunan/` (kosong) | ⏸️ **di-skip atas permintaan user** |
| `analisa_keuangan` | Analisa Keuangan | `pages/bucketAnalisaKeuangan/` | ✅ generated |
| `legal_risk_compliance` | Legal, Risk, & Compliance | `pages/bucketLegalRiskCompliance/` | ✅ generated |
| `dokumen` | Dokumen | `pages/bucketDokumen/` | 🟡 manual, pohon dokumen parsial |
| `covenant_tbo` | Covenant & TBO | `pages/bucketCovenantTBO/` | ✅ generated |
| `penyimpangan_pihak_terkait` | Penyimpangan & Pihak Terkait | `pages/bucketPenyimpanganPihakTerkait/` | ✅ generated |
| `catatan_anda` | Catatan Anda | `pages/bucketCatatanAnda/` | ✅ generated |

`pages/bucketBankStatementAnalysis/` sengaja **kosong**: bucket itu **belum ada** di aplikasi (disiapkan user untuk nanti). Jangan dipindah isinya ke sana.

### 2.2 Layout halaman

- Kiri: `aside` berisi tombol section + status (`Lengkap`, `Belum Lengkap`, `Sudah diisi (opsional)`, `Belum dapat diakses` = disabled).
- Kanan: `section.min-w-0.flex-1` berisi **Collapsible** per section (`[class*="Collapsible-module_container__"]`, judul `[class*="Collapsible-module_label"]`).
- Accordion bersifat **single-open**: membuka satu section menutup section lain.
- Tombol global: `Lanjutkan`, `Kirim`.
- Field sering dimuat **async (skeleton abu-abu)**. Action Playwright (fill/click) aman karena auto-wait; pengecekan `count()` yang instan tidak aman.

### 2.3 Konvensi DOM (design system) — dasar semua selector

| Kontrol | Selector stabil | Catatan |
|---|---|---|
| Text / textarea | `input[name="..."]` / `textarea[name="..."]` | `name` dari react-hook-form, mis. `identityAddress.rt`. **`id` tidak stabil** (suffix `-r0`, `-r1b`) |
| Currency | `input[data-testid="currency-input"][name=...]` | prefix "Rp", format ribuan otomatis |
| Date | react-datepicker, `input[name=...]` | format tampilan `"01 Jan 1966"` |
| Dropdown | `[role="combobox"][data-testid="dropdownsearch"][id^="<key>-r"]` | opsi: `#<id>-listbox li:not(.sticky) button` (item sticky = "Clear"); search: `[data-testid="dropdownsearch-input-search"]`; disabled: `aria-disabled="true"` |
| Radio | `getByRole('radiogroup', { name: label })` | label via `aria-labelledby`; tanda `*` ber-`aria-hidden` |
| Checkbox | `[data-testid="checkbox-container"]` > `div[role="checkbox"][aria-checked]` + `[data-testid="checkbox-label"]` | custom, `aria-hidden` → **tidak bisa** `getByRole('checkbox')` |
| File upload | `input[type="file"][id="ktpFiles"]` dll. | di bucket Dokumen id dinamis (`:r0:`) |
| Rich text | `[contenteditable="true"]` (label `for="rich-text-editor"`) | Covenant |
| Tabel kriteria | `table[data-testid="table"]` + react-select `knockout-result-select__*` | Pass/Fail per baris; baris "Otomatis terisi" disabled |
| Field berulang | `name` berindeks: `usahaArray.0.dataUsaha.1.name`, dropdown `supplierType-1` | indeks terakhir = nomor baris |
| Field per penjamin | `input[name="personalGuarantee.name"]`, dropdown `[id^="personalGuarantee.gender_"]` | id = `<name>_<guarantorId>-r..`; `name` stabil. Dropdown prefix `key-r` tidak cocok → pakai prefix `key_` |
| Modal pengurus/pemegang saham | `div` yang memuat `h4` "Tambah pengurus/pemegang saham" + tombol "Batalkan" | **tanpa** `role=dialog`; tombol & radiogroup di dalamnya **tidak punya accessible name** → `getByRole` gagal, pakai CSS/teks/`input[name]` |
| Dropdown wilayah | search async | nama master beda format: "DKI Jakarta", "Jakarta Pusat, Wil. Kota". Tunggu hasil search stabil sebelum klik (lihat `selectWilayah` di `PenjaminForms.ts`) |

---

## 3. Arsitektur kode

```
AGENTS.md                       # aturan untuk semua LLM/agent (sumber utama)
GEMINI.md, CLAUDE.md, .github/copilot-instructions.md   # penunjuk ke AGENTS.md
PROJECT_HISTORY.md              # file ini
pages/                          # SUMBER TUNGGAL LOCATOR (lihat pages/README.md)
  base/
    LoginPage.ts                # login SSO
    CreditApplicationPage.ts    # list pengajuan kredit (lama)
    BucketSection.ts            # BucketId, CreditApplicationForm (goto/openBucket/sidebar),
                                # BucketSection (root/open/button), ModalForm
  controls/
    FormControls.ts             # TextInput, CurrencyInput, DateInput, Dropdown, RadioGroup,
                                # Checkbox, FileUpload, RichTextEditor, CriteriaTable, escapeRegex, pageOf
  buckets/<bucket-kebab>/       # analisa-keuangan, catatan-anda, covenant-tbo, data-usaha, dokumen, identitas,
                                # legal-risk-compliance, penilaian-kelayakan, penyimpangan-pihak-terkait, struktur-kredit, agunan (belum dimigrasi)
    <Section>Section.ts         # AUTO-GENERATED, satu class per section collapsible
    sections.ts                 # AUTO-GENERATED index (export *)
  buckets/identitas/PenjaminForms.ts  # MANUAL: DataPenjaminForm (Personal/Corporate Guarantee + pasangan) & PengurusModal
  buckets/identitas/legacy/DataPenjaminPage.ts  # DEPRECATED, masih dipakai 2 spec
  buckets/dokumen/
    DocumentBucketPage.ts       # page object LAMA buatan user (upload & kategorisasi)
    DokumenSection.ts           # BARU, manual: upload, staging, kategori bertingkat, status pohon dokumen
    dokumenTree.ts              # konstanta pohon dokumen (PARSIAL)
  catalog/                      # CATALOG.md + catalog.json (DIGENERATE: npm run catalog:build)
features/                       # Gherkin (playwright-bdd): *.feature (# language: id) + steps/ (fixtures.ts, *.steps.ts)
playwright.bdd.config.ts        # config BDD terpisah dari playwright.config.ts
scripts/                        # dikelompokkan per fungsi
  export-tc/                    # export_tc_s2cml_*.py (generator matriks TC), audit/dedupe/fix TC
  jira/                         # read-atlassian, crawl/analyze graf epic, probe & audit Jira
  readers/                      # read-figma, read-excel-sheet16, read-sheet-mck
  generators/                   # generate-pages.js (JSON explore -> page object TS), build-catalog.js (katalog locator), gen-slik.js, specify.js
  evidence/                     # build_evidence_docx.py (evidence .docx dari manifest capture)
  reporting/                    # run-summary.js
  maintenance/                  # utilitas CSV/figma sekali pakai (dump-tc, audit-exports, fetch-figma, dst.)
tests/                          # spec khusus bucket di tests/bucket<Nama>/ (nama folder sama dengan pages/)
  auth/login.spec.ts
  explore/                      # explore-all-buckets (explorer read-only semua bucket)
  smoke/sections-locator-smoke.spec.ts  # verifikasi semua locator generated ditemukan di app (read-only)
  bucketIdentitas/              # identitas-pengecekan, penjamin-*, data-penjamin-*, input-pengurus-*, explore-pengurus-*, explore-penjamin-*
  bucketDokumen/                # explore-dokumen, explore-mandatory-docs, inspect-doc-dropdowns, document-bucket, bulk-upload-mandatory, credit-application
  bucketAgunan/                 # explore-agunan-dropdown
fixtures/                       # sources/ (template & sheet data uji), entities/ (JSON penjamin & SLIK), files/ (PDF dummy)
exports/                        # test-cases/ (TC_*.csv/xlsx), slik/ (NIK_/NPWP_ + slik-*), config/
explore-output/                 # buckets/ (<bucket>.json/.html/.png, dokumen-tree.json), agunan/ identitas/ bug/ atlassian/ jira/ figma/,
                                # stories/ (eviden yang dikutip docs), probes/ (output probe, di-regenerate spec), logs/ (yang dikutip docs), _archive/
```

### 3.1 Pola class hasil generate

```ts
export interface DataPribadiData { maritalStatus?: 'Menikah' | 'Belum Menikah' | 'Janda / Duda'; ... }

export class DataPribadiSection extends BucketSection {
  readonly bucket: BucketId = 'identitas_pengecekan';
  readonly title = 'Data pribadi';            // judul collapsible persis
  readonly sidebarTitle = 'Data pribadi';     // item sidebar (opsional)
  get maritalStatus() { return new Dropdown(this.root, 'maritalStatus'); }
  async fill(data: DataPribadiData) { ... }   // urut sesuai UI, field undefined dilewati
}
```

- Union type opsi dropdown dibuat bila ≤ 40 opsi dan bukan dropdown wilayah bertingkat (province/city/district/subdistrict → `string`).
- Field disabled (auto-fill sistem) dilewati dengan `console.warn`, bukan error.
- Field berulang → class `<Section><Array>Row` + method `section.<array>(index)`; `fill({ <array>: [...] })` otomatis klik tombol tambah ("+ Usaha" / "Tambah baris") bila baris belum ada.
- Tabel Pass/Fail → `section.criteria.setResult(3, 'Pass')`.

### 3.2 Contoh pemakaian

```ts
import { CreditApplicationForm } from '../pages/components/BucketSection';
import { DataPribadiSection } from '../pages/bucketIdentitas/sections';

const form = new CreditApplicationForm(page);
await form.goto(APPLICATION_ID, 'identitas_pengecekan');
const dataPribadi = await new DataPribadiSection(page).open();
await dataPribadi.fill({ maritalStatus: 'Menikah', npwp: '1234567890123456' });
await form.btnLanjutkan.click();
```

---

## 4. Workflow / perintah

```bash
# 1. Explore ulang (read-only; dropdown hanya dibuka lalu Escape, tombol "+ Tambah" dibuka lalu ditutup tanpa simpan)
npx playwright test tests/explore-all-buckets.spec.ts --project=chromium --output=<dir di luar test-results>
#   env: EXPLORE_URL, EXPLORE_BUCKETS=a,b (filter), EXPLORE_OUT (default explore-output), EXPLORE_MODALS=0 (matikan fase 2)
npx playwright test tests/bucketDokumen/explore-dokumen.spec.ts --project=chromium

# 2. Generate page object
node scripts/generate-pages.js                 # tulis file yang belum ada
node scripts/generate-pages.js --force         # timpa file AUTO-GENERATED
node scripts/generate-pages.js --only=data_usaha

# 3. Verifikasi locator ke app asli (read-only)
APPLICATION_ID=<id> npx playwright test tests/sections-locator-smoke.spec.ts --project=chromium --workers=2

# 4. Typecheck (TypeScript tidak terpasang di project)
npx -y -p typescript@5 tsc --noEmit --strict --target es2022 --module commonjs --moduleResolution node --esModuleInterop --skipLibCheck --types node <files...>
```

Aturan generator: file yang **tidak** diawali `// AUTO-GENERATED` tidak pernah ditimpa. Mapping bucket → folder ada di `BUCKET_FOLDERS` (`scripts/generate-pages.js`).

---

## 5. Gotcha (pelajaran dari sesi sebelumnya)

1. **Playwright menghapus `test-results/` setiap run** → simpan output explore di `explore-output/`, dan jangan menulis log ke dalam `test-results/` (di Windows file terkunci → run macet).
2. Accordion single-open → buka & ekstrak section **satu per satu**.
3. Skeleton loading → tunggu jumlah kontrol stabil / pakai `waitFor`, jangan `count()` instan.
4. Locator di dalam `filter({ has })` harus dibuat dari `page`, bukan dari locator berantai (`root.locator(...)`), kalau tidak selector dicari relatif dua kali.
5. Hindari `eval` di `page.evaluate` (bisa diblok CSP).
6. Selalu beri timeout pada `click()` di explorer; klik tanpa timeout pernah macet 10 menit.
7. Folder case-sensitive di CI Linux: pakai `bucketCovenantTBO` (huruf besar) sesuai folder user.
8. Git Bash di mesin user kadang crash (`add_item ... errno 1`) → pakai PowerShell. PowerShell 5.1: tidak ada `&&`; untuk skrip node multi-baris pakai here-string `@' ... '@ | node -`.
9. **Data Penjamin tersimpan sebagian otomatis**: section ini tidak punya tombol Simpan. Radio "Debitur memiliki penjamin? = Ya" dan tipe penjamin ikut tersimpan di server (terbukti persist antar run); isian field penjamin TIDAK persist tanpa aksi lain. Teks dropdown `typeGuarantee` bisa tidak sinkron dengan form yang tampil → selalu pilih ulang.
10. Field alamat di modal pengurus baru muncul setelah radio Negara dipilih. Simpan modal tetap disabled tanpa upload dokumen identitas.
11. **Timeout SIT Bank Sinarmas**: Proses redirect SSO Kratos dan initial render bundle React bucket pengajuan kredit membutuhkan waktu 60-90 detik. Alokasikan `test.setTimeout(180000)` (3 menit) di `beforeEach` agar tidak terkena `Tearing down context exceeded timeout` pada sesi pengujian.
12. **Locator Combobox Modal Agunan**: Hindari penggunaan `.locator('[role="combobox"], button').last()` pada container yang memiliki teks field karena container luar dapat mencakup modal footer (tombol `Simpan`). Gunakan locator spesifik `[role="combobox"]` yang memfilter teks placeholder awal atau teks label terkait (misal: `page.locator('[role="combobox"]').filter({ hasText: /Pilih status agunan|Tersedia|Indent/i }).first()`).
13. **Radio Button Sibling Pattern pada Form Agunan**: Pada grup radio (misal: Apakah LPA sudah tersedia?), label pertanyaan dan opsi Ya/Tidak berada sebagai sibling di dalam satu container. Gunakan container pembungkus yang memfilter teks pertanyaan dan teks opsi (`page.locator('div').filter({ has: page.locator('text=/Apakah LPA sudah tersedia/i') }).filter({ hasText: /Ya/ }).filter({ hasText: /Tidak/ }).last()`) dan gunakan regex `/^\s*Tidak\s*$/i` agar tidak salah menargetkan radio button lain di form.
14. **`DEBITUR_TARGET` di `.env` menunjuk pengajuan KOSONG** (`01M22NAB4RXT92Y56AJ5VBQT75`, 0 agunan). Pola `process.env.DEBITUR_TARGET || '<App ID berisi data>'` membuat env selalu menang, jadi suite diam-diam menguji pengajuan kosong: seluruh assert retensi lolos palsu / ter-skip dan eviden menampilkan "Daftar agunan (0)". Untuk suite yang butuh agunan tersimpan, pakai variabel env khusus (mis. `APP_ID_6020`) dengan default App ID yang terverifikasi berisi data: Perseorangan `01M4F7TNSCSHEDB5G3WTSP7HDY`, Badan Usaha `01M482PRSVH5ZMTVZX5QH0VDNZ`. **Cek `page.url()` dulu sebelum menyimpulkan data SIT kosong.**
15. **Tombol Titik 3 kartu agunan wajib di-scope ke kartu**. Selector level halaman salah sasaran dua kali: `button[aria-haspopup="menu"]` menangkap menu profil user di header, dan `button:has(svg)` pertama menangkap tombol `+ Agunan` (membuka modal "Tambah agunan", bukan menu kartu). Anchor ke badge `ID:` kartu lalu naik ke container: `page.locator('text=/ID:\\s*[A-Z0-9]+/i').nth(i).locator('xpath=ancestor::div[contains(@class,"Card") or contains(@class,"border")][1]').locator('button').filter({ has: page.locator('svg') }).first()`.
16. **Jangan pakai cabang `if (adaData) {...} else {...}` sebagai fallback test.** Pola ini membuat test lolos tanpa membuktikan Expected Result apa pun saat prekondisi tidak terpenuhi. Pakai `test.skip(!adaData, '[GAP PREKONDISI] ...')` supaya kondisi gagal terlihat sebagai skip, bukan pass.
17. **Autosave Data Penjamin baru terkirim saat MENINGGALKAN section** (pindah section / tambah kartu), bukan saat mengetik (jaringan: hanya PATCH/PUT `forms/data_penjamin` saat pindah section). Setelah mengisi, pindah ke section lain lalu verifikasi lewat muat ulang. Data dimuat async: awalnya radio penjamin kosong, 0 kartu, dan sidebar sementara "Belum Lengkap" → tunggu data stabil sebelum menghitung kartu (spec yang menghitung langsung menambah kartu berlebih). Memperbarui poin 9.
18. **Modal & dropdown di viewport 720 px**: popup dropdown di modal "Tambah pengurus/pemegang saham" terbuka ke atas dan ditutup oleh scroll otomatis Playwright → pakai `page.setViewportSize({ width: 1280, height: 1800 })`. Menutup datepicker dengan klik di luar form menutup modal (pakai `Tab`). Tombol di dialog/modal tidak punya accessible name → CSS + teks, bukan `getByRole`. `Locator.isVisible({ timeout })` mengabaikan timeout → pakai `waitFor`. Field "Pengalaman di industri terkait" mengosongkan nilainya ~1,5 dtk setelah diketik bila diisi segera setelah section dibuka.
19. **Backend SIT intermiten 500** pada `GET /lossvc/v1/config/dropdowns?type=GUARANTOR_TYPE` dan `type=provinces_lamos` (opsi dropdown jadi kosong, toast "Request Failed With Response 500"), serta login SSO kadang >60 dtk. Ulangi run sebelum menyimpulkan bug di spec; pilih tipe penjamin hanya bila form belum tampil.
20. **Modal "Lengkapi file SLIK" / "Kelola file SLIK"** (Pengecekan SLIK): (a) `getByRole('button', { name: 'Kelola file' | 'Simpan' })` tidak menemukan tombol (overlay modal `aria-hidden`) → pakai `getByText('...', { exact: true })` + `{ force: true }`; (b) nama entitas (mis. PIPIT NILA WARDANI) juga muncul di halaman di belakang modal → pilih baris lewat indeks `getByText('Kelola file', { exact: true }).nth(N-1)` atau `.last()`; (c) heading modal bukan `h2–h4`; (d) klik teks "Pengecekan SLIK" `.last()` di sidebar menggulung halaman ke bagian SLIK, tombol "Klik untuk melengkapi file SLIK" ada di atasnya → `scrollIntoViewIfNeeded` dulu; (e) memilih file baru di dialog Kelola file MENAMBAH kartu file, tidak mengganti → hapus yang lama lewat ikon X (button tanpa atribut `title`), lalu Simpan; (f) SIT memvalidasi nomor identitas DI DALAM file .txt terhadap entitas baris (bukan nama file); (g) klik ikon pertama kolom Tindakan daftar pengurus = Edit (dialog "Edit data ini?"); ikon mata = detail.

---


## 6. Riwayat

Dipindah: lihat [PROJECT_HISTORY.md](PROJECT_HISTORY.md) (terbaru) dan `docs/history/<tahun-bulan>.md` (arsip).

## 7. Status & TODO (prioritas)

1. **Jalankan smoke test untuk semua bucket** (baru Identitas yang terverifikasi) dan perbaiki locator yang gagal.
2. **Lengkapi pohon Dokumen**: jalankan ulang `explore-dokumen.spec.ts`, isi `dokumenTree.ts` untuk 8 kategori sisa. Diff tombol di explorer kadang ikut menangkap tombol filter ("Semua", "Memiliki kategori") — perlu dibersihkan; key dropdown level ≥ 1 di staging (`data.<i>.*`) belum diverifikasi.
3. ~~Import rusak~~ selesai 2026-10-21 (path diperbaiki saat `tests/` dipecah per bucket). Spec lama (`data-penjamin-corporate`, `input-pengurus-penjamin`, `document-bucket`, `bulk-upload-mandatory`) sudah lolos typecheck, tapi belum dijalankan ke SIT.
4. Section yang konten-nya bergantung data (kosong saat explore): `FasilitasKreditObligorSection`, `QcaSection`, `PerubahanHariPiutangYoYSection`, `Pengecekan Dukcapil/DHN DHIB/SLIK` (sidebar disabled). Explore ulang dengan aplikasi yang datanya lebih lengkap.
5. Field kondisional "Joint Income? = Ya" belum dipetakan. (Data Penjamin sudah: lihat `PenjaminForms.ts`.)
5a. **Verifikasi `PENJAMIN_COMMIT=1`** untuk TC penjamin badan usaha (upload + Simpan modal, cek baris di "Daftar nama"), sebaiknya di application id khusus test. Belum dipetakan: penjamin perorangan/pasangan WNA, alamat "Luar Indonesia", lebih dari satu kartu penjamin (`PENJAMIN_INDEX` > 0 belum dicoba).
6. ~~Agunan (`collateral`): modal "+ Agunan" 2 langkah (Jenis agunan 28 opsi, lihat `explore-output/agunan/jenis-agunan.json` + Nomor bukti pemilikan → "Cari" → form per jenis). Skip dicabut sebagian 2026-10-26: validasi dropdown Jenis agunan vs CSV jalan (`tests/bucketAgunan/validate-agunan-dropdown.spec.ts`, 23/24 cocok; `[F9] Giro` tidak ada di UI, perlu diselidiki / assert diperketat). Form per jenis & page object Agunan tetap di-skip. Explore ulang 2026-10-21: `explore-output/agunan-2026-10-21/`. Bucket id di app = `agunan`, tapi `BucketId` di `BucketSection.ts` masih `'collateral'` → ganti sebelum dipakai.~~ ✅ selesai 2026-11-01: alias `collateral` dipetakan ke `agunan` pada [pages/components/BucketSection.ts](pages/components/BucketSection.ts) untuk URL/tab dan kompatibilitas backward.
7. Debitur **corporate** (`debtorType=business`) sudah di-explore untuk Modul 8 Informasi Kepemilikan (lihat `tests/bucketAgunan/s2cml-4890-badan-usaha.spec.ts` & `tests/bucketAgunan/s2cml-4948-informasi-kepemilikan.spec.ts`, App ID `01M482PRSVH5ZMTVZX5QH0VDNZ`). Bucket & modul lain pada debitur corporate belum.
8. Beberapa label tabel tidak akurat (diambil dari baris lain) → generator memakai nama field sebagai label; cek manual bila perlu.
9. Kredensial default di-hardcode di beberapa spec lama (`process.env.LAMOS_PASSWORD || '...'`) — sebaiknya dihapus.
10. Bersihkan: `tests/explore-probe.spec.ts`, file `probe-*` di `explore-output/`. Pertimbangkan `.gitignore` untuk `explore-output/*.html|png`.
11. 🔴 **Perbaiki path CSV di spec Agunan** (ditemukan 2026-10-30): `tests/bucketAgunan/perseorangan/s2cml-4889.spec.ts:78` & `tests/bucketAgunan/badanUsaha/s2cml-4889.spec.ts:78` → ganti `'../../fixtures/...'` jadi `'../../../fixtures/...'`, lalu jalankan ulang kedua suite untuk verifikasi nyata.
12. **Rencana Integrasi TestRail (Backlog)**: integrasi reporter otomatis hasil test Playwright ke TestRail run (via `playwright-testrail-reporter` atau TestRail API v2) dan sinkronisasi case ID `@C...` dua arah ke dalam living spec.
13. ~~Hapus tiga file Modul 8 lama~~ selesai 2026-11-01 — seluruh TC-nya terserap ke suite 4948 / 4949 / 4890-BU (28/28 hijau).
14. ~~Resolusi konflik nomor `TC-4890-BU-01`~~ selesai 2026-11-01 — test stepper dipecah jadi `TC-4890-02` & `TC-4890-03`; ID `TC-4890-BU-01` dikembalikan ke definisi matriks resmi.
15. ~~Rekonsiliasi `fixtures/TemplateAutomateLamos - Sheet1.csv`~~ selesai 2026-11-01 — 63 baris di luar scope dianotasi (bukan dihapus, karena file ini sheet tracking eksekusi). Backup di `explore-output/`.
16. **App ID tambahan yang dibutuhkan** untuk menutup GAP prekondisi restrukturisasi 2026-11-01: (a) debitur perorangan belum menikah & tanpa penjamin, (b) debitur dengan fasilitas aktif BSB (Exposure terisi), (c) badan usaha TANPA data Pengurus & Pemegang Saham, (d) badan usaha dengan ≥ 2 pengurus terdaftar, (e) debitur dengan penjamin perorangan berstatus Belum Menikah.
17. **Laporan bug siap dikirim**: `docs/LAPORAN_BUG_Bucket_Agunan_2026-11-01.md` — 1 bug (placeholder "Nomor telepon PIC") + 3 mismatch desain, lengkap dengan eviden kotak merah di `explore-output/bug/`. Menunggu pengiriman ke BA/dev dan konfirmasi apakah ketiga mismatch adalah defect build atau matriks yang perlu diperbarui.
18. **Laporan Defect BE LAMOS S2CML-4889 siap dikirim**: `docs/LAPORAN_DEFECT_S2CML-4889_Sisa_Nilai_0.md` — Bug kalkulasi BE LAMOS pada service `other-facilities` (`valuation.remainingAppraisedValue = 0` padahal `paripasuPercentage: 0` dan memiliki `nilaiWajar: 500000000`, melanggar aturan fallback AC S2CML-4889). Dilengkapi bukti JSON response dari Network DevTools (`existing-collaterals` & `other-facilities`) serta eviden UI blocking.
19. 🔴 **Audit App ID pada seluruh suite yang memakai `process.env.DEBITUR_TARGET`**: variabel ini di `.env` menunjuk pengajuan kosong (0 agunan), sehingga suite lain berisiko menguji pengajuan kosong tanpa disadari — persis yang terjadi pada S2CML-6020 (lihat Gotcha 14). Periksa `tests/bucketAgunan/helpers/agunanModal.ts:4` dan spec yang mengimpor `APP_ID_PERORANGAN`, lalu putuskan: perbaiki nilai `.env` atau pisahkan variabel per suite.
20. **Terapkan eviden Full Per-Step 1:1 CSV ke suite agunan lain** (4889, 4890, 4941, 4948, 4949, 5419, 5420, 5445) mengikuti pola yang sudah hijau di `tests/bucketAgunan/perseorangan/s2cml-6020.spec.ts`: `test.step` sejumlah butir `Langkah Pengujian` CSV, blok `Prekondisi` terpisah, screenshot `fullPage` tiap langkah, dan `test.skip()` menggantikan fallback `else` yang bikin PASS palsu.
21. **Tindak lanjut temuan AI QA Judge S2CML-4941**: (a) Daftarkan DEFECT-01 (UI collision FAB) dan DEFECT-02 (Typo "Anggunan") ke Jira, (b) Refactor asersi kontrol form spesifik pada `TC-4941-06` dan `TC-4941-15`, (c) Sediakan App ID dengan agunan draft dan fasilitas terikat untuk menutup GAP `TC-4941-07` dan `TC-4941-12`.
22. ✅ **Validasi Icon Kartu Agunan vs Desain Figma (S2CML-6018)**: Test suite [validasi-icon-agunan.spec.ts](tests/bucketAgunan/perseorangan/validasi-icon-agunan.spec.ts) (4 TC: `TC-6018-01` s.d `04`) terimplementasi dan lolos 100% di SIT. Asset SVG lokal tersimpan di `explore-output/agunan-icons/` dan eviden di `explore-output/s2cml-6018/`.
23. ✅ **Otomasi & Verifikasi SIT S2CML-5420 (Data Tambahan non-Cash Collateral)**: Test suite [s2cml-5420.spec.ts](tests/bucketAgunan/perseorangan/s2cml-5420.spec.ts) (16 TC: `TC-5420-01` s.d `16`) terimplementasi penuh. ⚠️ Klaim awal "14 passed" **dikoreksi 2026-11-16**: assertion terlalu longgar (PASS palsu). Setelah diperketat: 12 passed, 1 skipped (GAP CLS), 3 failed (TC-04/11/14 = dugaan defect, perlu konfirmasi manual). App ID `01M5TYDZSJFK7J66ZDK2YHRCZ9`.
24. **Lengkapi registry `docs/GREEN_FLOWS.md`** lewat `qa-step-mapper`: (a) perketat & jalankan ulang TC-4890-06 (gating Step 3 tidak terbukti, dugaan PASS palsu), (b) ~~buat flow `GF-IDENTITAS-LENGKAP`~~ dikerjakan 2026-11-23 di App ID perorangan `01M83AP5FKPHB1D3E2QS8P015Z` (8 section Identitas Lengkap; jumlah agunan di App ID ini tidak diperiksa; pencatatan registry diserahkan ke `qa-step-mapper`, cek `docs/GREEN_FLOWS.md`), (c) jalankan ulang suite yang hanya punya bukti `--list` (5419, 4890 batch2, 6020), (d) coba TC-4941-07 di draft `01M4F7`, (e) flow bucket Dokumen menyusul.
25. **Lanjutan Identitas `01M83AP5…` (2026-11-23)**: (a) Pengecekan SLIK masih **Belum Lengkap**, butuh upload file SLIK (.txt dan .pdf) untuk seluruh entitas; file belum ada, minta user. (b) Tombol **Kirim** ada tetapi sengaja belum ditekan. (c) Tanyakan user: pemegang saham **HANDHIANTO SURYO KENTJONO** muncul di Pengecekan DHN DHIB tanpa ditambahkan spec (kemungkinan ditambah manual user). (d) Helper bersama diubah (`pages/components/FormControls.ts`, `pages/bucketIdentitas/PenjaminForms.ts`): jalankan ulang spec Identitas/penjamin lama untuk memastikan tidak ada regresi (belum dilakukan). (e) Perubahan & spec baru belum di-commit; putuskan spec `explore-*-01M83.spec.ts` (6 file probe) dipertahankan atau dihapus.
