import csv, os
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter

# TC Matrix S2CML-5905 — Edge Cases Impact From Bucket Identitas.
# Sumber: AC Jira S2CML-5905 / S2WP-5055 (tanpa tautan Figma) + vault QA BSM Projects/LAMOS/Agunan/Stories/S2CML-5905/plan.md (status draft).
# Semua TC mengubah data SIT -> butuh App ID khusus + izin user.
os.makedirs('tests/bucketIdentitas/S2CML-5905', exist_ok=True)

PEMILIK = 'Pemilik agunan = penjamin atau pasangan (pasangan debitur / pasangan penjamin) yang identitasnya akan hilang. '
# SIT: pasangan debitur tidak bisa dihapus sendiri (hilang hanya lewat ganti status debitur Menikah -> Tidak Menikah);
# penjamin perseorangan, penjamin badan usaha, dan pengurus/pemegang saham bisa dihapus.
CHK = ('Agunan berstatus Draft; mapping ke produk terlepas; checklist Form Data Agunan hilang; checklist Bucket Agunan (sebelumnya lengkap) hilang.')
G1, G2, G3 = 'Tanpa Impact', 'Entitas Hilang', 'Pengikatan Fasilitas'

def tc(n, group, title, typ, prio, pre, steps, exp, ref):
    return dict(id=f'TC-5905-{n:02d}', debtor='Perorangan', group=group, title=title,
                type=typ, prio=prio, pre=pre, steps=steps, exp=exp, ref=ref)

cases = [
    tc(1, G1, 'Validasi tambah entitas di Bucket Identitas tidak mengubah Bucket Agunan', 'Positive', 'High',
       'Application punya agunan Final/Draft. Catat status & checklist agunan.',
       '1. Buka Bucket Identitas dan Pengecekan\n2. Tambah entitas baru dan simpan\n3. Buka Bucket Agunan',
       'Status agunan, checklist Form Data Agunan, dan checklist Bucket Agunan sama seperti sebelum tambah entitas.',
       'S2CML-5905 AC: Tambah Entitas'),
    tc(2, G1, 'Validasi edit data entitas tanpa ganti entitas tidak mengubah Bucket Agunan', 'Positive', 'High',
       'Sama dengan TC-01. Entitas existing tidak berubah status pernikahan.',
       '1. Buka Bucket Identitas dan Pengecekan\n2. Edit data non-kritis entitas (mis. alamat) dan simpan\n3. Buka Bucket Agunan',
       'Status agunan dan seluruh checklist tidak berubah.', 'S2CML-5905 AC: Edit Entitas tanpa ganti entitas'),
    tc(3, G2, 'Validasi ganti status Menikah → Tidak Menikah mengubah agunan milik pasangan menjadi Draft dan menghilangkan checklist Form Data Agunan & Bucket Agunan',
       'Positive', 'Critical',
       'Pemilik agunan = pasangan dari entitas yang statusnya diubah (mis. pasangan debitur, kategori pemilik 002 Pasangan Calon Debitur; atau pasangan penjamin). Entitas itu berstatus Menikah. Agunan Final, sudah dimapping ke suatu produk, dan Bucket Agunan lengkap (ada checklist).',
       '1. Buka Bucket Identitas dan Pengecekan\n2. Ubah status debitur (atau penjamin perseorangan) dari Menikah ke Tidak Menikah dan simpan; pasangannya hilang dari daftar entitas\n3. Buka Bucket Agunan\n4. Periksa status agunan, mapping produk, dan checklist',
       CHK, 'S2CML-5905 AC: Ganti status Menikah -> Tidak Menikah (Draft, mapping produk terlepas, checklist Form Data Agunan & Bucket Agunan hilang)'),
    tc(4, G2, 'Validasi hapus entitas pemilik agunan mengubah agunan menjadi Draft dan menghilangkan checklist Form Data Agunan & Bucket Agunan',
       'Positive', 'Critical',
       'Pemilik agunan = penjamin (perseorangan atau badan usaha) yang akan dihapus; pasangan debitur tidak bisa dihapus sendiri sehingga tidak dipakai di TC ini. Agunan Final, sudah dimapping ke suatu produk, dan Bucket Agunan lengkap (ada checklist).',
       '1. Buka Bucket Identitas dan Pengecekan\n2. Hapus penjamin pemilik agunan (beserta pasangannya bila perseorangan)\n3. Buka Bucket Agunan\n4. Periksa status agunan, mapping produk, dan checklist',
       CHK, 'S2CML-5905 AC: Hapus entitas (Draft, mapping produk terlepas, checklist Form Data Agunan & Bucket Agunan hilang)'),
    tc(5, G3, 'Validasi checklist Pengikatan Agunan ke Fasilitas hilang bila Struktur Kredit jadi tanpa agunan',
       'Positive', 'High',
       PEMILIK + 'Agunan satu-satunya yang terikat ke fasilitas; checklist Pengikatan ada.',
       '1. Hapus penjamin pemilik agunan (atau ganti status debitur Menikah → Tidak Menikah bila pemiliknya pasangan debitur)\n2. Buka Form Pengikatan Agunan ke Fasilitas / Struktur Kredit\n3. Periksa checklist',
       'Struktur Kredit tanpa agunan; checklist Pengikatan hilang.', 'S2CML-5905 AC: Form Pengikatan Agunan ke Fasilitas'),
    tc(6, G2, 'Validasi hapus entitas yang bukan pemilik agunan tidak mengubah agunan', 'Negative', 'High',
       'Ada entitas B yang bukan pemilik agunan mana pun. Agunan milik entitas A, status Final.',
       '1. Buka Bucket Identitas dan Pengecekan\n2. Hapus entitas B\n3. Buka Bucket Agunan',
       'Agunan milik entitas A tetap Final; checklist tidak berubah.', 'S2CML-5905 Negative (turunan AC: Hapus entitas)'),
    tc(7, G3, 'Validasi checklist Pengikatan tetap bila Struktur Kredit masih punya agunan lain', 'Negative', 'Medium',
       PEMILIK + 'Struktur Kredit punya agunan lain (milik entitas lain) yang terikat ke fasilitas.',
       '1. Hapus penjamin pemilik agunan pertama (atau ganti status debitur bila pemiliknya pasangan debitur)\n2. Buka Form Pengikatan Agunan ke Fasilitas / Struktur Kredit\n3. Periksa checklist',
       'Agunan pertama terlepas dari pengikatan; checklist Pengikatan tetap ada karena agunan lain masih terikat.', 'S2CML-5905 AC: Form Pengikatan Agunan ke Fasilitas (boundary)'),
]

H = ['Test Case ID', 'Tipe Debitur', 'Kelompok / Modul', 'Judul Skenario', 'Tipe', 'Prioritas',
     'Prekondisi', 'Langkah Pengujian', 'Expected Result', 'Referensi Sumber']
rows = [[c['id'], c['debtor'], c['group'], c['title'], c['type'], c['prio'],
         c['pre'], c['steps'], c['exp'], c['ref']] for c in cases]
base = 'tests/bucketIdentitas/S2CML-5905/TC_S2CML-5905_Edge_Cases_Bucket_Identitas'

with open(base + '.csv', 'w', newline='', encoding='utf-8-sig') as f:
    w = csv.writer(f); w.writerow(H); w.writerows(rows)

wb = openpyxl.Workbook(); ws = wb.active; ws.title = 'TC S2CML-5905'
ws.append(H)
for r in rows: ws.append(r)
for c in ws[1]:
    c.font = Font(bold=True, color='FFFFFF'); c.fill = PatternFill('solid', start_color='1F2937')
for row in ws.iter_rows():
    for c in row: c.alignment = Alignment(vertical='top', wrap_text=True)
for i, wd in enumerate([14, 14, 24, 45, 10, 10, 45, 45, 45, 28], 1):
    ws.column_dimensions[get_column_letter(i)].width = wd
ws.freeze_panes = 'A2'
wb.save(base + '.xlsx')
print(f'[OK] {len(cases)} TC -> {base}.csv / .xlsx')
