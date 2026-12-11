# 🌌 Galaxy Love

Galaksi 3D interaktif berbasis [Three.js](https://threejs.org/): partikel spiral, foto yang berubah menjadi bintang, planet dengan cincin teks, dan musik latar. Cocok sebagai kejutan romantis yang bisa dibuka di browser.

![Preview](gif.gif)

## ✨ Fitur
- Galaksi spiral 100.000 partikel dengan nebula dan bintang jatuh
- Foto kamu tampil sebagai partikel di lengan galaksi
- Planet pusat dengan cincin teks yang bisa diubah
- Klik planet → animasi kamera + musik dimulai
- Responsif untuk desktop dan ponsel

## 🛠️ Teknologi
HTML5, CSS3, JavaScript (ES Modules), Three.js 0.152 (via CDN), YouTube IFrame API.

## 📛 Nama Repository
Nama yang disarankan: **`galaxy-love`** (huruf kecil, tanpa spasi). Alternatif: `galaxy-love-ferdiyanto`, `love-galaxy-3d`.
Jika ingin alamat situs berbentuk `https://USERNAME.github.io/` (tanpa nama repo), beri nama repo `USERNAME.github.io`.

## 📖 Cara Penggunaan
1. **Buka situs** (lokal atau GitHub Pages) di browser, sebaiknya Chrome/Edge/Firefox terbaru. Ponsel dalam mode landscape lebih nyaman.
2. Kamu akan melihat planet di tengah layar dengan ikon kursor dan teks petunjuk.
3. **Klik / ketuk planet** → layar penuh, musik mulai, kamera terbang masuk ke galaksi.
4. Setelah animasi selesai:
   - **Geser (drag)** untuk memutar pandangan
   - **Scroll / cubit (pinch)** untuk zoom in/out
   - Dekatkan kamera ke partikel foto untuk melihat fotonya lebih jelas
5. Jika musik tidak otomatis berbunyi, klik tombol **Mainkan Musik 🎵** di kanan atas.

## 🧑‍🏫 Tutorial Lengkap

### A. Persiapan
1. Pasang [Git](https://git-scm.com/downloads) dan editor seperti [VS Code](https://code.visualstudio.com/).
2. Buat akun di [github.com](https://github.com).
3. Unduh/clone proyek ini dan buka foldernya di VS Code.

### B. Personalisasi
1. **Nama pembuat** — buka `index.html`, cari `<div id="credit">` lalu ganti namanya.
2. **Teks di cincin planet** — buka `script.js`, cari bagian `KONFIGURASI`:
   ```js
   const RING_TEXTS = [
     'Galaxy of love From NAMAMU',  // cincin 1
     'I love you',                  // cincin 2
     '♡Happy Girlfriend day♡',      // cincin 3
     '01/08/2025',                  // cincin 4
   ];
   const HINT_TEXT = 'Happy Girlfriend Day!';
   ```
   Tambah item baru = tambah cincin baru.
3. **Foto** — ganti `images/img1.jpg` dan `images/img2.jpg` dengan fotomu (nama dan format `.jpg` harus sama). Foto PNG bisa dikonversi ke JPG di iloveimg.com. Untuk menambah foto, tambahkan path baru di `DEFAULT_HEART_IMAGES` pada `script.js`.
4. **Musik** — buka `index.html`, ubah `VIDEO_ID` (bagian setelah `v=` pada link YouTube), `START_TIME`, dan `END_TIME` (dalam detik).

### C. Tes di komputer
Buka terminal di folder proyek, lalu:
```bash
python -m http.server 8000
```
Buka `http://localhost:8000`. (Jangan klik dua kali `index.html`, karena ES Modules tidak jalan lewat `file://`.)

### D. Upload ke GitHub
1. Di GitHub klik **New repository**, isi nama `galaxy-love`, pilih **Public**, **jangan** centang README/.gitignore/license, lalu **Create repository**.
2. Di terminal folder proyek:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/USERNAME/galaxy-love.git
   git push -u origin main
   ```
   Ganti `USERNAME` dengan username GitHub-mu.

### E. Aktifkan GitHub Pages (agar bisa dibagikan)
1. Buka repo → **Settings → Pages**.
2. Pada *Build and deployment*, pilih **Deploy from a branch**, branch **main**, folder **/ (root)**, klik **Save**.
3. Tunggu 1–3 menit, lalu buka `https://USERNAME.github.io/galaxy-love/`. Kirim link itu ke orang spesialmu 💖

### F. Update setelah mengubah sesuatu
```bash
git add .
git commit -m "Ubah teks dan foto"
git push
```

### G. Masalah umum
| Masalah | Solusi |
|---|---|
| Layar hitam / tidak muncul | Pastikan dibuka lewat `http://localhost`, bukan `file://`; cek Console (F12) |
| Foto tidak tampil | Nama harus persis `img1.jpg`, `img2.jpg` di folder `images/` |
| Musik tidak bunyi | Klik tombol musik; beberapa browser memblokir autoplay |
| Situs GitHub Pages 404 | Tunggu beberapa menit; pastikan Pages aktif dan `index.html` ada di root |
## 🙏 Kredit
- Proyek ini adalah versi yang dimodifikasi dan dirapikan dari **Galaxy-love** oleh [Miko-Ard](https://github.com/Miko-Ard/Galaxy-love). Hak cipta kode asli tetap milik pembuat aslinya.
- Dimodifikasi oleh Ferdiyanto: perbaikan bug, refactor, dan komentar kode berbahasa Indonesia.
- [Three.js](https://github.com/mrdoob/three.js) — lisensi MIT.
