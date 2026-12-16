<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/thales-logo-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/thales-logo-light.png">
    <img alt="Thales" src="docs/assets/thales-logo-light.png" width="320">
  </picture>
</h1>

**Dari pilihan produk sampai laporan komisi, dalam satu dasbor.**

Thales membantu kreator afiliasi Indonesia memilih produk Shopee, menyusun rekomendasi untuk Threads dan Telegram, lalu memeriksa hasilnya. Kreator memegang kendali atas isi, tujuan, dan waktu publikasi.

**[Coba prototipe Thales di Vercel ↗](https://thales-web.vercel.app)**

### Coba dalam satu menit

1. Buka **Hari ini**, pilih rak kayu yang berstatus **Perlu dicek**, lalu gunakan ID contoh untuk mengonfirmasi publikasi Threads.
2. Di **Pilihan produk**, pilih headphone dan klik **Buat konten**. Sunting draf Threads dan Telegram, tinjau, setujui per kanal, lalu jadwalkan.
3. Buka **Kalender** dan pilih **Jalankan jadwal berikutnya** untuk memajukan jam simulasi. Periksa hasilnya di **Riwayat**.

Prototipe memakai data contoh dan jam simulasi mulai 17 Desember 2026 pukul 16.20 WIB. Perubahan disimpan di browser ini. Untuk memulai ulang, pilih **Simulasi → Kembalikan data contoh**. Akun, publikasi, komisi, dan data produk disimulasikan. Penyusunan teks menggunakan templat lokal.

### Menjalankan secara lokal

Gunakan Node.js 22.12+ dan npm dari direktori utama setelah mengkloning repo.

```sh
npm ci
npm run dev
```

Jalankan `npm run build` untuk membuat folder `dist/` dan `npm run preview` untuk menguji hasilnya. Prototipe React dan Vite tidak memerlukan kunci API.

## Pratinjau dasbor

![Simulasi dasbor Thales saat kreator memeriksa unggahan Threads dan mengonfirmasi bahwa unggahan sudah terbit](docs/assets/thales-dashboard.gif)

*Mockup dengan data simulasi.* Telegram sudah mengonfirmasi pengiriman. Setelah menemukan unggahan di Threads, kreator memasukkan ID unggahan agar Thales bisa mencatatnya sebagai terkirim tanpa menerbitkannya lagi.

## Daftar fitur

Daftar ini melacak kesiapan rilis produksi. Beberapa alur sudah bisa dicoba dalam simulasi. Kotak akan dicentang setelah fitur lulus [uji penerimaan](docs/DELIVERY.md#matriks-uji-penerimaan). Lihat [PRD](docs/PRD.md#lingkup) untuk batas setiap tahap.

### P0 · Pilot untuk satu kreator

- [ ] **Dasbor hari ini** — Lihat unggahan yang perlu diperiksa, akan terbit, dan sudah terkirim. Pilih jumlahnya untuk membuka daftar terkait.
- [ ] **Koneksi dan simulasi** — Periksa akun serta izin tiap kanal. Uji alur dengan data contoh tanpa menerbitkan konten.
- [ ] **Katalog produk** — Tambahkan produk secara manual atau impor CSV. Tinjau perubahan, duplikat, dan baris bermasalah sebelum menyimpan.
- [ ] **Pencarian dan pemeringkatan** — Filter produk berdasarkan kategori dan harga. Lihat kontribusi rating, jumlah terjual, dan tarif komisi terhadap skor.
- [ ] **Studio konten** — Buat dan sunting draf terpisah untuk Threads dan Telegram. Gunakan templat atau bantuan AI opsional.
- [ ] **Pratinjau dan persetujuan** — Periksa harga, tautan, dan keterangan afiliasi sebelum menyetujui setiap versi untuk akun tujuan.
- [ ] **Kalender publikasi** — Jadwalkan, ubah waktu, atau batalkan unggahan dalam WIB. Jeda satu kanal atau seluruh pengiriman.
- [ ] **Pemeriksaan sebelum kirim** — Periksa masa berlaku harga, batas harian, dan pengulangan produk. Tahan unggahan jika harga perlu diverifikasi ulang.
- [ ] **Publikasi terjadwal** — Terbitkan teks yang sudah disetujui ke Threads dan kanal Telegram. Aktifkan setiap kanal setelah izin dan uji integrasinya terpenuhi.
- [ ] **Riwayat dan pemulihan** — Filter hasil per tanggal, kanal, dan status. Periksa bukti publikasi jika hasilnya belum pasti agar unggahan tidak terkirim dua kali.

### P1 · Integrasi dan format lanjutan

- [ ] **Shopee Affiliate API** — Cari penawaran, buat tautan afiliasi resmi, dan sinkronkan harga sesuai akses akun. Input manual tetap tersedia.
- [ ] **Laporan komisi** — Cocokkan pesanan dengan laporan Shopee. Pisahkan estimasi, komisi tervalidasi, dan transaksi ditolak. Tandai transaksi yang belum bisa dikaitkan dengan unggahan.
- [ ] **Seri Threads** — Terbitkan balasan secara berurutan dan lanjutkan dari bagian yang gagal setelah statusnya dipastikan.
- [ ] **Gambar produk** — Lampirkan satu gambar berizin per unggahan dan periksa hasilnya di pratinjau.

### P2 · Eksperimen

- [ ] **Autopilot** — Uji aturan publikasi otomatis yang diaktifkan pemilik dengan batas harian.
- [ ] **Variasi konten** — Bandingkan performa beberapa versi tulisan untuk produk yang sama.
- [ ] **Rekomendasi waktu terbit** — Gunakan riwayat performa kanal untuk menyarankan jam publikasi.

## Mulai di sini

| Kalau ingin… | Buka |
| --- | --- |
| Memahami pengguna, batas MVP, dan kriteria penerimaan | [PRD](docs/PRD.md) |
| Merancang layar dan menangani kegagalan dari sisi pengguna | [Alur dan antarmuka](docs/UX.md) |
| Memahami komponen, integrasi, dan pencegahan kirim ganda | [Arsitektur](docs/ARCHITECTURE.md) |
| Menghubungkan aplikasi React ke API Worker dan memahami model data D1 | [Kontrak API dan model data](docs/API-DATA.md) |
| Memilih pekerjaan pertama dan menguji rilis | [Backlog dan pengujian](docs/DELIVERY.md) |

## Contoh penggunaan

Seorang kreator mengimpor daftar perlengkapan kos. Ia memilih rak tiga susun, meninjau harga dan tautan, lalu menyetujui dua versi rekomendasi untuk pukul 19.30 WIB. Jika Telegram berhasil dan Threads tertunda, dasbor menampilkan hasil masing-masing. Kreator cukup menindaklanjuti Threads.

## Rencana implementasi

1. **Uji lokal.** Selesaikan satu alur dari input manual sampai bukti pengiriman simulasi. Gunakan data sintetis tanpa kredensial.
2. **Pilot satu kreator.** Aktifkan kanal yang sudah mendapat izin. Uji persetujuan, penjadwalan, pemulihan, dan penghentian pengiriman.
3. **Integrasi Shopee.** Aktifkan pencarian, pembuatan tautan, serta laporan sesuai akses akun. Impor manual tetap tersedia.

Frontend menggunakan React dengan JavaScript (JSX) dan Vite. Rencana backend menggunakan TypeScript dan Hono di Cloudflare Workers, dengan D1 untuk penyimpanan, Cron Triggers untuk penjadwalan, dan Workers AI sebagai opsi. Biaya bergantung pada kuota serta volume aktual. Semua keputusan yang masih terbuka dicatat di [rencana pengiriman](docs/DELIVERY.md).

**Kontribusi pertama** dapat dimulai dari TH-01 dan TH-02. Cantumkan ID kebutuhan, hasil uji, serta perubahan kontrak pada setiap PR. Gunakan data sintetis dalam contoh, tangkapan layar, dan laporan masalah.
