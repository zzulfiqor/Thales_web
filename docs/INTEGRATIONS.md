# Koneksi API Thales

[Buka Tutorial di Thales](https://thales-web.vercel.app/#tutorial) untuk mengikuti langkah di aplikasi. Status Threads dan Shopee Affiliate tersedia di [Akun Threads](https://thales-web.vercel.app/#akun-threads). Isi kredensial di **Settings → Environment Variables** pada proyek Thales di Vercel, pilih **Production**, lalu deploy ulang setelah perubahan. Simpan App Secret sebagai **Secret**.

## Threads

1. Di [Meta for Developers](https://developers.facebook.com/apps/), buat aplikasi dengan use case Threads. Ambil **Threads App ID** dan **Threads App Secret**. Untuk aplikasi pengembangan, pastikan akun yang akan dihubungkan sudah diberi akses di Meta.
2. Daftarkan URI pengalihan OAuth `https://thales-web.vercel.app/api/threads`. Jika menggunakan domain produksi lain, daftarkan alamat yang sesuai dan setel `THREADS_REDIRECT_URI` di server.
3. Tambahkan `THREADS_APP_ID` dan `THREADS_APP_SECRET` di Vercel. Deploy ulang, kemudian buka **Akun Threads → Hubungkan Threads**. Beri izin `threads_basic` dan `threads_manage_insights` di Meta.
4. Periksa nama akun yang muncul dan gunakan tab **Live** di Statistik untuk memeriksa akses baca. ID akun untuk konfigurasi pemilik tampil di kartu koneksi.

Koneksi Threads saat ini membaca akun dan statistik. Jadwal dan publikasi masih simulasi. Lihat [panduan Threads](THREADS.md).

## Shopee Affiliate Indonesia

1. Masuk ke [Shopee Affiliate Indonesia](https://affiliate.shopee.co.id/) dan minta akses Open API jika dibutuhkan. Gunakan App ID dan App Secret dari akses Affiliate Open API Indonesia.
2. Tambahkan `SHOPEE_AFFILIATE_APP_ID` dan `SHOPEE_AFFILIATE_APP_SECRET` di Vercel. Isi `THALES_OWNER_THREADS_ID` dengan ID akun pemilik yang terhubung di Thales.
3. Deploy ulang. Saat sesi pemilik aktif, pilih **Akun Threads → Uji koneksi Shopee**. Koneksi dilaporkan berhasil setelah Shopee mengembalikan hasil permintaan satu penawaran produk. Daftar kosong juga berarti request diterima.
4. Jika ditolak, cek kredensial dan izin `productOfferV2` di [Shopee Open API Explorer Indonesia](https://open-api.affiliate.shopee.co.id/explorer/v2). Jika tombol uji meminta akun pemilik, masuk kembali dengan ID Threads yang dicatat pada langkah kedua.

Pemeriksaan dikirim dari server ke Shopee dengan tanda tangan. Browser menerima status saja. Izin baca laporan konversi, sinkronisasi produk, dan pembuatan tautan afiliasi merupakan integrasi terpisah.
