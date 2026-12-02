import os
import sys
import csv
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

sys.stdout.reconfigure(encoding='utf-8')
os.makedirs('tests/bucketAgunan/S2CML-4981', exist_ok=True)

test_cases = [
    {'id': 'TC-4981-01', 'debtor_type': 'Perorangan & Badan Usaha', 'group': 'Inquiry Account', 'title': 'Validasi Dropdown Rekening Cash Collateral Menampilkan Format [Nomor Rekening] - [Kategori Produk]', 'type': 'Positive', 'priority': 'Medium', 'precondition': 'Step 2 Data Tambahan Agunan, kategori Cash Collateral, pertanyaan "Apakah agunan tersimpan di Bank Sinarmas?" dijawab Ya; CIF valid yang memiliki rekening dan inquiry CIF berhasil', 'steps': '1. Buka dropdown "Rekening cash collateral".\n2. Periksa teks pada setiap opsi rekening.', 'expected': 'Setiap opsi tampil dengan format [AccountNumber] - [ProductCategory].', 'reference': 'AC S2CML-4981: After Integration Inquiry CIF is Successful | Beda dengan TC-5445-04 (hanya memeriksa dropdown muncul)'},
    {'id': 'TC-4981-02',
 'debtor_type': 'Perorangan & Badan Usaha',
 'group': 'Filter Rekening',
 'title': 'Validasi Dropdown Rekening Difilter Sesuai Jenis Agunan',
 'type': 'Positive',
 'priority': 'High',
 'precondition': 'Step 2 Data Tambahan Agunan, kategori Cash Collateral, pertanyaan "Apakah agunan tersimpan di Bank Sinarmas?" dijawab Ya; CIF valid memiliki rekening Giro, Tabungan, dan Deposito',
 'steps': '1. Pilih jenis agunan F09 - Giro, isi CIF valid, klik Cek hingga CIF ditemukan, buka dropdown "Rekening cash collateral", periksa kategori produk seluruh opsi.\n2. Ulangi langkah 1 untuk jenis agunan F10 - Tabungan.\n3. Ulangi langkah 1 untuk jenis agunan F11 - Deposito.\n4. Ulangi langkah 1 untuk jenis agunan F15 - Setoran Jaminan (mewakili jenis selain F09, F10, F11).',
 'expected': 'F09 hanya menampilkan rekening Giro. F10 hanya menampilkan rekening Tabungan (Saving Account). F11 hanya menampilkan rekening Deposito. Jenis selain ketiganya (F15) menampilkan seluruh rekening Giro, Tabungan, dan Deposito milik CIF, selama lolos aturan postingRestrictCode.',
 'reference': 'AC S2CML-4981: IF Jenis Agunan Giro F09 / Deposito F11 / Tabungan F10 THEN List only rekening sejenis; ELSE show all | Gabungan TC-4981-02..05 sebelumnya | Tidak ada di S2CML-5445'},
    {'id': 'TC-4981-03', 'debtor_type': 'Perorangan & Badan Usaha', 'group': 'Filter Rekening', 'title': 'Validasi Rekening dengan postingRestrictCode Terisi Tidak Ditampilkan di Dropdown', 'type': 'Negative', 'priority': 'High', 'precondition': 'Step 2 Data Tambahan Agunan, kategori Cash Collateral, pertanyaan "Apakah agunan tersimpan di Bank Sinarmas?" dijawab Ya; CIF valid memiliki minimal satu rekening dengan postingRestrictCode terisi', 'steps': '1. Isi CIF dan klik Cek hingga CIF ditemukan.\n2. Buka dropdown "Rekening cash collateral".\n3. Cari rekening yang memiliki postingRestrictCode.', 'expected': 'Rekening dengan postingRestrictCode tidak null tidak muncul di dropdown. Hanya rekening dengan postingRestrictCode null yang ditampilkan.', 'reference': 'AC S2CML-4981: condition postingRestrictCode must be null'},
    {'id': 'TC-4981-04', 'debtor_type': 'Perorangan & Badan Usaha', 'group': 'Pengecekan CIF', 'title': 'Validasi Field CIF Pemilik Agunan Terkunci setelah Inquiry CIF Berhasil', 'type': 'Positive', 'priority': 'Medium', 'precondition': 'Step 2 Data Tambahan Agunan, kategori Cash Collateral, pertanyaan "Apakah agunan tersimpan di Bank Sinarmas?" dijawab Ya; CIF valid', 'steps': '1. Isi CIF valid dan klik Cek hingga CIF ditemukan.\n2. Periksa status field "CIF pemilik agunan".\n3. Coba ubah nilai field secara langsung.', 'expected': 'Field CIF pemilik agunan disabled/terkunci dan nilainya tidak dapat diketik.', 'reference': 'AC S2CML-4981: After Integration Inquiry CIF is Successful (field CIF disabled/locked) | Beda dengan TC-5445-07 (alur Ubah lalu inquiry ulang)'},
    {'id': 'TC-4981-05', 'debtor_type': 'Perorangan & Badan Usaha', 'group': 'Pengecekan CIF', 'title': 'Validasi Inquiry CIF Terpicu Otomatis saat Nilai Field CIF Berubah dan Fokus Berpindah', 'type': 'Positive', 'priority': 'Medium', 'precondition': 'Step 2 Data Tambahan Agunan, kategori Cash Collateral, pertanyaan "Apakah agunan tersimpan di Bank Sinarmas?" dijawab Ya; field CIF kosong dan editable', 'steps': '1. Isi field CIF dengan CIF valid.\n2. Pindahkan fokus keluar dari field CIF tanpa klik tombol Cek.\n3. Amati request jaringan dan tampilan.', 'expected': 'Inquiry CIF terpicu otomatis setiap nilai CIF berubah dan fokus meninggalkan field.', 'reference': 'AC S2CML-4981: Note trigger setiap focus field berubah dari field CIF'},
    {'id': 'TC-4981-06',
 'debtor_type': 'Perorangan & Badan Usaha',
 'group': 'Get Detail Account',
 'title': 'Validasi Pilih Rekening Deposito Memanggil Get Detail dan Mengunci Bunga, Periode, ARO, serta Mengisi Otomatis Tipe dan Alasan Blokir',
 'type': 'Positive',
 'priority': 'High',
 'precondition': 'Step 2 Data Tambahan Agunan, kategori Cash Collateral, pertanyaan "Apakah agunan tersimpan di Bank Sinarmas?" dijawab Ya; jenis agunan F11 - Deposito; CIF valid dengan rekening deposito; inquiry CIF berhasil',
 'steps': '1. Pilih satu rekening deposito pada dropdown.\n2. Amati request ke service detail deposito (contract-detail).\n3. Periksa field Bunga, Periode Mulai, Periode Akhir, dan Automatic Roll Over (ARO).\n4. Periksa field Tipe Blokir dan Alasan Blokir.',
 'expected': 'Service Get Detail Account (deposito) dipanggil dengan nomor rekening terpilih. Bunga, Periode Mulai, Periode Akhir, dan ARO terisi dari service dan disabled. Tipe Blokir otomatis kode 04 dan Alasan Blokir otomatis kode 048-TD, keduanya tampil dan disabled. (Nominal disabled sudah diuji di TC-5445-13, dan tampilnya Periode di TC-5445-14; TC ini menambah asersi Periode disabled.)',
 'reference': 'AC S2CML-4981: IF Selected Rekening is Deposito | Nominal tidak diulang (TC-5445-13)'},
    {'id': 'TC-4981-07',
 'debtor_type': 'Perorangan & Badan Usaha',
 'group': 'Get Detail Account',
 'title': 'Validasi Pilih Rekening Giro atau Tabungan Memanggil Get Detail dan Field Terisi Tetap Dapat Diedit',
 'type': 'Positive',
 'priority': 'High',
 'precondition': 'Step 2 Data Tambahan Agunan, kategori Cash Collateral, pertanyaan "Apakah agunan tersimpan di Bank Sinarmas?" dijawab Ya; jenis agunan F09 - Giro atau F10 - Tabungan; CIF valid dengan rekening terkait; inquiry CIF berhasil',
 'steps': '1. Pilih satu rekening Giro (lalu ulangi untuk satu rekening Tabungan).\n2. Amati request ke service detail akun CASA (getDetail).\n3. Periksa Nominal, Bunga, Periode Mulai, Periode Akhir, ARO, Tipe Blokir, dan Alasan Blokir.\n4. Ubah nilai pada field tersebut.',
 'expected': 'Service Get Detail Account (CASA) dipanggil dengan nomor rekening terpilih. Field terisi dari service namun tetap editable (tidak disabled) dan nilainya dapat diubah manual.',
 'reference': 'AC S2CML-4981: IF Selected Rekening is Giro, Tabungan or Setoran Jaminan | Setoran Jaminan disimpan di Escrow (tidak muncul di CIF), perlu klarifikasi BA'},
    {'id': 'TC-4981-08', 'debtor_type': 'Perorangan & Badan Usaha', 'group': 'Get Detail Account', 'title': 'Validasi Penanganan Kegagalan Get Detail Account saat Rekening Dipilih', 'type': 'Negative', 'priority': 'High', 'precondition': 'Step 2 Data Tambahan Agunan, kategori Cash Collateral, pertanyaan "Apakah agunan tersimpan di Bank Sinarmas?" dijawab Ya; CIF valid; inquiry CIF berhasil; service Get Detail Account mengembalikan error (kegagalan integrasi nyata)', 'steps': '1. Pilih satu rekening pada dropdown saat service Get Detail Account error.\n2. Amati respons sistem.\n3. Pulihkan service dan amati hasilnya.', 'expected': 'Sistem menampilkan pesan informasi penyebab kegagalan integrasi dan mencoba ulang sampai berhasil. Setelah service pulih, field terisi sesuai data rekening.', 'reference': 'AC S2CML-4981: IF Get Detail Account is Failed | Beda dengan TC-5445-06 (kegagalan Inquiry CIF)'},
    {'id': 'TC-4981-09', 'debtor_type': 'Perorangan & Badan Usaha', 'group': 'Get Detail Account', 'title': 'Validasi Ganti Pilihan Rekening Memuat Ulang Detail Akun', 'type': 'Positive', 'priority': 'Medium', 'precondition': 'Step 2 Data Tambahan Agunan, kategori Cash Collateral, pertanyaan "Apakah agunan tersimpan di Bank Sinarmas?" dijawab Ya; CIF valid dengan minimal dua rekening sejenis yang nilainya berbeda; satu rekening sudah dipilih dan detail terisi', 'steps': '1. Catat nilai Nominal, Bunga, dan Periode dari rekening pertama.\n2. Pilih rekening kedua pada dropdown.\n3. Bandingkan nilai field.', 'expected': 'Get Detail Account dipanggil ulang untuk rekening kedua dan nilai field diperbarui sesuai rekening baru tanpa sisa data rekening sebelumnya.', 'reference': 'AC S2CML-4981: After User select one Account From Dropdown'},
]

csv_file_path = os.path.join('tests', 'bucketAgunan', 'S2CML-4981', 'TC_S2CML-4981_Auto_Get_Rekening_by_CIF.csv')
with open(csv_file_path, mode='w', newline='', encoding='utf-8-sig') as f:
    writer = csv.writer(f)
    writer.writerow([
        'Test Case ID',
        'Tipe Debitur',
        'Kelompok / Modul',
        'Judul Skenario',
        'Tipe',
        'Prioritas',
        'Prekondisi',
        'Langkah Pengujian',
        'Expected Result',
        'Referensi Sumber'
    ])
    for tc in test_cases:
        writer.writerow([
            tc['id'],
            tc['debtor_type'],
            tc['group'],
            tc['title'],
            tc['type'],
            tc['priority'],
            tc['precondition'],
            tc['steps'],
            tc['expected'],
            tc['reference']
        ])

print(f'✅ CSV berhasil digenerate: {csv_file_path} ({len(test_cases)} Test Cases)')

# ─── EXPORT XLSX ─────────────────────────────────────────────────────────
xlsx_file_path = os.path.join('tests', 'bucketAgunan', 'S2CML-4981', 'TC_S2CML-4981_Auto_Get_Rekening_by_CIF.xlsx')
wb = openpyxl.Workbook()
ws = wb.active
ws.title = 'S2CML-4981'

headers = [
    'Test Case ID',
    'Tipe Debitur',
    'Kelompok / Modul',
    'Judul Skenario',
    'Tipe',
    'Prioritas',
    'Prekondisi',
    'Langkah Pengujian',
    'Expected Result',
    'Referensi Sumber'
]

ws.append(headers)

# Styling Header
header_fill = PatternFill(start_color='1E3A8A', end_color='1E3A8A', fill_type='solid') # Dark Blue
header_font = Font(name='Calibri', size=11, bold=True, color='FFFFFF')
header_align = Alignment(horizontal='center', vertical='center', wrap_text=True)

thin_border = Border(
    left=Side(style='thin', color='D1D5DB'),
    right=Side(style='thin', color='D1D5DB'),
    top=Side(style='thin', color='D1D5DB'),
    bottom=Side(style='thin', color='D1D5DB')
)

for col_num in range(1, len(headers) + 1):
    cell = ws.cell(row=1, column=col_num)
    cell.fill = header_fill
    cell.font = header_font
    cell.alignment = header_align
    cell.border = thin_border

ws.row_dimensions[1].height = 28

# Zebra rows
zebra_fill = PatternFill(start_color='F8FAFC', end_color='F8FAFC', fill_type='solid')

for r_idx, tc in enumerate(test_cases, start=2):
    ws.append([
        tc['id'],
        tc['debtor_type'],
        tc['group'],
        tc['title'],
        tc['type'],
        tc['priority'],
        tc['precondition'],
        tc['steps'],
        tc['expected'],
        tc['reference']
    ])
    ws.row_dimensions[r_idx].height = 45
    is_even = (r_idx % 2 == 0)
    for c_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=r_idx, column=c_idx)
        cell.font = Font(name='Calibri', size=10)
        cell.border = thin_border
        cell.alignment = Alignment(vertical='top', wrap_text=True)
        if is_even:
            cell.fill = zebra_fill
        
        # Center align for ID, Type, Priority, Debtor
        if c_idx in [1, 2, 5, 6]:
            cell.alignment = Alignment(horizontal='center', vertical='top')

# Set column widths
col_widths = {
    1: 14, # ID
    2: 24, # Tipe Debitur
    3: 28, # Kelompok
    4: 40, # Judul
    5: 12, # Tipe
    6: 12, # Prioritas
    7: 35, # Prekondisi
    8: 40, # Langkah Pengujian
    9: 45, # Expected Result
    10: 32 # Referensi
}

for col_num, width in col_widths.items():
    col_letter = get_column_letter(col_num)
    ws.column_dimensions[col_letter].width = width

wb.save(xlsx_file_path)
print(f'✅ Excel XLSX berhasil digenerate: {xlsx_file_path}')

