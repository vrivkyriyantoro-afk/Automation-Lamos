import { test, expect, Page, Locator } from '@playwright/test';
import 'dotenv/config';
import * as fs from 'fs';
import * as path from 'path';
import { LoginPage } from '../../../pages/base/LoginPage';

/**
 * S2CML-4981 - Auto Get Rekening by CIF (Cash Collateral, Step 2 Data Tambahan Agunan).
 * Hanya baca + isi form sampai Step 2. TIDAK ada Simpan / Lanjutkan / Kirim.
 * Sebelum run penuh: kosongkan manifest.jsonl, status.jsonl dan *.jpg di eviden/. Output: tests/bucketAgunan/S2CML-4981/eviden/ (jpg + manifest.jsonl + status.jsonl), dirakit ke .docx oleh
 * scripts/evidence/build_evidence_docx.py. Kotak merah HANYA bila defect. CIF di-mask pada screenshot.
 */
const APP = process.env.DEBITUR_TARGET || '01M4F7TNSCSHEDB5G3WTSP7HDY';
const TARGET_URL = `https://los-fe-lamos-sit.devs.banksinarmas.com/lamos/credit-application/${APP}/create?bucket=agunan&debtorType=individual`;
const CIF_1 = process.env.CIF_VALID_1!;
const CIF_2 = process.env.CIF_VALID_2!;
const DIR = path.join('tests', 'bucketAgunan', 'S2CML-4981', 'eviden');
const TC: Record<string, { case: string; expected: string }> = JSON.parse(fs.readFileSync(path.join(DIR, 'tc-data.json'), 'utf-8'));
const MANIFEST = path.join(DIR, 'manifest.jsonl');
const STATUS = path.join(DIR, 'status.jsonl');
let restrictCodeFieldSeen: boolean | undefined;

const ts = () => new Date().toLocaleString('sv-SE').replace('T', ' ');
const mask = (s: string) => s.replace(/\d{6,}/g, '<nomor>');

function status(tc: string, st: string, note: string) {
  fs.appendFileSync(STATUS, JSON.stringify({ tc, status: st, note }) + '\n');
}
function manifestOnly(tcId: string, step: string, expected: string, result: string) {
  fs.appendFileSync(MANIFEST, JSON.stringify({ file: '', case: TC[tcId].case, label: 'tanpa-screenshot', step, expected, result, url: '', ts: ts() }) + '\n');
}

const cifInput = (p: Page) => p.locator('input[name="cifOwner"], input[placeholder*="CIF" i]').first();
const combo = (p: Page) => p.locator('[role="combobox"][id^="cashAccountNumber"]').first();

async function cap(page: Page, tcId: string, label: string, step: string, o: { expected?: boolean; result?: string; defect?: boolean; targets?: Locator[]; scrollTo?: Locator } = {}) {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.waitForTimeout(500);
  const vis: Locator[] = [];
  for (const t of o.targets || []) if (await t.first().isVisible().catch(() => false)) vis.push(t.first());
  if (o.defect) for (const t of vis) await t.evaluate((el: HTMLElement) => { el.style.outline = '3px solid red'; el.style.outlineOffset = '2px'; }).catch(() => {});
  const st = o.scrollTo || vis[vis.length - 1];
  if (st) await st.first().evaluate((el: HTMLElement) => el.scrollIntoView({ block: 'center' })).catch(() => {});
  await page.waitForTimeout(400);
  await page.evaluate(([u, t]) => {
    const m = document.createElement('style'); m.id = '__mask'; m.textContent = 'input[name="cifOwner"]{-webkit-text-security:disc !important}'; document.head.appendChild(m);
    const d = document.createElement('div'); d.id = '__evidence_url';
    d.textContent = 'URL: ' + u + '   |   ' + t;
    d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483647;background:#111;color:#fff;font:12px monospace;padding:6px 10px;word-break:break-all';
    document.body.appendChild(d);
  }, [page.url(), ts()]);
  const seq = fs.readdirSync(DIR).filter((f) => f.endsWith('.jpg')).length + 1;
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const file = `${String(seq).padStart(2, '0')}-${slug(tcId)}-${slug(label)}.jpg`;
  await page.screenshot({ path: path.join(DIR, file), type: 'jpeg', quality: 90, fullPage: false });
  await page.evaluate(() => { document.getElementById('__evidence_url')?.remove(); document.getElementById('__mask')?.remove(); });
  if (o.defect) for (const t of vis) await t.evaluate((el: HTMLElement) => { el.style.outline = ''; }).catch(() => {});
  fs.appendFileSync(MANIFEST, JSON.stringify({ file, case: TC[tcId].case, label, step, expected: o.expected ? TC[tcId].expected : '', result: o.result || '', url: page.url(), ts: ts() }) + '\n');
}

async function navigateToStep2(page: Page, jenisText: string) {
  const btnTambah = page.getByRole('button', { name: /Agunan/ }).filter({ hasText: /^\s*Agunan\s*$/ }).first();
  await expect(btnTambah).toBeVisible({ timeout: 45000 });
  await btnTambah.click();
  await page.locator('div, button, span').filter({ hasText: /^Pilih jenis agunan$/ }).last().click();
  const listbox = page.locator('[role="listbox"]:visible, ul:visible').first();
  await listbox.locator('li button, li').first().waitFor({ timeout: 15000 });
  await listbox.locator('li button, li').filter({ hasText: new RegExp(jenisText, 'i') }).first().click();
  await page.locator('input[placeholder*="nomor" i]').first().fill('MODUL7_' + Date.now());
  const btnCari = page.locator('button:has-text("Cari")').first();
  await expect(btnCari).toBeEnabled({ timeout: 10000 });
  await btnCari.click();
  const btnAgunanBaru = page.locator('button, [role="button"]').filter({ hasText: /Agunan Baru/i }).first();
  await expect(btnAgunanBaru).toBeVisible({ timeout: 15000 });
  await btnAgunanBaru.click();
  await page.waitForTimeout(2000);
  const tab = page.locator('button, [role="tab"]').filter({ hasText: /Data tambahan agunan/i }).first();
  await expect(tab).toBeVisible({ timeout: 15000 });
  await tab.click();
  await page.waitForTimeout(1500);
}
async function openCashYa(page: Page, jenis: string) {
  await navigateToStep2(page, jenis);
  await page.locator('input[name="isCollateralStoredAtBsim"][value="true"]').check({ force: true });
  await page.waitForTimeout(800);
}
async function cek(page: Page, cif: string) {
  await cifInput(page).fill(cif);
  await page.locator('button').filter({ hasText: /^Cek$/i }).first().click();
  await expect(page.getByText(/^CIF ditemukan$/i)).toBeVisible({ timeout: 30000 });
}
async function openDropdown(page: Page) {
  await combo(page).scrollIntoViewIfNeeded();
  await combo(page).click();
  await page.waitForTimeout(800);
}
function optLocator(page: Page) {
  return page.locator('[role="listbox"]:visible [role="option"], [role="listbox"]:visible li');
}
async function optTexts(page: Page): Promise<string[]> {
  return (await optLocator(page).allInnerTexts()).map((t) => t.trim()).filter(Boolean);
}
const lines = (t: string) => t.split('\n').map((x) => x.trim()).filter(Boolean);
const fieldVal = (p: Page, name: string) => p.locator(`input[name="${name}"]`).first();

test.describe('S2CML-4981: Auto Get Rekening by CIF', () => {
  let cifBodies: any[] = [];
  const accReqs: { url: string; status?: number }[] = [];
  const cifReqs: string[] = [];

  test.beforeEach(async ({ page }) => {
    test.setTimeout(240000);
    cifBodies = []; accReqs.length = 0; cifReqs.length = 0;
    page.on('dialog', (d) => d.accept().catch(() => {}));
    page.on('request', (r) => { if (/\/v1\/cif\?/.test(r.url())) cifReqs.push(r.url()); });
    page.on('response', async (r) => {
      if (/\/v1\/cif\?/.test(r.url())) { try { cifBodies.push(await r.json()); } catch { /* abaikan */ } }
      if (/\/v1\/accounts\?/.test(r.url())) accReqs.push({ url: r.url(), status: r.status() });
    });
    const login = new LoginPage(page);
    await login.goto();
    await login.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!);
    await login.expectLoginSuccess();
    await page.goto(TARGET_URL, { waitUntil: 'domcontentloaded' });
    await page.setViewportSize({ width: 1600, height: 1000 }); // sebelum membuka dropdown, agar popup tidak tertutup saat screenshot
  });

  test('TC-4981-01', async ({ page }) => {
    test.skip(!CIF_1, 'CIF_VALID_1 kosong');
    await openCashYa(page, 'F15 - Setoran Jaminan');
    await cek(page, CIF_1);
    await cap(page, 'TC-4981-01', 'cif-ditemukan', 'Isi CIF_VALID_1, klik Cek hingga CIF ditemukan.', { targets: [page.getByText(/^CIF ditemukan$/i)] });
    await openDropdown(page);
    const texts = await optTexts(page);
    const accounts: any[] = cifBodies[cifBodies.length - 1]?.data?.accounts || [];
    restrictCodeFieldSeen = accounts.some((a) => 'postingRestrictCode' in a);
    fs.writeFileSync(path.join(DIR, '.obs01.json'), JSON.stringify({ n: accounts.length, seen: restrictCodeFieldSeen }));
    const rows = texts.map((t) => { const l = lines(t); return { main: l[0] || '', sub: l.slice(1).join(' ') }; });
    const patternOk = rows.length > 0 && rows.every((r) => /^\d+ - \S/.test(r.main));
    const catInMain = rows.length > 0 && rows.every((r) => accounts.some((a) => r.main === `${a.accountNumber} - ${a.accountType}`));
    const ownerInMain = rows.length > 0 && rows.every((r) => accounts.some((a) => r.main === `${a.accountNumber} - ${a.accountOwnerName}`));
    const ok = patternOk && catInMain;
    const subTypes = rows.map((r) => r.sub).join('; ');
    const result = ok
      ? 'Sesuai. Setiap opsi tampil [nomor rekening] - [kategori produk].'
      : `Tidak sesuai. ${rows.length} opsi tampil dengan teks utama "[nomor rekening] - ${ownerInMain ? 'nama pemilik rekening' : '(bukan kategori produk)'}", dan kategori produk ("${subTypes}") hanya tampil sebagai teks kecil di baris kedua, bukan setelah tanda " - ".`;
    await cap(page, 'TC-4981-01', 'dropdown-rekening', 'Buka dropdown "Rekening cash collateral" dan periksa teks setiap opsi.', { expected: true, result, defect: !ok, targets: [page.locator('[role="listbox"]:visible').last()] });
    status('TC-4981-01', ok ? 'PASSED' : 'FAILED', result);
    test.info().annotations.push({ type: ok ? 'passed' : 'defect', description: result });
  });

  const obs02: Record<string, string[]> = {};
  for (const [code, name] of [['F09', 'F09 - Giro'], ['F10', 'F10 - Tabungan'], ['F11', 'F11 - Deposito'], ['F15', 'F15 - Setoran Jaminan']]) {
    test(`TC-4981-02 ${code}`, async ({ page }) => {
      test.skip(!CIF_1, 'CIF_VALID_1 kosong');
      const f = path.join(DIR, '.obs02.json');
      const prev: Record<string, string[]> = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf-8')) : {};
      await openCashYa(page, name);
      const nl = String.fromCharCode(10);
      const base = new Set(await page.evaluate((n) => document.body.innerText.split(n).map((x) => x.trim()).filter(Boolean), nl));
      await cifInput(page).fill(CIF_1);
      const respP = page.waitForResponse((r) => /\/v1\/cif\?/.test(r.url()), { timeout: 30000 }).catch(() => null);
      await page.locator('button').filter({ hasText: /^Cek$/i }).first().click();
      const resp = await respP;
      await page.waitForTimeout(2500);
      const found = await page.getByText(/^CIF ditemukan$/i).isVisible().catch(() => false);
      let rows: string[];
      let notFoundMsg = '';
      if (found) {
        await openDropdown(page);
        rows = (await optTexts(page)).map((t) => lines(t).slice(1).join(' ') || lines(t)[0]);
      } else {
        const fresh = (await page.evaluate((n) => document.body.innerText.split(n).map((x) => x.trim()).filter(Boolean), nl)).filter((l) => !base.has(l));
        notFoundMsg = mask(fresh.join(' / ').slice(0, 150));
        rows = [`CIF tidak ditemukan (HTTP ${resp ? resp.status() : 'tanpa respons'}; teks di layar: ${notFoundMsg || 'tidak ada'}); dropdown rekening tidak tersedia`];
      }
      prev[code] = rows;
      fs.writeFileSync(f, JSON.stringify(prev));
      const isLast = code === 'F15';
      const step = code === 'F09' ? `Pilih jenis agunan ${name}, isi CIF_VALID_1, klik Cek, buka dropdown "Rekening cash collateral" dan periksa kategori produk.` : `Ulangi untuk jenis agunan ${name}.`;
      const f09Ok = code !== 'F09' || (rows.length > 0 && rows.every((r) => /giro/i.test(r)));
      const show = (c: string) => `[${(prev[c] || ['tidak dijalankan']).join('; ') || 'kosong'}]`;
      const result = `BLOCKED sebagian. Observasi dengan CIF_VALID_1: F09 menampilkan ${show('F09')} (hanya Giro: ${(prev.F09 || []).length && (prev.F09 || []).every((r) => /giro/i.test(r)) ? 'ya, sesuai' : 'tidak sesuai'}); F10 menampilkan ${show('F10')}; F11 menampilkan ${show('F11')}; F15 menampilkan ${show('F15')}. Asersi F10 dan F11 tidak dapat dibuktikan karena CIF_VALID_1 tidak punya rekening Tabungan/Deposito.`;
      await cap(page, 'TC-4981-02', `jenis-${code.toLowerCase()}`, step, { expected: isLast, result: isLast ? result : '', defect: !f09Ok, targets: [found ? page.locator('[role="listbox"]:visible').last() : cifInput(page), page.getByText(/CIF tidak ditemukan/i)] });
      if (isLast) status('TC-4981-02', 'BLOCKED', result);
    });
  }

  test('TC-4981-03', async () => {
    const o1 = fs.existsSync(path.join(DIR, '.obs01.json')) ? JSON.parse(fs.readFileSync(path.join(DIR, '.obs01.json'), 'utf-8')) : null;
    const note = !o1 || !o1.n ? 'respons inquiry CIF belum teramati' : o1.seen ? 'respons inquiry CIF memuat field postingRestrictCode' : `respons inquiry CIF (GET /v1/cif, ${o1.n} rekening) yang teramati pada TC-4981-01 tidak memuat field postingRestrictCode`;
    const result = `BLOCKED. Tidak ada rekening ber-postingRestrictCode di data SIT untuk CIF_VALID_1/2 (${note}); skenario intercept respons tidak dijalankan sesuai instruksi eksekusi. Data dibutuhkan: CIF dengan minimal satu rekening postingRestrictCode terisi.`;
    manifestOnly('TC-4981-03', 'Isi CIF, klik Cek, buka dropdown, cari rekening dengan postingRestrictCode.', TC['TC-4981-03'].expected, result);
    status('TC-4981-03', 'BLOCKED', result);
  });

  test('TC-4981-04', async ({ page }) => {
    test.skip(!CIF_1, 'CIF_VALID_1 kosong');
    await openCashYa(page, 'F15 - Setoran Jaminan');
    await cek(page, CIF_1);
    const inp = cifInput(page);
    const disabled = await inp.isDisabled();
    const before = await inp.inputValue();
    let typed = true;
    await inp.fill('1234567', { timeout: 2500 }).then(() => { typed = true; }, () => { typed = false; });
    await inp.pressSequentially('99', { timeout: 2000 }).catch(() => {});
    const after = await inp.inputValue();
    const ok = disabled && !typed && after === before;
    const result = ok ? 'Sesuai. Field "CIF pemilik agunan" disabled dan nilainya tidak berubah setelah dicoba diketik.' : `Tidak sesuai. disabled=${disabled}, bisa diketik=${typed}, nilai berubah=${after !== before}.`;
    await cap(page, 'TC-4981-04', 'cif-terkunci', 'Isi CIF valid dan klik Cek hingga ditemukan, periksa status field "CIF pemilik agunan", lalu coba ubah nilainya.', { expected: true, result, defect: !ok, targets: [inp, page.getByText(/^CIF ditemukan$/i)] });
    status('TC-4981-04', ok ? 'PASSED' : 'FAILED', result);
    test.info().annotations.push({ type: ok ? 'passed' : 'defect', description: result });
  });

  test('TC-4981-05', async ({ page }) => {
    test.skip(!CIF_1, 'CIF_VALID_1 kosong');
    await openCashYa(page, 'F15 - Setoran Jaminan');
    const inp = cifInput(page);
    await expect(inp).toBeEnabled();
    const n0 = cifReqs.length;
    await inp.click();
    await inp.pressSequentially(CIF_1, { delay: 30 });
    await page.waitForTimeout(500);
    const nTyping = cifReqs.length - n0;
    await page.getByText(/Informasi cash collateral/i).first().click().catch(() => {}); // pindah fokus ke area netral
    await page.keyboard.press('Tab').catch(() => {});
    await page.waitForTimeout(6000);
    const nBlur = cifReqs.length - n0;
    const found = await page.getByText(/^CIF ditemukan$/i).isVisible().catch(() => false);
    const cekBtn = page.locator('button').filter({ hasText: /^Cek$/i }).first();
    const cekEnabled = await cekBtn.isEnabled().catch(() => false);
    const result = `Observasi (tanpa kesimpulan deviasi AC, perlu keputusan BA). Setelah CIF diketik dan fokus dipindah tanpa klik Cek: request inquiry CIF terkirim ${nBlur} kali (saat mengetik: ${nTyping}); status "CIF ditemukan" ${found ? 'tampil' : 'tidak tampil'}; tombol Cek ${cekEnabled ? 'aktif' : 'tidak aktif'}. Kesimpulan teramati: inquiry ${nBlur > 0 ? 'terpicu saat blur/ubah nilai' : 'tidak terpicu saat blur, hanya lewat tombol Cek'}.`;
    await cap(page, 'TC-4981-05', 'setelah-blur', 'Isi field CIF dengan CIF_VALID_1, pindahkan fokus keluar tanpa klik Cek, lalu amati request jaringan dan tampilan.', { expected: true, result, targets: [inp, cekBtn] });
    status('TC-4981-05', 'OBSERVASI', result);
  });

  test('TC-4981-06', async () => {
    const result = 'BLOCKED. Tidak ada rekening Deposito (F11) pada CIF_VALID_1/2 (untuk jenis F11 inquiry CIF membalas "CIF tidak ditemukan" sehingga dropdown rekening tidak tersedia, lihat TC-4981-02). Data dibutuhkan: CIF dengan rekening Deposito aktif.';
    manifestOnly('TC-4981-06', 'Pilih satu rekening deposito pada dropdown dan amati request contract-detail serta field terkait.', TC['TC-4981-06'].expected, result);
    status('TC-4981-06', 'BLOCKED', result);
  });

  test('TC-4981-07', async ({ page }) => {
    test.skip(!CIF_1, 'CIF_VALID_1 kosong');
    await openCashYa(page, 'F09 - Giro');
    await cek(page, CIF_1);
    await openDropdown(page);
    const opts = await optTexts(page);
    const giroIdx = opts.findIndex((t) => /giro/i.test(t));
    expect(giroIdx, 'Tidak ada rekening Giro pada F09').toBeGreaterThanOrEqual(0);
    const chosen = lines(opts[giroIdx])[0];
    const chosenNo = chosen.split(' - ')[0];
    const n0 = accReqs.length;
    await optLocator(page).nth(giroIdx).click();
    await page.waitForTimeout(4000);
    const calls = accReqs.slice(n0);
    const calledWithAcc = calls.some((c) => c.url.includes(chosenNo));
    const names = ['collateralAmount', 'interestRate', 'periodStart', 'periodEnd'];
    const info: string[] = [];
    let allEnabled = true, allFilled = true;
    for (const n of names) {
      const f = fieldVal(page, n);
      if (!(await f.count())) { info.push(`${n}: tidak ada`); continue; }
      const dis = await f.isDisabled(); const v = await f.inputValue();
      if (dis) allEnabled = false; if (!v) allFilled = false;
      info.push(`${n}: ${dis ? 'disabled' : 'editable'}, ${v ? 'terisi' : 'kosong'}`);
    }
    const hasLbl = async (re: RegExp) => (await page.getByText(re).count()) > 0;
    const lblInfo = `Automatic Roll Over (ARO): ${(await hasLbl(/Automatic Roll Over|^ARO$/)) ? 'ada' : 'tidak ada di form'}; Tipe blokir: ${(await hasLbl(/^Tipe blokir/i)) ? 'ada' : 'tidak ada di form'}; Alasan blokir: ${(await hasLbl(/^Alasan blokir/i)) ? 'ada' : 'tidak ada di form'}`;
    await cap(page, 'TC-4981-07', 'giro-terpilih', 'Pilih satu rekening Giro pada dropdown dan amati request detail akun.', { targets: [combo(page)] });
    // Ubah nilai pada field (hanya di form, tidak disimpan)
    const nom = fieldVal(page, 'collateralAmount');
    const nomBefore = await nom.inputValue();
    await nom.fill('12345').catch(() => {});
    await nom.blur().catch(() => {});
    const nomAfter = await nom.inputValue();
    const changed = nomAfter !== nomBefore && nomAfter.replace(/\D/g, '') === '12345';
    const ok = calledWithAcc && allEnabled && allFilled && changed;
    const result = `${ok ? 'Sesuai (bagian Giro)' : 'Tidak sesuai (bagian Giro)'}. Request detail akun (GET /v1/accounts?accountNumber=...&jenisAgunanCode=F09) ${calledWithAcc ? 'dipanggil dengan nomor rekening terpilih' : 'TIDAK terdeteksi dengan nomor rekening terpilih'} (${calls.length}x, status ${calls.map((c) => c.status).join(',') || '-'}); ${info.join('; ')}; nilai Nominal ${changed ? 'dapat' : 'TIDAK dapat'} diubah manual. Label pada form F09: ${lblInfo}. Bagian Tabungan BLOCKED: CIF_VALID_1/2 tidak punya rekening Tabungan.`;
    await cap(page, 'TC-4981-07', 'field-giro-diedit', 'Periksa field hasil service dan ubah nilainya secara manual.', { expected: true, result, defect: !ok, targets: [nom, fieldVal(page, 'interestRate'), fieldVal(page, 'periodStart')] });
    status('TC-4981-07', ok ? 'PASSED (Giro) / Tabungan BLOCKED' : 'FAILED (Giro) / Tabungan BLOCKED', result);
    test.info().annotations.push({ type: ok ? 'passed' : 'defect', description: result });
  });

  test('TC-4981-08', async ({ page }) => {
    test.skip(!CIF_1, 'CIF_VALID_1 kosong');
    await openCashYa(page, 'F09 - Giro');
    await cek(page, CIF_1);
    let fail = true;
    await page.route(/\/v1\/accounts\?/, (r) => (fail ? r.fulfill({ status: 500, contentType: 'application/json', body: '{"errorMessage":"simulated failure"}' }) : r.continue()));
    await openDropdown(page);
    const opts = await optTexts(page);
    const giroIdx = Math.max(0, opts.findIndex((t) => /giro/i.test(t)));
    const bodyLines = () => page.evaluate(() => document.body.innerText.split(String.fromCharCode(10)).map((x) => x.trim()).filter(Boolean));
    const baseline = new Set(await bodyLines());
    const n0 = accReqs.length;
    await optLocator(page).nth(giroIdx).click();
    const msgRe = /gagal|kesalahan|error|coba lagi|tidak dapat|masalah|layanan|integrasi|koneksi/i;
    let newLines: string[] = [];
    for (let i = 0; i < 15; i++) {
      await page.waitForTimeout(400);
      newLines = (await bodyLines()).filter((l) => !baseline.has(l) && !/^\d+ - /.test(l));
      if (newLines.some((l) => msgRe.test(l))) break;
    }
    const msgLines = newLines.filter((l) => msgRe.test(l));
    const msgShown = msgLines.length > 0;
    const msgText = mask(msgLines.join(' / ').slice(0, 200));
    const msgLoc = msgShown ? page.getByText(msgLines[0], { exact: false }).first() : page.getByText(/__tidak_ada_pesan__/);
    await cap(page, 'TC-4981-08', 'service-gagal', 'Pilih satu rekening pada dropdown saat service Get Detail Account disimulasikan error 500 (intercept), lalu amati respons sistem.', { targets: [msgLoc, combo(page)] });
    await page.waitForTimeout(10000);
    const failedCalls = accReqs.slice(n0).filter((c) => c.status === 500).length;
    const nom = fieldVal(page, 'collateralAmount');
    const during = await nom.inputValue().catch(() => '');
    const retried = failedCalls > 1;
    const otherNew = mask(newLines.filter((l) => !msgRe.test(l)).join(' / ').slice(0, 160));
    // Pulihkan service
    fail = false;
    await page.waitForTimeout(8000);
    const afterAuto = await nom.inputValue().catch(() => '');
    let recovered = !!afterAuto && afterAuto !== during;
    let how = 'otomatis (retry FE)';
    if (!recovered) {
      await openDropdown(page);
      const o2 = await optTexts(page);
      const other = o2.findIndex((t, i) => i !== giroIdx);
      await optLocator(page).nth(other >= 0 ? other : 0).click();
      await page.waitForTimeout(4000);
      recovered = !!(await nom.inputValue().catch(() => ''));
      how = 'tidak otomatis; terisi setelah rekening dipilih ulang manual';
    }
    const ok = msgShown && retried && recovered;
    const result = `${ok ? 'Sesuai' : 'Tidak sesuai'}. Dengan service Get Detail Account disimulasikan 500: pesan ${msgShown ? `tampil ("${msgText}")` : 'TIDAK tampil'}; teks baru lain yang muncul: ${otherNew || 'tidak ada'}; request gagal terkirim ${failedCalls}x dalam +-16 detik (${retried ? 'ada retry otomatis' : 'tidak ada retry otomatis'}); setelah service dipulihkan field ${recovered ? 'terisi (' + how + ')' : 'tetap kosong'}.`;
    await cap(page, 'TC-4981-08', 'setelah-pulih', 'Pulihkan service dan amati hasilnya.', { expected: true, result, defect: !ok, targets: [nom, combo(page)] });
    status('TC-4981-08', ok ? 'PASSED' : 'FAILED', result);
    test.info().annotations.push({ type: ok ? 'passed' : 'defect', description: result });
  });

  test('TC-4981-09', async ({ page }) => {
    test.skip(!CIF_2, 'CIF_VALID_2 kosong');
    await openCashYa(page, 'F09 - Giro');
    await cek(page, CIF_2);
    await openDropdown(page);
    const opts = await optTexts(page);
    const typeOf = (t: string) => lines(t).slice(1).join(' ');
    const idx = opts.map((t, i) => i).filter((i) => /giro/i.test(typeOf(opts[i])));
    if (idx.length < 2) {
      const result = `BLOCKED. CIF_VALID_1/2 tidak memiliki dua rekening sejenis pada F09 (CIF_VALID_2 menampilkan ${opts.length} rekening, Giro: ${idx.length}). Data dibutuhkan: CIF dengan minimal dua rekening sejenis berbeda nilai.`;
      manifestOnly('TC-4981-09', 'Pilih rekening pertama, catat nilai, pilih rekening kedua, bandingkan.', TC['TC-4981-09'].expected, result);
      status('TC-4981-09', 'BLOCKED', result);
      return;
    }
    const nm = ['collateralAmount', 'interestRate', 'periodStart', 'periodEnd'];
    const read = async () => { const o: string[] = []; for (const n of nm) o.push(await fieldVal(page, n).inputValue().catch(() => '')); return o; };
    const n0 = accReqs.length;
    await optLocator(page).nth(idx[0]).click();
    await page.waitForTimeout(4000);
    const v1 = await read();
    await cap(page, 'TC-4981-09', 'rekening-pertama', 'Catat nilai Nominal, Bunga, dan Periode dari rekening pertama.', { targets: [fieldVal(page, 'collateralAmount'), fieldVal(page, 'interestRate'), fieldVal(page, 'periodStart')] });
    await openDropdown(page);
    await optLocator(page).nth(idx[1]).click();
    await page.waitForTimeout(4000);
    const v2 = await read();
    const calls = accReqs.slice(n0);
    const differ = v1.join('|') !== v2.join('|');
    if (!differ) {
      const result = `BLOCKED. Dua rekening Giro CIF_VALID_2 memiliki nilai detail identik (${calls.length} request detail akun), sehingga pembaruan tidak dapat dibedakan dari sisa data. Data dibutuhkan: dua rekening sejenis dengan nilai berbeda.`;
      await cap(page, 'TC-4981-09', 'rekening-kedua', 'Pilih rekening kedua pada dropdown dan bandingkan nilai field.', { expected: true, result, targets: [fieldVal(page, 'collateralAmount')] });
      status('TC-4981-09', 'BLOCKED', result);
      return;
    }
    const ok = calls.length >= 2;
    const result = `${ok ? 'Sesuai' : 'Tidak sesuai'}. Setelah rekening kedua dipilih, request detail akun terkirim ${calls.length}x dan nilai field berubah dari rekening pertama (Nominal ${v1[0]} -> ${v2[0]}, Bunga ${v1[1]} -> ${v2[1]}, Periode mulai ${v1[2]} -> ${v2[2]}, Periode akhir ${v1[3]} -> ${v2[3]}).`;
    await cap(page, 'TC-4981-09', 'rekening-kedua', 'Pilih rekening kedua pada dropdown dan bandingkan nilai field.', { expected: true, result, defect: !ok, targets: [fieldVal(page, 'collateralAmount'), fieldVal(page, 'interestRate'), fieldVal(page, 'periodStart')] });
    status('TC-4981-09', ok ? 'PASSED' : 'FAILED', result);
    test.info().annotations.push({ type: ok ? 'passed' : 'defect', description: result });
  });
});
