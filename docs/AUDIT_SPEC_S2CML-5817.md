# Audit TC S2CML-5817 (Doc "SIT RESULT AGUNAN", tab Bagas) terhadap AC

Dibuat 2026-11-30. Sumber: AC Jira S2CML-5817 (+ S2CML-4991, S2CML-5382), tab Doc `S2CML - 5817 - Bagas` (TC-001..020, hanya judul tanpa langkah/expected), perilaku SIT (eviden `explore-output/agunan/`).
Penomoran 2026-12-02: di Doc, TC-001..020 kini bernama TC-5817-01..20 (tabel di bawah masih memakai nomor lama "001..020").
Isi Doc tidak diubah. TC detail ada di `tests/bucketAgunan/S2CML-5817/TC_S2CML-5817_Pengikatan_Agunan_ke_Fasilitas.csv` (TC-5817-01..20 = TC-001..020 Doc; 21..28 = tambahan dari AC, sudah digabung dan non-redundan (2026-12-02)).

## A. 20 TC Doc vs AC

| Doc | Judul Doc (ringkas) | Kesesuaian AC | Catatan |
|---|---|---|---|
| 001 | Akses tab Pengikatan | Sebagian | AC lebih spesifik: akses dibedakan Struktur Kredit Lengkap vs Belum Lengkap (blok). |
| 002 | Daftar agunan di Summary | Sebagian | AC: Summary tab Pengikatan = total appraisal, total plafon, kartu produk. Daftar agunan ada di sub-menu Data agunan (SIT). |
| 003 | Tanpa agunan terdaftar | Tidak ada di AC | AC mensyaratkan agunan sudah ada; pesan kosong tidak didefinisikan. |
| 004 | Pilihan produk tujuan | Sebagian | Di AC/SIT produk = kartu dari Struktur Kredit, bukan pilihan; tombol Tambah agunan ada di tiap kartu. |
| 005 | Tanpa produk kredit | Sesuai | Terbukti SIT: banner "Data struktur kredit belum lengkap…", "Daftar produk kredit (0)". |
| 006 | Ikat 1 agunan ke 1 produk | Sesuai | AC Step 1-5 (di SIT: Pilih Agunan Ini, isi nilai + Pengaruh arus kas, Simpan). |
| 007 | Ikat beberapa agunan sekaligus | Tidak sesuai | AC/SIT per agunan, tidak ada multi-pilih. Diubah jadi dua agunan berurutan. |
| 008 | Status agunan sebelum/sesudah | Sebagian | AC tidak punya "status agunan"; yang berubah adalah status produk ("Belum dijamin") dan status menu (Lengkap / Perlu input sebagai penyimpangan). |
| 009 | Cegah pengikatan ulang | **BERTENTANGAN** | AC Step 3 + Rules (1): agunan yang sudah dipakai tetap bisa dipilih; nilainya dibagi ke fasilitas (paripasu). |
| 010 | Tanpa memilih agunan | Tidak eksplisit | SIT: Simpan hanya ada setelah item dibuka. |
| 011 | Tanpa memilih produk | Tidak berlaku | Tombol Tambah agunan berada di dalam kartu produk. |
| 012 | Pembatalan proses | Sebagian | AC hanya mengatur batal pada dialog hapus. SIT punya tombol Kembali. |
| 013 | Error sistem | Tidak ada di AC | |
| 014 | Sinkron agunan baru | Sesuai | Syarat AC: Progress Agunan FINAL. |
| 015 | Agunan dihapus dari bucket | Tidak ada di AC 5817 | Aturan hapus ada di PRD-04 (hanya bila tidak dipakai). |
| 016 | Sinkron produk baru | Sesuai | AC "Add New Product": status jadi Tidak Lengkap. |
| 017 | Produk dihapus | Sesuai | AC "Remove Product": hitung ulang, status tetap Lengkap. |
| 018 | Kolom informasi agunan | Sebagian | Kolom SIT: nilai wajar, appraisal, sisa appraisal, tanggal penilaian, tabel distribusi. |
| 019 | Checkbox/radio | Tidak sesuai | SIT: klik item lalu tombol "Pilih Agunan Ini". |
| 020 | Tombol Ikat/Simpan | Sebagian | Label di SIT "Simpan"; arus kas wajib (belum di AC). |

Ringkas (20 TC): sesuai 5 (005, 006, 014, 016, 017); sebagian 7 (001, 002, 004, 008, 012, 018, 020); tidak ada/tidak eksplisit di AC 4 (003, 010, 013, 015); tidak sesuai atau bertentangan 3 (007, 009, 019); tidak berlaku 1 (011).

## B. Kewajiban AC yang BELUM tercakup TC Doc (ditambah sebagai TC-5817-21..28, setelah digabung)

| AC | TC tambahan |
|---|---|
| Master Agunan: agunan tidak sesuai produk dinonaktifkan | 21 |
| Nilai prediktif dan penanda saat appraisal belum ada | 22 |
| Hapus pengikatan: ikon trash, dialog, Yes, batal | 23, 24, 25 |
| Rumus paripasu (2 contoh AC) dan nilai pelapor null | 26, 27, 28 |
| Ikon verifikasi: Lengkap, warning (Perlu input sebagai penyimpangan), Belum Lengkap | 29, 30, 31 |
| Rasio LTV/CC/LM per produk, threshold tabel, threshold paling aman, kombinasi tidak ada di tabel (S2CML-4991) | 32 sampai 37 |
| SME Umum gabungan (S2CML-5382) | dipindah ke TC-5382-01 (tab/skrip S2CML-5382) |
| Dampak edit produk dan tambah/hapus/edit fasilitas | 38, 39 |

Tab Doc S2CML-4991 (Bagas, 13 TC) memuat sebagian skenario rasio; belum dibandingkan baris per baris dengan TC 32-37.

## C. Pertanyaan untuk BA / Bagas
1. Doc TC-009: pengikatan ulang agunan "dicegah" atau boleh dibagi (AC)?
2. Apakah daftar agunan memang di sub-menu Data agunan, bukan di tab Pengikatan?
3. Teks pesan saat Data Agunan kosong (TC-003) dan perilaku error sistem (TC-013).
4. Pengaruh arus kas wajib diisi (temuan SIT, tidak ada di AC)?
5. CC contoh S2CML-5382 "133%" vs hitungan 133,33%; batas threshold inklusif atau eksklusif (80,00% vs maks. 80%).
6. Status Jira 5817 "In Development" vs dokumen repo "In SIT".

## D. Hasil cek redundansi TC tambahan (2026-12-02)
Dari 19 TC tambahan awal (21..39) menjadi 8 (21..28):
- Digabung: prediktif + nilai pelapor null (22), hapus pengikatan trash/dialog/batal/yes (23), paripasu 2 kasus (24), status Lengkap + warning (25).
- Dibuang karena sudah tercakup: rasio LTV/CC/LM per produk dan threshold per tabel = Doc TC-4991-01..08; edit produk dan fasilitas menghitung ulang = TC-6091-05/06, TC-5905-05/07, TC-5817-16/17; SME Umum gabungan = TC-5382-01.
- Dipertahankan apa adanya: master agunan nonaktif (21), agunan Draf tidak bisa dipilih (26), threshold terketat (27), kombinasi tidak ada di tabel (28).
TC 21..28 sudah dimasukkan ke tab Doc dan blok sheet S2CML-5817.

## E. Ringkasan lanjutan: 28 TC menjadi 12 (2026-12-02)
Atas permintaan user, 5817 diringkas tanpa keluar scope AC: 01=001+005, 02=002+004+018, 03=006+008+020, 04=007+009, 05=010+011+012+019, 06=014+015+016+017, 07=21+26, 08=22(+28), 09=23(+24,25), 10=26+27 (paripasu), 11=29+30, 12=27+28 (threshold). Dibuang karena tidak ada di AC 5817: 003 dan 013 (jadi catatan klarifikasi BA). Nomor di tabel A di atas merujuk TC Doc lama (001..020); versi baru memakai TC-5817-01..12. Cadangan 28 TC: explore-output/backup-TC_S2CML-5817_28tc-2026-12-02.csv. TC terbaru ada di tab Doc, blok sheet, dan CSV/xlsx repo.
