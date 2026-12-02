import { test, expect, Page } from '@playwright/test';
import 'dotenv/config';
import { LoginPage } from '../../../pages/base/LoginPage';
import { CreditApplicationForm } from '../../../pages/base/BucketSection';
import { DataPenjaminForm, toDisplayDate } from '../../../pages/buckets/identitas/PenjaminForms';

/**
 * Ganti identitas penjamin/pasangan yang kena daftar hitam DHN SETELAH pengecekan (form terkunci).
 * Tiap field terkunci punya ikon pensil -> dialog "Edit data ini? ... harus melakukan pengecekan ulang"
 * -> "Lanjutkan Edit". Spec ini mengonfirmasi dialog itu (diizinkan user), TAPI TIDAK menekan Cek Ulang /
 * Lanjutkan / Kirim.
 *   Kartu #1: penjamin TEGAR JATI WICAKSONO -> HARIS FADILLAH ; pasangan NENDEN NUGRAHA -> MUNAWAROH
 *   Kartu #2: penjamin ERIN -> HENI MARTINI (pasangan RENALDY tetap, sudah lolos)
 * Gender/status kawin/tempat lahir/alamat/file KTP tidak diubah (sama dengan data lama). NPWP = NIK.
 * Env: APPLICATION_ID_PENJAMIN_LP.
 */
const APPLICATION_ID = process.env.APPLICATION_ID_PENJAMIN_LP!;

interface Ganti { nik: string; nama: string; lahir: string; ibu: string; hp: string }
const P = 'personalGuarantee';
const GANTI: { index: number; prefix: string; d: Ganti }[] = [
  { index: 0, prefix: P, d: { nik: '3212242305830001', nama: 'HARIS FADILLAH', lahir: '1983-05-23', ibu: 'TUMINAH', hp: '08878811017' } },
  { index: 0, prefix: `${P}.spouse`, d: { nik: '3209244711730001', nama: 'MUNAWAROH', lahir: '1973-11-07', ibu: 'SUTIAH', hp: '081327595765' } },
  { index: 1, prefix: P, d: { nik: '3215016509790002', nama: 'HENI MARTINI', lahir: '1979-09-25', ibu: 'NENDEN MARIA', hp: '08878811019' } },
];

/** Buka kunci field: klik pensil terdekat + "Lanjutkan Edit" bila dialog muncul. */
async function unlock(page: Page, name: string, index: number) {
  const el = page.locator(`input[name="${name}"]`).nth(index);
  await el.scrollIntoViewIfNeeded();
  if (!(await el.isDisabled())) return;
  const dialog = page.getByText('Edit data ini?');
  for (let level = 1; level <= 5; level++) {
    const btn = el.locator(`xpath=ancestor::*[.//button][${level}]`).locator('button').last();
    if (!(await btn.count())) continue;
    await btn.click({ timeout: 5000 }).catch(() => {});
    if (await dialog.isVisible({ timeout: 2000 }).catch(() => false)) {
      // tombol dialog tanpa accessible name (gotcha bucket Identitas) -> CSS + teks
      await page.locator('button:visible', { hasText: /^\s*Lanjutkan Edit\s*$/ }).click({ timeout: 10000 });
      await dialog.waitFor({ state: 'hidden', timeout: 10000 });
      break;
    }
    await page.keyboard.press('Escape').catch(() => {});
  }
  await expect(el, `${name}[${index}] harus terbuka setelah Edit`).toBeEnabled({ timeout: 10000 });
}

async function setText(page: Page, name: string, index: number, value: string) {
  await unlock(page, name, index);
  await page.locator(`input[name="${name}"]`).nth(index).fill(value);
}

async function setDate(page: Page, name: string, index: number, iso: string) {
  await unlock(page, name, index);
  const el = page.locator(`input[name="${name}"]`).nth(index);
  await el.click();
  await el.fill(toDisplayDate(iso));
  await el.press('Enter');
  await el.press('Escape').catch(() => {});
  await el.press('Tab').catch(() => {});
}

test('Ganti identitas penjamin/pasangan kena DHN', async ({ page }) => {
  test.setTimeout(10 * 60 * 1000);
  page.on('response', async r => {
    const m = r.request().method();
    if (/forms\/data_penjamin/.test(r.url()) && m !== 'GET') {
      console.log(`[NET] ${m} ${r.status()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`);
      if (r.status() >= 400) {
        console.log('[NET] body respons:', (await r.text().catch(() => '')).slice(0, 800));
        console.log('[NET] body request:', (r.request().postData() || '').slice(0, 1500));
      }
    }
  });
  const login = new LoginPage(page);
  await login.goto();
  await login.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!);
  await login.expectLoginSuccess();

  await new CreditApplicationForm(page).goto(APPLICATION_ID, 'identitas_pengecekan');
  await new DataPenjaminForm(page, 0).open();

  for (const { index, prefix, d } of GANTI) {
    await test.step(`Kartu #${index + 1} ${prefix} -> ${d.nama}`, async () => {
      await setText(page, `${prefix}.wni.identityNumber`, index, d.nik);
      await setText(page, `${prefix}.name`, index, d.nama);
      await setDate(page, `${prefix}.dateOfBirth`, index, d.lahir);
      await setText(page, `${prefix}.wni.motherMaidenName`, index, d.ibu);
      await setText(page, `${prefix}.npwp`, index, d.nik);
      await setText(page, `${prefix}.phoneNumber`, index, d.hp);
      await expect(page.locator(`input[name="${prefix}.name"]`).nth(index)).toHaveValue(d.nama);
    });
  }
  await page.screenshot({ path: test.info().outputPath('ganti-sebelum-simpan.png'), fullPage: true });

  // Autosave terkirim saat pindah section
  const saved = page.waitForResponse(
    r => /forms\/data_penjamin/.test(r.url()) && r.request().method() !== 'GET', { timeout: 20000 },
  ).catch(() => null);
  await page.locator('aside button', { hasText: 'Referensi' }).click();
  const resp = await saved;
  console.log('Simpan saat pindah section:', resp ? `${resp.request().method()} ${resp.status()}` : 'TIDAK ADA request');
  await page.waitForTimeout(5000);

  // Verifikasi persisten setelah muat ulang
  await new CreditApplicationForm(page).goto(APPLICATION_ID, 'identitas_pengecekan');
  await new DataPenjaminForm(page, 0).open();
  for (const { index, prefix, d } of GANTI) {
    await expect(page.locator(`input[name="${prefix}.name"]`).nth(index), `${prefix}[${index}] setelah reload`).toHaveValue(d.nama, { timeout: 20000 });
    await expect(page.locator(`input[name="${prefix}.wni.identityNumber"]`).nth(index)).toHaveValue(d.nik);
  }
  console.log('Status sidebar Data penjamin:', (await page.locator('aside button', { hasText: 'Data penjamin' }).innerText()).replace(/\n/g, ' | '));
  await page.screenshot({ path: test.info().outputPath('ganti-akhir.png'), fullPage: true });
});
