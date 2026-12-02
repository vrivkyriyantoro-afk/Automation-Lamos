# GREEN FLOWS — Registry Alur Terbukti LAMOS

> **Struktur:** berkas ini = aturan, fakta data uji, peta dependensi, dan **indeks** flow. Isi tiap flow ada di `docs/flows/<bucket>.md` (buka hanya yang relevan, hemat token).
> **Pemilik:** sub-agent `qa-step-mapper` (satu-satunya agent yang boleh mengubah file ini dan `docs/buckets/*.md`).
> **Pembaca:** semua agent QA (`qa-spec-auditor`, `qa-explorer`, `qa-test-runner`, `qa-anomaly-judge`) dan sesi utama / skill `qa-pipeline`.
> Bila flow yang dibutuhkan belum ada atau berstatus `STALE`/`BLOCKED`, agent pembaca menulis di laporannya: **"butuh qa-step-mapper untuk GF-…"**. Sesi utama yang memanggil `qa-step-mapper`.

Terakhir diperbarui: **2026-11-27** (tambah GF-AGUNAN-PENGIKATAN-FASILITAS dan GF-AGUNAN-HAPUS-DRAFT, App ID `01M7VT0M7QEHB7EJ92SCWDJQD3`). Sebelumnya **2026-11-24** (tambah GF-IDENTITAS-PENGECEKAN-SLIK-REUPLOAD; catat alur modal SLIK + data baca-saja App ID `01M83AP5FKPHB1D3E2QS8P015Z`). Sebelumnya 2026-11-23 (run Identitas perorangan, penjamin, pengecekan). Sebelumnya 2026-11-22 (audit riwayat, `run-history/`, `explore-output/`).

## Kartu bucket (rule form dan gate per bucket)

Rule form, peta section/step, gate, dan gotcha **per bucket** ada di `docs/buckets/`: [identitas](buckets/identitas.md), [agunan](buckets/agunan.md), [dokumen](buckets/dokumen.md) (stub), template [_TEMPLATE](buckets/_TEMPLATE.md). Baca kartu bucket yang relevan sebelum membaca flow di bawah. File ini menyimpan status flow dan peta dependensi.

## Cakupan saat ini

**Fase 1: Bucket Agunan** (keputusan user 2026-11-22). Pemetaan menyeluruh baru untuk Agunan; Identitas penuh, Dokumen, dll menyusul.

**Pengecualian, berlaku di fase mana pun:** flow di **luar bucket story yang sedang dikerjakan** yang dibutuhkan sebagai prasyarat (mis. story Agunan butuh Identitas `Lengkap`) **selalu dilayani**. Agent QA yang membutuhkannya bertanya ke `qa-step-mapper` dengan format "butuh qa-step-mapper untuk GF-<BUCKET>-…: <tujuan>, dipakai oleh story <KEY>". Flow prasyarat itu lalu didaftarkan di registry pada bagian bucket-nya, dengan catatan "dipakai oleh: <story>".

## Aturan registry

1. **Satu entri = satu flow** dengan ID `GF-<BUCKET>-<NAMA>` (huruf besar, tanda hubung).
2. **Status:**
   - `LOLOS`: ada run passed. Wajib mencantumkan tanggal + perintah/spec + sumber bukti.
   - `BLOCKED`: fitur belum deploy atau prekondisi data tidak tersedia di SIT.
   - `STALE`: pernah lolos, tapi run terbaru gagal atau UI berubah. Jangan dihapus; tulis alasannya.
   - `BELUM DICOBA`: alur diketahui dari AC/Figma, tapi belum pernah dijalankan.
3. **Prasyarat** merujuk ke ID flow lain (boleh lintas bucket). Agent harus memenuhi prasyarat dulu sebelum menjalankan flow.
4. **Tanpa kredensial.** Tulis nama variabel `.env`, jangan nilainya. App ID boleh ditulis.
5. **Konflik** (riwayat vs kode, atau dua run bertentangan) dicatat di kolom Konflik, jangan dipilih diam-diam.
6. Selector mengikuti Konvensi DOM di `PROJECT_CONTEXT.md` bagian 2.3. Tulis helper yang dipakai ulang, bukan menyalin kode panjang.
7. **Bukti run:** `run-history/*.json` dengan durasi < 1 detik adalah hasil `--list`, **bukan** eksekusi. Jangan dihitung sebagai bukti LOLOS.

## Fakta data uji (per 2026-11-22)

- `.env` **tidak** berisi `DEBITUR_TARGET`, `DEBITUR_BU_TARGET`, `TARGET_APP_ID_AGUNAN`, `APP_ID_5420`, `APP_ID_6020`, maupun `DEBITUR_IDENTITAS_LENGKAP`. Semua spec memakai nilai default di kodenya. **Nomor pengajuan 14 digit (`0060052026110014`) tampil di daftar tetapi tidak bisa dipakai di URL**; URL tetap memakai ID ULID. Cari ID: `/lamos/credit-application` > titik 3 baris > "Lanjutkan pengajuan" > baca URL.
- | App ID | Tipe | Identitas | Agunan | Dipakai oleh (default) |
  |---|---|---|---|---|
  | `01M4F7TNSCSHEDB5G3WTSP7HDY` | Perseorangan | belum lengkap (probe 2026-11-03) | 2 FINAL (Reksadana, Setoran Jaminan) + kemungkinan 1 Draft | `agunanModal.ts:4`, modul5/6/7, 4890, 4941, 6018 |
  | `01M79GW1XYEQAK97TM803HFY8F` | Perseorangan (no. pengajuan `0060052026110014`, MUCHAMMAD TAUFAN) | Draf Pengajuan 1/4 (belum lengkap) | draft hasil run TC-4890-09/10 | `s2cml-4890*.spec.ts` perorangan (default sejak 2026-11-24) |
  | `01M7P9WH6PQ1AZ058P0C18QX4Q` | Badan Usaha (no. pengajuan `0060052026110020`, PT Bintang Sejahtera) | Draf Pengajuan 1/4 | – | `badanUsaha/s2cml-4890.spec.ts` (default sejak 2026-11-24) |
  | `01M22NAB4RXT92Y56AJ5VBQT75` | Perseorangan | **completed** (`explore-output/logs/run-febe.log:49-51`) | 0 | dulu nilai `DEBITUR_TARGET`; kandidat untuk auto-fill 001 |
  | `01M482PRSVH5ZMTVZX5QH0VDNZ` | Badan Usaha | – | 2 FINAL | `agunanModal.ts:5`, `badanUsaha/s2cml-4890.spec.ts:18` |
  | `01M5TYDZSJFK7J66ZDK2YHRCZ9` | Perseorangan | – | – | `s2cml-5420.spec.ts:20` |
  | `01M6ZA0CWY9Q33Y031ZRGKFB4E` | Perseorangan | – | Draft + Final, ID kartu `QA-xxxx` | `s2cml-6020.spec.ts:17` |
  | `01M83AP5FKPHB1D3E2QS8P015Z` | Perseorangan | **Lengkap** bagian 1 (2026-11-23); Pengecekan: Dukcapil + DHN DHIB Lengkap; SLIK (2026-11-24 setelah GF-IDENTITAS-PENGECEKAN-SLIK-REUPLOAD): 8 dari 9 baris "Berhasil diimpor", baris 3 RENALDY masih "Sedang mengimpor...", bucket tampil Lengkap, belum final | belum dicek | `tests/bucketIdentitas/*-01M83.spec.ts` |

## Peta dependensi

```
GF-COMMON-LOGIN
 └─ GF-COMMON-BUKA-BUCKET (individual | business)
     ├─ GF-IDENTITAS-PENJAMIN-PERORANGAN-MENIKAH (LOLOS)
     │   └─ GF-IDENTITAS-PENJAMIN-BADAN-USAHA (LOLOS)
     │       └─ GF-IDENTITAS-LENGKAP (LOLOS bagian 1) ── dipakai → GF-AGUNAN-STEP3-AUTOFILL-001
     │           └─ GF-IDENTITAS-PENGECEKAN (SEBAGIAN: SLIK belum; Kirim tidak ditekan)
     │               └─ GF-IDENTITAS-PENGECEKAN-SLIK-UPLOAD (SEBAGIAN; butuh GF-IDENTITAS-DATA-BACA-SAJA untuk daftar entitas)
     │                   └─ GF-IDENTITAS-PENGECEKAN-SLIK-REUPLOAD (SEBAGIAN; varian App ID sudah pernah diproses; hapus semua + upload ulang + Proses)
     ├─ GF-IDENTITAS-DATA-BACA-SAJA (LOLOS, read-only; ikon mata)
     ├─ GF-AGUNAN-TAMBAH-SEARCH
     │   ├─ GF-AGUNAN-EXISTING-CLS (BLOCKED)
     │   └─ GF-AGUNAN-AGUNAN-BARU
     │       ├─ GF-AGUNAN-STEP1-INFORMASI-UMUM
     │       │   ├─ GF-AGUNAN-STEP1-DATA-PEMBANDING
     │       │   └─ GF-AGUNAN-STEP1-PENILAIAN-LPA
     │       ├─ GF-AGUNAN-STEP2-DATA-TAMBAHAN
     │       ├─ GF-AGUNAN-STEP3-KEPEMILIKAN
     │       │   ├─ GF-AGUNAN-STEP3-AUTOFILL-001 (STALE) ← GF-IDENTITAS-LENGKAP
     │       │   └─ GF-AGUNAN-STEP3-SLIK-005-008 (sebagian)
     │       ├─ GF-AGUNAN-BU-STEPPER ── GF-AGUNAN-BU-STEP3-KEPEMILIKAN
     │       └─ GF-AGUNAN-SIMPAN-DRAFT (klik: LOLOS 2026-11-24)
     ├─ GF-AGUNAN-EDIT-EXISTING (agunan FINAL)
     │   ├─ GF-AGUNAN-EDIT-DRAFT (BELUM DICOBA)
     │   └─ GF-AGUNAN-HAPUS (aksi: BELUM DICOBA)
     ├─ GF-AGUNAN-ICON-KARTU (agunan tersimpan)
     ├─ GF-AGUNAN-HAPUS-DRAFT (LOLOS 2026-11-27; DESTRUKTIF, HAPUS_CONFIRM=1)
     │   └─ GF-AGUNAN-PENGIKATAN-FASILITAS (LOLOS 2026-11-27; butuh >=1 Final + 0 draf; ALLOW_SIT_WRITE=1; verifikasi: cek-checklist-agunan.spec.ts)
     └─ GF-AGUNAN-LOAD-LATEST-DATA (agunan tersimpan)
```

---

## Daftar flow per bucket

Isi lengkap tiap flow (prasyarat, data uji, langkah, helper, bukti, konflik) ada di berkas per bucket. Buka **hanya** berkas bucket yang relevan.

- **[common](flows/common.md)**: `GF-COMMON-LOGIN`, `GF-COMMON-BUKA-BUCKET`
- **[identitas](flows/identitas.md)**: `GF-IDENTITAS-PENJAMIN-PERORANGAN-MENIKAH`, `GF-IDENTITAS-PENJAMIN-BADAN-USAHA`, `GF-IDENTITAS-LENGKAP`, `GF-IDENTITAS-PENGECEKAN`, `GF-IDENTITAS-PENGECEKAN-SLIK-UPLOAD`, `GF-IDENTITAS-PENGECEKAN-SLIK-REUPLOAD`, `GF-IDENTITAS-DATA-BACA-SAJA`
- **[agunan](flows/agunan.md)**: `GF-AGUNAN-TAMBAH-SEARCH`, `GF-AGUNAN-AGUNAN-BARU`, `GF-AGUNAN-STEP1-INFORMASI-UMUM`, `GF-AGUNAN-STEP1-DATA-PEMBANDING`, `GF-AGUNAN-STEP1-PENILAIAN-LPA`, `GF-AGUNAN-STEP2-DATA-TAMBAHAN`, `GF-AGUNAN-STEP3-KEPEMILIKAN`, `GF-AGUNAN-STEP3-AUTOFILL-001`, `GF-AGUNAN-STEP3-SLIK-005-008`, `GF-AGUNAN-BU-STEPPER`, `GF-AGUNAN-BU-STEP3-KEPEMILIKAN`, `GF-AGUNAN-SIMPAN-DRAFT`, `GF-AGUNAN-EXISTING-CLS`, `GF-AGUNAN-EDIT-EXISTING`, `GF-AGUNAN-EDIT-DRAFT`, `GF-AGUNAN-HAPUS`, `GF-AGUNAN-LOAD-LATEST-DATA`, `GF-AGUNAN-ICON-KARTU`, `GF-AGUNAN-PENGIKATAN-FASILITAS`, `GF-AGUNAN-HAPUS-DRAFT`

## Celah terbuka (untuk audit berikutnya)

1. Gating Step 3 karena Identitas belum Lengkap **tidak terbukti** di App ID mana pun; TC-4890-06 perlu diperketat dan dijalankan ulang dengan App ID yang jelas.
2. Status Identitas `01M4F7` hanya dari probe 2026-11-03.
3. Spec yang hanya punya bukti riwayat tanpa JSON run: 5419, `modul8-kepemilikan-agunan`, `modul6-penilaian-lpa`, `s2cml-4890-batch2`.

## DITUNDA (fase berikutnya)

- `GF-IDENTITAS-PENJAMIN-PERORANGAN` (untuk App ID `01M83` digantikan GF-IDENTITAS-PENJAMIN-PERORANGAN-MENIKAH): pernah lolos dry run (App ID `01M483P7DDHBV41Z5QPV0FM8Q9`, `tests/bucketIdentitas/_umum/penjamin-perorangan-menikah.spec.ts`, `PROJECT_HISTORY.md` ~baris 1220). Didaftarkan penuh saat fase Identitas.
- Bucket Dokumen: belum ada flow terverifikasi (spec lama baru lolos typecheck).
