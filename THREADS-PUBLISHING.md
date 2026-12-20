# Publikasi Threads di Thales

## Konfigurasi produksi

1. Gunakan aplikasi Threads di Meta dengan izin `threads_basic`, `threads_manage_insights` dan `threads_content_publish`. Daftarkan callback `https://thales-web.vercel.app/api/threads`. Jika memakai domain lain, isi `THREADS_REDIRECT_URI` yang sesuai. Gunakan akun penguji yang diizinkan selama pengembangan.
2. Pasang migrasi `supabase/migrations/202612200001_threads_queue.sql` satu kali di Supabase baru. Untuk proyek Thales di Singapura, migrasi sudah terpasang. Tabel hanya diakses backend lewat Data API. Jangan memberi izin akses tabel ke browser.
3. Isi variabel berikut pada Vercel Production. Jangan gunakan awalan VITE_ atau menaruh secret dalam repositori. Deploy ulang setelah mengubah variabel.

| Variabel | Nilai |
|---|---|
| THREADS_APP_ID, THREADS_APP_SECRET | ID dan secret aplikasi Threads dari Meta |
| SUPABASE_URL | URL proyek Supabase |
| SUPABASE_SECRET_KEY | Secret key server Supabase, bukan publishable key |
| THREADS_TOKEN_KEY | 32 byte acak berbentuk 64 karakter hex. Simpan sebagai sensitive. Penggantian kunci memerlukan login ulang untuk akun yang sudah tersimpan |
| THREADS_PUBLISH_IDS | Daftar ID numerik akun Threads dipisahkan koma. Jika kosong, hanya THALES_OWNER_THREADS_ID yang diizinkan |
| THREADS_WORKER_SECRET | Rahasia acak terpisah minimal 32 karakter, sama dengan yang dipakai saat membuat jadwal QStash |

4. Jika belum tahu ID, masuk lewat Meta di Akun Threads lalu lihat ID integrasi. Sesudah mengisi daftar ID dan deploy, hubungkan ulang setiap akun untuk memberi akses publikasi. Cookie browser berlaku satu jam. Token jangka panjang disimpan terenkripsi oleh backend dan diperbarui saat dipakai menjelang kedaluwarsa. Jika akses kedaluwarsa, sambungkan ulang. Memutus akun membatalkan antrean yang belum dikirim. Permintaan yang sedang diterbitkan mungkin sudah diproses Meta.
5. Untuk jadwal dan seri, jalankan `node scripts/schedule-threads.mjs` dari terminal tepercaya dengan QSTASH_URL, QSTASH_TOKEN dan THREADS_WORKER_SECRET. Gunakan THREADS_REDIRECT_URI yang sama jika domain berbeda. QStash memanggil POST /api/publish sekali per menit. Periksa kuota dan biaya penyedia sebelum mengaktifkan (1.440 pemanggilan per hari). Hapus jadwal thales-threads-publisher di QStash bila layanan dihentikan. Server menolak jadwal baru bila tidak ada panggilan dalam tiga menit terakhir.
6. Uji dahulu dengan akun penguji. Masuk ke Produk, pilih Tulis thread, lalu Tinjau thread. Periksa akun, teks dan waktu sebelum konfirmasi. Tombol publikasi mengirim konten sungguhan. Penyimpanan lokal tidak mengirim apa pun.

## Perilaku antrean

- Hanya teks final yang disetujui masuk ke server. Katalog, draf dan rencana manual tetap lokal. Lihat 100 pekerjaan terakhir untuk akun aktif di Kalender. Masuk kembali untuk melihat status setelah sesi browser habis.
- Pengiriman langsung memproses bagian pertama. Setiap putaran penjadwal mengambil maksimal lima pekerjaan dan memproses satu bagian per pekerjaan. Balasan memakai ID bagian sebelumnya. Waktu terbit bergantung pada antrean dan Meta. Jadwal harus sebelum masa berlaku token saat dibuat.
- Setelah pembatalan, bagian yang sudah terbit tetap ada. Pengiriman yang meragukan ditandai Periksa Threads. Periksa langsung di Threads sebelum menyalin konten ke draf baru. Jangan memutar ulang permintaan publish yang tidak diketahui hasilnya.
- Kunci akun dan ID draf mencegah pengiriman ulang dari draf yang sama. Jika ada kegagalan permanen, buat draf baru hanya untuk bagian yang belum terbit. Periksa koneksi, sisa kuota, dan izin Meta.
- Supabase menyimpan teks dan ID publikasi sampai dihapus oleh pengelola. Rencanakan retensi sebelum membuka layanan kepada pengguna umum.

## Pengujian

Jalankan `node --test tests/threads-publishing.test.js` dan `npm run build`. Tes mengganti jaringan dengan layanan lokal tiruan. Tidak ada permintaan ke Meta, QStash atau Supabase selama tes Node.
