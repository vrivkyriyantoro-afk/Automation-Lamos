# Green flow — COMMON (login, buka bucket)

> Bagian dari registry [GREEN_FLOWS.md](../GREEN_FLOWS.md) (aturan, status, fakta data uji, peta dependensi ada di sana). Pemilik: `qa-step-mapper`. Satu entri = satu flow `GF-<BUCKET>-<NAMA>`.

### GF-COMMON-LOGIN
- **Status:** LOLOS (dipakai semua suite hijau, mis. 4949 `run-history/2026-11-18T01-45-56-960Z.json`)
- **Prasyarat:** `.env` berisi `LAMOS_USERNAME`, `LAMOS_PASSWORD`
- **Langkah:** `new LoginPage(page)` → `goto()` → `login(user, pass)` → `expectLoginSuccess()` | `pages/base/LoginPage.ts`, `tests/bucketAgunan/_shared/agunanModal.ts:13-19`
- **Catatan:** redirect SSO Kratos + render awal 60–90 detik → `test.setTimeout(180000)` (Gotcha 11). Flaky di `LoginPage.ts:55` (`not.toHaveURL` kratos): TC-4949-08 gagal login (`run-history/2026-11-18T01-45-56-960Z.json`), `login.spec.ts` gagal (`2026-11-13T07-29-29`). Jangan menjalankan dua run SIT paralel.

### GF-COMMON-BUKA-BUCKET
- **Status:** LOLOS
- **Prasyarat:** GF-COMMON-LOGIN
- **Langkah:** `page.goto(<BASE>/lamos/credit-application/<APP_ID>/create?bucket=<bucketId>&debtorType=individual|business)` atau `new CreditApplicationForm(page).goto(appId, bucketId)` | `pages/base/BucketSection.ts:35`. Pindah tab dalam halaman: `[role=tab][id=<bucket>]` + `waitForURL(/bucket=/)` (`s2cml-6020.spec.ts:41-48`).
- **Bucket id:** lihat `PROJECT_CONTEXT.md` 2.1. Alias `collateral` → `agunan` (`BucketSection.ts:18-19`).
- **Catatan:** selalu cek `page.url()` sebelum menyimpulkan data SIT kosong (Gotcha 14).
