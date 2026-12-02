# language: id
@agunan @S2CML-5817
Fitur: S2CML-5817 Pengikatan Agunan ke Fasilitas (Summary Agunan)
  Sebagai AO saya ingin mengikat agunan ke produk/fasilitas agar struktur kredit terjamin agunan.

  # Dihasilkan dari matriks TC (tests/bucketAgunan/S2CML-5817/TC_*.csv); Doc 'SIT RESULT AGUNAN' tetap acuan final.
  # Skenario @belum-otomasi memakai 3 step umum (prekondisi/langkah/hasil) dan akan DILEWATI (skip) saat dijalankan;
  # ganti dengan step nyata (page object di pages/) lalu hapus tag @belum-otomasi. @perlu-data = butuh data SIT yang belum ada.
  # Jalankan: npm run bdd:test -- --grep @S2CML-5817

  @TC-5817-01a @belum-otomasi @perlu-data
  Skenario: TC-5817-01 (a) Tab Pengikatan terblokir saat Struktur Kredit Belum Lengkap
    Diketahui prekondisi "Pengajuan dengan Struktur Kredit Belum Lengkap (tanpa produk kredit); App ID uji saat ini sudah punya produk"
    Ketika saya mengerjakan langkah "Buka Bucket Agunan > Pengikatan agunan ke fasilitas, periksa banner, ringkasan, dan daftar produk"
    Maka hasil yang diharapkan "Banner 'Data struktur kredit belum lengkap...', total Rp 0, Daftar produk kredit (0), status menu Belum Lengkap, tidak ada tombol Tambah agunan"

  @TC-5817-01b @siap
  Skenario: TC-5817-01 (b) Tab Pengikatan dapat diakses saat Struktur Kredit Lengkap
    Diketahui saya sudah login ke LAMOS
    Dan saya membuka bucket Agunan pada debitur uji pengikatan
    Ketika saya membuka menu "Pengikatan agunan ke fasilitas"
    Maka tab Pengikatan tidak terblokir banner struktur kredit belum lengkap
    Dan daftar produk kredit menampilkan minimal 1 produk

  @TC-5817-02 @belum-otomasi @siap
  Skenario: TC-5817-02 Tampilan Ringkasan, Kartu Produk dari Struktur Kredit, dan Informasi Agunan di Rincian Pengikatan
    Diketahui prekondisi "Struktur Kredit Lengkap (min. 1 produk). Data Agunan punya min. 1 agunan Final."
    Ketika saya mengerjakan langkah "Buka Bucket Agunan > 'Pengikatan agunan ke fasilitas' dan periksa Ringkasan"
    Dan saya mengerjakan langkah "Periksa Daftar produk kredit dan klik kartu produk untuk melihat fasilitas di dalamnya"
    Dan saya mengerjakan langkah "Buka '+ Tambah agunan', pilih satu agunan, dan periksa rincian penilaian serta tabel distribusi"
    Maka hasil yang diharapkan "Ringkasan menampilkan total nilai appraisal yang dapat diagunkan, total plafond, dan status rasio. Daftar produk kredit (n) berisi kartu produk (label status, mis. 'Belum dijamin') yang dibuka menampilkan seluruh fasilitas. Rincian agunan menampilkan nilai wajar, nilai appraisal, sisa appraisal, tanggal penilaian, dan tabel distribusi ke fasilitas. Catatan: AC tidak menyebut daftar agunan di tab Pengikatan (SIT: ada di Data agunan); konfirmasi BA."

  @TC-5817-03 @belum-otomasi @siap
  Skenario: TC-5817-03 Pengikatan Satu Agunan ke Satu Produk: Status Sebelum dan Sesudah serta Tombol Simpan
    Diketahui prekondisi "Struktur Kredit Lengkap (SME Umum TL 700jt), agunan Final, belum terikat. Env: ALLOW_SIT_WRITE=1."
    Ketika saya mengerjakan langkah "Periksa status produk, status menu Pengikatan, dan banner (sebelum)"
    Dan saya mengerjakan langkah "Klik '+ Tambah agunan' pada kartu produk, buka item agunan, klik 'Pilih Agunan Ini'"
    Dan saya mengerjakan langkah "Isi nilai dan Pengaruh arus kas; periksa tombol Simpan aktif/nonaktif sesuai pengisian, lalu klik Simpan"
    Dan saya mengerjakan langkah "Muat ulang dan periksa status produk dan status menu (sesudah)"
    Maka hasil yang diharapkan "Sebelum: produk 'Belum dijamin', menu 'Belum Lengkap', banner 'Ada fasilitas yang belum dijamin penuh'. Simpan nonaktif sampai isian wajib (termasuk Pengaruh arus kas) terisi. Sesudah: produk tidak lagi 'Belum dijamin'; menu 'Lengkap' bila semua rasio sesuai, atau 'Perlu input sebagai penyimpangan' bila ada rasio melebihi threshold / appraisal belum final (SIT 2026-11-27)."

  @TC-5817-04 @belum-otomasi @perlu-data
  Skenario: TC-5817-04 [PERLU DATA] Pengikatan Lebih dari Satu Agunan ke Satu Produk dan Agunan yang Sama ke Produk Lain (Nilai Dibagi, Tidak Dicegah)
    Diketahui prekondisi "[PERLU DATA] Struktur Kredit Lengkap dengan 2 produk (atau 2 fasilitas) dan 2 agunan Final. Satu agunan sudah terikat ke fasilitas A. Env: ALLOW_SIT_WRITE=1."
    Ketika saya mengerjakan langkah "Ikat agunan pertama ke produk, lalu '+ Tambah agunan' lagi pada produk yang sama dan ikat agunan kedua (per agunan, tanpa multi-pilih)"
    Dan saya mengerjakan langkah "Pada produk/fasilitas lain, pilih agunan yang sudah terikat ke fasilitas A"
    Dan saya mengerjakan langkah "Periksa rincian penggunaan dan tabel distribusi"
    Maka hasil yang diharapkan "Kedua agunan terikat ke produk yang sama; nilai agunan dan rasio dihitung dari gabungan keduanya. Agunan yang sudah terikat TIDAK dicegah (AC Step 3 + Rules 1): tampil nilai yang sudah dipakai di produk/fasilitas lain dan nilainya dibagi sesuai jumlah fasilitas (rumus paripasu)."

  @TC-5817-05 @belum-otomasi @siap
  Skenario: TC-5817-05 Interaksi Modal Pilih Agunan: Klik Item Membuka Rincian, Tombol Hanya Muncul Setelah Item Dibuka, dan Kembali Menutup tanpa Menyimpan
    Diketahui prekondisi "Struktur Kredit Lengkap, ada agunan Final. Tambah agunan hanya tersedia di dalam kartu produk."
    Ketika saya mengerjakan langkah "Cari tombol 'Tambah agunan' di luar kartu produk, lalu klik '+ Tambah agunan' di kartu produk"
    Dan saya mengerjakan langkah "Sebelum membuka item, periksa tombol yang tersedia; klik salah satu item agunan dan periksa rincian serta tombol yang muncul"
    Dan saya mengerjakan langkah "Isi sebagian nilai pada modal konfigurasi distribusi, klik 'Kembali', lalu periksa tab Pengikatan"
    Maka hasil yang diharapkan "Tombol Tambah agunan hanya ada di dalam kartu produk (per fasilitas), jadi produk selalu terpilih. Tombol 'Pilih Agunan Ini' dan 'Simpan' hanya muncul setelah item dibuka; item membuka rincian penilaian dan tabel distribusi, tidak ada checkbox/radio. Tombol Kembali menutup modal tanpa pengikatan tersimpan dan tanpa perubahan nilai/rasio."

  @TC-5817-06 @belum-otomasi @perlu-data
  Skenario: TC-5817-06 [PERLU DATA] Sinkronisasi dari Bucket Lain: Agunan Final Baru atau Terhapus dan Produk Baru atau Terhapus Tampil di Pengikatan
    Diketahui prekondisi "[PERLU DATA] Struktur Kredit Lengkap. Env: ALLOW_SIT_WRITE=1."
    Ketika saya mengerjakan langkah "Simpan agunan baru (Final) di Data Agunan, buka Pengikatan > Tambah agunan"
    Dan saya mengerjakan langkah "Hapus agunan yang belum terikat di Data Agunan (menu titik 3 > Hapus agunan), buka kembali modal Pilih agunan"
    Dan saya mengerjakan langkah "Tambah produk baru di Struktur Kredit, lalu hapus satu produk, buka tab Pengikatan"
    Maka hasil yang diharapkan "Agunan Final baru muncul di modal 'Pilih agunan' (syarat AC: Progress Agunan FINAL); agunan yang dihapus tidak lagi tampil (PRD-04: agunan yang sudah terikat tidak boleh dihapus; klarifikasi BA). Produk baru muncul sebagai 'Belum dijamin' dan status menjadi Tidak Lengkap; produk yang dihapus tidak lagi tampil, porsi dihitung ulang, status tetap Lengkap."

  @TC-5817-07 @belum-otomasi @perlu-data
  Skenario: TC-5817-07 [PERLU DATA] Modal Pilih Agunan hanya Menampilkan Agunan Final dan Sesuai Master Agunan (Draf dan Tidak Sesuai Nonaktif)
    Diketahui prekondisi "[PERLU DATA] Struktur Kredit Lengkap. Ada agunan Final yang sesuai dan tidak sesuai terhadap produk (menurut Master Agunan), serta 1 agunan berstatus Draf."
    Ketika saya mengerjakan langkah "Buka kartu produk dan klik '+ Tambah agunan'"
    Dan saya mengerjakan langkah "Periksa daftar agunan pada modal 'Pilih agunan'"
    Dan saya mengerjakan langkah "Periksa apakah agunan Draf dan agunan tidak sesuai produk tampil atau dapat dipilih"
    Maka hasil yang diharapkan "Modal tampil berisi daftar agunan (kode - jenis, nomor, pemilik). Agunan yang tidak sesuai produk menurut Master Agunan nonaktif/tidak bisa dipilih; agunan Draf tidak dapat diikat (hanya agunan Final). (Dugaan dari AC 'Progress Agunan = FINAL'; baris nonaktif belum teramati di SIT.)"

  @TC-5817-08 @belum-otomasi @siap
  Skenario: TC-5817-08 Nilai Prediktif Dipakai dan Ditandai saat Appraisal Belum Ada atau Nilai Agunan Menurut Pelapor Null
    Diketahui prekondisi "Struktur Kredit Lengkap. Agunan Final dengan LPA masih proses (nilai appraisal belum final)."
    Ketika saya mengerjakan langkah "Buka tab Pengikatan agunan ke fasilitas"
    Dan saya mengerjakan langkah "Periksa Total nilai appraisal, nilai agunan yang dapat diagunkan, dan penanda pada nilai"
    Dan saya mengerjakan langkah "Pilih agunan dengan Nilai Agunan menurut Pelapor kosong di modal Pilih agunan dan periksa kolom 'Nilai agunan yang dapat diagunkan'"
    Maka hasil yang diharapkan "Nilai appraisal tampil 'Masih menunggu nilai final'; sistem memakai Nilai Prediksi sebagai acuan sementara (info LPA tampil) dan nilai yang memakai prediktif ditandai (ikon/penanda sesuai AC). Bila Nilai Agunan menurut Pelapor null, sistem memakai Nilai Prediksi x paripasu / jumlah fasilitas dan menandainya sebagai prediktif."

  @TC-5817-09 @belum-otomasi @siap
  Skenario: TC-5817-09 Hapus Pengikatan Agunan: Ikon Trash, Dialog Konfirmasi, Batal, dan Yes Melepas Agunan serta Menghitung Ulang Rasio
    Diketahui prekondisi "Ada agunan yang sudah terikat ke produk dengan >1 fasilitas. Env: ALLOW_SIT_WRITE=1."
    Ketika saya mengerjakan langkah "Buka kartu produk dan fasilitas yang terikat agunan"
    Dan saya mengerjakan langkah "Klik ikon trash pada agunan terikat dan periksa dialog konfirmasi"
    Dan saya mengerjakan langkah "Pilih Batal/tutup dialog, periksa data pengikatan dan rasio"
    Dan saya mengerjakan langkah "Ulangi langkah 2, lalu klik Yes"
    Dan saya mengerjakan langkah "Periksa seluruh fasilitas di bawah produk, nilai rasio, nilai agunan, dan status produk"
    Maka hasil yang diharapkan "Ikon trash memunculkan dialog konfirmasi hapus pengikatan (Yes/Tidak). Batal: dialog tertutup, pengikatan, nilai agunan, dan rasio tidak berubah. Yes: agunan terlepas dari produk (berdampak ke seluruh fasilitas di bawah produk), rasio yang terdampak dihitung ulang, dan produk kembali 'Belum dijamin' bila tidak ada agunan lain."

  @TC-5817-10 @belum-otomasi @perlu-data
  Skenario: TC-5817-10 [PERLU DATA] Nilai Agunan oleh Sistem (Paripasu): Dibagi Rata pada Agunan Baru dan Memakai Persentase Paripasu 50% pada Agunan Existing CLS
    Diketahui prekondisi "[PERLU DATA] Agunan Rp 1.000.000.000 yang belum pernah dipakai (kasus A) dan agunan Rp 1.000.000.000 existing CLS dengan paripasu 50% (kasus B); masing-masing dimapping ke 4 fasilitas."
    Ketika saya mengerjakan langkah "Kasus A: mapping agunan yang belum pernah dipakai (tidak ada di CLS) ke 4 fasilitas, periksa 'Nilai agunan oleh sistem' tiap fasilitas"
    Dan saya mengerjakan langkah "Kasus B: mapping agunan existing CLS paripasu 50% ke 4 fasilitas, periksa nilai yang sama"
    Maka hasil yang diharapkan "Kasus A: nilai agunan oleh sistem tiap fasilitas = (100/100) x 1.000.000.000 / 4 = Rp 250.000.000. Kasus B: (50/100) x 1.000.000.000 / 4 = Rp 125.000.000."

  @TC-5817-11 @belum-otomasi @perlu-data
  Skenario: TC-5817-11 [PERLU DATA] Status Pengikatan: 'Lengkap' dengan Ikon Centang saat Rasio Sesuai dan 'Perlu Input sebagai Penyimpangan' dengan Ikon Warning saat Rasio Melewati Threshold
    Diketahui prekondisi "[PERLU DATA] Semua Struktur Kredit lengkap, tiap fasilitas terikat >=1 agunan. Kondisi A: semua rasio (LTV/CC/LM) memenuhi threshold; kondisi B: minimal 1 rasio melewati threshold. Butuh appraisal final."
    Ketika saya mengerjakan langkah "Kondisi A: periksa status menu Pengikatan"
    Dan saya mengerjakan langkah "Kondisi B (mis. SME Umum Tanah: plafon 700jt / appraisal 1,1M = LTV 63,64% > 50%): periksa status menu Pengikatan"
    Maka hasil yang diharapkan "Kondisi A: status 'Lengkap' dengan ikon centang hijau (dijamin dan aman). Kondisi B: status 'Perlu input sebagai penyimpangan' dengan ikon warning (dijamin namun berisiko). Tidak mengulang pemeriksaan banner 'Covered by Agunan' di Doc TC-4991-09/10."

  @TC-5817-12 @belum-otomasi @perlu-data
  Skenario: TC-5817-12 [PERLU DATA] Threshold Terketat (Paling Aman) Dipakai saat Dua Agunan Berthreshold Berbeda dan Kombinasi Produk-Jenis Agunan di Luar Tabel Tidak Menampilkan Rasio
    Diketahui prekondisi "[PERLU DATA] Kasus A: produk SCF plafon Rp 1.000.000.000 dengan Reksadana F041401 Rp 700jt (batas 80%) dan Persediaan AN999901 Rp 700jt (batas 50%). Kasus B: produk SDT dengan agunan Tanah (AN020101) atau Kendaraan (tidak ada di tabel)."
    Ketika saya mengerjakan langkah "Kasus A: ikat kedua agunan ke produk SCF, periksa rasio LM dan threshold yang dipakai"
    Dan saya mengerjakan langkah "Kasus B: buka '+ Tambah agunan' pada produk SDT, periksa agunan Tanah/Kendaraan; bila bisa dipilih, periksa Icon/Param dan threshold"
    Maka hasil yang diharapkan "Kasus A: LM = 1M / 1,4M x 100 = 71,43%; threshold dipakai 50% (paling aman) sehingga status Beresiko / Perlu input sebagai penyimpangan. Kasus B: agunan tidak sesuai produk dinonaktifkan; atau bila terikat, tidak ada Icon/Param LTV/CC/LM maupun threshold. (Inferensi dari AC S2CML-4991; konfirmasi BA.)"
