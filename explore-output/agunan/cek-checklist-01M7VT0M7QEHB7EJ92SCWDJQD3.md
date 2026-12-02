# Cek checklist Agunan — 01M7VT0M7QEHB7EJ92SCWDJQD3 — 2026-11-27T02:43:45.829Z
Tab centang: Identitas dan Pengecekan=✓, Struktur Kredit=✓, Data Usaha=–, Penilaian Kelayakan=–, Agunan=✓

| ID | Aturan | Status | Bukti |
|----|--------|--------|-------|
| DOD-04 | Data Agunan Lengkap = ≥1 agunan tersimpan dan 0 draf | OK | final=1, draf=0, status sidebar="Lengkap" |
| DOD-05 | Semua fasilitas/produk terpetakan ke ≥1 agunan | OK | produk=1, "Belum dijamin"=0, status Pengikatan="Perlu input sebagai penyimpangan" |
| DOD-05b | Tab Agunan bercentang bila Data Agunan Lengkap dan semua produk terpetakan | OK | tab Agunan centang=true, diharapkan=true |
| DOD-06 | Semua rasio LTV/CC/LM > 0 (hanya di Jira; tidak ada di PRD) | KONFLIK | total appraisal="Masih menunggu nilai final", banner="-", tab centang=true |
| DOD-02 | Duplikat Jenis Agunan + Bukti Kepemilikan ditolak | TIDAK DIUJI | butuh tulis data / ubah Struktur Kredit / tabel threshold (bukan read-only) |
| DOD-03 | Bukti Kepemilikan opsional bila Status Indent | TIDAK DIUJI | butuh tulis data / ubah Struktur Kredit / tabel threshold (bukan read-only) |
| DOD-07 | Fasilitas baru tanpa agunan → centang hilang | TIDAK DIUJI | butuh tulis data / ubah Struktur Kredit / tabel threshold (bukan read-only) |
| DOD-08 | Banner dari threshold dinamis | TIDAK DIUJI | butuh tulis data / ubah Struktur Kredit / tabel threshold (bukan read-only) |
| DOD-09 | SME Umum: parameter digabung | TIDAK DIUJI | butuh tulis data / ubah Struktur Kredit / tabel threshold (bukan read-only) |