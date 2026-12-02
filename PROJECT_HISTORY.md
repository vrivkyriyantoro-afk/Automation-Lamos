# PROJECT HISTORY — automation-lamos

> Riwayat sesi: **hanya 10 entri terbaru**, terbaru di paling atas. Entri lebih lama ada di `docs/history/<tahun-bulan>.md`.
> Konteks stabil (Konvensi DOM, Gotcha, Status & TODO) ada di **[PROJECT_CONTEXT.md](PROJECT_CONTEXT.md)**. Template entri + aturan di **[AGENTS.md](AGENTS.md)** bagian 3.
> Tulis entri **ringkas** (maksimal sekitar 8 baris / 300 token); rincian teknis cukup ada di git. Rotasi arsip: `npm run history:archive`.

Terakhir diperbarui: **2026-12-02**

### 2026-12-02 — Eksplorasi read-only data CLS untuk TC reuse agunan 4889 (Claude Sonnet 5.5 via Claude Code)
- Dikerjakan: `tests/bucketAgunan/S2CML-4889/explore-data-cls.spec.ts` (cari data CLS di modal Tambah Agunan, tidak menekan Lanjutkan); hasil di `explore-output/agunan/data-cls-4889*.json`. Ditemukan: CLSA202608109374 (ABC-123456789), CLSA202607072048 (COL-2026-0411), CLSA202607275166 (COL-2026-503), CLSA202607214705 (COL-2026-042), CLSA202608214139 (REVAMP-RD01, sisa Rp 376,2jt), CLSA202607274780 hanya dengan nomor `COL-2026-501` (bukan 0501; sisa appraisal Rp 0, banner blokir). Tidak ketemu: CLSA202607275421 (COL-2026-0504), CLSA202609081557.
- Temuan: filter Jenis Agunan tampak tidak exact match (cari Reksadana/Giro/Tanah mengembalikan SBI/Tabungan/Apartemen), kode F0401 dan AN0299 tidak ada di dropdown; AC menyebut Exact Match.
- Belum selesai: spec 4889 belum diubah memakai data ini; data Paripasu N dan penggunaan >100% belum ada.

### 2026-12-02 — Audit cakupan automation semua story + TC-4889-15 (Claude Sonnet 5.5 via Claude Code)
- Dikerjakan: audit ID TC di CSV vs rujukan di spec. Tanpa automation: 5445 (15), 6019 (6), 5382 (3). Kurang: 4889 (12 TC tak dirujuk: 04,07,08,10-18), 5817 (11 belum nyata), 6091 (6). Banyak skip di 4890 (8), 4981 (7), 6020 (4). Rujukan ID belum membuktikan isi test sesuai TC.
- Ditambah `TC-4889-15` di `s2cml-4889.spec.ts` (Cari disabled bila Jenis Agunan kosong; read-only); lulus Perseorangan + Badan Usaha.
- Belum selesai: TC reuse agunan 4889 (08,10-13,17,18) butuh data CLS (existing-collaterals items kosong); TC-16 butuh simulasi timeout (dilarang intercept); audit isi per TC story lain; Gherkin 5445/6019/5382.

### 2026-12-02 — Gherkin untuk S2CML-5817 (12 skenario) dan S2CML-6091 (6 skenario) (Claude Sonnet 5.5 via Claude Code)
- Dikerjakan: `tests/bucketAgunan/S2CML-5817/pengikatan-fasilitas.feature` dan `tests/bucketAgunan/S2CML-6091/struktur-kredit-dampak-agunan.feature` (dihasilkan dari CSV TC; tag @TC-xxxx, @siap/@perlu-data, @belum-otomasi). Page object baru `pages/buckets/agunan/PengikatanSection.ts`, step baru `features/steps/pengikatan.steps.ts`, fixture `pengikatan`. Hanya TC-5817-01 (b) yang otomatis nyata (lulus di SIT, read-only); sisanya memakai 3 step umum (prekondisi/langkah/hasil) yang di-skip. `npm run bdd:gen` OK (19 tes).
- Temuan: App ID `01M7VT0M7QEHB7EJ92SCWDJQD3` kini PUNYA Struktur Kredit (1 produk TL Rp 700jt, Data Agunan Lengkap, status Pengikatan "Perlu input sebagai penyimpangan"), beda dari 2026-11-30 (kosong). Jadi TC-5817-01 (a) terblokir sekarang [PERLU DATA] dan kasus (b) dapat diuji; banyak TC [PERLU DATA] 5817/6091 mungkin kini bisa dieksplorasi.
- Belum selesai: step nyata untuk TC lain (butuh page object pengikatan dari isi-pengikatan-fasilitas.spec.ts); jalankan eksplorasi baru di App ID tersebut.

### 2026-12-02 — 5817 diringkas 28 jadi 12 TC (repo, Doc, sheet) + pemulihan baris 5445 (Claude Sonnet 5.5 via Claude Code)
- Dikerjakan: `export_tc_s2cml_5817.py` ditulis ulang 12 TC (gabungan, tanpa 003 dan 013 yang tidak ada di AC); CSV/xlsx dibuat ulang. Doc: isi tab "S2CML - 5817 - Bagas" diganti 12 TC (H2 bold). Sheet: blok 5817 jadi 12 baris (201-212), kolom I:Z dikosongkan karena status lama tidak berlaku. Cadangan: `explore-output/backup-TC_S2CML-5817_28tc-2026-12-02.csv` dan blok `blok_5817_sebelum_diringkas_28tc` di `explore-output/backup-sheet-baris-dihapus-2026-12-02.json`. Total Doc/sheet kini 228 TC.
- INSIDEN: saat menambah 8 TC 5817 ke sheet, baris bergeser (ada edit lain di sheet) sehingga header TC-5445 dan TC-5445-01 tertimpa; dipulihkan dari snapshot (isi A:I identik, format baris 5445 header/01 mungkin hilang karena baris baru). Pelajaran: ambil ulang posisi baris tepat sebelum menulis, jangan pakai posisi dari pembacaan lama.
- Belum selesai: kabari Bagas (tab 5817 dirombak 20 menjadi 12 TC); 5817-04 sudah disesuaikan mengikuti AC (catatan konflik dihapus dari expected, jadi tidak perlu konfirmasi BA; judul Doc lama diganti); 6 TC [PERLU DATA].

### 2026-12-02 — TC tambahan 5817 digabung 19 jadi 8 lalu masuk Doc + sheet (Claude Sonnet 5.5 via Claude Code)
- Dikerjakan: cek redundansi TC-5817-21..39 (repo): 32-35 sama dengan Doc TC-4991-01..08, 38-39 sama dengan TC-6091-05/06 + TC-5905-05/07 + TC-5817-16/17 (dibuang); 22+28, 23+24+25, 26+27, 29+30 digabung. 5817 repo kini 28 TC (20 Doc + 8 baru: 21..28). 8 TC ditambah ke tab Doc "S2CML - 5817 - Bagas" (H2 bold, expected, Perseorangan/Badan usaha kosong) dan ke sheet baris 224-231. `docs/AUDIT_SPEC_S2CML-5817.md` bagian D menjelaskan. Total Doc/sheet kini 244 TC.
- Belum selesai: kabari Bagas (tab miliknya bertambah 8 TC); keputusan TC-5817-07/09/19 (judul bertentangan AC) masih di BA; 13 TC [PERLU DATA] di repo 5817 menunggu data SIT.

### 2026-12-02 — TC S2CML-5382 (SME Umum agunan gabungan, 3 TC) + cek redundansi (Claude Sonnet 5.5 via Claude Code)
- Dikerjakan: `scripts/export-tc/export_tc_s2cml_5382.py` menghasilkan `tests/bucketAgunan/S2CML-5382/TC_S2CML-5382_SME_Umum_Agunan_Gabungan.csv/.xlsx` (TC-5382-01..03, semua [PERLU DATA]). Cek redundansi: AC 5382 AC 1 = sample 5817-38, jadi TC SME Umum gabungan DIPINDAH ke TC-5382-01 dan dihapus dari 5817 (5817 kini 39 TC: 38 = edit produk, 39 = fasilitas); rasio per produk non-SME Umum tetap di 4991 dan TC-5817-32..37, tidak diulang. `docs/AUDIT_SPEC_S2CML-5817.md` disesuaikan.
- Doc: tab baru "S2CML-5382- Rivky" (id t.9lv8mt3vm2n2, 3 TC); sheet: blok TC-S2CML-5382 baris 271-274 (kolom A-H). Total Doc/sheet kini 236 TC.
- Belum selesai: gambar permutasi rasio di AC 5382 tidak terbaca (TC-5382-02 umum); pertanyaan BA: CC "133%" vs 133,33%, dan threshold mana yang dipakai pada parameter gabungan SME Umum (AC tidak menyebut).

### 2026-12-02 — Blok 6091 + 6019 ke sheet, tab 6019 ke Doc, hapus TC-4940-04..07 sheet (Claude Sonnet 5.5 via Claude Code)
- Dikerjakan: sheet "Draft Testscript" tab Bucket 5 (AGUNAN) baris 257-270: blok TC-S2CML-6091 (6 TC) dan TC-S2CML-6019 (6 TC), kolom A-H (ID, judul, tipe, prioritas, Functional, prekondisi, langkah, expected; kolom status kosong). Doc: tab baru "S2CML-6019- Rivky" (id t.uyhll6s5c111, 6 TC H2 bold, bagian Perorangan/Badan Usaha kosong untuk eviden). TC-4940-04..07 dihapus dari sheet (cadangan ada); sheet dan Doc kini selaras untuk 4940.
- Belum selesai: kolom status/PIC TC 6091/6019 di sheet masih kosong; eksplorasi SIT untuk TC [PERLU DATA]; konfirmasi BA untuk 6091 (In SIT padahal duplikat 6022), perilaku fasilitas (6091-06), dan DOD-06 (6019-05).

### 2026-12-02 — TC S2CML-6019 (Logic Submit + DoD Bucket Agunan, 6 TC, hanya celah) (Claude Sonnet 5.5 via Claude Code)
- Dikerjakan: baca AC 6019 (In SIT, asignee Rivo Rizaldi; pengganti 4983) dan 5382 (SME Umum, lanjutan 4991, blocks 4991). `scripts/export-tc/export_tc_s2cml_6019.py` menghasilkan `tests/bucketAgunan/S2CML-6019/TC_S2CML-6019_Logic_Submit_DoD_Bucket_Agunan.csv/.xlsx` (TC-6019-01..06; 3 siap, 3 [PERLU DATA]). Hanya celah: sukses submit (Status Integration + pesan), duplikat saat Submit FINAL, Bukti Kepemilikan Tersedia vs Indent, cakupan semua fasilitas, rasio > 0 (DOD-06 konflik SIT), ikon verified hilang saat fasilitas baru + re-mapping.
- Tidak dibuat (sudah tercakup): validasi mandatory/error submit (TC-4890-11/12/13), duplikat saat cari (TC-4889-12/18), checklist summary (TC-6018), submit check/ikon (TC-4991-11..13). 5382 awalnya tidak dibuat TC terpisah (sudah di TC-5817-38), kemudian dibuat atas permintaan user (lihat entri TC S2CML-5382).
- Belum selesai: TC 6019 belum masuk Doc/sheet; DOD-06 (rasio > 0 vs SIT bercentang saat appraisal Rp 0) perlu klarifikasi BA; kasus duplikat CLS butuh Jenis+Bukti yang ada di CLS.

### 2026-12-02 — TC S2CML-6091 (dampak Struktur Kredit ke Bucket Agunan, 6 TC) (Claude Sonnet 5.5 via Claude Code)
- Dikerjakan: cek epik LP-5685 di Jira: story aktif belum ber-TC = 6019, 6022, 6091, 5382. Scope 6022/6091 (klon, 1 AC dialog konfirmasi ubah/hapus produk-fasilitas) digantikan S2WP-5330 (AC 1 + AC 2.1: ubah/hapus produk melepas ikatan agunan). `scripts/export-tc/export_tc_s2cml_6091.py` menghasilkan `tests/bucketAgunan/S2CML-6091/TC_S2CML-6091_Struktur_Kredit_Dampak_ke_Agunan.csv/.xlsx` (awalnya 10, digabung jadi 6 atas persetujuan user: TC-6091-01..06; 4 siap, 2 [PERLU DATA]). Hanya bagian agunan; knockout/GEC/RPC tidak dibuat.
- Keputusan user: buat TC 6091 saja, 6022 tidak dibuat (Dropped, overridden S2WP-5330).
- Doc: tab baru "S2CML-6091- Rivky" (id t.o9ji58yb2flg) ditambahkan di Doc SIT RESULT AGUNAN, berisi 6 TC (H2 bold, expected, Perorangan/Badan Usaha kosong untuk eviden). Sheet Draft Testscript BELUM diisi blok 6091.
- Belum selesai: 6091 masih In SIT padahal isinya duplikat 6022 (tanyakan BA/Kautsar); perilaku hapus/ubah FASILITAS terhadap ikatan agunan belum didefinisikan AC (TC-6091-09); 6019 belum dibaca AC-nya (kemungkinan tumpang tindih 4991).

### 2026-12-02 — Seragamkan penomoran TC di Doc SIT RESULT AGUNAN + bandingkan story Doc vs sheet (Claude Sonnet 5.5 via Claude Code)
- Dikerjakan: Doc: judul TC tab 4944 (TC_AGUNAN_DEL_00x), 5817/6017/6018/4991 (TC-00x), 4940 (TC-01-0x), 5665 dan 5772 (AGU-xxx) diganti jadi `TC-<story>-<nn>` (83 judul, hanya teks nomor, revisi dikunci). Sisa tanda "-"/"–" setelah nomor di 4940 dan 5665 (termasuk TC-5665-04) dirapikan dan diverifikasi. Gaya judul TC di tab Bagas dan 4944 diseragamkan ke Heading 2 + bold, pemisah tab diganti spasi (semua 187 judul TC kini Heading 2 + bold). `export_tc_s2cml_5817.py` kini menulis referensi "Doc TC-5817-nn"; CSV/xlsx digenerate ulang (40 TC). Catatan penomoran di `docs/AUDIT_SPEC_S2CML-5817.md`.
- Temuan: story ada di salah satu saja: 6017 hanya di Doc; 5382 hanya di sheet (isi sama dengan TC-001..007 4991); blok "TC-5" sheet (soft delete) diduga 4944; blok "TC-6" (AGU-222..224) tanpa story.
- Belum selesai: nomor AGU di sheet Adjie tidak sama lagi dengan Doc (sheet tidak diubah); tab Bagas diubah atas "ya sesuaikan", perlu dikabari ke Bagas.
- Sheet "Draft Testscript LAMOS Phase 2" (tab Bucket 5 AGUNAN, milik Adjie) DISAMAKAN dengan Doc atas permintaan user: nomor TC diganti ke `TC-<story>-<nn>` (4940, 5665, 5772, 4944, 6018, 4991, 5817, 4949-11..19), 11 judul disalin dari Doc, blok 6017 (5 TC) ditambah, baris dihapus: 4949-11, 5419-21, blok 5382 (8 baris), blok TC-6 (4 baris). KOREKSI: 4889-04, 4890-08, 4949-05, 5419-18 sempat salah dihapus (di Doc judulnya berawalan huruf liar "B"/"D", mis. "BTC-4889-04", sehingga terbaca hilang) lalu DIPULIHKAN identik dari cadangan. Doc juga masih punya awalan liar di 4890-15 dan 4949-05 (belum dibereskan). Cadangan isi baris terhapus: `explore-output/backup-sheet-baris-dihapus-2026-12-02.json`. Blok TC-6 AGU-222..224 (sisa versi awal 4949, pemilik Rivky) dihapus kemudian atas persetujuan user (cadangan di berkas yang sama). TC-4940-04..07 dihapus dari sheet atas persetujuan user (Doc 4940 hanya 3 TC; cadangan di berkas yang sama); Doc 4940 sudah TC-4940-01..03 berurutan. Mirror belum dicek.
- Keputusan user: Doc = acuan final; sheet disamakan penuh dengan Doc (2026-12-02).
