# language: id
@agunan @S2CML-6091
Fitur: S2CML-6091 Dampak Perubahan Struktur Kredit ke Bucket Agunan (Part Agunan)
  Sebagai AO saya ingin dialog konfirmasi dan pelepasan ikatan agunan saat produk/fasilitas diubah atau dihapus.

  # Dihasilkan dari matriks TC (tests/bucketAgunan/S2CML-6091/TC_*.csv); Doc 'SIT RESULT AGUNAN' tetap acuan final.
  # Skenario @belum-otomasi memakai 3 step umum (prekondisi/langkah/hasil) dan akan DILEWATI (skip) saat dijalankan;
  # ganti dengan step nyata (page object di pages/) lalu hapus tag @belum-otomasi. @perlu-data = butuh data SIT yang belum ada.
  # Jalankan: npm run bdd:test -- --grep @S2CML-6091

  @TC-6091-01 @belum-otomasi @siap
  Skenario: TC-6091-01 Validasi Hapus Produk yang Agunannya Terikat: Dialog Peringatan, Pelepasan Ikatan Agunan, dan Status Pengikatan
    Diketahui prekondisi "Struktur Kredit Lengkap (min. 1 produk). Ada agunan Final yang sudah diikat ke produk (Bucket Agunan > Pengikatan agunan ke fasilitas). Env: ALLOW_SIT_WRITE=1."
    Ketika saya mengerjakan langkah "Buka Bucket Struktur Kredit, pilih produk yang agunannya sudah terikat, klik Hapus produk"
    Dan saya mengerjakan langkah "Periksa dialog konfirmasi (popup hapus data) sebelum produk terhapus"
    Dan saya mengerjakan langkah "Klik Konfirmasi pada dialog"
    Dan saya mengerjakan langkah "Buka Bucket Agunan > Data agunan"
    Dan saya mengerjakan langkah "Buka 'Pengikatan agunan ke fasilitas': periksa daftar produk, banner, label produk, dan checklist menu/bucket Agunan"
    Maka hasil yang diharapkan "Dialog tampil lebih dulu, memperingatkan bahwa penghapusan memengaruhi bucket lain (termasuk agunan); produk belum terhapus sebelum konfirmasi. Setelah konfirmasi produk terhapus dan ikatan agunan ke produk itu dilepas (AC 2.1), tetapi agunan TIDAK ikut terhapus dan tetap Final di Data agunan; nilai yang tadinya dialokasikan ke produk itu kembali tersedia. Produk/fasilitas tanpa agunan berlabel 'Belum dijamin' dengan banner 'Ada fasilitas yang belum dijamin penuh'; status menu Pengikatan kembali 'Belum Lengkap' dan checklist Pengikatan/Bucket Agunan hilang (selaras TC-5905-05)."

  @TC-6091-02 @belum-otomasi @siap
  Skenario: TC-6091-02 Validasi Ubah Produk yang Agunannya Terikat: Dialog Peringatan (Popup Ubah) dan Pelepasan Ikatan Agunan
    Diketahui prekondisi "Struktur Kredit Lengkap (min. 1 produk). Ada agunan Final yang sudah diikat ke produk (Bucket Agunan > Pengikatan agunan ke fasilitas). Env: ALLOW_SIT_WRITE=1."
    Ketika saya mengerjakan langkah "Di Struktur Kredit ubah produk (ganti jenis produk) pada produk yang agunannya terikat"
    Dan saya mengerjakan langkah "Periksa dialog konfirmasi (popup ubah data) dan bandingkan teksnya dengan popup hapus produk (TC-6091-01) serta desain Figma"
    Dan saya mengerjakan langkah "Klik Konfirmasi pada dialog"
    Dan saya mengerjakan langkah "Buka tab Pengikatan agunan ke fasilitas"
    Maka hasil yang diharapkan "Dialog (popup ubah data) tampil sebelum perubahan dijalankan, teksnya berbeda dari popup hapus data dan sesuai desain Figma. Setelah konfirmasi ikatan agunan ke produk lama dilepas (AC 2.1: perubahan produk / hapus produk melepas ikatan); agunan tetap ada di Data agunan dan harus diikat ulang ke produk baru."

  @TC-6091-03 @belum-otomasi @siap
  Skenario: TC-6091-03 Validasi Batal pada Dialog Hapus Produk dan Ubah Produk Tidak Mengubah Struktur Kredit maupun Ikatan Agunan
    Diketahui prekondisi "Struktur Kredit Lengkap (min. 1 produk). Ada agunan Final yang sudah diikat ke produk (Bucket Agunan > Pengikatan agunan ke fasilitas). Env: ALLOW_SIT_WRITE=1."
    Ketika saya mengerjakan langkah "Klik Hapus pada produk yang agunannya terikat, lalu pada dialog klik Batal/tutup dialog"
    Dan saya mengerjakan langkah "Periksa Struktur Kredit dan tab Pengikatan agunan"
    Dan saya mengerjakan langkah "Ulangi dengan Ubah produk lalu Batal"
    Maka hasil yang diharapkan "Dialog tertutup pada kedua skenario. Produk tetap ada dan tidak berubah, ikatan agunan ke produk tidak berubah, nilai agunan dan rasio sama seperti sebelum dialog."

  @TC-6091-04 @belum-otomasi @siap
  Skenario: TC-6091-04 Validasi Hapus Produk Tanpa Agunan Terikat Tetap Menampilkan Dialog dan Tidak Mengubah Bucket Agunan
    Diketahui prekondisi "Struktur Kredit Lengkap dengan 2 produk; satu produk belum punya agunan terikat. Env: ALLOW_SIT_WRITE=1."
    Ketika saya mengerjakan langkah "Catat status Bucket Agunan dan Data agunan"
    Dan saya mengerjakan langkah "Hapus produk yang belum punya agunan terikat dan konfirmasi dialog"
    Dan saya mengerjakan langkah "Periksa Bucket Agunan"
    Maka hasil yang diharapkan "Dialog tetap muncul (berlaku untuk setiap hapus produk). Tidak ada ikatan agunan yang dilepas; Data agunan dan ikatan pada produk lain tidak berubah."

  @TC-6091-05 @belum-otomasi @perlu-data
  Skenario: TC-6091-05 [PERLU DATA] Agunan Terikat ke Dua Produk: Hapus Satu Produk Hanya Melepas Ikatan Produk Itu dan Nilai Dihitung Ulang
    Diketahui prekondisi "[PERLU DATA] Struktur Kredit punya 2 produk (atau 2 fasilitas). Satu agunan Final terikat ke kedua-duanya (nilai terbagi paripasu). Env: ALLOW_SIT_WRITE=1."
    Ketika saya mengerjakan langkah "Hapus salah satu produk dan konfirmasi dialog"
    Dan saya mengerjakan langkah "Periksa tab Pengikatan pada produk yang tersisa"
    Dan saya mengerjakan langkah "Periksa nilai agunan dan rasio"
    Maka hasil yang diharapkan "Hanya ikatan agunan ke produk yang dihapus yang dilepas; ikatan ke produk yang tersisa tetap. Nilai agunan ke produk tersisa dihitung ulang dengan jumlah fasilitas yang baru (rumus paripasu S2CML-5817), dan rasio LTV/CC/LM dihitung ulang."

  @TC-6091-06 @belum-otomasi @perlu-data
  Skenario: TC-6091-06 [PERLU DATA] Ubah/Hapus Fasilitas, Ubah Plafond Akhir, Tenor, atau Bunga Menampilkan Dialog; Dampak ke Ikatan Agunan Perlu Klarifikasi
    Diketahui prekondisi "[PERLU DATA] Struktur Kredit Lengkap, agunan terikat ke fasilitas/produk. Env: ALLOW_SIT_WRITE=1."
    Ketika saya mengerjakan langkah "Ubah plafond akhir / tenor / bunga pada produk yang agunannya terikat"
    Dan saya mengerjakan langkah "Ulangi untuk ubah fasilitas dan hapus fasilitas"
    Dan saya mengerjakan langkah "Setelah konfirmasi, periksa tab Pengikatan, nilai agunan, dan rasio"
    Maka hasil yang diharapkan "Dialog konfirmasi tampil untuk tiap perubahan (S2WP-5330 AC 1). AC 2.1 hanya mengatur pelepasan ikatan untuk UBAH/HAPUS PRODUK, jadi untuk perubahan lain ikatan agunan diharapkan tetap dan rasio dihitung ulang dari plafond baru. KLARIFIKASI BA: perilaku hapus/ubah fasilitas terhadap ikatan agunan belum dinyatakan."
