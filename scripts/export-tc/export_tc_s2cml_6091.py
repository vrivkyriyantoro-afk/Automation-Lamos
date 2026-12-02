import os
import csv
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

OUT_DIR = os.path.join('tests', 'bucketAgunan', 'S2CML-6091')
os.makedirs(OUT_DIR, exist_ok=True)

# ============================================================
# TC Matrix — S2CML-6091
# [BE][Part Agunan][Part 2] Form Struktur Kredit Enhancement (Confirmation Dialog upon change product/facility)
# Hanya BAGIAN AGUNAN: dampak perubahan/hapus produk-fasilitas di Struktur Kredit ke Bucket Agunan.
# Sumber AC: S2CML-6091 (klon S2CML-6022, 1 AC) dan S2WP-5330 (menggantikan 5920/6022; AC 1 + AC 2.1).
# Yang BUKAN scope bucket agunan (knockout/GEC, reset RPC) tidak dibuat TC-nya (dimiliki bucket lain / FE Struktur Kredit).
# S2CML-6022 sengaja tidak dibuat (Dropped, overridden S2WP-5330) — keputusan user 2026-12-02.
# Tumpang tindih yang SUDAH ada, tidak diulang di sini: TC-5905-05/07 (checklist Pengikatan saat Struktur Kredit berubah),
# TC-5817-16/17 (produk baru/dihapus tampil di Pengikatan).
# 10 TC awal digabung jadi 6 (keputusan user 2026-12-02): 01+02+08, 04+10, 03+05; sisanya dipertahankan.
# Tanda [PERLU DATA] = butuh data yang belum tersedia di SIT (mis. >1 produk terikat agunan sama).
# ============================================================

DT = 'Perorangan & Badan Usaha'
PD = '[PERLU DATA] '
G_A = 'Dialog Konfirmasi Perubahan Struktur Kredit'
G_B = 'Pelepasan Ikatan Agunan (Hapus/Ubah Produk)'
G_C = 'Dampak ke Status Bucket Agunan'
G_D = 'Perubahan Selain Produk (Fasilitas, Plafond, Tenor, Bunga)'

REF = 'S2CML-6091 AC 1; S2WP-5330 AC 2.1'


def tc(i, group, title, typ, prio, pre, steps, exp, ref=REF):
    return {
        'id': f'TC-6091-{i:02d}', 'debtor_type': DT, 'group': group, 'title': title,
        'type': typ, 'priority': prio, 'precondition': pre,
        'steps': '\n'.join(f'{n}. {s}' for n, s in enumerate(steps, 1)),
        'expected': exp, 'reference': ref,
    }


BASE = ('Struktur Kredit Lengkap (min. 1 produk). Ada agunan Final yang sudah diikat ke produk '
        '(Bucket Agunan > Pengikatan agunan ke fasilitas). Env: ALLOW_SIT_WRITE=1.')

test_cases = [
    tc(1, G_B, 'Validasi Hapus Produk yang Agunannya Terikat: Dialog Peringatan, Pelepasan Ikatan Agunan, dan Status Pengikatan',
       'Positive', 'Critical', BASE,
       ['Buka Bucket Struktur Kredit, pilih produk yang agunannya sudah terikat, klik Hapus produk',
        'Periksa dialog konfirmasi (popup hapus data) sebelum produk terhapus',
        'Klik Konfirmasi pada dialog',
        'Buka Bucket Agunan > Data agunan',
        'Buka "Pengikatan agunan ke fasilitas": periksa daftar produk, banner, label produk, dan checklist menu/bucket Agunan'],
       'Dialog tampil lebih dulu, memperingatkan bahwa penghapusan memengaruhi bucket lain (termasuk agunan); produk belum terhapus sebelum konfirmasi. '
       'Setelah konfirmasi produk terhapus dan ikatan agunan ke produk itu dilepas (AC 2.1), tetapi agunan TIDAK ikut terhapus dan tetap Final di Data agunan; '
       'nilai yang tadinya dialokasikan ke produk itu kembali tersedia. Produk/fasilitas tanpa agunan berlabel "Belum dijamin" dengan banner '
       '"Ada fasilitas yang belum dijamin penuh"; status menu Pengikatan kembali "Belum Lengkap" dan checklist Pengikatan/Bucket Agunan hilang (selaras TC-5905-05).',
       REF + '; selaras TC-5905-05/07. Gabungan dari draf TC 01+02+08'),
    tc(2, G_B, 'Validasi Ubah Produk yang Agunannya Terikat: Dialog Peringatan (Popup Ubah) dan Pelepasan Ikatan Agunan',
       'Positive', 'Critical', BASE,
       ['Di Struktur Kredit ubah produk (ganti jenis produk) pada produk yang agunannya terikat',
        'Periksa dialog konfirmasi (popup ubah data) dan bandingkan teksnya dengan popup hapus produk (TC-6091-01) serta desain Figma',
        'Klik Konfirmasi pada dialog', 'Buka tab Pengikatan agunan ke fasilitas'],
       'Dialog (popup ubah data) tampil sebelum perubahan dijalankan, teksnya berbeda dari popup hapus data dan sesuai desain Figma. '
       'Setelah konfirmasi ikatan agunan ke produk lama dilepas (AC 2.1: perubahan produk / hapus produk melepas ikatan); '
       'agunan tetap ada di Data agunan dan harus diikat ulang ke produk baru.',
       REF + '; Design S2WP-5330 (popup ubah vs hapus). Gabungan dari draf TC 04+10'),
    tc(3, G_B, 'Validasi Batal pada Dialog Hapus Produk dan Ubah Produk Tidak Mengubah Struktur Kredit maupun Ikatan Agunan',
       'Negative', 'High', BASE,
       ['Klik Hapus pada produk yang agunannya terikat, lalu pada dialog klik Batal/tutup dialog',
        'Periksa Struktur Kredit dan tab Pengikatan agunan',
        'Ulangi dengan Ubah produk lalu Batal'],
       'Dialog tertutup pada kedua skenario. Produk tetap ada dan tidak berubah, ikatan agunan ke produk tidak berubah, nilai agunan dan rasio sama seperti sebelum dialog.',
       REF + '. Gabungan dari draf TC 03+05'),
    tc(4, G_A, 'Validasi Hapus Produk Tanpa Agunan Terikat Tetap Menampilkan Dialog dan Tidak Mengubah Bucket Agunan',
       'Positive', 'Medium',
       'Struktur Kredit Lengkap dengan 2 produk; satu produk belum punya agunan terikat. Env: ALLOW_SIT_WRITE=1.',
       ['Catat status Bucket Agunan dan Data agunan', 'Hapus produk yang belum punya agunan terikat dan konfirmasi dialog',
        'Periksa Bucket Agunan'],
       'Dialog tetap muncul (berlaku untuk setiap hapus produk). Tidak ada ikatan agunan yang dilepas; Data agunan dan ikatan pada produk lain tidak berubah.'),
    tc(5, G_B, PD + 'Agunan Terikat ke Dua Produk: Hapus Satu Produk Hanya Melepas Ikatan Produk Itu dan Nilai Dihitung Ulang',
       'Positive', 'High',
       PD + 'Struktur Kredit punya 2 produk (atau 2 fasilitas). Satu agunan Final terikat ke kedua-duanya (nilai terbagi paripasu). Env: ALLOW_SIT_WRITE=1.',
       ['Hapus salah satu produk dan konfirmasi dialog', 'Periksa tab Pengikatan pada produk yang tersisa', 'Periksa nilai agunan dan rasio'],
       'Hanya ikatan agunan ke produk yang dihapus yang dilepas; ikatan ke produk yang tersisa tetap. Nilai agunan ke produk tersisa dihitung ulang '
       'dengan jumlah fasilitas yang baru (rumus paripasu S2CML-5817), dan rasio LTV/CC/LM dihitung ulang.',
       REF + '; rumus paripasu S2CML-5817'),
    tc(6, G_D, PD + 'Ubah/Hapus Fasilitas, Ubah Plafond Akhir, Tenor, atau Bunga Menampilkan Dialog; Dampak ke Ikatan Agunan Perlu Klarifikasi',
       'Positive', 'Medium',
       PD + 'Struktur Kredit Lengkap, agunan terikat ke fasilitas/produk. Env: ALLOW_SIT_WRITE=1.',
       ['Ubah plafond akhir / tenor / bunga pada produk yang agunannya terikat', 'Ulangi untuk ubah fasilitas dan hapus fasilitas',
        'Setelah konfirmasi, periksa tab Pengikatan, nilai agunan, dan rasio'],
       'Dialog konfirmasi tampil untuk tiap perubahan (S2WP-5330 AC 1). AC 2.1 hanya mengatur pelepasan ikatan untuk UBAH/HAPUS PRODUK, '
       'jadi untuk perubahan lain ikatan agunan diharapkan tetap dan rasio dihitung ulang dari plafond baru. '
       'KLARIFIKASI BA: perilaku hapus/ubah fasilitas terhadap ikatan agunan belum dinyatakan.',
       'S2WP-5330 AC 1 dan AC 2.1; perilaku fasilitas belum didefinisikan. Draf TC 09'),
]
assert len({t['id'] for t in test_cases}) == len(test_cases)


# ─── GENERATE EXPORTS ─────────────────────────────────────────────────────────
headers = [
    'Test Case ID', 'Tipe Debitur', 'Kelompok / Modul', 'Judul Skenario',
    'Tipe', 'Prioritas', 'Prekondisi', 'Langkah Pengujian',
    'Expected Result', 'Referensi Sumber'
]

csv_path = os.path.join(OUT_DIR, 'TC_S2CML-6091_Struktur_Kredit_Dampak_ke_Agunan.csv')
with open(csv_path, 'w', encoding='utf-8-sig', newline='') as f:
    writer = csv.writer(f)
    writer.writerow(headers)
    for t in test_cases:
        writer.writerow([t['id'], t['debtor_type'], t['group'], t['title'], t['type'],
                         t['priority'], t['precondition'], t['steps'], t['expected'], t['reference']])

xlsx_path = os.path.join(OUT_DIR, 'TC_S2CML-6091_Struktur_Kredit_Dampak_ke_Agunan.xlsx')
wb = openpyxl.Workbook()
ws = wb.active
ws.title = 'TC S2CML-6091'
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
