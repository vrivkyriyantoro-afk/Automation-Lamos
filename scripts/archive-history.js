#!/usr/bin/env node
/**
 * Rotasi riwayat: simpan N entri terbaru di PROJECT_HISTORY.md, pindahkan sisanya ke docs/history/<tahun-bulan>.md.
 * Tujuan: PROJECT_HISTORY.md tetap kecil (hemat token). Entri lama tidak dihapus, hanya diarsipkan.
 *
 *   npm run history:archive            # rotasi (default simpan 10 entri)
 *   npm run history:archive -- --keep=8
 *   npm run history:archive -- --check # tanpa menulis; exit 1 bila entri > batas (untuk CI/hook)
 *
 * Format entri: judul diawali "### YYYY-MM-DD — ..." dan entri terbaru di paling atas.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const FILE = path.join(ROOT, 'PROJECT_HISTORY.md');
const ARCHIVE_DIR = path.join(ROOT, 'docs', 'history');
const CHECK = process.argv.includes('--check');
const keepArg = process.argv.find((a) => a.startsWith('--keep='));
const KEEP = keepArg ? Number(keepArg.split('=')[1]) : 10;

const raw = fs.readFileSync(FILE, 'utf8');
const NL = raw.includes('\r\n') ? '\r\n' : '\n';
const lines = raw.replace(/\r\n/g, '\n').split('\n');
const DATE = /^### (\d{4}-\d{2}-\d{2}) /;

const first = lines.findIndex((l) => DATE.test(l));
if (first === -1) {
  console.log('Tidak ada entri bertanggal. Tidak ada yang dilakukan.');
  process.exit(0);
}
const header = lines.slice(0, first);
const entries = [];
for (const l of lines.slice(first)) {
  if (DATE.test(l)) entries.push([l]);
  else entries[entries.length - 1].push(l);
}
entries.forEach((e) => {
  while (e.length && ['', '---'].includes(e[e.length - 1].trim())) e.pop();
});

if (entries.length <= KEEP) {
  console.log(`OK: ${entries.length} entri (batas ${KEEP}).`);
  process.exit(0);
}
const old = entries.slice(KEEP);
if (CHECK) {
  console.error(`PROJECT_HISTORY.md punya ${entries.length} entri (batas ${KEEP}). Jalankan: npm run history:archive`);
  process.exit(1);
}

// kelompokkan per bulan, tulis ke arsip (entri baru diletakkan di atas entri arsip yang sudah ada)
const byMonth = {};
for (const e of old) (byMonth[e[0].match(DATE)[1].slice(0, 7)] ||= []).push(e);
fs.mkdirSync(ARCHIVE_DIR, { recursive: true });
for (const [month, list] of Object.entries(byMonth)) {
  const file = path.join(ARCHIVE_DIR, `${month}.md`);
  const head = [`# Arsip riwayat ${month}`, '', '> Arsip entri PROJECT_HISTORY, terbaru di atas. Jangan dibaca penuh; cari dengan grep.', ''];
  let existing = [];
  if (fs.existsSync(file)) {
    const ex = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split('\n');
    const i = ex.findIndex((l) => DATE.test(l));
    existing = i === -1 ? [] : ex.slice(i);
  }
  const have = new Set(existing.filter((l) => DATE.test(l)));
  const fresh = list.filter((e) => !have.has(e[0]));
  const body = fresh.flatMap((e) => [...e, '']);
  fs.writeFileSync(file, [...head, ...body, ...existing].join('\n').replace(/\n/g, NL));
  console.log(`Arsip ${month}: +${fresh.length} entri`);
}

const kept = entries.slice(0, KEEP).flatMap((e) => [...e, '']);
fs.writeFileSync(FILE, [...header, ...kept].join('\n').replace(/\n+$/, '\n').replace(/\n/g, NL));
console.log(`PROJECT_HISTORY.md: simpan ${KEEP} entri, arsipkan ${old.length}.`);
