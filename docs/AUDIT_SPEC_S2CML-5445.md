# Audit Spesifikasi S2CML-5445 (scope S2CML-4981)

Tanggal audit: 2026-11-30. Fokus: redundansi dan cakupan AC. Tidak ada CSV, spec, atau script yang diubah.

Sumber (nomor baris = baris fisik file; sel CSV multi-baris memakan beberapa baris):
- CSV TC: `tests/bucketAgunan/S2CML-5445/TC_S2CML-5445_Data_Tambahan_Cash_Collateral.csv` (17 TC; TC-01 baris 2, TC-02 b.6, TC-03 b.8, TC-04 b.11, TC-05 b.14, TC-06 b.17, TC-07 b.20, TC-08 b.22, TC-09 b.25, TC-10 b.27, TC-11 b.31, TC-12 b.34, TC-13 b.38, TC-14 b.41, TC-15 b.45, TC-16 b.49, TC-17 b.52).
- Jira: `explore-output/atlassian/S2CML-4981.json` dan `S2CML-5445.json` (keduanya Ready to SIT; 4981 adalah parent Hierarchy dari 5445 dan sebaliknya tertaut). Kredensial pada curl di deskripsi 4981 sengaja tidak dicetak.
- Spec: `tests/bucketAgunan/_umum/modul7-data-tambahan.spec.ts`, `tests/bucketAgunan/_umum/modul7-cash-collateral-cif.spec.ts`.
- Pembanding: `tests/bucketAgunan/S2CML-4889/TC_S2CML-4889_Bucket_Agunan.csv` (19 TC, tidak memuat skenario cash/CIF), `tests/bucketAgunan/S2CML-5420/TC_S2CML-5420_Data_Tambahan_Agunan.csv`, `docs/BACKBONE_STORY_TC_LP-5685.md`.

## 1. Verdict Kesiapan (DoR)

**READY WITH NOTES** untuk TC-01..10 (sudah ada Jira AC dan sebagian besar sudah berkode).
**BLOCKED BY AMBIGUITY** untuk TC-05, TC-15, TC-17 (AC 5445 dan 4981 bertentangan, lihat bagian 4). TC-11..17 belum ada kode, dan data uji untuk TC-12/TC-14 belum terjamin (lihat bagian 5).

## 2. Redundansi yang ditemukan

### 2.1 Di dalam set 5445

| # | Kelompok | Alasan | Rekomendasi |
|---|---|---|---|
| R1 | TC-11 dengan TC-03 (b.31 vs b.8) | Prekondisi dan alur sama (isi CIF valid, Cek, buka dropdown). Hanya beda satu asersi (format `[AccountNumber] - [ProductCategory]`). Keduanya satu butir "Then" AC 4981 yang sama (After Integration Inquiry CIF is Successful). | **Gabung** TC-11 ke TC-03 sebagai langkah 4 dan expected tambahan. Nomor TC-11 dipakai ulang atau dihapus. Alternatif: pertahankan terpisah bila tim ingin keterlacakan per butir AC, tetapi tandai sebagai pelengkap TC-03. |
| R2 | TC-12 dengan TC-03 | Tidak tumpang tindih: TC-03 hanya menguji dropdown muncul, TC-12 menguji isi per jenis agunan. | **Pertahankan.** Catatan: TC-12 memuat 4 varian jenis dalam satu TC. Pecah di level kode (parameter), bukan di CSV. |
| R3 | TC-13 dengan TC-12 | Beda filter (postingRestrictCode vs jenis produk), data uji beda. | **Pertahankan.** |
| R4 | TC-14 dengan TC-10 | Tidak tumpang tindih. TC-14 (F11, field terkunci, Tipe/Alasan Blokir terisi 04 / 048-TD). TC-10 (jenis non-standar, field editable, ARO/Blokir null dan hidden). Kondisi berlawanan. | **Pertahankan.** |
| R5 | TC-15 dengan TC-10 (b.45 vs b.27) | Sama-sama menguji "field editable". Keduanya bergantung pada AC berbeda (4981 untuk TC-15, 5445 First Load UI untuk TC-10), tetapi asersi "Nominal/Bunga/Periode editable dan diubah manual" identik. Pembeda sebenarnya hanya sumber nilai (terisi dari getDetail vs input bebas). | **Pertahankan keduanya**, tetapi fokuskan TC-15 pada asersi "terisi dari service lalu masih editable". Asersi ARO/Blokir menunggu RFI-1. |
| R6 | TC-05 dengan TC-16 (b.14 vs b.49) | Skenario "gagal lalu pesan lalu coba lagi" mirip, tetapi service dan perilaku berbeda: Inquiry CIF (4981: pengguna menekan Ubah untuk coba lagi) vs Get Detail Account (4981: sistem mengulang otomatis sampai sukses). | **Pertahankan keduanya.** Perbaiki expected TC-05 (lihat G1). |
| R7 | TC-04 dengan TC-05 (b.11 vs b.14) | Dua jenis kegagalan: CIF tidak ada (respons bisnis) vs service gagal (teknis). Namun spec TC-04 mencatat toast konektivitas pada CIF tidak valid (DEFECT-5445-01), sehingga di SIT keduanya bisa menghasilkan UI sama. | **Pertahankan.** Pastikan data uji TC-04 benar-benar CIF tidak terdaftar (bukan error). |
| R8 | TC-17 dengan TC-03/TC-06 | Trigger inquiry via blur adalah jalur alternatif atas hasil yang sama dengan TC-03. AC 5445 menyebut tombol Cek, AC 4981 menyebut trigger perubahan fokus. Belum jelas mana yang benar. | **Pertahankan sementara** sebagai TC verifikasi deviasi, hapus bila BA menegaskan trigger hanya tombol Cek (RFI-2). |
| R9 | TC-01 dengan TC-02 (b.2 vs b.6) | Masih dua TC untuk satu kontrol (tombol Cek: state nonaktif/aktif, lalu loading). TC-02 tidak punya dasar di AC 5445 maupun 4981 (hanya Figma/UI), meski referensinya menulis "AC S2CML-5445". | **Gabung** TC-02 ke TC-01 atau ke TC-03 sebagai langkah (spec TC-5445-02 sudah mengandalkan intercept respons 5 detik, jadi lebih mudah diamati saat Cek pada alur TC-03). Perbaiki referensi menjadi "Figma". |

### 2.2 Lintas story

| # | Kelompok | Temuan | Rekomendasi |
|---|---|---|---|
| X1 | `modul7-cash-collateral-cif.spec.ts` (396 baris, `TC - 04 - 49` s.d `61`, 13 test) vs `modul7-data-tambahan.spec.ts` | **Duplikasi spec penuh.** File lama masih memuat `TC - 04 - 52` (b.115) dan `53` (b.136), padahal TC-4889-52/53 sudah dihapus dari spec baru. Berisi pula `54..61` yang sama dengan TC-5445-01..07, memakai penomoran lama dan header "S2CML-4889". `docs/history/2026-11.md:258` sudah mencatat duplikasi ini belum diputuskan. | **Hapus / arsipkan** spec lama setelah memastikan semua asersinya sudah ada di spec baru. Bukan wewenang audit untuk mengubah. |
| X2 | Spec `TC-4889-49/50/51` (modul7-data-tambahan.spec.ts b.82, 127, 170) vs CSV `TC-5420-02/03` (S2CML-5420 CSV b.4-7) | Sifat agunan (Eligible/Non Eligible) tidak ada di CSV 4889 (berakhir TC-4889-19, 19 baris data). Skenario yang sama dimiliki 5420 (dan 5420 sudah punya spec sendiri). Jadi TC-4889-49..51 adalah TC yatim (ada kode tanpa baris CSV) dan duplikat 5420-03. Bukan bagian 5445. | **Hapus** dari spec 5445/modul7 atau petakan ke TC-5420-03. Untuk kategori Cash (4889-51), pastikan 5420 mencakup Cash karena 5420 berjudul non-Cash. Perlu klarifikasi pemilik. |
| X3 | TC-5445-08 dan TC-5445-09 (b.24, b.26) merujuk "dipindah dari TC-5420-15/16/17" dan "TC-5420-23" | CSV 5420 saat ini masih punya `TC-5420-15` dan `-16` dengan isi berbeda (indikator Step 2, b.25-27). Rujukan ID lama membingungkan dan bisa dikira duplikat. BACKBONE b.155 juga menulis "TC-5420-15 s.d -25" dipindah. | **Perjelas** referensi menjadi "ID lama (sebelum pemindahan)". Tidak ada duplikasi isi dengan 5420-15/16. |
| X4 | TC-5445-08 dan 09 vs TC-6018-01/02 dan TC-5419-05 | Hanya menyentuh Cash Collateral dari sisi lain (icon kartu, field peringkat). Tidak tumpang tindih dengan 5445. | **Pertahankan.** |
| X5 | Dokumen `BACKBONE_STORY_TC_LP-5685.md` | b.56 menulis 17 TC, tetapi b.104 masih menulis 14 TC untuk 5445. Tidak konsisten. | Perbarui b.104 menjadi 17 (atau jumlah akhir setelah gabung). |

## 3. TC-11..17 saling tumpang tindih dan terhadap TC-01..10

- TC-12 vs TC-03: tidak tumpang tindih (R2). TC-14 vs TC-10: tidak (R4). TC-05 vs TC-16: tidak, perilaku AC berbeda (R6).
- Tumpang tindih nyata hanya: TC-11 dengan TC-03 (R1), TC-17 dengan TC-03/06 (R8, bergantung RFI), TC-15 dengan TC-10 sebagian (R5).
- Antar TC-11..17 tidak ada duplikat. TC-13 dan TC-12 sama-sama "filter dropdown" tetapi kriteria berbeda.

Saran ringkas: gabung R1 dan R9 sehingga set menjadi 15 TC.

## 4. Pemetaan AC ke TC (satu AC tepat satu TC)

AC 4981 (nomor mengikuti urutan di `S2CML-4981.json`):

| AC 4981 | TC | Status |
|---|---|---|
| A1 Tersedia di BSIM = Y memunculkan field CIF | TC-01 (b.2), TC-07 (kebalikan) | Tercakup. TC-01 juga menyentuh ini, cukup. |
| A2 Inquiry terpicu tiap CIF berubah (blur) | TC-17 | Tercakup (konflik dengan 5445, lihat G3). |
| A3 Sukses: CIF terkunci, tombol Ubah, dropdown | TC-03 | Sebagian: asersi "field CIF disabled" belum ada di TC-03 (tidak tertulis di expected b.8-9). **Gap kecil G4.** |
| A4 Format `[AccountNumber] - [ProductCategory]` | TC-11 | Tercakup, tetapi redundan dengan TC-03 (R1). |
| A5 Filter jenis agunan F09/F10/F11/ELSE | TC-12 | Tercakup. |
| A6 postingRestrictCode null | TC-13 | Tercakup. |
| A7 Inquiry gagal: pesan alasan, coba lagi via Ubah | TC-05 | Tercakup tetapi expected salah (G1). |
| A8 Pilih rekening memanggil Get Detail (Nominal, Bunga, Periode, ARO) | TC-14 dan TC-15 | Dobel pada sisi pemanggilan, tetapi per jenis akun, wajar. |
| A9 Deposito: field terkunci, Tipe 04, Alasan 048-TD | TC-14 | Tercakup. |
| A10 Giro/Tabungan/Setoran: field editable | TC-15 | Tercakup, tetapi konflik dengan 5445 (G2). |
| A11 Get Detail gagal: pesan lalu retry otomatis | TC-16 | Tercakup. |

AC 5445:

| AC 5445 | TC | Status |
|---|---|---|
| Sebelum memilih opsi Ya/Tidak, field bawah hidden | tidak ada | **Gap G5** (TC-08 tidak menegaskan hidden sebelum pilihan). |
| Pilih Ya: field CIF muncul, field lain belum | TC-01 | Sebagian: "field lain belum muncul" tidak diasersi. |
| ETB: CIF terisi otomatis dari CIF debitur, bisa diubah | tidak ada | **Gap G6.** |
| NTB: CIF free input (butir kedua tertulis "ETB" pada Jira, kemungkinan typo) | TC-01 (CIF kosong) | Tercakup secara implisit, bergantung RFI-4. |
| Cek: gagal = notif CIF gagal ditemukan; sukses = dropdown | TC-03, TC-04 | Tercakup. |
| Pilih Tidak: Instansi, Nominal, Bunga, Periode editable; ARO/Tipe/Alasan null dan hidden | TC-07 (Instansi dan hidden saja) | **Gap G7:** Nominal/Bunga/Periode editable pada jalur "Tidak" tidak diasersi (b.21 hanya Instansi dan ARO/Blokir). |
| Perubahan CIF memicu inquiry ulang | TC-06 | Tercakup. |
| Filter Deposito/Giro-PRK/Tabungan/semua | TC-12 | Tercakup. Catatan 5445 menulis "GIRO/PRK", 4981 hanya "Giro". |
| F11: field terkunci + 04 + 048-TD | TC-14 | Tercakup. |
| F09/F10/F15: Nominal/Bunga editable, Periode editable, ARO/Tipe/Alasan null dan hidden | TC-15 | **Konflik** dengan 4981 (G2). |
| First Load non-F09/10/11/15 | TC-10 | Tercakup (referensi b.30 "Perlu verifikasi AC" sudah usang, AC ada di 5445). |

Kesimpulan: tidak ada butir AC yang dites ganda secara berlebihan selain R1/R9. Gap: G4-G7.

## 5. Celah Logika dan Edge Case

- **G1.** Expected TC-05 (b.16): "mencoba ulang hingga berhasil". AC 4981 untuk Inquiry CIF gagal berbunyi pengguna diminta mencoba lagi dengan menekan Ubah (manual). Retry otomatis hanya untuk Get Detail Account. Perbaiki expected TC-05 (pesan kegagalan, tombol Ubah tersedia, retry manual).
- **G2.** Konflik AC: 5445 menyatakan ARO, Tipe Blokir, Alasan Blokir "set null and hide" untuk F09/F10/F15, sementara 4981 menyatakan ketiganya "will still editable" (tampil). TC-15 (b.45-48) mengikuti 4981, sedangkan TC-10 dan 5445 AC mengikuti "hidden". Sumber mana yang menang belum jelas. Aturan audit: Jira AC menang atas CSV, tetapi di sini dua Jira AC berbeda.
- **G3.** Trigger inquiry: 5445 = tombol Cek, 4981 = blur. TC-17 tidak bisa diputuskan lulus/gagal tanpa jawaban. Juga `TC-01` mengasumsikan tombol Cek ada.
- **G4.** Setelah inquiry sukses, field CIF terkunci (4981) belum diasersi di TC-03.
- **G5.** Field bawah hidden sebelum opsi Ya/Tidak dipilih belum ada TC.
- **G6.** ETB: CIF autofill dari CIF debitur belum ada TC. TC-01 ("awalnya CIF kosong") berbenturan bila debitur ETB.
- **G7.** Jalur "Tidak": Nominal/Bunga/Periode editable dan nilai payload null untuk ARO/Blokir belum diuji (TC-10 menguji payload hanya untuk non-standar).
- **G8.** Data uji: komentar spec `modul7-data-tambahan.spec.ts` b.327 menyatakan CIF_VALID_1/2 punya rekening F09/F15 tetapi tidak F10/F11. Jadi TC-12 (F10/F11), TC-14 (F11), dan TC-15 (Tabungan) belum bisa dieksekusi tanpa data CIF baru atau intercept. `docs/GREEN_FLOWS.md` tidak mencatat CIF dengan Deposito/Tabungan (tidak ada data). Butuh `qa-step-mapper` untuk GF terkait CIF deposito.
- **G9.** Edge case belum terdefinisi: CIF dengan nol rekening setelah filter (dropdown kosong, pesan?), CIF dengan >100 rekening, spasi/huruf/karakter spesial pada CIF, panjang CIF maksimum, ganti jenis agunan setelah CIF terisi (apakah dropdown direset), simpan tanpa memilih rekening, rekening Deposito dengan ARO null, mata uang non-IDR, dan Setoran Jaminan (4981 menyatakan tersimpan di Escrow dan tidak muncul di CIF, jadi filter F15 "show all" bisa kosong). Tidak ada validasi penutupan (Simpan) yang menguji payload ke CLS untuk jalur Deposito.

## 6. Daftar Pertanyaan Klarifikasi (RFI)

1. (BA/PO) Pada F09/F10/F15, apakah ARO, Tipe Blokir, Alasan Blokir tampil dan editable (4981) atau null dan hidden (5445)?
2. (BA) Trigger inquiry CIF: tombol Cek (5445, Figma) atau blur (4981)?
3. (BA) Setoran Jaminan F15 tidak ada di CIF (disimpan di Escrow). Rekening apa yang diharapkan di dropdown F15? "ELSE show all" cukup?
4. (BA) Butir kedua ETB/NTB pada 5445 berbunyi "ETB" dua kali. Mohon konfirmasi NTB = free input.
5. (BA) Filter Giro: hanya Giro atau Giro/PRK (5445) saja?
6. (UI/UX) Spinner loading pada tombol Cek (TC-02) dan placeholder/state nonaktif Cek (TC-01) apakah spesifikasi resmi (Figma 6124:461694)?
7. (QA lead) Spec lama `modul7-cash-collateral-cif.spec.ts` dan TC-4889-49..51 diputuskan dihapus atau dipertahankan?
8. (QA Data) Sediakan CIF SIT dengan rekening Deposito dan Tabungan serta satu rekening dengan postingRestrictCode terisi.

## 7. Usulan Tambahan Skenario Uji (prioritas tinggi)

1. TC baru: jalur "Tidak" memeriksa Nominal, Bunga, Periode editable dan payload ARO/Blokir null (menutup G7).
2. TC baru: field bawah hidden sebelum opsi Ya/Tidak dipilih, dan hanya CIF yang muncul setelah Ya (G5). Dapat digabung ke TC-08.
3. TC baru: debitur ETB, CIF autofill dan masih dapat diubah (G6).
4. Negatif: CIF valid dengan nol rekening sesudah filter, dropdown kosong/pesan (G9).
5. Negatif: CIF berisi huruf/spasi/karakter spesial dan batas panjang.
6. Edge: ganti jenis agunan F11 ke F09 setelah CIF terisi, dropdown dan field terkunci harus tereset.
7. Negatif: simpan tanpa memilih rekening (mandatory).
8. Perluas TC-03: field CIF disabled setelah sukses (G4).
9. Perbaiki expected TC-05 (G1) dan referensi TC-02, TC-10 (b.30 "Perlu verifikasi"), TC-08/09 (ID lama 5420).

## Ringkasan Tindak Lanjut

Gabung R1 (TC-11 ke TC-03) dan R9 (TC-02 ke TC-01/03), menyisakan 15 TC. Bereskan duplikasi spec lama (X1) dan TC yatim 4889-49..51 (X2). Tunggu RFI-1 dan RFI-2 sebelum mengodekan TC-15 dan TC-17. Perbarui BACKBONE b.104.
