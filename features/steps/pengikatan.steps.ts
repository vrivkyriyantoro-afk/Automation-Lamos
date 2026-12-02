import { expect } from '@playwright/test';
import { Given, When, Then, test } from './fixtures';

// Step untuk S2CML-5817 (Pengikatan agunan ke fasilitas) dan S2CML-6091 (dampak Struktur Kredit).
// Locator ada di pages/buckets/agunan/PengikatanSection.ts. App ID uji: env DEBITUR_PENGIKATAN
// (default = App ID perseorangan yang dipakai spec TypeScript pengikatan; Struktur Kredit-nya bisa kosong).
const APP_ID = () => process.env.DEBITUR_PENGIKATAN || '01M7VT0M7QEHB7EJ92SCWDJQD3';

Given('saya membuka bucket Agunan pada debitur uji pengikatan', async ({ pengikatan }) => {
  await pengikatan.bukaBucketAgunan(APP_ID());
});

When('saya membuka menu {string}', async ({ pengikatan }, nama: string) => {
  await pengikatan.bukaMenu(nama);
});

Then('muncul banner struktur kredit belum lengkap', async ({ pengikatan }) => {
  await pengikatan.expectBannerStrukturBelumLengkap();
});

Then('tab Pengikatan tidak terblokir banner struktur kredit belum lengkap', async ({ pengikatan }) => {
  await expect(pengikatan.bannerStrukturBelumLengkap()).toHaveCount(0);
});

Then('daftar produk kredit menampilkan {int} produk', async ({ pengikatan }, jumlah: number) => {
  expect(await pengikatan.jumlahProduk()).toBe(jumlah);
});

Then('daftar produk kredit menampilkan minimal {int} produk', async ({ pengikatan }, minimal: number) => {
  expect(await pengikatan.jumlahProduk()).toBeGreaterThanOrEqual(minimal);
});

// ── Step umum untuk skenario @belum-otomasi: salinan TC (prekondisi/langkah/hasil) yang DILEWATI saat dijalankan.
// Ganti dengan step nyata + hapus tag @belum-otomasi bila skenario sudah diotomasi.
const lewati = (jenis: string, teks: string) => test.skip(true, `Belum diotomasi (${jenis}): ${teks}`);

Given('prekondisi {string}', async ({}, teks: string) => {
  lewati('prekondisi', teks);
});

When('saya mengerjakan langkah {string}', async ({}, teks: string) => {
  lewati('langkah', teks);
});

Then('hasil yang diharapkan {string}', async ({}, teks: string) => {
  lewati('hasil', teks);
});
