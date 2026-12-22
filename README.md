# Xen AI

Website AI berbahasa Indonesia yang bisa diajak ngomong — chat sungguhan,
input suara, jawaban bersuara, dan buat gambar. Dibuat oleh **Nelzz**, Pembuat/Creator Xen AI (role tertinggi). Xen AI mengenali Nelzz sebagai Pembuatnya di semua mode; tanpa login, pengakuan itu berdasarkan pengakuan pengguna di chat, bukan verifikasi identitas teknis.

**Live:** https://xen-ai-errtks.vercel.app/

## Fitur

- 💬 **Chat AI sungguhan** — tombol **＋ Bikin Percakapan** dan **🗑 Hapus Percakapan** (dengan konfirmasi) selalu terlihat di topbar, termasuk di HP, dengan riwayat percakapan (tersimpan di
  `localStorage` browser), daftar percakapan di sidebar, chat baru, dan
  hapus percakapan.
- 🎤 **Input suara** bahasa Indonesia (Web Speech API
  `SpeechRecognition`, `id-ID`) — tap mikrofon, ngomong, langsung terkirim.
  Paling baik di Chrome/Edge; browser lain menampilkan pesan bila tidak
  mendukung.
- 🔊 **Jawaban bersuara** (`speechSynthesis`, `id-ID`) dengan toggle
  on/off, tombol berhenti, dan tombol "Dengarkan" di tiap jawaban.
- 🎨 **Buat gambar** dari prompt teks (mode Gambar, atau minta
  "buatkan gambar …" di chat).
- 🎭 **Mode/persona:** Umum, Coding, Penulis, Guru, Buat Gambar, dan
  🔥 Toxic (galak ala tongkrongan/gaming, suka nge-roast tapi tetap
  menjawab dengan benar).
- ⚡ **Pilihan penyedia:** Xen Cepat (Kilo Gateway `kilo-auto/free`),
  Xen Darurat (OVHcloud AI Endpoints), atau Xen Cadangan (Pollinations).
- 🌙 **Tema gelap/terang**, responsif untuk HP, salin jawaban,
  indikator mengetik, Enter untuk kirim / Shift+Enter baris baru.
- 🚀 **Upgrade 10x:** markdown + syntax highlight dengan tombol salin
  kode, ekspor percakapan (.txt/.md), pencarian riwayat, ganti nama
  percakapan, regenerasi jawaban, edit pesan terakhir, statistik
  kata/karakter, pintasan keyboard (Ctrl+K, Ctrl+/, Esc), PWA
  (manifest + ikon, bisa di-install), SEO/Open Graph, halaman 404,
  mode fokus/fullscreen, pengaturan kecepatan/nada/pilihan suara TTS,
  mode ngobrol suara berkelanjutan, unggah file teks untuk dibaca AI,
  dan galeri gambar hasil generate yang tersimpan lokal.

## Cara kerja

- `index.html` — seluruh antarmuka (HTML/CSS/JS inline, tanpa aset
  eksternal).
- `api/chat.js` — Vercel serverless function. Menerima
  `POST { messages: [{role, content}], mode, model }`, memberi system
  prompt Xen AI sesuai mode, memanggil API AI gratis tanpa key
  (utama: Kilo Gateway `https://api.kilo.ai/api/gateway/chat/completions`
  model `kilo-auto/free`; cadangan darurat: OVHcloud AI Endpoints
  `https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions`
  model `gpt-oss-20b` / `Meta-Llama-3_3-70B-Instruct` /
  `Mistral-Small-3.2-24B-Instruct-2506` dibalapkan; cadangan terakhir:
  Pollinations `https://text.pollinations.ai/…`), dan mengembalikan
  JSON `{ reply, model, upstreamModel, mode }`.
  Input divalidasi dan dibatasi (maks. 20 pesan, 4.000 karakter/pesan).
- Gambar dibuat lewat `https://image.pollinations.ai/prompt/…`.
- Bila backend gagal, browser mencoba memanggil Kilo, lalu OVHcloud, lalu Pollinations
  langsung (IP pengguna sendiri); bila tetap gagal, chat menampilkan
  jawaban cadangan lokal agar tidak mati total.
- `manifest.json` + `icon.svg` — PWA agar bisa di-install.
- `404.html` — halaman tidak ditemukan.

## Catatan

Chat memakai API AI gratis tanpa API key (Kilo Gateway, cadangan
darurat OVHcloud AI Endpoints, lalu Pollinations) dan gambar memakai
Pollinations. Limit anonim OVHcloud resmi 2 request/menit per IP per
model, jadi OVH hanya jalur darurat bila Kilo gagal — bukan jalur utama. Kecepatan dan
ketersediaannya bisa berubah sewaktu-waktu — endpoint teks klasik
Pollinations sendiri sedang error di sisi mereka sejak 2026-12-15,
karena itu Kilo dijadikan jalur utama. Bila kena batas pemakaian
gratis, tunggu sebentar lalu kirim lagi.

## Menjalankan lokal

Buka `index.html` langsung di browser untuk antarmukanya (chat akan
memakai jalur cadangan langsung ke Pollinations), atau jalankan dengan
Vercel CLI agar `api/chat.js` ikut berjalan:

```bash
npx vercel dev
```

Deploy production saat ini ada di Vercel project `xen-ai-errtks`.

## Upgrade 50x (20 Des 2026)

- 🎨 **Desain premium:** glassmorphism, avatar "X" bergradien, orb hero
  melayang, scrollbar gradien, bubble & animasi pesan lebih halus,
  indikator status server online (titik hijau) di topbar.
- 🎭 **12 mode:** Umum, Coding, Penulis, Guru, Buat Gambar,
  🧠 Mikir Mendalam, 🎭 Roleplay, 🌐 Penerjemah, 📝 Ringkas,
  💡 Ide Konten, 🎮 Teman Mabar, dan 🔥 Toxic — semua mengenali
  Nelzz sebagai Pembuat/Creator.
- ⌨️ **Efek ketik (typewriter)** jawaban dengan tombol ⏹ Stop;
  kecepatan ketik bisa diatur.
- 📚 **Perpustakaan prompt** 6 kategori, klik langsung terkirim.
- ⚙️ **Pengaturan lengkap:** ukuran font, efek/kecepatan ketik,
  ukuran & gaya gambar (anime/foto realistis/3D/cyberpunk/cat air/
  pixel art), ekspor/impor riwayat JSON, reset semua data.
- 📊 **Statistik sidebar:** jumlah percakapan, pesan, kata, dan
  streak harian.
- 📱 **PWA penuh:** service worker (cache shell + fallback offline),
  ikon PNG 192/512, tombol Install bila browser mendukung.
- 🖼 **Gambar:** pilihan ukuran (kotak/lebar/potret) dan gaya,
  seed acak, galeri lokal.
- 🎤 **Suara:** visualizer gelombang saat mendengarkan/berbicara.
- 💬 **Kualitas chat:** tombol Lanjutkan / Sederhanakan /
  Terjemahkan, reaksi emoji per jawaban, timestamp pesan,
  pin / arsip / duplikat percakapan.
- 🩺 **Backend:** `GET /api/health` dan `GET /api/models` internal
  untuk status UI; `POST /api/chat` tetap kompatibel.

## Upgrade 100x (20 Des 2026)

- 🎨 **Tema aksen** Ungu/Biru/Hijau/Oranye/Pink + **wallpaper chat**
  (grid/titik/aurora), tersimpan di browser.
- 📖 **Mode fokus membaca**, 🔍 cari & lompat ke pesan dalam
  percakapan, 🕐 jam lokal di topbar.
- ⌨️ **Perintah slash & lokal (instan, tanpa API):** `/hitung 12*8`,
  `/konversi 5 km ke m`, `/gambar …`, `/ringkas …`, `/terjemah …`,
  `/toxic …`, `/baru`, `/hapus`, `/jam`, `/catatan`, `/prompt`,
  plus `tambah tugas: …` dan `lihat tugas`.
- 📝 **Catatan tempel** dan ✅ **daftar tugas** lokal (modal + chat).
- 📖 **Kamus mini** istilah dengan pencarian.
- ↪️ **Saran balasan lanjutan** di bawah jawaban AI terakhir
  (termasuk kuis/flashcard di mode Guru).
- 📚 Prompt library bertambah kategori Kuis & Flashcard dan
  Nama & Logo.
- ⬇ **Ekspor HTML** rapi dan 🔗 **bagikan** percakapan
  (Web Share / salin teks).
- ✨ **Partikel latar** ringan yang bisa dimatikan, 🔔 suara
  notifikasi opsional, 🪫 mode hemat data (matikan efek ketik &
  partikel), deteksi bahasa sederhana untuk TTS (id/en).
- ℹ️ Halaman **Tentang Xen AI** — dibuat oleh Nelzz, Pembuat/Creator.

## Cadangan darurat OVHcloud (22 Des 2026)

- 🛟 Bila Kilo gagal/kena limit, `api/chat.js` otomatis mencoba
  OVHcloud AI Endpoints tanpa API key dengan membalap tiga model
  (`gpt-oss-20b`, `Meta-Llama-3_3-70B-Instruct`,
  `Mistral-Small-3.2-24B-Instruct-2506`), timeout 18 detik, sebelum
  Pollinations. Pilihan **Xen Darurat** di UI memaksa jalur ini duluan.
- Limit anonim resmi OVHcloud: 2 request/menit per IP per model
  (HTTP 429 bila lewat), jadi ini murni cadangan darurat.

## Upgrade FULL 100% (2026-12-22)

- **16 mode**: + 🩺 Tanya Sehat (info umum + disclaimer, bukan pengganti dokter),
  💰 Bisnis & Uang, 🎵 Lirik & Musik, 📚 Cerita & Dongeng.
- **Streaming jawaban asli (SSE)** dari Kilo Gateway (`stream:true` di
  `POST /api/chat`), fallback otomatis ke rantai penyedia biasa/typewriter.
- **Cadangan darurat**: Kilo → OVHcloud (3 model dibalapkan) → AI Horde
  (kunci anonim resmi, model dari daftar online) → Pollinations; retry
  sekali untuk Kilo saat 429/5xx.
- **Personalisasi**: nama panggilan pengguna, gaya jawaban
  (singkat/detail/santai/formal), bahasa UI Indonesia/English — dikirim
  sebagai `name`/`style`/`lang` ke backend dan dipakai juga di fallback browser.
- **Chat**: bookmark ⭐ per pesan, bagikan per pesan, folder/tag percakapan,
  pencarian global semua percakapan, mode baca layar penuh, ukuran teks &
  kecepatan bicara cepat di topbar, wake phrase "Xen" (Chrome/Edge).
- **Gambar**: gaya stiker/logo/wallpaper HP, variasi gambar terakhir
  (`/variasi`), unduh dari galeri.
- **Lainnya**: halaman statistik + pencapaian/streak, ekspor PDF (print),
  tur onboarding, banner update, pintasan Ctrl+Shift+F / Ctrl+Shift+S /
  Ctrl+., PWA cache `xen-ai-full100`.
- Login Pembuat **tidak** dibuat: tanpa backend akun yang aman, menyimpan
  kata sandi di kode klien tidak aman; pengakuan Pembuat tetap via chat.
