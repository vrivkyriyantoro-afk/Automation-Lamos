import os
import csv
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

OUT_DIR = os.path.join('tests', 'bucketAgunan', 'S2CML-5817')
os.makedirs(OUT_DIR, exist_ok=True)

# ============================================================
# TC Matrix — S2CML-5817 (RINGKAS: 12 TC, 2026-12-02)
# Bucket Agunan — Form Pengikatan Agunan ke Fasilitas > Summary Agunan
# Sumber AC: S2CML-5817 (+ S2CML-4991 rumus rasio, S2CML-5382 SME Umum).
# Ringkasan dari 28 TC (20 selaras Doc + 8 tambahan) menjadi 12 tanpa keluar scope AC:
#   01 = lama 001+005 | 02 = 002+004+018 | 03 = 006+008+020 | 04 = 007+009 | 05 = 010+011+012+019
#   06 = 014+015+016+017 | 07 = 21+26 | 08 = 22 | 09 = 23 | 10 = 24 | 11 = 25 | 12 = 27+28
#   Dibuang (tidak ada di AC 5817): lama 003 (pesan Data Agunan kosong) dan 013 (error sistem) -> catatan klarifikasi BA.
#   Sudah tercakup TC lain, tidak dibuat: rasio per produk/threshold = Doc TC-4991-01..08; SME Umum gabungan = TC-5382-01;
#   edit/hapus produk-fasilitas = TC-6091-01..06, TC-5905-05/07.
# Tanda [PERLU DATA] = bagian utama butuh data yang belum ada di SIT (banyak produk/agunan, appraisal final, agunan Draf).
# ============================================================

DT = 'Perorangan & Badan Usaha'
PD = '[PERLU DATA] '
G_A = 'Pra-Kondisi & Tampilan Summary'
G_B = 'Alur Mapping Agunan ke Produk'
G_C = 'Hapus Pengikatan Agunan'
G_D = 'Nilai Agunan oleh Sistem (Paripasu)'
G_E = 'Status & Ikon Verifikasi'
G_F = 'Rasio LTV / CC / LM & Threshold'


def tc(i, group, title, typ, prio, pre, steps, exp, ref):
    return {
        'id': f'TC-5817-{i:02d}', 'debtor_type': DT, 'group': group, 'title': title,
        'type': typ, 'priority': prio, 'precondition': pre,
        'steps': '\n'.join(f'{n}. {s}' for n, s in enumerate(steps, 1)),
        'expected': exp, 'reference': ref,
    }


test_cases = [
    tc(1, G_A, 'Akses Tab Pengikatan Agunan ke Fasilitas saat Struktur Kredit Lengkap dan Terblokir saat Struktur Kredit Belum Lengkap',
       'Positive', 'Critical',
       'Dua pengajuan: (a) Struktur Kredit Belum Lengkap (tanpa produk kredit); (b) Struktur Kredit Lengkap (min. 1 produk). User berada di Bucket Agunan.',
       ['Kasus (a): buka Bucket Agunan > "Pengikatan agunan ke fasilitas", periksa banner, ringkasan, dan daftar produk',
        'Kasus (b): buka tab yang sama dan periksa ringkasan serta daftar produk'],
       '(a) Muncul banner "Data struktur kredit belum lengkap. Tidak dapat mengisi pengikatan agunan ke fasilitas karena data struktur kredit belum lengkap. Silakan melengkapi data struktur kredit terlebih dahulu"; '
       'total nilai appraisal dan total plafond Rp 0, "Daftar produk kredit (0)" dengan pesan "Belum ada data"; status menu "Belum Lengkap"; tidak ada tombol Tambah agunan. '
       '(b) Tab dapat diakses dan menampilkan ringkasan serta daftar produk.',
       'S2CML-5817 AC: Pre-Condition. Gabungan dari Doc TC-001 + TC-005; eviden SIT explore-output/agunan/5817/1-tab-pengikatan.png'),
    tc(2, G_A, 'Tampilan Ringkasan, Kartu Produk dari Struktur Kredit, dan Informasi Agunan di Rincian Pengikatan',
       'Positive', 'High',
       'Struktur Kredit Lengkap (min. 1 produk). Data Agunan punya min. 1 agunan Final.',
       ['Buka Bucket Agunan > "Pengikatan agunan ke fasilitas" dan periksa Ringkasan',
        'Periksa Daftar produk kredit dan klik kartu produk untuk melihat fasilitas di dalamnya',
        'Buka "+ Tambah agunan", pilih satu agunan, dan periksa rincian penilaian serta tabel distribusi'],
       'Ringkasan menampilkan total nilai appraisal yang dapat diagunkan, total plafond, dan status rasio. Daftar produk kredit (n) berisi kartu produk (label status, mis. "Belum dijamin") yang dibuka menampilkan seluruh fasilitas. '
       'Rincian agunan menampilkan nilai wajar, nilai appraisal, sisa appraisal, tanggal penilaian, dan tabel distribusi ke fasilitas. '
       'Catatan: AC tidak menyebut daftar agunan di tab Pengikatan (SIT: ada di Data agunan); konfirmasi BA.',
       'S2CML-5817 AC: What I can show; Click Product Card Banner. Gabungan dari Doc TC-002 + TC-004 + TC-018'),
    tc(3, G_B, 'Pengikatan Satu Agunan ke Satu Produk: Status Sebelum dan Sesudah serta Tombol Simpan',
       'Positive', 'Critical',
       'Struktur Kredit Lengkap (SME Umum TL 700jt), agunan Final, belum terikat. Env: ALLOW_SIT_WRITE=1.',
       ['Periksa status produk, status menu Pengikatan, dan banner (sebelum)',
        'Klik "+ Tambah agunan" pada kartu produk, buka item agunan, klik "Pilih Agunan Ini"',
        'Isi nilai dan Pengaruh arus kas; periksa tombol Simpan aktif/nonaktif sesuai pengisian, lalu klik Simpan',
        'Muat ulang dan periksa status produk dan status menu (sesudah)'],
       'Sebelum: produk "Belum dijamin", menu "Belum Lengkap", banner "Ada fasilitas yang belum dijamin penuh". '
       'Simpan nonaktif sampai isian wajib (termasuk Pengaruh arus kas) terisi. Sesudah: produk tidak lagi "Belum dijamin"; menu "Lengkap" bila semua rasio sesuai, '
       'atau "Perlu input sebagai penyimpangan" bila ada rasio melebihi threshold / appraisal belum final (SIT 2026-11-27).',
       'S2CML-5817 AC: Facility-Collateral Mapping Step 1-5; Icon Verify. Gabungan dari Doc TC-006 + TC-008 + TC-020'),
    tc(4, G_B, PD + 'Pengikatan Lebih dari Satu Agunan ke Satu Produk dan Agunan yang Sama ke Produk Lain (Nilai Dibagi, Tidak Dicegah)',
       'Positive', 'High',
       PD + 'Struktur Kredit Lengkap dengan 2 produk (atau 2 fasilitas) dan 2 agunan Final. Satu agunan sudah terikat ke fasilitas A. Env: ALLOW_SIT_WRITE=1.',
       ['Ikat agunan pertama ke produk, lalu "+ Tambah agunan" lagi pada produk yang sama dan ikat agunan kedua (per agunan, tanpa multi-pilih)',
        'Pada produk/fasilitas lain, pilih agunan yang sudah terikat ke fasilitas A',
        'Periksa rincian penggunaan dan tabel distribusi'],
       'Kedua agunan terikat ke produk yang sama; nilai agunan dan rasio dihitung dari gabungan keduanya. Agunan yang sudah terikat TIDAK dicegah (AC Step 3 + Rules 1): '
       'tampil nilai yang sudah dipakai di produk/fasilitas lain dan nilainya dibagi sesuai jumlah fasilitas (rumus paripasu).',
       'S2CML-5817 AC Step 3 + Rules (1). Gabungan dari Doc TC-007 + TC-009 (judul lama "sekaligus" dan "mencegah pengikatan ulang" diganti mengikuti AC)'),
    tc(5, G_B, 'Interaksi Modal Pilih Agunan: Klik Item Membuka Rincian, Tombol Hanya Muncul Setelah Item Dibuka, dan Kembali Menutup tanpa Menyimpan',
       'Negative', 'Medium',
       'Struktur Kredit Lengkap, ada agunan Final. Tambah agunan hanya tersedia di dalam kartu produk.',
       ['Cari tombol "Tambah agunan" di luar kartu produk, lalu klik "+ Tambah agunan" di kartu produk',
        'Sebelum membuka item, periksa tombol yang tersedia; klik salah satu item agunan dan periksa rincian serta tombol yang muncul',
        'Isi sebagian nilai pada modal konfigurasi distribusi, klik "Kembali", lalu periksa tab Pengikatan'],
       'Tombol Tambah agunan hanya ada di dalam kartu produk (per fasilitas), jadi produk selalu terpilih. Tombol "Pilih Agunan Ini" dan "Simpan" hanya muncul setelah item dibuka; '
       'item membuka rincian penilaian dan tabel distribusi, tidak ada checkbox/radio. Tombol Kembali menutup modal tanpa pengikatan tersimpan dan tanpa perubahan nilai/rasio.',
       'Perilaku SIT (pengikatan-explore.txt); AC tidak eksplisit. Gabungan dari Doc TC-010 + TC-011 + TC-012 + TC-019'),
    tc(6, G_A, PD + 'Sinkronisasi dari Bucket Lain: Agunan Final Baru atau Terhapus dan Produk Baru atau Terhapus Tampil di Pengikatan',
       'Positive', 'High',
       PD + 'Struktur Kredit Lengkap. Env: ALLOW_SIT_WRITE=1.',
       ['Simpan agunan baru (Final) di Data Agunan, buka Pengikatan > Tambah agunan',
        'Hapus agunan yang belum terikat di Data Agunan (menu titik 3 > Hapus agunan), buka kembali modal Pilih agunan',
        'Tambah produk baru di Struktur Kredit, lalu hapus satu produk, buka tab Pengikatan'],
       'Agunan Final baru muncul di modal "Pilih agunan" (syarat AC: Progress Agunan FINAL); agunan yang dihapus tidak lagi tampil (PRD-04: agunan yang sudah terikat tidak boleh dihapus; klarifikasi BA). '
       'Produk baru muncul sebagai "Belum dijamin" dan status menjadi Tidak Lengkap; produk yang dihapus tidak lagi tampil, porsi dihitung ulang, status tetap Lengkap.',
       'S2CML-5817 AC Step 1; Add New Product; Remove Product; docs/buckets/agunan.md PRD-04. Gabungan dari Doc TC-014 + TC-015 + TC-016 + TC-017'),
    tc(7, G_B, PD + 'Modal Pilih Agunan hanya Menampilkan Agunan Final dan Sesuai Master Agunan (Draf dan Tidak Sesuai Nonaktif)',
       'Negative', 'High',
       PD + 'Struktur Kredit Lengkap. Ada agunan Final yang sesuai dan tidak sesuai terhadap produk (menurut Master Agunan), serta 1 agunan berstatus Draf.',
       ['Buka kartu produk dan klik "+ Tambah agunan"', 'Periksa daftar agunan pada modal "Pilih agunan"',
        'Periksa apakah agunan Draf dan agunan tidak sesuai produk tampil atau dapat dipilih'],
       'Modal tampil berisi daftar agunan (kode - jenis, nomor, pemilik). Agunan yang tidak sesuai produk menurut Master Agunan nonaktif/tidak bisa dipilih; '
       'agunan Draf tidak dapat diikat (hanya agunan Final). (Dugaan dari AC "Progress Agunan = FINAL"; baris nonaktif belum teramati di SIT.)',
       'S2CML-5817 AC: Facility-Collateral Mapping Step 1-2. Gabungan dari draf TC 21 + 26'),
    tc(8, G_D, 'Nilai Prediktif Dipakai dan Ditandai saat Appraisal Belum Ada atau Nilai Agunan Menurut Pelapor Null',
       'Positive', 'High',
       'Struktur Kredit Lengkap. Agunan Final dengan LPA masih proses (nilai appraisal belum final).',
       ['Buka tab Pengikatan agunan ke fasilitas', 'Periksa Total nilai appraisal, nilai agunan yang dapat diagunkan, dan penanda pada nilai',
        'Pilih agunan dengan Nilai Agunan menurut Pelapor kosong di modal Pilih agunan dan periksa kolom "Nilai agunan yang dapat diagunkan"'],
       'Nilai appraisal tampil "Masih menunggu nilai final"; sistem memakai Nilai Prediksi sebagai acuan sementara (info LPA tampil) dan nilai yang memakai prediktif ditandai (ikon/penanda sesuai AC). '
       'Bila Nilai Agunan menurut Pelapor null, sistem memakai Nilai Prediksi x paripasu / jumlah fasilitas dan menandainya sebagai prediktif.',
       'S2CML-5817 AC: Field Total Nilai Agunan. Gabungan dari draf TC 22 + 28'),
    tc(9, G_C, 'Hapus Pengikatan Agunan: Ikon Trash, Dialog Konfirmasi, Batal, dan Yes Melepas Agunan serta Menghitung Ulang Rasio',
       'Positive', 'High',
       'Ada agunan yang sudah terikat ke produk dengan >1 fasilitas. Env: ALLOW_SIT_WRITE=1.',
       ['Buka kartu produk dan fasilitas yang terikat agunan', 'Klik ikon trash pada agunan terikat dan periksa dialog konfirmasi',
        'Pilih Batal/tutup dialog, periksa data pengikatan dan rasio', 'Ulangi langkah 2, lalu klik Yes',
        'Periksa seluruh fasilitas di bawah produk, nilai rasio, nilai agunan, dan status produk'],
       'Ikon trash memunculkan dialog konfirmasi hapus pengikatan (Yes/Tidak). Batal: dialog tertutup, pengikatan, nilai agunan, dan rasio tidak berubah. '
       'Yes: agunan terlepas dari produk (berdampak ke seluruh fasilitas di bawah produk), rasio yang terdampak dihitung ulang, dan produk kembali "Belum dijamin" bila tidak ada agunan lain.',
       'S2CML-5817 AC: Remove Collateral Mapping. Gabungan dari draf TC 23 + 24 + 25'),
    tc(10, G_D, PD + 'Nilai Agunan oleh Sistem (Paripasu): Dibagi Rata pada Agunan Baru dan Memakai Persentase Paripasu 50% pada Agunan Existing CLS',
       'Positive', 'Critical',
       PD + 'Agunan Rp 1.000.000.000 yang belum pernah dipakai (kasus A) dan agunan Rp 1.000.000.000 existing CLS dengan paripasu 50% (kasus B); masing-masing dimapping ke 4 fasilitas.',
       ['Kasus A: mapping agunan yang belum pernah dipakai (tidak ada di CLS) ke 4 fasilitas, periksa "Nilai agunan oleh sistem" tiap fasilitas',
        'Kasus B: mapping agunan existing CLS paripasu 50% ke 4 fasilitas, periksa nilai yang sama'],
       'Kasus A: nilai agunan oleh sistem tiap fasilitas = (100/100) x 1.000.000.000 / 4 = Rp 250.000.000. Kasus B: (50/100) x 1.000.000.000 / 4 = Rp 125.000.000.',
       'S2CML-5817 AC: rumus paripasu (2 contoh). Gabungan dari draf TC 26 + 27'),
    tc(11, G_E, PD + 'Status Pengikatan: "Lengkap" dengan Ikon Centang saat Rasio Sesuai dan "Perlu Input sebagai Penyimpangan" dengan Ikon Warning saat Rasio Melewati Threshold',
       'Positive', 'Critical',
       PD + 'Semua Struktur Kredit lengkap, tiap fasilitas terikat >=1 agunan. Kondisi A: semua rasio (LTV/CC/LM) memenuhi threshold; kondisi B: minimal 1 rasio melewati threshold. Butuh appraisal final.',
       ['Kondisi A: periksa status menu Pengikatan',
        'Kondisi B (mis. SME Umum Tanah: plafon 700jt / appraisal 1,1M = LTV 63,64% > 50%): periksa status menu Pengikatan'],
       'Kondisi A: status "Lengkap" dengan ikon centang hijau (dijamin dan aman). Kondisi B: status "Perlu input sebagai penyimpangan" dengan ikon warning (dijamin namun berisiko). '
       'Tidak mengulang pemeriksaan banner "Covered by Agunan" di Doc TC-4991-09/10.',
       'S2CML-5817 AC: Icon Verify. Gabungan dari draf TC 29 + 30'),
    tc(12, G_F, PD + 'Threshold Terketat (Paling Aman) Dipakai saat Dua Agunan Berthreshold Berbeda dan Kombinasi Produk-Jenis Agunan di Luar Tabel Tidak Menampilkan Rasio',
       'Positive', 'High',
       PD + 'Kasus A: produk SCF plafon Rp 1.000.000.000 dengan Reksadana F041401 Rp 700jt (batas 80%) dan Persediaan AN999901 Rp 700jt (batas 50%). Kasus B: produk SDT dengan agunan Tanah (AN020101) atau Kendaraan (tidak ada di tabel).',
       ['Kasus A: ikat kedua agunan ke produk SCF, periksa rasio LM dan threshold yang dipakai',
        'Kasus B: buka "+ Tambah agunan" pada produk SDT, periksa agunan Tanah/Kendaraan; bila bisa dipilih, periksa Icon/Param dan threshold'],
       'Kasus A: LM = 1M / 1,4M x 100 = 71,43%; threshold dipakai 50% (paling aman) sehingga status Beresiko / Perlu input sebagai penyimpangan. '
       'Kasus B: agunan tidak sesuai produk dinonaktifkan; atau bila terikat, tidak ada Icon/Param LTV/CC/LM maupun threshold. (Inferensi dari AC S2CML-4991; konfirmasi BA.)',
       'S2CML-4991 AC: threshold paling aman; kombinasi tidak ada di tabel. Gabungan dari draf TC 27 + 28'),
]
assert len({t['id'] for t in test_cases}) == len(test_cases) == 12


# ─── GENERATE EXPORTS ─────────────────────────────────────────────────────────
headers = [
    'Test Case ID', 'Tipe Debitur', 'Kelompok / Modul', 'Judul Skenario',
    'Tipe', 'Prioritas', 'Prekondisi', 'Langkah Pengujian',
    'Expected Result', 'Referensi Sumber'
]

csv_path = os.path.join(OUT_DIR, 'TC_S2CML-5817_Pengikatan_Agunan_ke_Fasilitas.csv')
with open(csv_path, 'w', encoding='utf-8-sig', newline='') as f:
    writer = csv.writer(f)
    writer.writerow(headers)
    for t in test_cases:
        writer.writerow([t['id'], t['debtor_type'], t['group'], t['title'], t['type'],
                         t['priority'], t['precondition'], t['steps'], t['expected'], t['reference']])

xlsx_path = os.path.join(OUT_DIR, 'TC_S2CML-5817_Pengikatan_Agunan_ke_Fasilitas.xlsx')
wb = openpyxl.Workbook()
ws = wb.active
ws.title = 'TC S2CML-5817'
ws.append(headers)

header_fill = PatternFill(start_color='4C1D95', end_color='4C1D95', fill_type='solid')
header_font = Font(name='Calibri', size=11, bold=True, color='FFFFFF')
thin = Side(style='thin', color='CBD5E1')
border = Border(left=thin, right=thin, top=thin, bottom=thin)
for c in range(1, len(headers) + 1):
    cell = ws.cell(row=1, column=c)
    cell.fill, cell.font, cell.border = header_fill, header_font, border
    cell.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
ws.row_dimensions[1].height = 28

group_colors = {G_A: 'EFF6FF', G_B: 'F0FDF4', G_C: 'FEFCE8', G_D: 'F5F3FF',
                G_E: 'FFF1F2', G_F: 'ECFEFF'}
prio_colors = {'Critical': 'DC2626', 'High': 'EA580C', 'Medium': '2563EB'}

for r, t in enumerate(test_cases, start=2):
    ws.append([t['id'], t['debtor_type'], t['group'], t['title'], t['type'],
               t['priority'], t['precondition'], t['steps'], t['expected'], t['reference']])
    fill = PatternFill(start_color=group_colors.get(t['group'], 'FFFFFF'),
                       end_color=group_colors.get(t['group'], 'FFFFFF'), fill_type='solid')
    for c in range(1, len(headers) + 1):
        cell = ws.cell(row=r, column=c)
        cell.border, cell.fill = border, fill
        cell.font = Font(name='Calibri', size=10)
        cell.alignment = Alignment(vertical='top', wrap_text=True)
        if c in (1, 2, 5, 6):
            cell.alignment = Alignment(horizontal='center', vertical='top', wrap_text=True)
        if c == 1:
            cell.font = Font(name='Calibri', size=10, bold=True)
        elif c == 5:
            cell.font = Font(name='Calibri', size=10, bold=True, color='DC2626' if t['type'] == 'Negative' else '16A34A')
        elif c == 6:
            cell.font = Font(name='Calibri', size=10, bold=True, color=prio_colors.get(t['priority'], '000000'))
    if t['title'].startswith(PD):
        ws.cell(row=r, column=4).font = Font(name='Calibri', size=10, bold=True, color='B45309')

for col, w in {1: 16, 2: 24, 3: 38, 4: 48, 5: 12, 6: 12, 7: 48, 8: 45, 9: 58, 10: 40}.items():
    ws.column_dimensions[get_column_letter(col)].width = w
ws.freeze_panes = 'A2'
wb.save(xlsx_path)

print('[OK] Exports generated:')
print(f'   {csv_path}')
print(f'   {xlsx_path}')
print(f'   Total TCs: {len(test_cases)}')
perlu = sum(1 for t in test_cases if t['title'].startswith(PD))
print(f'   Siap dieksekusi: {len(test_cases) - perlu}  |  [PERLU DATA]: {perlu}')
