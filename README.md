# Pasang — a living almanac of the sea

> **Scroll = menyelam.** Dari permukaan laut hingga Challenger Deep (10.935 m), dengan langit yang mengikuti jam lokalmu, fase bulan yang dihitung, dan pasang yang hidup.

![Hero — permukaan laut](public/preview-hero.jpg)

---

## Daftar Isi

- [Demo](#demo)
- [Fitur](#fitur)
- [Screenshot](#screenshot)
- [Tech Stack](#tech-stack)
- [Arsitektur](#arsitektur)
- [Menjalankan Proyek](#menjalankan-proyek)
- [Parameter QA](#parameter-qa)
- [Aturan Performa](#aturan-performa)
- [Catatan Fakta](#catatan-fakta)
- [Struktur Direktori](#struktur-direktori)

---

## Demo

> *Coming soon — deploy link akan ditambahkan di sini.*

---

## Fitur

### 🌊 Now — Permukaan
- **Langit real-time**: warna langit (gradien top → horizon → air) dihitung dari jam lokal pengunjung menggunakan palette 24 titik dengan interpolasi smooth.
- **Fase bulan**: dihitung secara astronomikal dari timestamp — posisi matahari dan bulan, iluminasi, nama fase.
- **Pasang lunar**: estimasi tinggi pasang dari siklus M2 principal — spring tide saat purnama/bulan baru, neap saat kuartal. Bukan prediksi navigasi, tapi akurat untuk keperluan ilustrasi.
- **Dial waktu**: seret untuk melihat langit/laut di jam mana saja (awan siang, bintang & bintang jatuh malam). Keyboard: ← → per menit, Shift per jam, Home = kembali ke sekarang.

### 🫧 Pull — Tarikan Pasang
- Seret bulan mengelilingi Bumi — pasang purnama vs perbani divisualisasikan secara interaktif, menjelaskan *mengapa* ada dua air pasang per hari.

### 🏖️ Shore — Pantai
- Pantai dilihat dari udara sebagai satu badan air dengan gradien kedalaman (toska dalam → turkuois → bening di atas pasir, kaustik di bagian dangkal).
- Ombak pecah secara prosedural: alun dari laut lepas mendangkal, air naik dengan tepi berenda dan kaustik, surut meninggalkan buih dan pasir basah yang mengering.
- **Garis air mengikuti pasang** — saat pasang tinggi, air dangkal membanjiri pantai sampai dekat kolam pasang.
- Tombol **"Watch a day of tides"**: 24 jam 50 menit pasang diputar dalam ~28 detik.
- **Jejak kaki** di pasir terhapus tepat di tempat air menyentuh.
- **Kolam pasang** interaktif: stiker bisa dilempar ke kolam, ketuk untuk catatan.
- **Gelas styrofoam**: tulis namamu — gelas ikut menyelam di pojok kanan bawah, mengecil oleh tekanan, dan kembali sebagai suvenir di bagian akhir.

### 💡 Sunlight Zone — Fig. 1 "Where the colours go" (0–200 m)

![Sunlight Zone](public/preview-sunlight.jpg)

- Ikan merah tenggelam mengikuti scroll (atau diseret) melewati lima berkas cahaya.
- Warnanya dihitung per kedalaman dari laju serapan tiap panjang gelombang: merah hilang pertama, biru paling dalam — ikan merah tampak hitam di ~100 m.
- Ketuk ikan = lampu kapal selam (warna asli kembali sebentar).
- Kawanan ikan hidup di "air", bukan di layar: ikut tergulir bersama halaman tetapi berenang di jalurnya sendiri.
- **Penanda kedalaman**: batas selam rekreasi (40 m), rekor scuba (332 m), paus paruh Cuvier (2.992 m), Titanic (3.784 m) — masing-masing tepat di kedalamannya.

### 🌑 Twilight Zone — Fig. 2 "The false bottom" (200–1.000 m)
- Echogram sonar 24 jam yang naik saat senja dan turun saat fajar sesuai jam pengunjung — visualisasi *Deep Scattering Layer*, "dasar laut palsu" yang mengecoh sonar sejak Perang Dunia II.
- Arahkan/seret di sepanjang trek echogram untuk membaca datanya.

### 🔦 Midnight Zone — Fig. 3 "Who's there?" (1.000–4.000 m)

![Midnight Zone](public/preview-midnight.jpg)

- **Kursor = lentera** yang menyorot kegelapan total.
- Lima hewan laut dalam hidup di canvas dengan simulasi fisika (rantai Verlet):
  - *Atolla wyvillei* — lonceng merah tua berdenyut, sentuh untuk memicu "bioluminescent burglar alarm"
  - **Gulper eel** — mulut kantong membuka-menutup, ekor bergelombang
  - *Malacosteus niger* — berenang dengan sorot merah infranya
  - **Anglerfish** — joran esca memantul dengan cahaya
  - **Siphonophore** — melayang dan mengerut saat didekati
- Label bergaya pelat ilmiah (3a–3e) dengan garis penunjuk yang mengikuti hewan.
- Gerakan kursor meninggalkan **jejak plankton bercahaya**.
- Dalam gelap total: hanya cahaya bioluminesen hewan yang terlihat.

### 📐 Abyss — Fig. 4 "The weight of water" (4.000–10.935 m)

![The Abyss](public/preview-abyss.jpg)

- **Lembar ukur hidrografi** bergaya ilmiah: skala kedalaman 4.000–10.935 m.
- Mount Everest ditampilkan terbalik pada garis sumbu untuk perbandingan skala.
- Pita dimensi air di bawah puncak Everest terulur mengikuti scroll ("852 m below the summit" … "2.086 m" di dasar).
- **Instrumen tekanan**: atm sebagai angka utama, kg/cm² yang ikut berubah, angka makin tebal dan rapat seiring kedalaman (32 langkah berat huruf).
- Anotasi bergaris penunjuk: Zona Hadal (6.000 m), ikan terdalam tercatat (8.336 m), puncak Everest (8.849 m), Trieste 1960 (10.916 m), Challenger Deep (10.935 m).

### ⚓ Chrome & Navigasi
- **Tali duga (scrollbar)**: scrollbar bawaan browser diganti tali duga di tepi kanan. Pemberat timah turun seiring penyelaman, berayun saat scroll mulai/berhenti, bisa diseret. Tanda zonanya meniru tanda tali duga asli (kulit, kain belacu, bunting merah, serge). Tiap zona baru: *"By the mark · 200 m"*.
- **Kursor tetes air**: titik tepat di pointer + cincin tipis yang memanjang ke arah gerak lalu memantul (tegangan permukaan). Di kontrol: cincin = lensa kaca dengan label aksi melingkar. Klik = riak.
- **Gelas styrofoam**: perjalanan dari permukaan → dasar, mengecil oleh tekanan sesuai hukum fisika, kembali sebagai suvenir.

---

## Tech Stack

| Layer | Teknologi |
|---|---|
| Framework | [Next.js 16](https://nextjs.org/) (App Router) |
| UI | [React 19](https://react.dev/) + TypeScript |
| Animasi | [GSAP 3](https://gsap.com/) + `@gsap/react` |
| Scroll | [Lenis](https://lenis.darkroom.engineering/) + GSAP ScrollTrigger |
| WebGL | [OGL](https://github.com/oframe/ogl) (satu konteks, shader kustom) |
| Styling | [Tailwind CSS v4](https://tailwindcss.com/) |
| Linting | ESLint (config Next.js) |

---

## Arsitektur

```
src/
├── app/
│   ├── layout.tsx          Root layout, metadata, preload hints
│   ├── page.tsx            Urutan zona: Now → Pull → Shore → Dive →
│   │                       Sunlight → Twilight → Midnight → Abyss → Return
│   ├── globals.css         Design tokens, zona CSS, kursor, tali duga
│   └── icon.svg
│
├── components/
│   ├── chrome/             UI global — Header, Cursor, Sounding (tali duga),
│   │                       DepthGauge, Preloader
│   ├── gl/                 Ocean.tsx + shaders.ts — satu konteks WebGL (OGL)
│   │                       dan OceanLayer untuk komposisi
│   ├── canvas/             FishSchool · MarineSnow · Plankton — kanvas sticky
│   │                       ber-koordinat dunia
│   ├── sections/
│   │   ├── now/            HeroReadout · HeroTitle · ScrollCue
│   │   ├── pull/           Orbit (bulan interaktif)
│   │   ├── shore/          Surf · Footprints · TideBands · TidePool
│   │   ├── sunlight/       ColourDepth (ikan + berkas cahaya)
│   │   ├── twilight/       Echogram · Migration
│   │   ├── midnight/       Deep · Creatures · Lantern · Alarm
│   │   │   └── creatures/  angler · atolla · gulper · loosejaw ·
│   │   │                   siphonophore · kit (tipe shared)
│   │   ├── abyss/          Plate · Measure · Pressure · Seafloor
│   │   └── return/         ReturnActions
│   ├── cup/                CupCompanion · CupSign · CupSouvenir
│   ├── stickers/           Sticker · LiveStickers · shapes
│   ├── providers/          Experience (Lenis + ST + depth signal)
│   │                       MotionManager · StickerManager
│   └── ui/                 ErodeText · Magnetic · TimeDial · WaveDivider · text
│
├── content/
│   └── copy.ts             Semua teks (EN + nama zona), fakta NOAA
│
└── lib/
    ├── moon.ts             Kalkulasi fase + posisi bulan (astronomikal)
    ├── tide.ts             Estimasi tinggi pasang M2 dari siklus bulan
    ├── sky.ts              Palette 24 titik → interpolasi warna langit/air
    ├── sky-store.ts        Reactive store untuk state langit
    ├── depth.ts            Sinyal kedalaman dari scroll position
    ├── colour-depth.ts     Fungsi serapan warna per kedalaman (Beer–Lambert)
    ├── surf.ts             Helpers untuk fisika ombak pantai
    ├── tide-lapse.ts       Time-lapse 24 jam pasang
    ├── ticker.ts           Satu requestAnimationFrame lewat gsap.ticker
    ├── rect.ts             Cache getBoundingClientRect (tidak per frame)
    ├── pointer.ts          Unified pointer state
    ├── scroll.ts           Scroll utilities
    ├── audio.ts            Web Audio (efek suara ambient)
    ├── cup.ts              State & fisika gelas styrofoam
    ├── deep.ts             Helpers zona tengah malam
    ├── env.ts              Device tier detection (high/mid/low)
    ├── hydrated.ts         SSR hydration guard
    ├── intro.ts            Preloader logic
    └── math.ts             lerp, smoothstep, mixRgb, hexToRgb, dll.
```

---

## Menjalankan Proyek

```bash
# Install dependencies
npm install

# Dev server (http://localhost:3000)
npm run dev

# Production build
npm run build
npm run start

# Lint
npm run lint
```

**Node.js** versi 18+ direkomendasikan.

---

## Parameter QA

Tambahkan query string di URL untuk pengujian cepat:

| Parameter | Contoh | Fungsi |
|---|---|---|
| `t` | `?t=2026-10-30T21:40` | Kunci waktu (langit, bulan, pasang) ke momen tertentu |
| `q` | `?q=low` | Paksa device tier: `high` / `mid` / `low` |
| `motion` | `?motion=reduce` | Simulasikan `prefers-reduced-motion` |

---

## Aturan Performa

Desain performa proyek ini dioptimalkan dari ground-up:

- **Satu `requestAnimationFrame`**: semua animasi per-frame lewat `gsap.ticker` (`lib/ticker.ts`) dan berhenti saat zona di luar layar.
- **Nol render React per frame**: posisi elemen dibaca dari cache (`lib/rect.ts`), bukan `getBoundingClientRect` tiap frame.
- **Satu konteks WebGL**: shader dikompilasi asinkron (`KHR_parallel_shader_compile`), resolusi turun otomatis bila frame > ~21 ms, tidak menggambar saat tertutup zona opaque atau preloader.
- **CSS animation pause**: animasi CSS di-pause di zona yang tidak terlihat (`.zone[data-inview]`).
- **Kanvas sticky** (jejak kaki, ikan, salju laut, plankton): layer setinggi satu layar, bukan setinggi zona — zona yang memuatnya memakai `.clip-box` (`overflow: clip`).
- **Lazy hydration**: tiap zona dibungkus `<Suspense>` supaya hydration terpecah jadi task-task pendek. Draggable stiker dibuat saat stiker pertama kali ditekan.
- **Echogram**: dilukis sekali ke `ImageData` dalam irisan idle ≤ 6 ms dengan tabel lookup, bukan per frame.
- **Surf canvas**: dua kanvas yang ter-scroll secara native bersama halaman; hanya pita yang terlihat + setengah layar overscan yang digambar ulang; berhenti bila pita itu kering.
- **Kanvas ber-koordinat dunia**: konten di-scroll dengan offset, bukan menempel di layar; marine snow di-wrap dengan modulo.
- **Midnight Zone**: satu canvas menggambar tubuh hewan → dipotong dengan mask lubang lentera → cahaya bioluminesen di atasnya. Simulasi Verlet hanya berjalan untuk hewan di dekat layar; berhenti total bila tidak ada yang mendekati.
- **Kursor**: hanya menulis `transform` saat pointer atau pegas bergerak — diam = nol penulisan DOM. Status dibaca dari `pointerover` + hit-test tiap ≥ 120 ms.
- **Abisal**: `Plate.tsx` adalah markup statis server (nol JS untuk render awal). `Pressure.tsx` menulis teks hanya saat nilai berubah, berat huruf dalam 32 langkah diskret.
- **Tali duga**: hanya menulis `transform` saat nilai berubah — diam = nol penulisan DOM. Scrollbar bawaan disembunyikan via `html[data-js]` (diset sebelum paint pertama) sehingga lebar halaman tidak bergeser.

---

## Catatan Fakta

Semua data saintifik bersumber dari:

- **NOAA Ocean Service & NOAA Ocean Exploration**: batas zona cahaya (200 m / 1.000 m), +1 atm per 10,06 m, kedalaman Challenger Deep ±10.935 m, migrasi vertikal harian sebagai "greatest migration on Earth", urutan hilangnya warna (merah dulu, biru paling dalam; ikan merah tampak hitam di 100 m; cahaya turun 10× tiap 75 m), "false bottom" sonar Perang Dunia II (lapisan 300–500 m siang hari).
- **Scripps Institution of Oceanography**: xenophyophore di 10.641 m (2011), *Hirondellea gigas* dari 10.929 m.
- **Wikipedia**: koordinat Challenger Deep 11°22,4′LU 142°35,5′BT.
- **Kalkulasi**: kg per cm² = atm × 1,0332; 2.086 m = 10.935 − 8.849 (tinggi Everest); kedalaman 1% per warna di Fig. 1 adalah perkiraan untuk air laut jernih.

> Pasang yang ditampilkan adalah **estimasi lunar**, bukan prediksi navigasi.

---

## Lisensi

MIT
