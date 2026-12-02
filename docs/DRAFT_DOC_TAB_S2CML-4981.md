# Draf teks tab S2CML-4981 (format sama dengan tab 5445 di Google Doc)

Judul tab: 12. [FE, BE] LAMOS LOS SME - Bucket Agunan - Data Agunan - Form Data Tambahan Agunan > Automation get Deposito, Giro, dan Tabungan by CIF

TC-4981-01 Validasi Dropdown Rekening Cash Collateral Menampilkan Format [Nomor Rekening] - [Kategori Produk]
Setiap opsi tampil dengan format [AccountNumber] - [ProductCategory].
Perorangan
Badan Usaha

TC-4981-02 Validasi Dropdown Rekening Difilter Sesuai Jenis Agunan (F09 Giro, F10 Tabungan, F11 Deposito, Selain Itu Semua Rekening)
F09 hanya menampilkan rekening Giro. F10 hanya menampilkan rekening Tabungan (Saving Account). F11 hanya menampilkan rekening Deposito. Jenis selain ketiganya (F15) menampilkan seluruh rekening Giro, Tabungan, dan Deposito milik CIF, selama lolos aturan postingRestrictCode.
Perorangan
Badan Usaha

TC-4981-03 Validasi Rekening dengan postingRestrictCode Terisi Tidak Ditampilkan di Dropdown
Rekening dengan postingRestrictCode tidak null tidak muncul di dropdown. Hanya rekening dengan postingRestrictCode null yang ditampilkan.
Perorangan
Badan Usaha

TC-4981-04 Validasi Field CIF Pemilik Agunan Terkunci setelah Inquiry CIF Berhasil
Field CIF pemilik agunan disabled/terkunci dan nilainya tidak dapat diketik. (Tampilnya tombol Ubah sudah diuji di TC-5445-04 dan alur Ubah di TC-5445-07.)
Perorangan
Badan Usaha

TC-4981-05 Validasi Inquiry CIF Terpicu Otomatis saat Nilai Field CIF Berubah dan Fokus Berpindah
Inquiry CIF terpicu otomatis setiap nilai CIF berubah dan fokus meninggalkan field. [Perlu verifikasi: Figma S2CML-5445 menampilkan tombol Cek. Bila trigger hanya lewat tombol, catat sebagai deviasi AC dan konfirmasi ke BA.]
Perorangan
Badan Usaha

TC-4981-06 Validasi Pilih Rekening Deposito Memanggil Get Detail dan Mengunci Bunga, Periode, ARO, serta Mengisi Otomatis Tipe dan Alasan Blokir
Service Get Detail Account (deposito) dipanggil dengan nomor rekening terpilih. Bunga, Periode Mulai, Periode Akhir, dan ARO terisi dari service dan disabled. Tipe Blokir otomatis kode 04 dan Alasan Blokir otomatis kode 048-TD, keduanya tampil dan disabled. (Nominal disabled sudah diuji di TC-5445-13, dan tampilnya Periode di TC-5445-14; TC ini menambah asersi Periode disabled.)
Perorangan
Badan Usaha

TC-4981-07 Validasi Pilih Rekening Giro atau Tabungan Memanggil Get Detail dan Field Terisi Tetap Dapat Diedit
Service Get Detail Account (CASA) dipanggil dengan nomor rekening terpilih. Field terisi dari service namun tetap editable (tidak disabled) dan nilainya dapat diubah manual.
Perorangan
Badan Usaha

TC-4981-08 Validasi Penanganan Kegagalan Get Detail Account saat Rekening Dipilih
Sistem menampilkan pesan informasi penyebab kegagalan integrasi dan mencoba ulang sampai berhasil. Setelah service pulih, field terisi sesuai data rekening.
Perorangan
Badan Usaha

TC-4981-09 Validasi Ganti Pilihan Rekening Memuat Ulang Detail Akun
Get Detail Account dipanggil ulang untuk rekening kedua dan nilai field diperbarui sesuai rekening baru tanpa sisa data rekening sebelumnya.
Perorangan
Badan Usaha

---
# Draf pertanyaan klarifikasi ke BA (RFI)

1. Retry saat Inquiry CIF gagal: AC S2CML-4981 menyebut user mengulang manual lewat tombol Ubah, sedangkan TC-5445-06 menulis sistem mencoba ulang otomatis hingga berhasil. Mana yang benar?
2. Setoran Jaminan: Note Scope S2CML-4981 menyebut Setoran Jaminan disimpan di Escrow dan tidak ada di CIF, tetapi AC "IF Selected Rekening is Giro, Tabungan or Setoran Jaminan" mengaturnya setelah rekening dipilih dari daftar CIF. Apakah Setoran Jaminan muncul di dropdown rekening, dan bagaimana field-nya (editable atau terkunci)?
3. Trigger inquiry: AC S2CML-4981 menyebut inquiry terpicu setiap nilai/fokus field CIF berubah, sedangkan S2CML-5445 (Figma) memakai tombol Cek. Trigger yang berlaku yang mana?
4. Retry Get Detail Account: apakah retry otomatis tanpa batas, atau ada batas percobaan dan pesan akhir bila tetap gagal?
