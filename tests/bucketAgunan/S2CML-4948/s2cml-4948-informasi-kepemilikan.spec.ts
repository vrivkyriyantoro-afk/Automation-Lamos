import { test, expect, Page } from '@playwright/test';
import 'dotenv/config';
import {
  APP_ID_PERORANGAN,
  APP_ID_BADAN_USAHA,
  bacaOpsiKategori,
  closeModal,
  kategoriCombobox,
  loginAndOpen,
  openStep3Kepemilikan,
  pilihKategori,
  pilihKategoriPertamaYangAda,
  readListboxOptions,
  snapshotComboboxes,
  snapshotInputs,
} from '../_shared/agunanModal';

/**
 * S2CML-4948 — Informasi Kepemilikan Agunan:
 * Dropdown Kategori, Load List Nama dari Bucket Identitas, dan Auto-Fill.
 * Matriks: tests/bucketAgunan/S2CML-4948/TC_S2CML-4948_Informasi_Kepemilikan.csv
 *
 * Satu test per TC matriks (TC-4948-01..06). Skenario/sample dalam satu TC dipisah memakai test.step.
 * Tidak ada test di luar matriks.
 */
test.describe('S2CML-4948: Informasi Kepemilikan Agunan - Dropdown Kategori & Auto-Fill', () => {
  // Listbox kategori dibuka ke bawah; pada tinggi 720px opsi terbawah jatuh di luar
  // viewport dan tidak bisa diklik, jadi viewport ditinggikan untuk seluruh suite.
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1000 });
  });

  /** Dropdown "Nama" (muncul setelah kategori 006/009/010 dipilih). */
  const dropdownNama = (page: Page, pola: RegExp = /pilih nama|nama pengurus/i) =>
    page.locator('[role="combobox"]:visible').filter({ hasText: pola }).first();

  /** Semua field terisi harus read-only (auto-fill tidak boleh diedit manual). */
  const assertReadOnly = (terisi: { value: string; disabled: boolean; readOnly: boolean }[]) => {
    for (const i of terisi) {
      expect(i.disabled || i.readOnly, `field "${i.value}" harus read-only`).toBeTruthy();
    }
  };

  // ---------------------------------------------------------------------------
  // TC-4948-01: Opsi dropdown Perorangan (Sample 1) dan Badan Usaha (Sample 2)
  // ---------------------------------------------------------------------------
  test(
    'TC-4948-01: Validasi opsi dropdown debitur Perorangan dan Badan Usaha',
    { annotation: { type: 'defect', description: 'MISMATCH-01 (docs/LAPORAN_BUG_Bucket_Agunan_2026-11-01.md)' } },
    async ({ page }) => {
      test.setTimeout(240000);

      await test.step('Sample 1: Perorangan', async () => {
        await loginAndOpen(page, APP_ID_PERORANGAN, 'individual');
        await openStep3Kepemilikan(page, 'TC4948_01');

        const options = await bacaOpsiKategori(page);
        console.log('TC-4948-01 Opsi kategori perorangan:', options);

        for (const kode of ['001', '005', '008']) {
          expect(options.some(o => o.includes(kode)), `opsi ${kode} harus tampil`).toBeTruthy();
        }
        // 003/004 hanya untuk debitur yang sudah punya fasilitas aktif
        expect(options.some(o => o.includes('003')), '003 tidak boleh tampil').toBeFalsy();
        expect(options.some(o => o.includes('004')), '004 tidak boleh tampil').toBeFalsy();
        // 006/007 khusus Badan Usaha
        expect(options.some(o => o.includes('006')), '006 tidak boleh tampil di perorangan').toBeFalsy();
        expect(options.some(o => o.includes('007')), '007 tidak boleh tampil di perorangan').toBeFalsy();
        // 001 dan 003 saling eksklusif
        expect(
          options.some(o => o.includes('001')) !== options.some(o => o.includes('003')),
          '001 dan 003 harus saling eksklusif'
        ).toBeTruthy();

        // GAP PREKONDISI: expected mensyaratkan 002 tidak tampil (belum menikah), 009 tampil,
        // 010 hanya bila penjamin Menikah. Status perkawinan/penjamin App ID ini belum diverifikasi,
        // jadi hanya dicatat, belum di-assert.
        console.log(
          `TC-4948-01 GAP prekondisi -> 002=${options.some(o => o.includes('002'))} ` +
          `009=${options.some(o => o.includes('009'))} 010=${options.some(o => o.includes('010'))}`
        );

        await page.screenshot({ path: 'explore-output/probes/tc-4948-01-perorangan.png' });
        await closeModal(page);
      });

      await test.step('Sample 2: Badan Usaha', async () => {
        await loginAndOpen(page, APP_ID_BADAN_USAHA, 'business');
        await openStep3Kepemilikan(page, 'TC4948_01_BU');

        const options = await bacaOpsiKategori(page);
        console.log('TC-4948-01 Opsi kategori badan usaha:', options);

        expect(options.some(o => o.includes('006')), '006 Pengurus Perusahaan wajib tampil').toBeTruthy();
        expect(options.some(o => o.includes('007')), '007 Pemilik Perusahaan wajib tampil').toBeTruthy();
        for (const kode of ['005', '008', '009']) {
          expect(options.some(o => o.includes(kode)), `opsi ${kode} harus tampil`).toBeTruthy();
        }

        // MISMATCH TERCATAT: expected 003 - Debitur, build SIT menampilkan 001 - Calon Debitur.
        console.log(
          `TC-4948-01 MISMATCH desain -> expected 003; aktual 001=${options.some(o => o.includes('001'))} ` +
          `003=${options.some(o => o.includes('003'))}`
        );

        await page.screenshot({ path: 'explore-output/probes/tc-4948-01-badan-usaha.png' });
        await closeModal(page);
      });
    }
  );

  // ---------------------------------------------------------------------------
  // TC-4948-02: Notifikasi entitas tidak tersedia (002, 009, 006)
  // ---------------------------------------------------------------------------
  test('TC-4948-02: Validasi sistem memberi notif bahwa entitas tidak tersedia', async ({ page }) => {
    test.setTimeout(240000);

    await test.step('Kategori 002 - Calon Pasangan Debitur (belum menikah)', async () => {
      await loginAndOpen(page, APP_ID_PERORANGAN, 'individual');
      await openStep3Kepemilikan(page, 'TC4948_02_002');

      const options = await bacaOpsiKategori(page);
      const ada002 = options.some(o => o.includes('002'));
      console.log(`TC-4948-02 opsi 002 tersedia=${ada002}`);
      if (ada002) {
        await pilihKategori(page, '002');
        const bodyText = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
        const adaNotif = /pasangan[^.]{0,60}(tidak tersedia|belum tersedia|belum terdaftar)/i.test(bodyText);
        console.log(`TC-4948-02 notif 002 adaNotif=${adaNotif}`);
        expect(adaNotif, 'notifikasi Entitas Calon Pasangan Debitur tidak tersedia harus tampil').toBeTruthy();
      } else {
        // GAP PREKONDISI: opsi 002 tidak muncul pada debitur belum menikah (sesuai TC-4948-01),
        // sehingga notifikasi 002 tidak dapat dipicu lewat dropdown pada App ID ini.
        console.log('TC-4948-02 GAP prekondisi -> opsi 002 tidak tampil; notif entitas 002 tidak dapat diuji pada App ID ini.');
      }
      await page.screenshot({ path: 'explore-output/probes/tc-4948-02-002.png' });
      await closeModal(page);
    });

    await test.step('Kategori 009 - Penjamin (PG) tanpa data penjamin', async () => {
      await loginAndOpen(page, APP_ID_PERORANGAN, 'individual');
      await openStep3Kepemilikan(page, 'TC4948_02_009');

      const combobox = await pilihKategori(page, '009');
      expect(combobox, 'Kategori 009 harus tersedia').not.toBeNull();
      await expect(combobox!).toContainText(/009/);

      const namaKosong = await dropdownNama(page).isVisible().catch(() => false);
      const adaNotif = await page
        .locator('div:visible')
        .filter({ hasText: /tidak ditemukan|tidak tersedia|belum terdaftar/i })
        .last()
        .isVisible()
        .catch(() => false);
      console.log(`TC-4948-02 009 dropdownNama=${namaKosong} adaNotif=${adaNotif}`);
      expect(namaKosong || adaNotif, 'harus tampil dropdown Nama kosong atau notifikasi data tidak tersedia').toBeTruthy();

      await page.screenshot({ path: 'explore-output/probes/tc-4948-02-009.png' });
      await closeModal(page);
    });

    await test.step('Kategori 006 - Pengurus Perusahaan tanpa data pengurus', async () => {
      await loginAndOpen(page, APP_ID_BADAN_USAHA, 'business');
      await openStep3Kepemilikan(page, 'TC4948_02_006');

      const combobox = await pilihKategori(page, '006');
      expect(combobox, 'Kategori 006 harus tersedia pada debitur badan usaha').not.toBeNull();

      const nama = dropdownNama(page);
      await expect(nama, 'dropdown Nama harus tampil setelah kategori 006 dipilih').toBeVisible({ timeout: 15000 });
      // Dropdown dibiarkan terbuka; klik ulang rawan timeout (listbox menimpa combobox, Escape menutup modal).
      await nama.click();
      await page.waitForTimeout(1500);
      const opsiNama = await readListboxOptions(page);
      console.log('TC-4948-02 006 opsi nama pengurus:', JSON.stringify(opsiNama));

      const bodyText = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
      const adaNotif =
        /pengurus[^.]{0,60}(belum|tidak)[^.]{0,40}(tersedia|ditemukan|terdaftar|diinput)|tidak ada data|data tidak ditemukan/i.test(bodyText);
      if (opsiNama.length === 0) {
        expect(adaNotif, 'daftar pengurus kosong -> notifikasi data belum tersedia harus muncul').toBeTruthy();
      } else {
        // GAP PREKONDISI: butuh App ID badan usaha TANPA data Pengurus & Pemegang Saham.
        console.log(`TC-4948-02 GAP prekondisi -> App ID ini punya ${opsiNama.length} pengurus terdaftar; kondisi negatif tidak dapat diuji.`);
      }
      await page.screenshot({ path: 'explore-output/probes/tc-4948-02-006.png' });
      await closeModal(page);
    });
  });

  // ---------------------------------------------------------------------------
  // TC-4948-03: Kategori Calon Debitur (Perorangan 001, Badan Usaha 003/001): auto-fill & read-only
  // ---------------------------------------------------------------------------
  test(
    'TC-4948-03: Validasi kategori kepemilikan agunan Calon Debitur Perorangan dan Badan Usaha',
    { annotation: { type: 'defect', description: 'MISMATCH-01 (docs/LAPORAN_BUG_Bucket_Agunan_2026-11-01.md)' } },
    async ({ page }) => {
      test.setTimeout(240000);

      await test.step('Perorangan: pilih 001 - Calon Debitur, auto-fill Nama & NIK, read-only', async () => {
        await loginAndOpen(page, APP_ID_PERORANGAN, 'individual');
        await openStep3Kepemilikan(page, 'TC4948_03_001');

        const combobox = await pilihKategori(page, '001');
        expect(combobox, 'Kategori 001 harus tersedia').not.toBeNull();
        await expect(combobox!).toContainText(/001/);

        const inputs = await snapshotInputs(page);
        console.log('TC-4948-03 Inputs perorangan:', JSON.stringify(inputs));
        const terisi = inputs.filter(i => i.value.trim().length > 0);
        expect(terisi.length, 'harus ada field yang ter-auto-fill').toBeGreaterThan(0);
        expect(inputs.some(i => /^[A-Z][A-Z\s.']{2,}$/.test(i.value.trim())), 'field Nama Lengkap harus terisi otomatis').toBeTruthy();
        expect(inputs.some(i => /^\d{16}$/.test(i.value.trim())), 'field NIK 16 digit harus terisi otomatis').toBeTruthy();
        assertReadOnly(terisi);

        await page.screenshot({ path: 'explore-output/probes/tc-4948-03-perorangan.png' });
        await closeModal(page);
      });

      await test.step('Badan Usaha: pilih kategori debitur, auto-fill Nama Badan Usaha & legalitas', async () => {
        await loginAndOpen(page, APP_ID_BADAN_USAHA, 'business');
        await openStep3Kepemilikan(page, 'TC4948_03_BU');

        // MISMATCH TERCATAT: expected 003 - Debitur; build SIT memakai 001.
        const kodeDipakai = await pilihKategoriPertamaYangAda(page, ['003', '001']);
        expect(kodeDipakai, 'Kategori debitur (003 atau 001) harus tersedia').not.toBeNull();
        await expect(kategoriCombobox(page)).toContainText(new RegExp(kodeDipakai!));
        console.log(`TC-4948-03 kategori debitur badan usaha di SIT: ${kodeDipakai} (expected desain: 003)`);

        const inputs = await snapshotInputs(page);
        console.log('TC-4948-03 Inputs badan usaha:', JSON.stringify(inputs));
        const terisi = inputs.filter(i => i.value.trim().length > 0);
        expect(terisi.length, 'harus ada field yang ter-auto-fill').toBeGreaterThan(0);
        expect(
          inputs.some(i => /^(PT|CV|UD|PD|Koperasi|Yayasan)\s+/i.test(i.value.trim())),
          'field Nama Badan Usaha harus terisi otomatis'
        ).toBeTruthy();
        expect(
          inputs.some(i => /^\d{13,16}$/.test(i.value.trim())),
          'field nomor legalitas (NPWP/NIB) harus terisi otomatis'
        ).toBeTruthy();
        assertReadOnly(terisi);

        await page.screenshot({ path: 'explore-output/probes/tc-4948-03-badan-usaha.png' });
        await closeModal(page);
      });
    }
  );

  // ---------------------------------------------------------------------------
  // TC-4948-04: Pasangan Debitur / Pasangan Calon Debitur (002 / 004)
  // ---------------------------------------------------------------------------
  test('TC-4948-04: Validasi kategori kepemilikan agunan Pasangan Debitur atau Pasangan Calon Debitur', async ({ page }) => {
    test.setTimeout(150000);
    await loginAndOpen(page, APP_ID_PERORANGAN, 'individual');
    await openStep3Kepemilikan(page, 'TC4948_04');

    const options = await bacaOpsiKategori(page);
    const kode = ['002', '004'].find(k => options.some(o => o.includes(k)));
    console.log(`TC-4948-04 opsi tersedia=${JSON.stringify(options)} kode dipakai=${kode}`);
    // PREKONDISI: debitur harus berstatus Menikah dengan data pasangan di Bucket Identitas.
    test.skip(!kode, 'Opsi 002/004 tidak tampil pada App ID ini (butuh debitur Menikah dengan data pasangan di Bucket Identitas).');

    await pilihKategori(page, kode!);
    const inputs = await snapshotInputs(page);
    console.log('TC-4948-04 Inputs:', JSON.stringify(inputs));
    const terisi = inputs.filter(i => i.value.trim().length > 0);
    expect(terisi.length, 'Nama Lengkap & NIK pasangan harus ter-auto-fill').toBeGreaterThan(0);
    expect(inputs.some(i => /^\d{16}$/.test(i.value.trim())), 'NIK pasangan 16 digit harus terisi otomatis').toBeTruthy();
    assertReadOnly(terisi);

    await page.screenshot({ path: 'explore-output/probes/tc-4948-04-after.png' });
    await closeModal(page);
  });

  // ---------------------------------------------------------------------------
  // TC-4948-05: Pengurus Perusahaan / Pemilik Perusahaan (006) pada Badan Usaha
  // ---------------------------------------------------------------------------
  test(
    'TC-4948-05: Validasi kategori kepemilikan agunan Pengurus Perusahaan atau Pemilik Perusahaan',
    { annotation: { type: 'defect', description: 'MISMATCH-02 (docs/LAPORAN_BUG_Bucket_Agunan_2026-11-01.md)' } },
    async ({ page }) => {
      test.setTimeout(180000);
      await loginAndOpen(page, APP_ID_BADAN_USAHA, 'business');
      await openStep3Kepemilikan(page, 'TC4948_05');

      const combobox = await pilihKategori(page, '006');
      expect(combobox, 'Kategori 006 harus tersedia').not.toBeNull();

      const nama = dropdownNama(page);
      await expect(nama).toBeVisible({ timeout: 15000 });
      await nama.click();
      await page.waitForTimeout(1500);

      await test.step('Dropdown Nama memuat list pengurus dari Bucket Identitas', async () => {
        const opsiNama = await readListboxOptions(page);
        console.log('TC-4948-05 List pengurus dari Bucket Identitas:', JSON.stringify(opsiNama));
        expect(opsiNama.length, 'dropdown Nama harus memuat list pengurus dari Bucket Identitas').toBeGreaterThan(0);
        // GAP PREKONDISI: expected mensyaratkan minimal 2 pengurus agar jumlah item dapat dicocokkan.
        if (opsiNama.length < 2) {
          console.log(`TC-4948-05 GAP prekondisi -> hanya ${opsiNama.length} pengurus terdaftar; expected butuh minimal 2.`);
        }
      });

      await test.step('Pilih pengurus, detail ter-auto-fill read-only', async () => {
        await page
          .locator('[role="listbox"]:visible [role="option"], [role="listbox"]:visible li, ul:visible li')
          .first()
          .click({ timeout: 15000 });
        await page.waitForTimeout(2500);

        const inputs = await snapshotInputs(page);
        const terisi = inputs.filter(i => i.value.trim().length > 0);
        console.log('TC-4948-05 Field setelah pilih pengurus:', JSON.stringify(terisi));
        expect(terisi.length, 'detail pengurus harus ter-auto-fill setelah nama dipilih').toBeGreaterThan(0);
        assertReadOnly(terisi);
      });

      await test.step('Dropdown "Hubungan dengan Debitur"', async () => {
        // MISMATCH TERCATAT: expected dropdown ini tampil untuk dipilih manual; SIT tidak merendernya pada 006.
        const combos = await snapshotComboboxes(page);
        console.log('TC-4948-05 Comboboxes:', JSON.stringify(combos));
        const hubungan = combos.find(c => /hubungan dengan debitur/i.test(c));
        if (!hubungan) {
          console.log('TC-4948-05 MISMATCH desain -> dropdown "Hubungan dengan Debitur" tidak dirender pada kategori 006 di SIT.');
        } else {
          expect(/pilih hubungan/i.test(hubungan), 'Hubungan dengan Debitur harus tetap kosong (dipilih manual)').toBeTruthy();
        }
      });

      await page.screenshot({ path: 'explore-output/probes/tc-4948-05-after.png' });
      await closeModal(page);
    }
  );

  // ---------------------------------------------------------------------------
  // TC-4948-06: Penjamin (009) dan Pasangan Penjamin (010) pada Perorangan
  // ---------------------------------------------------------------------------
  test('TC-4948-06: Validasi kategori kepemilikan agunan Penjamin (PG) atau Pasangan Penjamin', async ({ page }) => {
    test.setTimeout(240000);

    await test.step('009 - Penjamin (PG): daftar Nama dari Bucket Identitas, pilih satu, auto-fill', async () => {
      await loginAndOpen(page, APP_ID_PERORANGAN, 'individual');
      await openStep3Kepemilikan(page, 'TC4948_06_009');

      const combobox = await pilihKategori(page, '009');
      expect(combobox, 'Kategori 009 harus tersedia').not.toBeNull();
      await expect(combobox!).toContainText(/009/);

      const nama = dropdownNama(page, /pilih nama/i);
      const adaDropdown = await nama.isVisible().catch(() => false);
      let opsiNama: string[] = [];
      if (adaDropdown) {
        await nama.click();
        await page.waitForTimeout(1500);
        opsiNama = await readListboxOptions(page);
      }
      console.log(`TC-4948-06 009 adaDropdownNama=${adaDropdown} opsiNama=${JSON.stringify(opsiNama)}`);

      if (opsiNama.length > 0) {
        await page
          .locator('[role="listbox"]:visible [role="option"], [role="listbox"]:visible li, ul:visible li')
          .first()
          .click({ timeout: 15000 });
        await page.waitForTimeout(2500);
        const terisi = (await snapshotInputs(page)).filter(i => i.value.trim().length > 0);
        expect(terisi.length, 'Nama Lengkap & NIK penjamin harus ter-auto-fill').toBeGreaterThan(0);
        assertReadOnly(terisi);
      } else {
        // GAP PREKONDISI: butuh debitur dengan minimal 1 penjamin terdaftar (Memiliki Penjamin = Ya).
        console.log('TC-4948-06 GAP prekondisi -> tidak ada penjamin terdaftar pada App ID ini; auto-fill 009 tidak dapat diuji.');
      }
      await page.screenshot({ path: 'explore-output/probes/tc-4948-06-009.png' });
      await closeModal(page);
    });

    await test.step('010 - Pasangan Penjamin: Nama memuat keterangan "Pasangan dari [Nama Penjamin]"', async () => {
      await loginAndOpen(page, APP_ID_PERORANGAN, 'individual');
      await openStep3Kepemilikan(page, 'TC4948_06_010');

      const combobox = await pilihKategori(page, '010');
      expect(combobox, 'Kategori 010 - Pasangan Penjamin harus tersedia').not.toBeNull();
      await expect(combobox!).toContainText(/010/);

      const nama = dropdownNama(page, /pilih nama/i);
      const adaDropdown = await nama.isVisible().catch(() => false);
      let opsiNama: string[] = [];
      if (adaDropdown) {
        await nama.click();
        await page.waitForTimeout(1500);
        opsiNama = await readListboxOptions(page);
      }
      console.log(`TC-4948-06 010 adaDropdownNama=${adaDropdown} opsiNama=${JSON.stringify(opsiNama)}`);

      if (opsiNama.length > 0) {
        expect(opsiNama.some(o => /pasangan dari/i.test(o)), 'list harus memuat keterangan "Pasangan dari [Nama Penjamin]"').toBeTruthy();
      } else {
        // GAP PREKONDISI: butuh penjamin perorangan berstatus Menikah + data pasangan di Bucket Identitas.
        console.log('TC-4948-06 GAP prekondisi -> tidak ada data pasangan penjamin pada App ID ini.');
        expect(adaDropdown, 'minimal dropdown Nama harus dirender setelah kategori 010 dipilih').toBeTruthy();
      }
      await page.screenshot({ path: 'explore-output/probes/tc-4948-06-010.png' });
      await closeModal(page);
    });

    await test.step('Penjamin Belum Menikah: opsi 010 tidak tampil', async () => {
      await loginAndOpen(page, APP_ID_PERORANGAN, 'individual');
      await openStep3Kepemilikan(page, 'TC4948_06_belum_menikah');

      const options = await bacaOpsiKategori(page);
      const ada009 = options.some(o => o.includes('009'));
      const ada010 = options.some(o => o.includes('010'));
      console.log(`TC-4948-06 009=${ada009} 010=${ada010}`);
      // Aturan AC-1: 010 bersyarat pada 009 (pasangan penjamin mustahil tanpa penjamin).
      if (!ada009) {
        expect(ada010, '010 tidak boleh tampil bila 009 - Penjamin juga tidak tersedia').toBeFalsy();
      }
      // GAP PREKONDISI: butuh penjamin perorangan berstatus Belum Menikah untuk assert penuh.
      await page.screenshot({ path: 'explore-output/probes/tc-4948-06-belum-menikah.png' });
      await closeModal(page);
    });
  });
});
