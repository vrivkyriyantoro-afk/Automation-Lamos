"""Bandingkan TC di Google Doc (hasil baca konektor Docs) dengan CSV TC di repo. READ-ONLY.

Cara pakai:
  1. Minta Claude membaca Doc dengan read_doc; hasilnya tersimpan sebagai file JSON (path tertera di hasil).
  2. python scripts/export-tc/sync_from_doc.py <file_json_doc> [--story 5445 4889 ...] [--out laporan.md]

Skrip hanya melaporkan beda; tidak mengubah CSV, XLSX, maupun Doc.
Acuan: Doc dianggap final (Doc menang atas CSV).

Yang dibandingkan per TC: ID, Judul Skenario, Expected Result.
Tab Doc dipetakan ke story lewat pola "S2CML-<4 digit>" pada judul tab; CSV dicari di
tests/**/TC_S2CML-<story>_*.csv.
"""
import argparse
import csv
import difflib
import glob
import json
import os
import re
import sys

sys.stdout.reconfigure(encoding='utf-8')

TC_RE = re.compile(r'^\W*[A-Za-z]?TC\s*-?\s*(\d{4})\s*-?\s*(\d{1,3})\s+(.*)$', re.S)
LABEL_RE = re.compile(r'^(perorangan|perseorangan|peorangan|badan\s*usaha|f\d{2})$', re.I)
SIMILAR = 0.90


def norm(s):
    s = s.lower().replace('*', '')
    s = re.sub(r'[^\w\s]', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


def para_text(el):
    p = el.get('paragraph')
    if not p:
        return None
    return ''.join(x.get('textRun', {}).get('content', '') for x in p.get('elements', [])).strip()


def tab_story(title):
    m = re.search(r'S2CML\s*-\s*(\d{4})', title, re.I)
    return m.group(1) if m else None


def parse_tab(tab):
    """Kembalikan {id: {'title':..., 'expected':...}} dari satu tab Doc."""
    out = {}
    cur = None
    for el in tab['documentTab']['body']['content']:
        t = para_text(el)
        if not t:
            continue
        m = TC_RE.match(t)
        if m:
            cur = f'TC-{m.group(1)}-{int(m.group(2)):02d}'
            out[cur] = {'title': m.group(3).strip(), 'expected': None}
            continue
        if cur is None or LABEL_RE.match(t):
            continue
        if out[cur]['expected'] is None:
            out[cur]['expected'] = t
        out[cur]['expected_all'] = (out[cur].get('expected_all') or '') + ' ' + t
        # Pecah juga pada pemisah baris-lunak Doc (\x0b) agar tiap baris jadi satu unit
        out[cur].setdefault('paras', []).extend(x.strip() for x in re.split(r'[\x0b\n]+', t) if x.strip())
    return out


def load_csv(story):
    files = [f for f in glob.glob(f'tests/**/TC_S2CML-{story}_*.csv', recursive=True)]
    if not files:
        return None, None
    rows = {}
    with open(files[0], encoding='utf-8-sig') as f:
        for r in csv.DictReader(f):
            rows[r['Test Case ID'].strip()] = {'title': r['Judul Skenario'].strip(), 'expected': r['Expected Result'].strip()}
    return files[0], rows


def same(a, b):
    """Ketat: sama persis setelah normalisasi (huruf kecil, tanda baca, spasi).
    Teks yang hanya 'termuat' di teks lain TIDAK dianggap sama."""
    na, nb = norm(a or ''), norm(b or '')
    if na == nb:
        return True, 1.0
    return False, difflib.SequenceMatcher(None, na, nb).ratio()


def same_expected(paras, csv_text):
    """CSV expected harus sama dengan 1..n paragraf awal Doc (n boleh semua).
    Paragraf sisa di Doc dianggap label/keterangan screenshot, bukan expected."""
    target = norm(csv_text or '')
    acc = ''
    best = 0.0
    for p in paras:
        acc = (acc + ' ' + p).strip()
        if norm(acc) == target:
            return True, 1.0
        best = max(best, difflib.SequenceMatcher(None, norm(acc), target).ratio())
    return False, best


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('doc_json')
    ap.add_argument('--story', nargs='*', help='batasi ke story tertentu, mis. 5445 4889')
    ap.add_argument('--out', help='simpan laporan markdown')
    a = ap.parse_args()

    raw = json.load(open(a.doc_json, encoding='utf-8'))
    doc = raw.get('content', raw)
    lines = [f"# Perbandingan Doc vs CSV ({doc.get('title', '')})", f"Revisi Doc: {doc.get('revisionId', '-')}", '']
    total_diff = 0
    for tab in doc.get('tabs', []):
        title = tab['tabProperties']['title']
        story = tab_story(title)
        if not story or (a.story and story not in a.story):
            continue
        d = parse_tab(tab)
        path, c = load_csv(story)
        lines.append(f'## S2CML-{story} (tab "{title.strip()}")')
        if c is None:
            lines += [f'- CSV tidak ditemukan di tests/**/TC_S2CML-{story}_*.csv. TC di Doc: {len(d)}', '']
            continue
        lines.append(f'- TC di Doc: {len(d)} | TC di CSV: {len(c)} | CSV: {path.replace(os.sep, "/")}')
        only_doc = [i for i in d if i not in c]
        only_csv = [i for i in c if i not in d]
        diffs = []
        for i in d:
            if i not in c:
                continue
            ok_t, rt = same(d[i]['title'], c[i]['title'])
            if not ok_t:
                diffs.append(f'- {i} JUDUL beda (mirip {rt:.0%})\n    Doc: {d[i]["title"]}\n    CSV: {c[i]["title"]}')
            if d[i]['expected']:
                ok_e, re_ = same_expected(d[i].get('paras', []), c[i]['expected'])
                if not ok_e:
                    diffs.append(f'- {i} EXPECTED beda (mirip {re_:.0%})\n    Doc: {d[i]["expected"][:220]}\n    CSV: {c[i]["expected"][:220]}')
        if only_doc:
            lines.append('- Hanya di Doc: ' + ', '.join(only_doc))
        if only_csv:
            lines.append('- Hanya di CSV: ' + ', '.join(only_csv))
        lines += diffs
        n = len(only_doc) + len(only_csv) + len(diffs)
        total_diff += n
        if n == 0:
            lines.append('- SAMA: tidak ada beda ID, judul, atau expected.')
        lines.append('')
    lines.append(f'Total temuan beda: {total_diff}')
    text = '\n'.join(lines)
    print(text)
    if a.out:
        open(a.out, 'w', encoding='utf-8').write(text + '\n')


if __name__ == '__main__':
    main()
