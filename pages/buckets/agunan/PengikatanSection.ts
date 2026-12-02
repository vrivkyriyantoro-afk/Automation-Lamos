// Manual (bukan generated). Menu "Pengikatan agunan ke fasilitas" di Bucket Agunan (S2CML-5817).
// Dipakai step Gherkin features/steps/pengikatan.steps.ts. Teks/selector mengikuti eksplorasi SIT
// tests/bucketAgunan/S2CML-5817/explore-5817.spec.ts (read-only).
import { expect, Locator, Page } from '@playwright/test';

export class PengikatanSection {
  constructor(readonly page: Page) {}

  private get baseUrl() {
    return (process.env.BASE_URL || 'https://los-fe-lamos-sit.devs.banksinarmas.com/').replace(/\/$/, '');
  }

  /** Buka bucket Agunan debitur perseorangan (tanpa membuka accordion Data agunan). */
  async bukaBucketAgunan(appId: string) {
    await this.page.setViewportSize({ width: 1366, height: 900 });
    await this.page.goto(`${this.baseUrl}/lamos/credit-application/${appId}/create?bucket=agunan&debtorType=individual`, {
      waitUntil: 'domcontentloaded',
    });
    await this.menu('Pengikatan agunan ke fasilitas').waitFor({ timeout: 45000 });
  }

  /** Item menu kiri di Bucket Agunan, mis. "Pengikatan agunan ke fasilitas". */
  menu(nama: string): Locator {
    return this.page.getByText(nama, { exact: true }).first();
  }

  async bukaMenu(nama: string) {
    await this.menu(nama).click();
    await this.page.waitForTimeout(3000);
  }

  /** Banner terblokir saat Struktur Kredit belum lengkap. */
  bannerStrukturBelumLengkap(): Locator {
    return this.page.getByText(/Data struktur kredit belum lengkap/i).first();
  }

  async expectBannerStrukturBelumLengkap() {
    await expect(this.bannerStrukturBelumLengkap()).toBeVisible({ timeout: 15000 });
  }

  /** "Daftar produk kredit (n)". */
  async jumlahProduk(): Promise<number> {
    const teks = await this.page.getByText(/Daftar produk kredit\s*\(\d+\)/i).first().innerText({ timeout: 15000 });
    return Number(/\((\d+)\)/.exec(teks)?.[1] ?? NaN);
  }
}
