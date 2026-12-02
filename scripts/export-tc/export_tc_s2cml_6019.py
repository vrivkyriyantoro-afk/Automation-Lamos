import os
import csv
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

OUT_DIR = os.path.join('tests', 'bucketAgunan', 'S2CML-6019')
os.makedirs(OUT_DIR, exist_ok=True)

# ============================================================
# TC Matrix — S2CML-6019 (In SIT, asignee Rivo Rizaldi)
# [BE] Bucket Agunan - Data Agunan > Tambah Agunan Part Logic Submit Cek Kelengkapan Data Agunan
# (Definition of Done Bucket Agunan at Step 1). Menggantikan S2CML-4983 (Dropped).
# Hanya CELAH yang belum tercakup TC lain (non-redundan):
#   sudah ada -> TC-4890-11/12/13 (mandatory, error, submit final), TC-4889-12/18 (duplikat saat cari/tambah),
#   TC-6018-02..05 (checklist summary), TC-4991-11..13 (submit check, ikon banner), TC-5905-05/07, TC-5817-16/17.
# Aturan acuan: docs/buckets/agunan.md DOD-01..07.
# Tanda [PERLU DATA] = butuh data yang belum tersedia di SIT (banyak produk, kombinasi Jenis+Bukti Kepemilikan di CLS).
# ============================================================

DT = 'Perorangan & Badan Usaha'
PD = '[PERLU DATA] '
G_A = 'Submit Agunan (Level Detail Agunan)'
G_B = 'Validasi Duplikat & Bukti Kepemilikan'
G_C = 'Definition of Done Bucket Agunan'
G_D = 'Kehilangan Ikon Verified'

REF = 'S2CML-6019 AC'


def tc(i, group, title, typ, prio, pre, steps, exp, ref=REF):
    return {
        'id': f'TC-6019-{i:02d}', 'debtor_type': DT, 'group': group, 'title': title,
        'type': typ, 'priority': prio, 'precondition': pre,
        'steps': '\n'.join(f'{n}. {s}' for n, s in enumerate(steps, 1)),
        'expected': exp, 'reference': ref,
    }


test_cases = [
    tc(1, G_A, 'Validasi Submit Agunan Valid: Status Final, Status Integration "Successfully Verified at LAMOS Step Pengajuan", dan Pesan Sukses',
       'Positive', 'Critical',
       'Bucket Identitas lengkap. Form Tambah Agunan terbuka di step terakhir dengan semua data point mandatory terisi dan Jenis Agunan + Bukti Kepemilikan unik. Env: ALLOW_SIT_WRITE=1.',
       ['Klik Submit/Simpan pada step terakhir', 'Periksa pesan konfirmasi', 'Buka Data agunan dan periksa status agunan',
        'Periksa Status Integration agunan (tampilan/respons API)'],
       'Sistem memanggil Validation Service lebih dulu; hasil SUCCESS/VALID memicu Save. Agunan berstatus Final (Selesai), '
       'Status Integration = "Successfully Verified at LAMOS Step Pengajuan", dan muncul pesan sukses.',
       'S2CML-6019 AC "Definition Of Done at Level Detail Agunan" (DOD-01); sebagian terbukti di TC-4890-13, belum: Status Integration dan pesan sukses'),
    tc(2, G_B, PD + 'Submit FINAL Ditolak saat Jenis Agunan + Bukti Kepemilikan Duplikat di CLS atau di Pengajuan Ini',
       'Negative', 'High',
       PD + '(a) Agunan baru (bukan hasil load CLS) dengan Jenis Agunan + Bukti Kepemilikan yang ternyata sudah ada di CLS (AgunanID CLS kosong di form). '
       '(b) Agunan baru dengan Jenis + Bukti yang sama dengan agunan lain di pengajuan ini. Env: ALLOW_SIT_WRITE=1.',
       ['Isi semua data point mandatory untuk kasus (a), klik Submit', 'Periksa respons dan layar', 'Ulangi untuk kasus (b)'],
       'Validation Service mengembalikan FAILED/INVALID, eksekusi Save diblokir, agunan tidak menjadi Final, dan layar tetap di step terakhir '
       '"Tambah Agunan" pada kedua kasus.',
       'S2CML-6019 AC "When system indicated agunan is duplicates" (DOD-02); TC-4889-12/18 hanya menguji saat cari/tambah'),
    tc(3, G_B, 'Validasi Bukti Kepemilikan Wajib hanya bila Status Agunan Tersedia, Boleh Kosong bila Indent',
       'Positive', 'High',
       'Form Tambah Agunan terbuka; semua mandatory lain terisi. Env: ALLOW_SIT_WRITE=1.',
       ['Pilih Status Agunan "Tersedia (1)", kosongkan Bukti Kepemilikan, klik Submit',
        'Ubah Status Agunan ke "Indent (2)", Bukti Kepemilikan tetap kosong, klik Submit'],
       'Status Tersedia: Submit ditolak (Bukti Kepemilikan wajib) dan layar tetap di step terakhir. '
       'Status Indent: Submit lolos dan agunan menjadi Final tanpa Bukti Kepemilikan.',
       'S2CML-6019 Concern: Bukti Kepemilikan mandatory hanya bila Status Agunan = 1 (DOD-03)'),
    tc(4, G_C, PD + 'Bucket Agunan Terverifikasi hanya bila Semua Produk/Fasilitas Struktur Kredit Tercover Minimal 1 Agunan',
       'Positive', 'Critical',
       PD + 'Struktur Kredit Lengkap dengan 2 produk/fasilitas. Min. 1 agunan Final. Env: ALLOW_SIT_WRITE=1.',
       ['Ikat agunan ke produk pertama saja, buka Bucket Agunan dan periksa centang tab Agunan',
        'Ikat agunan ke produk kedua, muat ulang, periksa centang'],
       'Selama masih ada produk yang belum tercover agunan, skenario "semua fasilitas tercover" belum selesai dan tab Agunan belum bercentang; '
       'setelah semua produk tercover (dan skenario rasio terpenuhi) centang tampil.',
       'S2CML-6019 AC Scenario "All Credit Facilities ... covered by minimal 1 Agunan" (DOD-05); baru terbukti 1 produk'),
    tc(5, G_C, 'Validasi Skenario Rasio LTV/CC/LM Harus > 0 Berdasarkan Produk Terdaftar (Konflik dengan SIT bila Appraisal Belum Final)',
       'Negative', 'High',
       'Struktur Kredit Lengkap, agunan terikat ke produk, tetapi appraisal belum final (rasio = 0). Env: ALLOW_SIT_WRITE=1.',
       ['Buka tab Pengikatan agunan ke fasilitas dan periksa rasio LTV/CC/LM', 'Periksa centang tab Agunan di Bucket Agunan'],
       'Menurut AC, bila salah satu rasio produk = 0 skenario tidak selesai dan Bucket Agunan tidak terverifikasi. '
       'CATATAN: pada SIT 2026-11-27 tab Agunan tetap bercentang walau appraisal Rp 0 (DOD-06 KONFLIK); perlu klarifikasi BA.',
       'S2CML-6019 AC Scenario "All Risk Ratio Calculations is not 0" (DOD-06); PRD tidak memuat syarat > 0'),
    tc(6, G_D, PD + 'Menambah Fasilitas Baru Tanpa Agunan Menghilangkan Ikon Verified, Memblokir Submit AO, dan Re-mapping Mengembalikannya',
       'Positive', 'Critical',
       PD + 'Bucket Agunan terverifikasi (tab Agunan bercentang) dengan Struktur Kredit Lengkap. Env: ALLOW_SIT_WRITE=1.',
       ['Tambah fasilitas/produk baru di Struktur Kredit', 'Buka Bucket Agunan dan periksa centang', 'Coba submit ke TL sebagai AO',
        'Lakukan re-mapping agunan ke fasilitas baru di Pengikatan, muat ulang'],
       'Centang Bucket Agunan hilang (belum terverifikasi) dan submit AO diblokir; setelah re-mapping semua logika checklist terpenuhi, '
       'centang kembali dan submit dapat dilanjutkan.',
       'S2CML-6019 AC "Possibility Lose verified icon" dan "Form Pengikatan ... not checked yet" (DOD-07); tumpang tindih sebagian TC-5905-05/07, TC-5817-16'),
]
assert len({t['id'] for t in test_cases}) == len(test_cases)


# ─── GENERATE EXPORTS ─────────────────────────────────────────────────────────
headers = [
    'Test Case ID', 'Tipe Debitur', 'Kelompok / Modul', 'Judul Skenario',
    'Tipe', 'Prioritas', 'Prekondisi', 'Langkah Pengujian',
    'Expected Result', 'Referensi Sumber'
]

csv_path = os.path.join(OUT_DIR, 'TC_S2CML-6019_Logic_Submit_DoD_Bucket_Agunan.csv')
with open(csv_path, 'w', encoding='utf-8-sig', newline='') as f:
    writer = csv.writer(f)
    writer.writerow(headers)
    for t in test_cases:
        writer.writerow([t['id'], t['debtor_type'], t['group'], t['title'], t['type'],
                         t['priority'], t['precondition'], t['steps'], t['expected'], t['reference']])

xlsx_path = os.path.join(OUT_DIR, 'TC_S2CML-6019_Logic_Submit_DoD_Bucket_Agunan.xlsx')
wb = openpyxl.Workbook()
ws = wb.active
ws.title = 'TC S2CML-6019'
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

group_colors = {G_A: 'EFF6FF', G_B: 'F0FDF4', G_C: 'FEFCE8', G_D: 'F5F3FF'}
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
