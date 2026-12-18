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

## Thales Companion (tanpa Open API)

Alternatif **lokal, baca-saja** untuk rekomendasi yang tampil pada tab Shopee Affiliate. [Syarat Layanan Shopee](https://help.shopee.co.id/portal/4/article/71187-Syarat-Layanan-Shopee) membatasi penggunaan perangkat lunak tidak resmi/bot; gunakan Companion hanya bila Shopee memberikan izin untuk aktivitas tersebut. Tidak ada koneksi private API, permintaan HTTP otomatis, CAPTCHA bypass, login otomatis, ataupun penggunaan cookie/password.

1. Unduh `thales-companion.zip` dari Produk atau Tutorial Thales, ekstrak ZIP, buka `chrome://extensions`, aktifkan Developer mode, lalu **Load unpacked** folder `companion`. Muat ulang tab Thales dan Shopee setelah instalasi.
2. Pada browser yang sama, buka `https://affiliate.shopee.co.id/`, login secara manual, buka rekomendasi produk, dan gulir jika diperlukan agar kartu produk tampil.
3. Klik ikon Companion di tab itu, konfirmasi izin, pilih **Pindai rekomendasi**. Opsi pindai berkala (opt-in) membaca ulang DOM tab dan URL yang sama setiap 30 menit; ia tidak memuat ulang halaman, menggulir, atau menavigasi. Jika tab ditutup, berganti URL, login, atau verifikasi terdeteksi, pemindaian dihentikan. Setelah restart Chrome, aktifkan lagi secara manual.
4. Buka **Produk → Rekomendasi Shopee** di Thales (domain produksi `https://thales-web.vercel.app`). Panel membaca cache lokal setiap 15 detik dan menyediakan tombol Sinkronkan. Nama, harga yang terbaca, komisi, rating, jumlah terjual, gambar, URL produk, serta waktu pembacaan dipetakan jika tersedia. Maksimal 100 kartu per pemindaian, 200 rekomendasi terakhir di cache, deduplikasi berdasarkan kombinasi shop/item ID. Nilai tidak tersedia ditampilkan sebagai belum terbaca.
5. Klik **Tinjau & impor**. Periksa harga, komisi, dan salin URL affiliate dari fitur resmi Shopee. URL produk biasa tidak dapat menggantikan URL affiliate. Konfirmasi dan simpan ke katalog; selanjutnya produk dapat dipakai untuk draf Threads seperti produk lain. Produk yang sudah diimpor tidak ditimpa otomatis agar draf dan data yang disetujui tetap konsisten.
6. Gunakan **Jeda otomatisasi** untuk menghentikan pembacaan atau **Hapus data** untuk menghapus cache dan mencabut berbagi dengan Thales. Produk yang sudah diimpor ke katalog tetap tersimpan. Hapus data sebelum berganti akun Shopee.

### Jika Companion bermasalah

- **Memperbarui versi.** Unduh ZIP terbaru. Ekstrak lalu timpa berkas di folder `companion` yang sedang dimuat. Klik **Reload** di `chrome://extensions` dan refresh tab Thales. Jika memakai folder baru, nonaktifkan salinan lama sebelum **Load unpacked**.
- **Tab menampilkan tabel Penawaran Shopee.** Buka daftar barang satuan di Shopee Affiliate yang menampilkan nama, harga Rp, dan tautan produk. Pindai lagi dari tab daftar tersebut. Tabel kategori memuat tarif penawaran dan tidak berisi data produk untuk diimpor.
- **Pembaca halaman belum siap.** Mulai pindai dari tab rekomendasi Shopee Affiliate. Companion 0.1.1 mencoba memuat pembaca lagi jika tab sudah terbuka sebelum ekstensi dipasang. Jika belum berhasil, muat ulang tab Shopee lalu tunggu kartu produk tampil.
- **Akses situs belum diizinkan.** Izinkan akses Companion untuk Shopee Affiliate dan Thales melalui detail ekstensi di profil Chrome yang sama. Login atau verifikasi dilakukan langsung di Shopee.


Companion hanya mengambil data yang sudah dirender dan memiliki tautan produk Shopee dengan ID toko/produk yang dapat dikenali. DOM Shopee dapat berbeda sesuai akun atau berubah sewaktu-waktu; ekstraktor perlu diuji terhadap tampilan akun riil yang diizinkan. Jika tidak ada kartu yang dikenali, tidak ada data yang direkayasa; gunakan impor CSV/XLSX sebagai fallback. Tidak ada jaminan bahwa data akan diperbarui oleh Shopee jika halaman tidak dimuat ulang oleh pengguna. Pelaporan komisi, pembuatan link otomatis, dan publikasi 24/7 bukan bagian dari Companion ini.

Pengembangan: `node --test tests/*.test.js`, `npm run build`. Uji fixture DOM tersedia di `tests/fixtures/companion.html`; jika Chrome tersedia, buka file HTML dan pastikan dua produk valid dikenali. Buat ulang ZIP setelah mengubah sumber Companion: `python scripts/package_companion.py`.
