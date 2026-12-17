# Cakupan skema Thales untuk Threads

Skema diperiksa terhadap kode dan deployment Vercel pada 17 Desember 2026. Kolom status membedakan fitur yang sudah bisa digunakan di demo dan integrasi yang masih perlu dibangun atau diaktifkan.

| Bagian skema | Status | Cara memeriksa atau pekerjaan tersisa |
| --- | --- | --- |
| Masukkan produk dan tautan sendiri | Tersedia | Produk → Tambah produk. |
| Impor massal CSV dan Excel | Tersedia | Produk → Impor produk. Gunakan template CSV atau header yang sama pada lembar pertama XLSX. Lihat ringkasan baris valid, duplikat, dan baris bermasalah sebelum menyimpan. Maksimal 500 baris produk per berkas. |
| Temukan produk dan buat tautan melalui Shopee | Uji koneksi tersedia. Sinkronisasi belum tersedia. | Uji permintaan baca penawaran di [pengaturan koneksi](INTEGRATIONS.md). Pencarian katalog, sinkronisasi harga, dan pembuatan tautan resmi masih perlu diimplementasikan. |
| Pencarian, penyaringan, skor, dan pilihan produk | Tersedia pada katalog lokal | Cari produk, filter kategori dan batas harga, urutkan menurut skor, komisi, atau harga. Dasbor menampilkan pilihan berdasarkan skor. |
| Hook, caption, templat, dan variasi Threads | Templat tersedia. Workers AI siap dikonfigurasi. | Buat draf dan pilih templat Singkat, Pertanyaan, atau Seri. Untuk usulan AI berbahasa Indonesia, konfigurasi server perlu dinyalakan. AI menyediakan usulan untuk ditinjau sebelum dipakai. |
| Direct post dan satu seri dengan banyak produk | Tersedia di editor dan simulasi | Direct post memakai satu bagian. Untuk seri, pilih 2–7 produk dan klik Buat satu seri. Urutan pemilihan menjadi urutan balasan. Sunting pembuka serta teks tiap balasan di editor. Setiap balasan produk memuat harga, tautan dan keterangan afiliasinya sendiri. |
| Jadwal, review, approval, jeda, dan pembatalan | Simulasi | Tinjau hasil sebelum menyetujui. Kalender menyimpan waktu dalam WIB dan memeriksa slot serta pengulangan produk. Persetujuan menyimpan salinan fakta produk bersama jadwal. |
| Publikasi otomatis dan reply otomatis | Belum tersedia di produksi | Jadwal demo dijalankan dari kalender. Pengiriman asli membutuhkan antrean server, cron dan izin Meta `threads_content_publish`. |
| Retry, log eksekusi, dan hasil posting | Riwayat simulasi tersedia | Status belum pasti bisa diperiksa dan dikonfirmasi di demo. Retry terjadwal dan log percobaan yang persisten masih perlu dibangun, termasuk rekonsiliasi sebelum mengirim ulang hasil yang ambigu. |
| Akun dan interaksi Threads | Jalur baca tersedia, konfigurasi live kosong | Pengaturan mendukung beberapa profil. OAuth Meta dan statistik live perlu kredensial serta izin `threads_basic` dan `threads_manage_insights`. |
| Klik afiliasi, order, GMV, dan komisi | Belum tersedia | Statistik Threads menunjukkan interaksi unggahan. Angka perdagangan memerlukan laporan Shopee dan pengenal atribusi resmi. |
| Cloudflare Workers, D1, dan Cron Triggers | Belum tersedia | Frontend dan fungsi OAuth berjalan di Vercel. Data demo berada di browser. Rancangan backend dan migrasi data ada di [Arsitektur](ARCHITECTURE.md) serta [Kontrak](API-DATA.md), dan membutuhkan proyek Cloudflare. |

## Konfigurasi usulan Workers AI

Tambahkan `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_AI_TOKEN` dan `THALES_OWNER_THREADS_ID` di environment server Vercel. Token Cloudflare hanya perlu izin untuk menjalankan Workers AI. Gunakan ID akun Threads pemilik yang sudah terhubung melalui OAuth. Setelah deploy ulang, tombol **Usulkan teks dengan AI** tampil pada editor draf satu produk bagi sesi pemilik tersebut. AI menerima nama, kategori, dan catatan produk. Periksa fakta sebelum memilih **Gunakan usulan**. Templat lokal tetap tersedia saat AI gagal atau belum dikonfigurasi.

Referensi: [Threads API oleh Meta](https://www.postman.com/meta/threads/documentation/dht3nzz/threads-api), [Shopee Affiliate Open API Explorer Indonesia](https://open-api.affiliate.shopee.co.id/explorer/v2), [REST API Workers AI](https://developers.cloudflare.com/workers-ai/get-started/rest-api/).
