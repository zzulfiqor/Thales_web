# Akun Threads

[Beranda](../README.md) · [Buka pengaturan](https://thales-web.vercel.app/#akun-threads)

## Pengaturan lokal

![Pengaturan profil dan templat Threads di Thales](assets/akun-threads.png)

Pilih **Tambah akun**, masukkan beberapa nama pengguna atau tautan profil yang dipisahkan koma atau baris baru, lalu pilih **Tambahkan**. Nama yang sama dihitung sekali. Ganti profil lewat navbar atau pilih nama di halaman akun.

Katalog, produk tersimpan, sapaan, dan templat awal berlaku untuk seluruh ruang kerja. Draf, agenda, jam simulasi, jeda, dan riwayat mengikuti akun aktif. Sebelum mengeluarkan profil dari daftar, selesaikan unggahan yang perlu diperiksa dan jadwal yang tersisa. Draf serta riwayat muncul kembali saat profil ditambahkan lagi. Mengeluarkan profil dari daftar dan memutuskan sesi Meta merupakan dua tindakan terpisah.

Data simulasi tersimpan di browser. Profil simulasi dapat diisi tanpa login. Tautan profil yang ditempel harus menuju halaman pengguna di threads.com atau threads.net. Thales mengabaikan parameter pelacakan.

Saat menyetujui jadwal, aplikasi menyimpan nama pengguna bersama isi thread. Entri lama tanpa nama pengguna memakai akun contoh `@ruangkos`. Draf lama tanpa nama pengguna mengikuti akun aktif saat migrasi. Mengganti templat awal hanya memengaruhi tulisan baru, termasuk pembuatan massal.

## Login profil melalui Meta

Login ini opsional. Pengaturan lokal dan publikasi simulasi tetap tersedia tanpa kredensial. Aktifkan izin `threads_basic` untuk profil dan unggahan serta `threads_manage_insights` untuk statistik. Login tidak memberikan akses ke penerbitan dan tidak menghubungkan Shopee.

1. Di [Meta for Developers](https://developers.facebook.com/apps/), pilih aplikasi untuk Threads. Gunakan akun yang sudah memiliki akses ke aplikasi.
2. Daftarkan URI pengalihan OAuth persis seperti yang dicetak di **Akun Threads → Cara mengaktifkan login**. Alamat produksi saat ini adalah `https://thales-web.vercel.app/api/threads`.
3. Di pengaturan proyek Vercel, isi variabel server `THREADS_APP_ID` dan `THREADS_APP_SECRET` dari konfigurasi Threads aplikasi itu. Jika memakai domain lain, atur `THREADS_REDIRECT_URI` ke alamat HTTPS di domain tersebut dengan path `/api/threads`. Simpan rahasia hanya di server. Hindari awalan `VITE_`.
4. Deploy ulang proyek dan buka halaman akun di domain yang didaftarkan. Simpan atau batalkan perubahan lokal sebelum memilih **Hubungkan Threads**.
5. Setelah kembali dari Meta, pilih **Gunakan @nama** untuk mengaktifkan profil di Thales. Pilih **Hubungkan akun lain** untuk memberi izin pada akun berikutnya. Nama pengguna yang diketik manual tidak membuktikan kepemilikan profil.

## Statistik per akun

Buka [Statistik](https://thales-web.vercel.app/#statistik) dan pilih **Live**. Aplikasi membaca maksimal sepuluh unggahan terbaru dari akun aktif, termasuk yang dibuat di luar Thales. Setiap baris menunjukkan metrik sejak unggahan terbit. Tombol **Perbarui** mengambil data terbaru. Waktu terbit menggunakan WIB. Tanda — menunjukkan nilai yang tidak tersedia. Jika ada nilai yang hilang, total metrik itu juga disembunyikan.

Tab **Simulasi** hanya memakai unggahan berstatus terkirim di browser. Draf, jadwal, pembatalan, dan unggahan yang perlu diperiksa tidak masuk hitungan. Tab ini tidak membuat angka interaksi, penjualan, atau komisi.

## Sesi dan pengujian

Fungsi Vercel di `api/threads.js` memeriksa asal permintaan dan mencocokkan nilai acak OAuth dengan cookie berusia sepuluh menit. Token profil dibungkus dengan enkripsi terautentikasi dalam cookie Secure dan HttpOnly, maksimal satu jam. Setiap akun mendapat cookie terpisah. React menerima identitas akun dan statistik tanpa token. Pilih **Putuskan sesi** untuk menghapus cookie akun tersebut. Setelah sesi berakhir, masuk lagi untuk memperbarui laporan. Pencabutan izin aplikasi dilakukan terpisah di Meta. Reset data simulasi tidak mengakhiri sesi.

Untuk menguji tampilan dan penyimpanan lokal, jalankan `npm run dev`. Vite sendiri tidak menjalankan fungsi Vercel. Jalankan `node --test` untuk memeriksa normalisasi nama, aturan draf dan alur OAuth dengan respons tiruan. Pengujian login langsung membutuhkan deployment dengan kredensial aplikasi dan alamat pengalihan yang cocok.

[Referensi API Threads dari Meta](https://www.postman.com/meta/threads/documentation/dht3nzz/threads-api)
