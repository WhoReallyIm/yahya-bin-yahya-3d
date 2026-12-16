# Majelis Imam Malik: kisah Yahya bin Yahya al-Laitsi (3D, Remotion)

Video vertikal 1080x1920, 30 fps, **2.010 frame (67 dtk)**. Karakter kartun 2D (kartu billboard) di dunia 3D WebGL2 yang dirender langsung (bukan three.js), dibungkus Remotion.
Layar 100% bersih (tanpa teks apa pun) dan **tanpa audio**.

## Isi
| File | Fungsi |
|---|---|
| `src/majelis/toon.ts` | Karakter + gajah (dari `toon_baru.ts`, tidak diubah) |
| `src/majelis/shade.ts` | Shader dunia/kartu/langit/bloom/DOF/pendar (dari `shade.ts`, tidak diubah) |
| `src/majelis/build.ts` | Geometri: serambi Masjid Nabawi, jalan luar, bangunan tanah liat, kurma, bukit pasir |
| `src/majelis/paint.ts` | Tekstur prosedural: lantai tikar pelepah kurma (cahaya dipanggang), jalan, gurun, sprite |
| `src/majelis/layout.ts` | Tata letak, arah matahari, jalur arak-arakan, tinggi bukit pasir |
| `src/majelis/lights.ts` | Palet cahaya (majelis, luar, gurun) |
| `src/majelis/cast.ts` | Pemeran per frame (Imam, Yahya, 29 murid, 14 warga, pawang, gajah) |
| `src/majelis/story.ts`, `shots.ts` | 20 shot kamera mengikuti tabel ketukan naskah |
| `src/majelis/world.ts` | Perender WebGL2 (MSAA, tinta, kartu, berkas cahaya, bloom, DOF) |
| `src/majelis/Majelis.tsx`, `src/Root.tsx`, `src/index.ts`, `remotion.config.ts` | Pembungkus Remotion |
| `scripts/` | `cek.mjs`, `stills.mjs`, `sheet.mjs`, `video.mjs` |
| `.github/workflows/render.yml` | Render di GitHub Actions (4 potongan paralel, lalu digabung) |

## Pakai
```bash
npm install
npm run tipe          # cek tipe
npm run cek           # logika semua frame (jarak lensa >= 2 m, kamera tidak diam, miring <= 28 derajat)
npm run studio        # pratinjau Remotion
npm run render        # out/majelis.mp4 (lokal)
```
Pratinjau tanpa Remotion (Playwright + SwiftShader; atur `CHROME_PATH` bila perlu):
```bash
node scripts/stills.mjs 0.5 750 1050     # PNG di out/stills
node scripts/sheet.mjs 0.25              # lembar kontak per shot -> out/lembar.png
node scripts/video.mjs out/p.mp4 0.25    # video pratinjau
```
Di GitHub: tab Actions, "Render video Majelis", Run workflow. Hasil: artifact `majelis_yahya_bin_yahya`.

## Flag WebGL (remotion.config.ts)
`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader` lewat `Config.setChromiumFlags`.

## Catatan jujur
- Terverifikasi di sandbox: cek tipe lolos, `cek.mjs` lolos, 1 frame lewat `remotion still` (frame 750, skala 0,25) berhasil, dan 20 frame per shot serta beberapa frame skala penuh lewat Playwright + SwiftShader.
- **Belum pernah dirender penuh** (2.010 frame) dan workflow GitHub Actions belum dijalankan. Di sandbox 1 core, frame skala penuh butuh sekitar 8-18 dtk; di runner 4 vCPU diperkirakan beberapa kali lebih cepat, tapi itu perkiraan, bukan hasil ukur.
- Cahaya serambi dipanggang ke warna vertex dan tekstur lantai (tanpa shadow map). Bayangan kolom tipis dan bayangan karakter dihitung/dihamparkan secara pendekatan.
- Pose kartu `toon.ts` dipakai apa adanya; sebagian kombinasi pose/ekspresi (mis. gerak tangan saat duduk) belum diperiksa satu per satu.
- Audio tidak ada; timing mengikuti timestamp naskah (30 fps), bukan file audio.
