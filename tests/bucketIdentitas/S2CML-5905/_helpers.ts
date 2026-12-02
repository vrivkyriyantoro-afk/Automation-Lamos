import { Page, expect } from '@playwright/test';
import 'dotenv/config';
import * as fs from 'fs';
import * as path from 'path';
import { LoginPage } from '../../../pages/base/LoginPage';
import { CreditApplicationForm } from '../../../pages/base/BucketSection';

export const APP = process.env.DEBITUR_TARGET || '01M86D9V7VSGWYPHT7TMR3RJ7G';
export const DIR = path.join('tests', 'bucketIdentitas', 'S2CML-5905', 'eviden');
export const VIEWPORT = { width: 1366, height: 2400 };
const BASE = (process.env.BASE_URL || 'https://los-fe-lamos-sit.devs.banksinarmas.com/').replace(/\/?$/, '/');

/** Login SSO tahan flake: kadang tombol Login terklik sebelum JS hidrasi (form terkirim GET ke /login/form?...). Ulangi dari awal. */
export async function robustLogin(page: Page) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const login = new LoginPage(page);
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
    if (!/access-sit|auth-broker|kratos/i.test(page.url())) return; // sesi masih aktif
    await expect(login.usernameInput).toBeVisible({ timeout: 30000 });
    await page.waitForTimeout(2500); // beri waktu hidrasi
    await login.usernameInput.fill(process.env.LAMOS_USERNAME!);
    await login.passwordInput.fill(process.env.LAMOS_PASSWORD!);
    await login.loginButton.click();
    const ok = await expect(page).not.toHaveURL(/.*(access-sit|auth-broker|kratos).*/i, { timeout: 45000 }).then(() => true).catch(() => false);
    if (ok) return;
    console.warn(`[login] percobaan ${attempt + 1} gagal, ulangi`);
  }
  throw new Error('Login SSO gagal setelah 5 percobaan');
}

/** Buka bucket + ciutkan sidebar + viewport tetap (aturan eviden S2CML-5905). */
export async function bukaBucket(page: Page, bucket: 'identitas_pengecekan' | 'agunan') {
  await page.setViewportSize(VIEWPORT);
  await new CreditApplicationForm(page).goto(APP, bucket);
  await ciutkanSidebar(page);
  await page.waitForTimeout(bucket === 'agunan' ? 8000 : 5000);
}

export async function ciutkanSidebar(page: Page) {
  const btn = page.getByRole('button', { name: 'Ciutkan sidebar' });
  if (await btn.isVisible({ timeout: 5000 }).catch(() => false)) {
    await btn.click();
    // Sidebar yang diciutkan melebar lagi saat kursor di atasnya (hover): pindahkan kursor ke area konten.
    await page.mouse.move(1000, 1500);
    await page.waitForTimeout(1500);
  }
}

export async function pindahBucket(page: Page, bucket: 'identitas_pengecekan' | 'agunan') {
  await new CreditApplicationForm(page).openBucket(bucket);
  await ciutkanSidebar(page);
  await page.waitForTimeout(bucket === 'agunan' ? 8000 : 4000);
}

export const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

export interface SnapAgunan {
  daftarFinal: number; draf: number; statusDataAgunan: string; statusPengikatan: string;
  tab: Record<string, boolean>; produk: number; belumDijamin: number; totalAppraisal: string;
  textData: string; textPengikatan: string;
}

async function ekspansiDetail(page: Page) {
  const toggles = page.getByText('Tampilkan informasi lengkap', { exact: true });
  const n = await toggles.count();
  for (let k = 0; k < n; k++) { await toggles.nth(0).click().catch(() => {}); await page.waitForTimeout(600); }
  await page.waitForTimeout(800);
}

/** Baca kondisi Bucket Agunan (read-only) dan ambil screenshot pendukung `${prefix}-data.png` dan `${prefix}-pengikatan.png`. Berakhir di halaman Pengikatan. */
export async function bacaAgunan(page: Page, prefix: string): Promise<SnapAgunan> {
  const TAB: Record<string, string> = { 'Identitas dan Pengecekan': 'identitas_pengecekan', 'Struktur Kredit': 'struktur_kredit', 'Data Usaha': 'data_usaha', 'Penilaian Kelayakan': 'penilaian_kelayakan', 'Agunan': 'agunan' };
  await page.locator('button').filter({ hasText: 'Data Agunan' }).first().click().catch(() => {});
  await page.waitForTimeout(2000);
  await ekspansiDetail(page);
  const body = norm(await page.locator('body').innerText());
  const n = (re: RegExp) => Number(body.match(re)?.[1] ?? 0);
  const sidebar = async (nama: string) => norm(await page.locator('button').filter({ hasText: nama }).first().innerText()).replace(nama, '').trim();
  const tab: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(TAB)) tab[k] = (await page.locator(`[role="tab"][id="${v}"] svg`).count()) > 0;
  const statusDataAgunan = await sidebar('Data Agunan');
  const daftarFinal = n(/Daftar agunan \((\d+)\)/), draf = n(/Draf agunan \((\d+)\)/);
  await capPendukung(page, `${prefix}-data.png`);
  await page.getByText('Pengikatan agunan ke fasilitas', { exact: true }).first().click();
  await page.waitForTimeout(3500);
  const statusPengikatan = await sidebar('Pengikatan agunan ke fasilitas');
  const pb = norm(await page.locator('body').innerText());
  await capPendukung(page, `${prefix}-pengikatan.png`);
  return {
    daftarFinal, draf, statusDataAgunan, statusPengikatan, tab,
    produk: (pb.match(/Produk\s*:/g) || []).length, belumDijamin: (pb.match(/Belum dijamin/g) || []).length,
    totalAppraisal: pb.match(/Total nilai appraisal yang dapat diagunkan\s*(Rp\S*\s*[\d.]+|Masih menunggu nilai final|Rp-)/)?.[1] ?? '?',
    textData: body, textPengikatan: pb,
  };
}

export async function klikDataAgunan(page: Page) {
  await page.locator('button').filter({ hasText: 'Data Agunan' }).first().click();
  await page.waitForTimeout(3000);
}

export function bandingkan(a: SnapAgunan, b: SnapAgunan): string[] {
  const d: string[] = [];
  for (const k of ['daftarFinal', 'draf', 'statusDataAgunan', 'statusPengikatan', 'produk', 'belumDijamin', 'totalAppraisal'] as const)
    if (a[k] !== b[k]) d.push(`${k}: ${a[k]} -> ${b[k]}`);
  for (const k of Object.keys(a.tab)) if (a.tab[k] !== b.tab[k]) d.push(`tab ${k}: ${a.tab[k]} -> ${b.tab[k]}`);
  if (a.textData !== b.textData) d.push('teks halaman Data Agunan (termasuk detail agunan) BERBEDA');
  if (a.textPengikatan !== b.textPengikatan) d.push('teks halaman Pengikatan BERBEDA');
  return d;
}

// ---------------------------------------------------------------- eviden
const ts = () => new Date().toLocaleString('sv-SE');
export function initEviden() { fs.mkdirSync(DIR, { recursive: true }); }

export async function cap(page: Page, file: string, o: { tc: string; step: string; label: string; expected?: string; result?: string; fullPage?: boolean; scrollTo?: import('@playwright/test').Locator }) {
  await page.setViewportSize(VIEWPORT);
  if (o.scrollTo) await o.scrollTo.first().evaluate((el: HTMLElement) => el.scrollIntoView({ block: 'start' })).catch(() => {});
  if (o.scrollTo) await page.evaluate(() => window.scrollBy(0, -140));
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(DIR, file), fullPage: o.fullPage ?? false });
  fs.appendFileSync(path.join(DIR, 'manifest.jsonl'), JSON.stringify({
    file, case: o.tc, label: o.label, step: o.step, expected: o.expected || '', result: o.result || '', url: page.url(), ts: ts(),
  }) + '\n');
}
/** Screenshot pendukung (sebelum/sesudah) tanpa masuk manifest. */
export async function capPendukung(page: Page, file: string, fullPage = false) {
  await page.setViewportSize(VIEWPORT);
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(DIR, file), fullPage });
}
