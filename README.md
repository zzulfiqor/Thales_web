<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/thales-logo-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/thales-logo-light.png">
    <img alt="Thales" src="docs/assets/thales-logo-light.png" width="320">
  </picture>
</h1>

**Pilih produk Shopee, tulis thread, lalu tentukan waktu terbitnya.**

Thales membantu kreator afiliasi Indonesia menyiapkan rekomendasi untuk beberapa akun Threads. Kamu bisa memilih banyak produk sekaligus dan tetap meninjau setiap tulisan sebelum menjadwalkannya.

**[Coba Thales di Vercel ↗](https://thales-web.vercel.app)**

### Coba dalam satu menit

1. Di **Produk → Pilih banyak**, pilih dua produk lalu klik **Buat draf**. Buka salah satu dari halaman **Draf**.
2. Pilih **Seri**, sunting pembuka dan atur urutan balasan. Tutup lalu buka kembali draf untuk mencoba simpan otomatis.
3. Pilih waktu kosong, klik **Tinjau thread**, cek bagian terakhir, lalu pilih **Setujui & jadwalkan**.
4. Di **Kalender**, klik **Jalankan jadwal berikutnya**. Jam simulasi maju ke unggahan terdekat. Buka **Riwayat** untuk memeriksa hasilnya.

**Mode simulasi.** Data contoh dimulai pada 17 Desember 2026 pukul 16.20 WIB. Draf, produk, dan jadwal disimpan di browser ini. Penulisan memakai templat lokal. Login Threads bersifat opsional untuk membaca profil dan statistik. Publikasi dan jadwal tetap berupa simulasi. Produk contoh tersedia; gunakan impor manual atau Companion (bila diizinkan Shopee) untuk rekomendasi yang dirender pada tab Affiliate. Pilih **Simulasi → Kembalikan data contoh** untuk menghapus perubahan lokal dan mengulang demo.

### [Kalender konten](https://thales-web.vercel.app/#kalender)

Pilih **Bulan** untuk melihat tanggal yang terisi atau **Minggu** untuk membandingkan jumlah thread tiap hari. Pilih tanggal untuk melihat agenda dan sisa kapasitas. Saat berganti bulan, lembar kalender terbalik mengikuti arah navigasi. Aktifkan pengurangan gerakan di perangkat untuk menonaktifkan efek. Klik salah satu **Jam kosong** lalu pilih produk. Editor akan memakai tanggal dan jam itu, lalu memeriksa jeda untuk produk tersebut.

![Kalender bulanan Thales dan agenda harian dengan penanda waktu simulasi](docs/assets/kalender.png)

### [Akun Threads](https://thales-web.vercel.app/#akun-threads)

Buka avatar di kanan atas, atau pilih **Akun Threads** di menu ponsel.

- Pilih **Tambah akun** lalu tempel beberapa nama pengguna atau tautan, pisahkan dengan koma atau baris baru. Ganti akun dari navbar. Katalog dibagikan, sedangkan draf, agenda, jam simulasi, dan riwayat terpisah.
- Masukkan nama sapaan dan nama pengguna Threads. Bisa juga tempel tautan profil. Pratinjau berubah saat kamu mengetik.
- Pilih templat awal untuk draf baru dan klik **Simpan perubahan**. Draf yang sedang dikerjakan mempertahankan teksnya. Jadwal yang sudah disetujui dan riwayat mempertahankan akun semula.
- Profil manual hanya berlaku di simulasi. Untuk memuat nama pengguna melalui Meta, lihat [konfigurasi login](docs/THREADS.md). Aplikasi tidak meminta kata sandi lewat formulir.

### [Statistik Threads](https://thales-web.vercel.app/#statistik)

Tab **Live** menampilkan hingga 10 unggahan terbaru dari akun yang sudah dihubungkan lewat Meta. Urutkan berdasarkan tayangan, suka, balasan, repost, atau kutipan. Tab **Simulasi** menghitung thread terkirim, produk unik, bagian, dan hari aktif dari data lokal per akun. Lihat [izin dan konfigurasi](docs/THREADS.md).

### Cakupan skema Threads

Lihat [hasil pemeriksaan skema](docs/SCHEMA-CHECK.md) dan [cara menghubungkan Threads serta Shopee Affiliate](docs/INTEGRATIONS.md).

### Yang sudah bisa dicoba

- Di **Produk → Impor produk**, pilih CSV atau XLSX dan periksa pratinjau sebelum memasukkan baris valid ke katalog. Isi kolom opsional `image_url` dengan URL HTTPS langsung ke foto, atau gunakan foto Companion yang cocok berdasarkan kunci atau tautan produk. Untuk produk lama, impor ulang dengan URL foto atau buka detail produk lalu pilih **Tambah foto**. Unggahan foto disimpan di browser.
- Di **Produk → Pilih banyak**, pilih 2–7 produk lalu klik **Buat satu seri**. Tulis pembuka dan periksa harga serta tautan otomatis untuk setiap balasan.

- Buka lonceng di navbar untuk memeriksa notifikasi. Klik judul untuk membuka detail, atau tandai semuanya sebagai dibaca. Thread yang perlu dicek tetap menunggu konfirmasi.
- Di **Hari ini**, garis **Sekarang** memisahkan aktivitas yang sudah lewat dari jadwal berikutnya.
- Cari isi thread dari agenda atau daftar draf. Tekan `/` untuk mencari atau `N` untuk mulai menulis.
- Buat draf sekaligus dari pilihan produk. Produk yang sudah memiliki draf dilewati. Setiap draf baru dalam satu pilihan mendapat usulan waktu berbeda selama tersedia.
- Gunakan templat Singkat, Pertanyaan, atau Seri. Tambahkan balasan, ubah urutannya, urungkan pergantian templat, atau salin teks final per bagian.
- Lanjutkan draf terakhir dari **Hari ini**, duplikat draf, atau gunakan kembali tulisan lewat **Salin ke draf baru** di detail riwayat.
- Pilih salah satu dari tiga usulan waktu WIB atau atur sendiri. Slot baru terpakai setelah persetujuan. Jam yang sama, lebih dari lima thread per hari, dan pengulangan produk dalam 24 jam ditolak sesuai aturan demo.

### Menjalankan secara lokal

Gunakan Node.js 22.12+ dan npm dari direktori utama setelah mengkloning repo.

```sh
npm ci
node --test
npm run dev
```

Jalankan `npm run build` untuk membuat folder `dist/` dan `npm run preview` untuk menguji hasilnya. Prototipe React dan Vite tidak memerlukan kunci API.

## Pratinjau dasbor

![Agenda Thales, notifikasi dari navbar, penyusunan seri, pratinjau dan kalender](docs/assets/thales-dashboard.gif)

## Daftar fitur

Daftar ini melacak kesiapan rilis produksi. Beberapa alur sudah bisa dicoba dalam simulasi. Kotak akan dicentang setelah fitur lulus [uji penerimaan](docs/DELIVERY.md#matriks-uji-penerimaan). Lihat [PRD](docs/PRD.md#lingkup) untuk batas setiap tahap.

### P0 · Pilot untuk satu kreator

- [ ] **Dasbor hari ini** — Lihat unggahan yang perlu diperiksa, akan terbit, dan sudah terkirim. Pilih jumlahnya untuk membuka daftar terkait.
- [ ] **Koneksi dan simulasi** — Periksa akun serta izin Threads. Uji alur dengan data contoh tanpa menerbitkan konten.
- [ ] **Katalog produk** — Tambahkan produk secara manual atau impor CSV. Tinjau perubahan, duplikat, dan baris bermasalah sebelum menyimpan.
- [ ] **Pencarian dan pemeringkatan** — Filter produk berdasarkan kategori dan harga. Lihat kontribusi rating, jumlah terjual, dan tarif komisi terhadap skor.
- [ ] **Draf Threads** — Simpan otomatis, buat draf massal, dan kelola revisi di server. Gunakan templat atau bantuan AI opsional.
- [ ] **Pratinjau dan persetujuan** — Periksa harga, tautan, dan keterangan afiliasi sebelum menyetujui setiap versi untuk akun tujuan.
- [ ] **Kalender publikasi** — Jadwalkan, ubah waktu, atau batalkan unggahan dalam WIB. Jeda antrean Threads.
- [ ] **Pemeriksaan sebelum kirim** — Periksa masa berlaku harga, batas harian, dan pengulangan produk. Tahan unggahan jika harga perlu diverifikasi ulang.
- [ ] **Publikasi terjadwal** — Terbitkan teks yang sudah disetujui ke Threads setelah izin dan uji integrasi terpenuhi.
- [ ] **Riwayat dan pemulihan** — Filter hasil per tanggal dan status. Periksa bukti publikasi jika hasilnya belum pasti agar unggahan tidak terkirim dua kali.

### P1 · Integrasi dan format lanjutan

- [x] **Thales Companion** — Pembacaan rekomendasi yang tampil pada tab Shopee, opsi baca ulang tiap 30 menit, cache lokal, serta tinjau & impor ke katalog (perlu izin Shopee; kompatibilitas dashboard riil belum diverifikasi). [Panduan](docs/INTEGRATIONS.md#thales-companion-tanpa-open-api).
- [ ] **Shopee Affiliate API** — Cari penawaran, buat tautan afiliasi resmi, dan sinkronkan harga sesuai akses akun. Input manual tetap tersedia.
- [ ] **Laporan komisi** — Cocokkan pesanan dengan laporan Shopee. Pisahkan estimasi, komisi tervalidasi, dan transaksi ditolak. Tandai transaksi yang belum bisa dikaitkan dengan unggahan.
- [ ] **Seri Threads** — Terbitkan balasan secara berurutan dan lanjutkan dari bagian yang gagal setelah statusnya dipastikan.
- [ ] **Gambar produk** — Lampirkan satu gambar berizin per unggahan dan periksa hasilnya di pratinjau.

### P2 · Eksperimen

- [ ] **Autopilot** — Uji aturan publikasi otomatis yang diaktifkan pemilik dengan batas harian.
- [ ] **Variasi konten** — Bandingkan performa beberapa versi tulisan untuk produk yang sama.
- [ ] **Rekomendasi waktu terbit** — Gunakan riwayat performa Threads untuk menyarankan jam publikasi.

## Mulai di sini

| Kalau ingin… | Buka |
| --- | --- |
| Memahami pengguna, batas MVP, dan kriteria penerimaan | [PRD](docs/PRD.md) |
| Merancang layar dan menangani kegagalan dari sisi pengguna | [Alur dan antarmuka](docs/UX.md) |
| Memahami komponen, integrasi, dan pencegahan kirim ganda | [Arsitektur](docs/ARCHITECTURE.md) |
| Menghubungkan aplikasi React ke API Worker dan memahami model data D1 | [Kontrak API dan model data](docs/API-DATA.md) |
| Memilih pekerjaan pertama dan menguji rilis | [Backlog dan pengujian](docs/DELIVERY.md) |

## Contoh penggunaan

Di **Hari ini**, buka **Rak Kayu 3 Susun** yang berstatus **Perlu dicek**. Pilih **Gunakan ID contoh** lalu **Konfirmasi terbit**. Statusnya berubah menjadi **Terkirim** tanpa membuat unggahan kedua.

## Rencana implementasi

1. **Uji lokal.** Selesaikan satu alur dari input manual sampai bukti pengiriman simulasi. Gunakan data sintetis tanpa kredensial.
2. **Pilot satu kreator.** Hubungkan akun Threads yang sudah mendapat izin. Uji persetujuan, penjadwalan, pemulihan, dan penghentian pengiriman.
3. **Integrasi Shopee.** Aktifkan pencarian, pembuatan tautan, serta laporan sesuai akses akun. Impor manual tetap tersedia.

Frontend menggunakan React dengan JavaScript (JSX) dan Vite. Rencana backend menggunakan TypeScript dan Hono di Cloudflare Workers, dengan D1 untuk penyimpanan, Cron Triggers untuk penjadwalan, dan Workers AI sebagai opsi. Biaya bergantung pada kuota serta volume aktual. Semua keputusan yang masih terbuka dicatat di [rencana pengiriman](docs/DELIVERY.md).

**Kontribusi pertama** dapat dimulai dari TH-01 dan TH-02. Cantumkan ID kebutuhan, hasil uji, serta perubahan kontrak pada setiap PR. Gunakan data sintetis dalam contoh, tangkapan layar, dan laporan masalah.

