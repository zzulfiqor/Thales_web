<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/thales-logo-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/thales-logo-light.png">
    <img alt="Thales" src="docs/assets/thales-logo-light.png" width="320">
  </picture>
</h1>

**Dari pilihan produk sampai laporan komisi, dalam satu dasbor.**

Thales membantu kreator afiliasi Indonesia memilih produk Shopee, menyusun rekomendasi untuk Threads dan Telegram, lalu memeriksa hasilnya. Kreator memegang kendali atas isi, tujuan, dan waktu publikasi.

> **Tahap perencanaan · v0.1 · 16 Desember 2026**

> Repositori ini memuat rancangan produk. Aplikasi, integrasi, dan layanan produksi belum tersedia.

## Pratinjau dasbor

![Simulasi dasbor Thales saat kreator memeriksa unggahan Threads dan mengonfirmasi bahwa unggahan sudah terbit](docs/assets/thales-dashboard.gif)

*Mockup dengan data simulasi.* Telegram sudah mengonfirmasi pengiriman. Setelah menemukan unggahan di Threads, kreator memasukkan ID unggahan agar Thales bisa mencatatnya sebagai terkirim tanpa menerbitkannya lagi.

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

Frontend menggunakan React dengan JavaScript (JSX) dan Vite. Backend menggunakan TypeScript dan Hono di Cloudflare Workers, dengan D1 untuk penyimpanan, Cron Triggers untuk penjadwalan, dan Workers AI sebagai opsi. Biaya bergantung pada kuota serta volume aktual. Semua keputusan yang masih terbuka dicatat di [rencana pengiriman](docs/DELIVERY.md).

**Kontribusi pertama** dapat dimulai dari TH-01 dan TH-02. Cantumkan ID kebutuhan, hasil uji, serta perubahan kontrak pada setiap PR. Gunakan data sintetis dalam contoh, tangkapan layar, dan laporan masalah.
