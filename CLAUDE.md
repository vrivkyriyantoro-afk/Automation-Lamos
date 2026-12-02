# CLAUDE.md

Ikuti aturan di **[AGENTS.md](AGENTS.md)**.
Baca konteks secara efisien untuk menghemat token:
- **`PROJECT_CONTEXT.md`**: baca **Konvensi DOM (2.3)**, **Gotcha (5)**, dan **Status & TODO (7)**.
- **`PROJECT_HISTORY.md`**: hanya 10 entri terbaru, baca 3–5 teratas. Arsip lama di `docs/history/` (grep, jangan baca penuh).
Di akhir sesi, tambah entri ringkas di `PROJECT_HISTORY.md` sesuai template `AGENTS.md` bagian 3, lalu `npm run history:archive`.
