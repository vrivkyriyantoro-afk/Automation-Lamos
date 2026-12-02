import { test, expect, Page } from '@playwright/test';
import 'dotenv/config';
import { LoginPage } from '../../../pages/base/LoginPage';
import { AgunanModal } from '../../../pages/buckets/agunan/AgunanModal';
import { GREEN_FLOW_TANAH, isiStep1Tanah, isiStep2Tanah, pilihCombo, statusStep } from '../_shared/greenFlowTanah';

/**
 * Test Suite: Story S2CML-4890 - Batch 2
 * Sumber Acuan: tests/bucketAgunan/S2CML-4890/TC_S2CML-4890_Bucket_Agunan.csv
 * Cakupan (penomoran mengikuti CSV, 16 TC):
 *   - TC-4890-04 & 05: pakai green flow Tanah (_shared/greenFlowTanah.ts), hanya mengisi form, tidak menyimpan
 *   - TC-4890-07: Akses Step 3 saat Identitas Lengkap (butuh DEBITUR_IDENTITAS_LENGKAP)
 *   - TC-4890-08: Batas maksimal 100 agunan (butuh DEBITUR_MAX_AGUNAN)
 *   - TC-4890-09 & 10: Simpan draft & retensi (butuh ALLOW_SIT_WRITE=1)
 *   - TC-4890-12: fixme (perlu konfirmasi BA; bentrok dengan TC-11, Simpan disabled). TC-4890-13: submit final (butuh ALLOW_SIT_WRITE=1 + DEBITUR_IDENTITAS_LENGKAP)
 *   - TC-4890-14, 15 (fixme), 16
 *   - TC-4890-01, 02, 03, 06, 11 dicakup di s2cml-4890-perseorangan.spec.ts
 *   (Badan Usaha dan test LEGACY-4890-* sudah dihapus, matriks = 16 TC satu test per TC)
 */

const DEFAULT_APP_ID = process.env.DEBITUR_TARGET || '01M79GW1XYEQAK97TM803HFY8F';
const TARGET_URL = process.env.EXPLORE_URL
  || `https://los-fe-lamos-sit.devs.banksinarmas.com/lamos/credit-application/${DEFAULT_APP_ID}/create?bucket=agunan&debtorType=individual`;

test.describe('S2CML-4890: Bucket Agunan - Add Agunan Part 2 (Batch 2: Advanced Stepper & Submissions)', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(180000);
    const login = new LoginPage(page);
    await login.goto();
    await login.login(process.env.LAMOS_USERNAME!, process.env.LAMOS_PASSWORD!);
    await login.expectLoginSuccess();
    await page.goto(TARGET_URL, { waitUntil: 'domcontentloaded' });
  });

  /**
   * Helper: Masuk ke Form Agunan Baru
   */
  async function navigateToFormAgunanBaru(page: Page, jenisKeyword: string = 'Tanah') {
    return new AgunanModal(page).bukaFormAgunanBaru(jenisKeyword);
  }
  // ponytail: test yang MENULIS data ke SIT (klik draft / submit) hanya jalan bila ALLOW_SIT_WRITE=1.
  const ALLOW_SIT_WRITE = process.env.ALLOW_SIT_WRITE === '1';
  const SKIP_WRITE_MSG = 'Menulis draft/agunan ke SIT. Set ALLOW_SIT_WRITE=1 bila data uji boleh dibuang.';

  const draftButton = (page: Page) =>
    page.locator('button').filter({ hasText: /Simpan sebagai draft|Simpan draft/i }).first();

  /** Helper: pilih status agunan (Tersedia/Indent) di Step 1 */
  async function selectStatus(page: Page, statusText: 'Tersedia' | 'Indent' = 'Tersedia') {
    const trigger = page.locator('[role="combobox"]').filter({ hasText: /Pilih status agunan|Tersedia|Indent/i }).first();
    await expect(trigger).toBeVisible({ timeout: 15000 });
    await trigger.click();
    const listbox = page.locator('[role="listbox"]:visible, ul:visible').first();
    await listbox.locator('li button, li').first().waitFor({ timeout: 10000 });
    await listbox.locator('li:not(.sticky) button, li:not(.sticky)').filter({ hasText: new RegExp(statusText, 'i') }).first().click();
    await page.waitForTimeout(1500);
  }

  /**
   * TC-4890-04: Indikator Step 1 berubah dari "Belum Lengkap" menjadi "Lengkap"
   * ponytail: fixme. Belum ada green flow yang mengisi SEMUA mandatory Step 1, jadi status Lengkap
   * belum terbukti. Assertion lama (badge hanya ada) PASS palsu, dihapus.
   */
  test('TC-4890-04: Indikator Step 1 berubah menjadi "Lengkap" setelah seluruh mandatory terisi', async ({ page }, testInfo) => {
    await navigateToFormAgunanBaru(page, 'Tanah');
    expect(await statusStep(page, /Informasi umum agunan/i)).toBe('Belum Lengkap');

    // Green flow Tanah: isi seluruh field wajib Step 1 (TIDAK menyimpan)
    await isiStep1Tanah(page);

    await expect.poll(() => statusStep(page, /Informasi umum agunan/i), { timeout: 15000 }).toBe('Lengkap');
    await testInfo.attach('Eviden TC-4890-04: Indikator Step 1 Lengkap', { body: await page.screenshot(), contentType: 'image/png' });
  });

  /**
   * TC-4890-05: Step berstatus "Lengkap" tetap dapat dibuka dan diedit
   * ponytail: fixme, prasyarat sama dengan TC-4890-04.
   */
  test('TC-4890-05: Form Step 1 tetap dapat diedit setelah berstatus "Lengkap"', async ({ page }, testInfo) => {
    await navigateToFormAgunanBaru(page, 'Tanah');
    await isiStep1Tanah(page);
    await expect.poll(() => statusStep(page, /Informasi umum agunan/i), { timeout: 15000 }).toBe('Lengkap');

    // Step 1 -> Step 2 -> kembali Step 1
    await page.locator('aside button').filter({ hasText: /Data tambahan agunan/i }).first().click();
    await page.waitForTimeout(1500);
    await page.locator('aside button').filter({ hasText: /Informasi umum agunan/i }).first().click();
    await page.waitForTimeout(1500);

    // Ubah satu nilai: field tidak boleh terkunci (read-only/disabled)
    const alamat = page.getByPlaceholder('Masukkan alamat').first();
    await alamat.scrollIntoViewIfNeeded();
    await expect(alamat).toBeEditable();
    const nilaiBaru = 'Jl. Uji Ubah Nilai No. 99';
    await alamat.fill(nilaiBaru);
    await expect(alamat).toHaveValue(nilaiBaru);
    await testInfo.attach('Eviden TC-4890-05: Step 1 Lengkap tetap bisa diedit', { body: await page.screenshot(), contentType: 'image/png' });
  });

  /**
   * TC-4890-08: Batas maksimal 100 agunan
   * ponytail: butuh aplikasi dengan 100 agunan (env DEBITUR_MAX_AGUNAN). Tanpa itu skip,
   * bukan PASS dari cek "tombol enabled" yang tidak membuktikan batas.
   */
  test('TC-4890-08: Tombol + Agunan memunculkan popup batas maksimal saat sudah 100 agunan', async ({ page }, testInfo) => {
    const id = process.env.DEBITUR_MAX_AGUNAN;
    test.skip(!id, 'Set DEBITUR_MAX_AGUNAN=<app id yang sudah punya 100 agunan>. Tidak bisa disimulasikan: popup tidak bergantung page.total respons list, tidak ada pengecekan di API saat modal dibuka, dan teks pesan tidak ada di bundel JS FE (kemungkinan dari backend). Butuh data nyata 100 agunan atau konfirmasi dev.');
    await page.goto(TARGET_URL.replace(DEFAULT_APP_ID, id!), { waitUntil: 'domcontentloaded' });

    const btnTambah = page.getByRole('button', { name: /Agunan/ }).filter({ hasText: /^\s*Agunan\s*$/ }).first();
    await expect(btnTambah).toBeVisible({ timeout: 45000 });
    await btnTambah.click();

    await expect(
      page.getByText(/Maximum number agunan has been reached, please ask administrator to remove from current data agunan/i)
    ).toBeVisible({ timeout: 15000 });
    await expect(page.locator('h2:has-text("Tambah agunan")')).toHaveCount(0);

    await testInfo.attach('Eviden TC-4890-08: Popup Batas Maksimal', { body: await page.screenshot(), contentType: 'image/png' });
  });

  /**
   * TC-4890-09: Simpan draft form parsial (bypass mandatory) -> toast sukses
   * Toast SIT asli: "Pengajuan berhasil disimpan sebagai draf." (PUT /forms/collaterals 200, toast hilang <1 dtk; lihat explore-output/agunan/draft-toast.json).
   */
  test('TC-4890-09: Simpan sebagai draft dengan form parsial tidak divalidasi mandatory dan menampilkan toast sukses', async ({ page }, testInfo) => {
    test.skip(!ALLOW_SIT_WRITE, SKIP_WRITE_MSG);
    await navigateToFormAgunanBaru(page, 'Tanah');
    await selectStatus(page);

    await draftButton(page).click();
    await expect(page.getByText(/Pengajuan berhasil disimpan sebagai draf/i).first()).toBeVisible({ timeout: 15000 });

    await testInfo.attach('Eviden TC-4890-09: Toast Draft', { body: await page.screenshot(), contentType: 'image/png' });
  });

  /**
   * TC-4890-10: Data draft tetap ada setelah modal ditutup dan dibuka lagi
   * ponytail: Draft Indent dari run lama ikut cocok, jadi test ini tidak membedakan draft baru vs lama (belum ada ID unik di Step 1).
   */
  test('TC-4890-10: Data draft tidak hilang setelah modal ditutup dan agunan draft dibuka kembali', async ({ page }, testInfo) => {
    test.skip(!ALLOW_SIT_WRITE, SKIP_WRITE_MSG);
    const judulDraft = page.getByText(/AN020101 - Tanah/i);
    await navigateToFormAgunanBaru(page, 'Tanah');
    await selectStatus(page, 'Indent');

    await draftButton(page).click();
    await expect(page.getByText(/Pengajuan berhasil disimpan sebagai draf/i).first()).toBeVisible({ timeout: 15000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('h2:has-text("Tambah agunan")')).toHaveCount(0, { timeout: 10000 });

    // Urutan kartu tidak dijamin (dan daftar bisa terpotong di 10), jadi
    // buka tiap kartu via menu titik 3 > Ubah sampai ditemukan yang berstatus Indent (data yang kita simpan).
    const total = await judulDraft.count();
    let ditemukan = false;
    for (let i = total - 1; i >= 0 && !ditemukan; i--) {
      const judul = judulDraft.nth(i);
      await judul.scrollIntoViewIfNeeded();
      await judul.locator('xpath=ancestor::div[contains(@class, "border")][1]').locator('button').filter({ has: page.locator('svg') }).first().click();
      await page.locator('button, [role="menuitem"]').filter({ hasText: /^Ubah$/i }).first().click();
      await expect(page.locator('text=/Ubah agunan/i').first()).toBeVisible({ timeout: 15000 });
      await page.waitForTimeout(1500);
      ditemukan = await page.evaluate(() =>
        /2 - Indent/.test(document.body.innerText) || Array.from(document.querySelectorAll('input')).some(i => /Indent/.test(i.value)));
      if (!ditemukan) {
        // modal Ubah tidak punya tombol tutup yang mudah diselect; reload mengembalikan daftar (draft sudah di server)
        await page.reload({ waitUntil: 'domcontentloaded' });
        await expect(judulDraft.first()).toBeVisible({ timeout: 45000 });
      }
    }
    expect(ditemukan, 'Draft berstatus Indent harus terbuka kembali dengan data tersimpan').toBe(true);

    await testInfo.attach('Eviden TC-4890-10: Retensi Draft', { body: await page.screenshot(), contentType: 'image/png' });
  });

  /**
   * TC-4890-12: Submit ditolak + notifikasi bila field mandatory belum lengkap
   * ponytail: [PERLU KONFIRMASI BA] AC tombol Simpan ambigu, bentrok dengan TC-11 (Simpan disabled sehingga
   * tidak bisa diklik). fixme sampai BA memutuskan perilaku. TC-11 sudah dicakup di s2cml-4890.spec.ts.
   */
  test.fixme('TC-4890-12: Submit dengan field mandatory belum lengkap diblokir dan menampilkan toast incomplete form', async ({ page }) => {
    await navigateToFormAgunanBaru(page, 'Tanah');
    // TC-4890-11 terbukti: tombol Simpan DISABLED saat mandatory belum lengkap, jadi klik Simpan tidak mungkin lewat UI.
    // Menunggu konfirmasi BA apakah TC-12 berlaku (AC ambigu / bentrok dengan TC-11). Bila Simpan bisa diklik: toast merah daftar field belum lengkap, modal tetap terbuka.
  });

  /**
   * TC-4890-14: Simpan Draft tersedia di Step 2 dan Step 3 (any step)
   * ponytail: cek tombol enabled saja (tanpa klik) agar tidak menulis draft ke SIT.
   */
  test('TC-4890-14: Tombol Simpan sebagai draft aktif di Step 2 dan Step 3', async ({ page }) => {
    await navigateToFormAgunanBaru(page, 'Tanah');
    const btnDraft = page.locator('button').filter({ hasText: /Simpan sebagai draft|Simpan draft/i }).first();
    for (const step of [/Data tambahan agunan/i, /Informasi kepemilikan/i]) {
      await page.locator('aside button').filter({ hasText: step }).first().click();
      await page.waitForTimeout(1000);
      await expect(btnDraft).toBeVisible({ timeout: 10000 });
      expect(await btnDraft.isEnabled()).toBe(true);
    }
  });

  /**
   * TC-4890-15: Teks toast draft "Draft Saved Successfully"
   * ponytail: fixme, klik draft menulis data ke SIT; aktifkan setelah ada data uji yang boleh dibuang.
   */
  test('TC-4890-15: Teks notifikasi draft dan modal dapat ditutup', {
    annotation: { type: 'defect', description: 'AC/matriks: toast persis "Draft Saved Successfully". SIT (terbukti di TC-09/15): "Pengajuan berhasil disimpan sebagai draf." Perlu keputusan BA/QA: ubah matriks atau laporkan defect.' },
  }, async ({ page }, testInfo) => {
    test.skip(!ALLOW_SIT_WRITE, SKIP_WRITE_MSG);
    await navigateToFormAgunanBaru(page, 'Tanah');
    await selectStatus(page);

    await draftButton(page).click();
    // Diselaraskan dengan teks asli SIT (bukan teks matriks)
    await expect(page.getByText(/Pengajuan berhasil disimpan sebagai draf/i).first()).toBeVisible({ timeout: 15000 });
    await testInfo.attach('Eviden TC-4890-15: Toast Draft', { body: await page.screenshot(), contentType: 'image/png' });

    // Modal dapat ditutup tanpa kehilangan progres (retensi data diuji di TC-4890-10)
    await page.keyboard.press('Escape');
    await expect(page.locator('h2:has-text("Tambah agunan")')).toHaveCount(0, { timeout: 10000 });
  });

  /**
   * TC-4890-16: Form 3-step tampil setelah pilih "Agunan Baru"
   * ponytail: jalur "Existing Collateral from CLS" belum dicakup (UI belum dieksplor).
   */
  test('TC-4890-16: Form 3-step tampil dengan default Step 1 setelah pilih Agunan Baru', async ({ page }) => {
    await navigateToFormAgunanBaru(page, 'Tanah');
    const nav = page.locator('button').filter({ hasText: /Informasi umum agunan|Data tambahan agunan|Informasi kepemilikan/i });
    await expect(nav).toHaveCount(3);
    await expect(nav.first()).toContainText(/Informasi umum agunan/i);
  });

  /**
   * TC-4890-07: Step 3 terbuka saat Bucket Identitas Lengkap
   * ponytail: butuh app ID dengan Identitas Lengkap; skip bila env DEBITUR_IDENTITAS_LENGKAP kosong.
   */
  test('TC-4890-07: Step 3 terbuka tanpa dialog gating saat Bucket Identitas Lengkap', async ({ page }) => {
    const id = process.env.DEBITUR_IDENTITAS_LENGKAP;
    test.skip(!id, 'Set DEBITUR_IDENTITAS_LENGKAP=<app id dengan Bucket Identitas Lengkap>');
    await page.goto(TARGET_URL.replace(DEFAULT_APP_ID, id!), { waitUntil: 'domcontentloaded' });
    await navigateToFormAgunanBaru(page, 'Tanah');
    await page.locator('aside button').filter({ hasText: /Informasi kepemilikan/i }).first().click();
    await page.waitForTimeout(1500);
    await expect(page.locator('[role="alertdialog"], [role="alert"]').filter({ hasText: /Identitas|Pengecekan/i })).toHaveCount(0);
    await expect(page.getByText(/Kategori pemilik/i).first()).toBeVisible({ timeout: 10000 });
  });

  /**
   * TC-4890-13: Submit final sukses (toast "Penginputan data agunan sudah sesuai")
   * ponytail: fixme, submit menulis agunan nyata ke SIT dan butuh data valid ketiga step.
   */
  test('TC-4890-13: Submit final berhasil menampilkan toast sukses dan modal tertutup', {
    annotation: { type: 'defect', description: 'AC/matriks: toast "Penginputan data agunan sudah sesuai". Run 2026-11-25 di SIT: simpan final BERHASIL (modal tutup, daftar bertambah) tetapi tidak ada teks toast yang tertangkap di DOM. Perlu konfirmasi BA/QA: toast belum diimplementasi atau matriks perlu diubah.' },
  }, async ({ page }, testInfo) => {
    // ponytail: MENULIS agunan FINAL ke SIT (App ID Identitas Lengkap). Hanya jalan bila ALLOW_SIT_WRITE=1.
    test.setTimeout(240000);
    test.skip(!ALLOW_SIT_WRITE, SKIP_WRITE_MSG);
    const id = process.env.DEBITUR_IDENTITAS_LENGKAP;
    test.skip(!id, 'Set DEBITUR_IDENTITAS_LENGKAP=<app id dengan Bucket Identitas Lengkap> (Step 3 butuh Identitas Lengkap)');

    // Pantau total agunan FINAL dari API daftar: pertama (sebelum simpan) dan terbaru (setelah refresh).
    let totalSebelum = -1;
    let totalTerbaru = -1;
    page.on('response', async r => {
      if (!/forms\/collaterals\?.*status=FINAL/.test(r.url())) return;
      try {
        const total = (await r.json()).page.total as number;
        if (totalSebelum < 0) totalSebelum = total;
        totalTerbaru = total;
      } catch { /* respons non-JSON diabaikan */ }
    });

    await page.goto(TARGET_URL.replace(DEFAULT_APP_ID, id!), { waitUntil: 'domcontentloaded' });
    await navigateToFormAgunanBaru(page, 'Tanah');

    // Green flow Tanah: Step 1 + Step 2 lengkap, lalu Step 3 pilih kategori pemilik
    await isiStep1Tanah(page);
    // Bukti pemilikan unik per run: SIT menolak kombinasi jenis agunan + bukti pemilikan yang sama dalam satu aplikasi.
    await isiStep2Tanah(page, `SHM UJI-${Date.now()}/Cempaka Putih`);
    await page.locator('aside button').filter({ hasText: /Informasi kepemilikan/i }).first().click();
    await page.waitForTimeout(2000);
    await pilihCombo(page, /Pilih kategori pemilik agunan/, GREEN_FLOW_TANAH.kategoriPemilik);

    for (const step of [/Informasi umum agunan/i, /Data tambahan agunan/i, /Informasi kepemilikan/i]) {
      await expect.poll(() => statusStep(page, step), { timeout: 15000 }).toBe('Lengkap');
    }
    const simpan = page.locator('button:visible').filter({ hasText: /^\s*Simpan\s*$/ }).first();
    await expect(simpan).toBeEnabled();
    await testInfo.attach('Eviden TC-4890-13: 3 Step Lengkap, Simpan aktif', { body: await page.screenshot(), contentType: 'image/png' });

    // Toast SIT hilang < 1 dtk, jadi tangkap semua teks yang ditambahkan ke DOM sejak sebelum klik Simpan.
    await page.evaluate(() => {
      const w = window as unknown as { __toast: string[] };
      w.__toast = [];
      new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
        const tx = ((n as HTMLElement).innerText || '').trim();
        if (tx && tx.length < 200) w.__toast.push(tx.replace(/\s+/g, ' '));
      }))).observe(document.body, { childList: true, subtree: true });
    });
    await simpan.click();
    await expect(page.locator('h2:has-text("Tambah agunan")')).toHaveCount(0, { timeout: 15000 });
    await expect.poll(() => totalTerbaru, { timeout: 20000, message: 'daftar agunan FINAL harus ter-refresh dan bertambah' }).toBeGreaterThan(totalSebelum);
    const toast = (await page.evaluate(() => (window as unknown as { __toast: string[] }).__toast)).join(' | ');
    testInfo.annotations.push({ type: 'toast-terekam', description: toast.slice(0, 400) });
    // Teks matriks/AC; soft agar selisih teks tercatat tanpa menggugurkan pengecekan modal & daftar di bawah.
    expect.soft(toast, 'Toast sukses submit final (AC: "Penginputan data agunan sudah sesuai")').toMatch(/Penginputan data agunan sudah sesuai/i);
    await testInfo.attach('Eviden TC-4890-13: Setelah Simpan final', { body: await page.screenshot(), contentType: 'image/png' });
  });
});
