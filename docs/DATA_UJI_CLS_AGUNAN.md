# Data Uji Agunan Existing (CLS) — Bucket Agunan

Catatan data CLS untuk TC reuse agunan existing (S2CML-4889, juga 5420/4890 bila perlu). Sumber: daftar dari QA (2026-12-02), dicek read-only di SIT lewat modal **Tambah agunan** (tanpa Lanjutkan / tanpa menambah agunan). Skrip cek: `tests/bucketAgunan/S2CML-4889/explore-data-cls.spec.ts`; hasil mentah: `explore-output/agunan/data-cls-4889*.json`.

## Data yang dipakai

| ID CLS | Nomor bukti | Jenis agunan di dropdown | Nilai wajar | Nilai appraisal | Sisa appraisal | Cocok untuk TC |
|---|---|---|---|---|---|---|
| CLSA202608109374 | ABC-123456789 | AN02010302 - Apartemen/Rumah Susun | Rp 400.000.000 | Rp 480.000.000 | Rp 159.984.000 | 4889-08 (reuse lolos), 11 |
| CLSA202607072048 | COL-2026-0411 | F10 - Tabungan (Cash Collateral) | Rp 400.000.000 | Rp 100.000.000 | Rp 67.560.000 | 4889-08, 11; 5445 (cash) |
| CLSA202608214139 | REVAMP-RD01 | F041401 - Reksadana | Rp 500.000.000 | Rp 500.000.000 | Rp 376.200.000 | 4889-08, 11 |
| CLSA202607274780 | **COL-2026-501** (bukan 0501) | AN020203 - Kendaraan | Rp 400.000.000 | Rp 480.000.000 | **Rp 0** | 4889-13, 4889-17 (diblokir, banner "tidak ada nilai appraisal yang tersisa") |

## Tidak digunakan (keputusan QA)

- CLSA202607275166 (COL-2026-503, SBI F0401)
- CLSA202607214705 (COL-2026-042, SBI)

## Tidak ketemu di SIT

- CLSA202607275421 (COL-2026-0504, Electronic): dicoba jenis Aset Tetap/Mesin/Persediaan, tidak ada hasil.
- CLSA202609081557 (Vehicle, pari passu Y < 100%): tidak ketemu lewat ID; butuh nomor dokumennya.

## Belum ada data

- Paripasu N/T (TC-4889-09) dan penggunaan > 100% (TC-4889-10).
- TC-4889-12 dan 18 butuh agunan yang sudah ditambahkan ke pengajuan uji (menyimpan data; pakai App ID khusus).

## Catatan penting

- Status paripasu (Y/N) dan persentase penggunaan data di atas **belum dikonfirmasi** dari layar; yang terlihat hanya nilai dan sisa appraisal. Cek "Rincian penggunaan agunan di fasilitas lain" sebelum dipakai di TC-08.
- Nomor bukti harus persis (mis. `COL-2026-501`, bukan `COL-2026-0501`).
- Dugaan (belum dibuktikan): filter Jenis Agunan tampak tidak exact match (cari Reksadana/Giro/Tanah mengembalikan SBI/Tabungan/Apartemen), padahal AC menyebut Exact Match. Kode F0401 dan AN0299 juga tidak ada di dropdown.
- Spec 4889 (`TC-4889-09`) masih memakai COL-2026-501 dengan asumsi Paripasu N; data itu sebenarnya sisa Rp 0 sehingga lebih tepat untuk TC-13/17.
