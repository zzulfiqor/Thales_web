# Akun Threads

[Beranda](../README.md) · [Buka pengaturan](https://thales-web.vercel.app/#akun-threads)

## Pengaturan lokal

![Pengaturan profil dan templat Threads di Thales](assets/akun-threads.png)

Nama sapaan, nama pengguna, dan templat awal tersimpan di browser. Profil simulasi dapat diisi tanpa login. Tautan profil yang ditempel harus menuju halaman pengguna di threads.com atau threads.net. Thales mengabaikan parameter pelacakan.

Saat menyetujui jadwal, aplikasi menyimpan nama pengguna bersama isi thread. Entri lama tanpa nama pengguna memakai akun contoh `@ruangkos`. Perubahan nama pengguna berlaku untuk pratinjau draf dan persetujuan berikutnya. Mengganti templat awal hanya memengaruhi tulisan baru, termasuk pembuatan massal.

## Login profil melalui Meta

Login ini opsional. Pengaturan lokal dan publikasi simulasi tetap tersedia tanpa kredensial. Hanya izin `threads_basic` yang diminta untuk membaca profil. Login tidak memberikan akses ke penerbitan dan tidak menghubungkan Shopee.

1. Di [Meta for Developers](https://developers.facebook.com/apps/), pilih aplikasi untuk Threads. Gunakan akun yang sudah memiliki akses ke aplikasi.
2. Daftarkan URI pengalihan OAuth persis seperti yang dicetak di **Akun Threads → Cara mengaktifkan login**. Alamat produksi saat ini adalah `https://thales-web.vercel.app/api/threads`.
3. Di pengaturan proyek Vercel, isi variabel server `THREADS_APP_ID` dan `THREADS_APP_SECRET` dari konfigurasi Threads aplikasi itu. Jika memakai domain lain, atur `THREADS_REDIRECT_URI` ke alamat HTTPS di domain tersebut dengan path `/api/threads`. Simpan rahasia hanya di server. Hindari awalan `VITE_`.
4. Deploy ulang proyek dan buka halaman akun di domain yang didaftarkan. Simpan atau batalkan perubahan lokal sebelum memilih **Hubungkan Threads**.
5. Setelah kembali dari Meta, pilih **Gunakan @nama** jika akun berbeda, lalu simpan. Nama pengguna yang diketik manual tidak membuktikan kepemilikan profil.

## Sesi dan pengujian

Fungsi Vercel di `api/threads.js` memeriksa asal permintaan dan mencocokkan nilai acak OAuth dengan cookie berusia sepuluh menit. Token profil dibungkus dengan enkripsi terautentikasi dalam cookie Secure dan HttpOnly, maksimal satu jam. Fungsi hanya mengembalikan status dan nama pengguna ke React. Pilih **Putuskan sesi** untuk menghapus cookie lokal. Pencabutan izin aplikasi dilakukan terpisah di Meta. Reset data simulasi tidak mengakhiri sesi.

Untuk menguji tampilan dan penyimpanan lokal, jalankan `npm run dev`. Vite sendiri tidak menjalankan fungsi Vercel. Jalankan `node --test` untuk memeriksa normalisasi nama, aturan draf dan alur OAuth dengan respons tiruan. Pengujian login langsung membutuhkan deployment dengan kredensial aplikasi dan alamat pengalihan yang cocok.

[Referensi API Threads dari Meta](https://www.postman.com/meta/threads/documentation/dht3nzz/threads-api)
