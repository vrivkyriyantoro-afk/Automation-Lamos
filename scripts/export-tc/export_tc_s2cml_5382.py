import os
import csv
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

OUT_DIR = os.path.join('tests', 'bucketAgunan', 'S2CML-5382')
os.makedirs(OUT_DIR, exist_ok=True)

# ============================================================
# TC Matrix — S2CML-5382 (In SIT, asignee Kautsar Ibrahim Hilmi)
# [FE,BE] Bucket Agunan - Data Agunan > Logic Submit Cek Kelengkapan Data Agunan (Handling Icon Banner) (2)
# Kelanjutan S2CML-4991 khusus Product SME Umum: SME Umum bisa memakai 2 jenis agunan dengan rasio berbeda,
# maka Total Agunan digabung dijadikan 1 parameter; semua parameter tampil dengan nilai total agunan & total plafon yang sama.
# NON-REDUNDAN: rasio per produk non-SME Umum (LTV SDT, CC B2B, LM KAPI/SCF), threshold, dan threshold terketat
# sudah ada di S2CML-4991 (Doc TC-4991-01..13). TC SME Umum gabungan yang dulu TC-5817-38
# DIPINDAH ke TC-5382-01 (2026-12-02) agar tidak dobel.
# Tanda [PERLU DATA] = butuh appraisal final / 2 fasilitas dengan jenis agunan berbeda (belum ada di SIT).
# ============================================================

DT = 'Perorangan & Badan Usaha'
PD = '[PERLU DATA] '
G_A = 'Rasio Level Produk SME Umum (Agunan Gabungan)'
G_B = 'Batas Perlakuan SME Umum vs Produk Lain'

REF = 'S2CML-5382 AC'


def tc(i, group, title, typ, prio, pre, steps, exp, ref=REF):
    return {
        'id': f'TC-5382-{i:02d}', 'debtor_type': DT, 'group': group, 'title': title,
        'type': typ, 'priority': prio, 'precondition': pre,
        'steps': '\n'.join(f'{n}. {s}' for n, s in enumerate(steps, 1)),
        'expected': exp, 'reference': ref,
    }


test_cases = [
    tc(1, G_A, PD + 'Rasio Level Produk SME Umum dengan Agunan Deposito (CC) dan Rumah (LTV) Digabung Memakai Total Agunan dan Total Plafon yang Sama',
       'Positive', 'Critical',
       PD + 'Produk SME Umum dengan 2 fasilitas. F1 plafon Rp 1.000.000.000 dengan agunan Deposito Rp 1.000.000.000 (CC 100%). '
       'F2 plafon Rp 500.000.000 dengan agunan Rumah Rp 1.000.000.000 (LTV 50%). Appraisal final. Env: ALLOW_SIT_WRITE=1.',
       ['Ikat Deposito ke F1 dan Rumah ke F2 pada produk SME Umum (Bucket Agunan > Pengikatan agunan ke fasilitas)',
        'Buka kartu produk SME Umum dan periksa parameter rasio di level produk',
        'Bandingkan nilai total agunan dan total plafon yang dipakai tiap parameter'],
       'Semua parameter (CC, LTV, LM) tampil di level produk dengan nilai total agunan (Rp 2.000.000.000) dan total plafon (Rp 1.500.000.000) yang sama: '
       'CC = 2M / 1,5M x 100 = 133,33%; LTV = LM = 1,5M / 2M x 100 = 75,00%. '
       'Catatan: contoh AC menulis CC "133%" (sesuai perhitungan McKinsey); pembulatan 2 desimal S2CML-4991 memberi 133,33% (konfirmasi BA).',
       'S2CML-5382 AC 1 + Sample Level Product (dipindah dari draf TC-5817-38)'),
    tc(2, G_A, PD + 'Kombinasi Rasio Lain pada SME Umum (CC+LM dan LTV+LM) Juga Menampilkan Semua Parameter Kombinasi dengan Total yang Sama',
       'Positive', 'High',
       PD + 'Produk SME Umum dengan 2 fasilitas dan 2 jenis agunan yang rasionya berbeda (kombinasi CC+LM, lalu LTV+LM) sesuai tabel parameter '
       '"Agunan x Product = Ratio" (gid 415883181). Appraisal final. Env: ALLOW_SIT_WRITE=1.',
       ['Ikat kombinasi pertama (jenis agunan ber-CC dan jenis agunan ber-LM) ke fasilitas masing-masing, periksa parameter di level produk',
        'Ulangi dengan kombinasi kedua (jenis agunan ber-LTV dan jenis agunan ber-LM)',
        'Hitung manual total agunan dan total plafon, bandingkan dengan nilai yang dipakai tiap parameter'],
       'Untuk setiap kombinasi, semua parameter dari kombinasi tersebut tampil dengan nilai total agunan dan total plafon yang sama '
       '(Rasio Permutasi yang dipilih, AC 2), bukan dihitung terpisah per jenis agunan. Hasil rasio sesuai rumus 4991 dan dibulatkan 2 desimal. '
       'Daftar kombinasi lengkap mengikuti gambar permutasi di AC (belum terbaca di Jira); konfirmasi BA.',
       'S2CML-5382 AC 2 "Berlaku juga untuk semua jenis rasio CC, LM, LTV"'),
    tc(3, G_B, PD + 'Penggabungan Total Agunan Hanya Berlaku untuk SME Umum: Produk Lain dengan 2 Jenis Agunan Tidak Digabung',
       'Negative', 'Medium',
       PD + 'Produk non-SME Umum (mis. SCF atau Back to Back) dengan 2 agunan yang rasionya berbeda, sesuai tabel parameter. Env: ALLOW_SIT_WRITE=1.',
       ['Ikat 2 agunan berbeda jenis ke produk non-SME Umum', 'Periksa parameter rasio dan nilai total agunan/plafon yang dipakai'],
       'Perilaku SME Umum tidak berlaku: rasio dan threshold dihitung per parameter produk seperti S2CML-4991 (tidak ada penggabungan lintas parameter). '
       'AC menyatakan "treatment dibedakan dengan product lain".',
       'S2CML-5382 deskripsi: "SME Umum treatment dibedakan dengan product lain"; pembanding S2CML-4991'),
]
assert len({t['id'] for t in test_cases}) == len(test_cases)


# ─── GENERATE EXPORTS ─────────────────────────────────────────────────────────
headers = [
    'Test Case ID', 'Tipe Debitur', 'Kelompok / Modul', 'Judul Skenario',
    'Tipe', 'Prioritas', 'Prekondisi', 'Langkah Pengujian',
    'Expected Result', 'Referensi Sumber'
]

csv_path = os.path.join(OUT_DIR, 'TC_S2CML-5382_SME_Umum_Agunan_Gabungan.csv')
with open(csv_path, 'w', encoding='utf-8-sig', newline='') as f:
    writer = csv.writer(f)
    writer.writerow(headers)
    for t in test_cases:
        writer.writerow([t['id'], t['debtor_type'], t['group'], t['title'], t['type'],
                         t['priority'], t['precondition'], t['steps'], t['expected'], t['reference']])

xlsx_path = os.path.join(OUT_DIR, 'TC_S2CML-5382_SME_Umum_Agunan_Gabungan.xlsx')
wb = openpyxl.Workbook()
ws = wb.active
ws.title = 'TC S2CML-5382'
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

group_colors = {G_A: 'EFF6FF', G_B: 'F0FDF4'}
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
