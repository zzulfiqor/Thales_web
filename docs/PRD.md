# Thales · Product Requirements Document

[Beranda](../README.md) · [Alur layar](UX.md) · [Backlog](DELIVERY.md)

**Draf v0.2 · 16 Desember 2026**

Sasaran awal adalah kreator afiliasi Shopee Indonesia yang mengelola beberapa akun Threads miliknya sendiri. Pilot memakai satu pemilik, satu ruang kerja, mata uang rupiah, dan zona waktu Asia/Jakarta.

## Masalah dan hasil yang diinginkan

Kreator harus memindahkan detail produk, menjaga beberapa draf tetap terpisah, mengingat jadwal, dan mencocokkan laporan di tempat berbeda. Harga bisa berubah di antara penyusunan dan penerbitan. Saat hasil pengiriman belum jelas, mengirim ulang berisiko menerbitkan konten dua kali.

Thales harus memperpendek waktu persiapan, memperlihatkan alasan pemilihan produk, dan memberi bukti untuk setiap hasil kirim. Komisi hanya diakui sesuai status laporan Shopee.

## Lingkup

| Tahap | Yang bisa dilakukan kreator |
| --- | --- |
| P0 · Pilot | Input manual atau CSV, pilih produk, buat dan sunting teks, setujui revisi, jadwalkan unggahan tunggal, pantau dan pulihkan pengiriman. |
| P1 · Setelah pilot | Pencarian dan tautan via API Shopee, laporan konversi dan validasi, seri Threads, satu gambar berizin per unggahan. Tiap fitur diaktifkan sendiri. |
| P2 · Eksperimen | Aturan otomatis yang diaktifkan pemilik dengan batas harian, pengujian variasi konten, rekomendasi jam tayang. |

Di luar pilot terdapat akun tim, pembayaran komisi, pembuatan video, pengiriman pesan pribadi massal, Instagram, dan Facebook. Thales tidak mengambil data dengan scraping. Gunakan media promosi yang didaftarkan dan disetujui sesuai [ketentuan Shopee](https://help.shopee.co.id/portal/4/article/71217).

**Prototipe saat ini** menyimpan data di browser. Penyusunan seri, persetujuan, dan penjadwalan dapat diuji secara lokal. Publikasi seri lewat API tetap di P1. Kebutuhan di bawah berlaku untuk implementasi produksi.

## Kebutuhan dan kriteria penerimaan

| ID | Kebutuhan | Diterima ketika |
| --- | --- | --- |
| R01 | Kelola beberapa akun dan jeda | Pemilik menambahkan beberapa profil dan beralih akun tanpa memindahkan draf atau riwayat. Setiap koneksi Meta memerlukan izin sendiri. Akun terputus atau dijeda tidak menerima kiriman baru. Mode simulasi tampak jelas. |
| R02 | Masukkan katalog | Input manual dan CSV melewati validasi yang sama. Pratinjau membedakan baru, berubah, duplikat, dan salah. Hanya baris valid yang dikonfirmasi masuk. |
| R03 | Pilih berdasarkan alasan | Filter kategori dan harga dapat digabung. Skor memperlihatkan komponennya. Produk tanpa data lengkap tetap bisa dipilih manual. |
| R04 | Susun rekomendasi | Tersedia daftar draf dengan pencarian dan simpan otomatis, templat lokal, serta pratinjau final berisi pengungkapan afiliasi dan tautan yang sesuai produk. |
| R05 | Kendalikan versi | Persetujuan mengikat revisi, produk, dan akun tujuan. Perubahan materi membatalkan persetujuan serta jadwal yang belum dikirim. |
| R06 | Atur waktu | Jadwal lampau ditolak. Jam WIB yang dipilih tetap sama setelah muat ulang. Pembatalan sebelum pengiriman mencegah publikasi. |
| R07 | Kirim dan pulihkan | Kiriman sukses menyimpan ID eksternal. Hasil ambigu meminta pemeriksaan. Pengulangan hanya memproses unggahan yang aman. |
| R08 | Audit aktivitas | Pemilik dapat memfilter tanggal dan status, melihat waktu percobaan, alasan tertahan, dan tindakan berikutnya tanpa membuka log server. |
| R09 | Sinkronkan Shopee | Jika fitur tersedia, hasil penawaran dan tautan resmi menyimpan sumber serta waktu pembaruan. Jika akses gagal, mode manual tetap bekerja. |
| R10 | Susun seri dan media | Balasan mengikuti ID induk yang terkonfirmasi. Kegagalan menghentikan bagian berikutnya. Gambar harus berizin dan dapat diakses platform. |
| R11 | Rekonsiliasi hasil | Impor ulang tidak menggandakan nilai. Estimasi dan nilai tervalidasi disajikan terpisah. Data tanpa bukti atribusi tetap di kelompok tersendiri. |
| R12 | Siapkan draf massal | Satu pilihan membuat satu draf per produk baru. Draf lama tetap utuh. Selama tersedia, saran jam berbeda dalam satu pilihan. Kalender baru berubah setelah persetujuan. |
| R13 | Percepat tinjauan | Pengguna bisa mencari teks, menggandakan draf, menyusun ulang balasan, dan melihat tiga usulan waktu yang lolos pemeriksaan. Waktu manual diperiksa lagi saat dijadwalkan. |

## Keputusan produk untuk pilot

- **Skor v1.** Dengan rating 0–5, jumlah terjual nonnegatif, dan tarif komisi dalam persen, hitung `40 × rating/5 + 30 × min(terjual/1000, 1) + 30 × min(tarif/10, 1)`. Bulatkan sekali ke satu desimal. Contoh 4,5 bintang, 500 terjual, tarif 5% menghasilkan 66,0. Urutkan skor menurun lalu ID menaik. Nilai hilang menghasilkan “Data belum lengkap” di akhir daftar. Bobot ini hipotesis awal.
- **Fakta produk.** Harga dan URL berasal dari rekaman produk. AI menyusun teks berdasarkan fakta yang disediakan. Kreator meninjau klaim, pengalaman pribadi, dan relevansi sebelum menyetujui. Sistem menambahkan “Tautan afiliasi. Saya bisa menerima komisi dari pembelianmu.” pada setiap rekomendasi berisi tautan.
- **Kesegaran.** Bila harga dicantumkan, verifikasi berlaku 24 jam sebagai batas awal. Periksa lagi saat jadwal diterima dan sebelum mengirim. Jika kedaluwarsa, tahan untuk konfirmasi manual atau sinkronisasi. Perubahan harga memerlukan revisi. Kreator dapat memilih versi tanpa harga.
- **Frekuensi.** Usulan maksimum lima kiriman per akun tujuan per hari WIB dan satu rekomendasi produk yang sama per akun dalam 24 jam. Hitung slot terjadwal, sedang dikirim, sukses, dan hasil ambigu. Lepaskan slot yang dibatalkan sebelum kirim. Batas penyedia yang lebih ketat tetap berlaku.
- **Jeda.** Saat dijeda, antrean tetap terlihat. Setelah aktif kembali, jadwal yang sudah lewat memerlukan pilihan waktu baru. Kiriman yang sudah diterima platform tidak dapat ditarik melalui tombol jeda.

## Ukuran keberhasilan

Ambil baseline manual untuk sepuluh rekomendasi sejenis. Evaluasi pertama setelah 14 hari pilot dan sedikitnya 30 pengiriman nyata. Jika sampel kurang, tampilkan jumlah observasi dan lanjutkan pengukuran. Angka di bawah adalah target usulan.

| Indikator | Pengukuran | Target |
| --- | --- | --- |
| Waktu persiapan | Median dari memilih produk sampai menyetujui draf pertama dibanding baseline | Turun ≥ 30% |
| Tepat waktu | Tujuan yang terkonfirmasi dalam 5 menit sejak jadwal dibagi semua tujuan jatuh tempo, kecuali yang dibatalkan atau dijeda pemilik sebelum jatuh tempo | ≥ 95% |
| Kendali | Publikasi tanpa izin revisi yang benar atau publikasi ganda terkonfirmasi | 0 insiden |
| Keterlacakan | Pengiriman sukses dengan akun Threads, revisi, waktu, dan ID eksternal dibagi seluruh sukses | 100% |

Keluarkan simulasi dari metrik produksi. Pesanan dan komisi dipantau setelah R11 tersedia. Perubahan komisi tidak dengan sendirinya membuktikan pengaruh Thales.
