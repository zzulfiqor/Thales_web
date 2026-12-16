# Backlog, pengujian, dan peluncuran

[Beranda](../README.md) · [PRD](PRD.md) · [UX](UX.md) · [Arsitektur](ARCHITECTURE.md) · [Kontrak](API-DATA.md)

Status awal seluruh pekerjaan adalah **direncanakan**. ID di bawah adalah penanda backlog untuk PR dan pengujian. Prioritas ditentukan oleh ketergantungan, tanpa asumsi tanggal persetujuan pihak ketiga.

## Tahapan

| ID | Kebutuhan | Pekerjaan dan bukti selesai | Bergantung pada |
| --- | --- | --- | --- |
| TH-01 | R01 | Siapkan React dengan JavaScript (JSX) dan Vite, API Hono, migrasi awal D1, contoh konfigurasi tanpa rahasia, serta pengujian otomatis. Dari instalasi bersih, `npm run dev` membuka dasbor dan `npm run build` menghasilkan aset statis. | — |
| TH-02 | R01, R08 | Bedakan identitas pemilik dan pengunjung. Buat kanal simulasi, jeda global, log tersaring, dan jam uji yang dapat diatur. | TH-01 |
| TH-03 | R02, R03 | Implementasikan input, pratinjau dan konfirmasi CSV, filter, verifikasi ulang dan pengujian skor. | TH-01, TH-02 |
| TH-04 | R04, R05 | Bangun Studio dengan templat, versi, fakta produk terkunci, pengungkapan otomatis, dan persetujuan per akun. | TH-03 |
| TH-05 | R06, R07 | Implementasikan klaim atomik, kuota, pembatalan, jeda, batas waktu, pengirim tiruan dan simulasi kegagalan. | TH-04 |
| TH-06 | R07, R08 | Tampilkan kalender, rincian percobaan, status parsial, penyelesaian hasil ambigu, dan metrik pilot. | TH-05 |
| TH-07 | R01, R07 | Implementasikan Telegram Bot API dan verifikasi kanal uji. Simpan chat dan ID pesan. | TH-06, izin Telegram |
| TH-08 | R01, R07 | Implementasikan OAuth Threads, pemulihan token, pembuatan kontainer, publikasi dan penyimpanan ID. | TH-06, izin Meta |
| TH-09 | R04 | Tambah Workers AI sebagai opsi. Uji kuota habis, keluaran yang salah, dan templat cadangan. | TH-04 |
| TH-10 | R09 | Cocokkan skema akun Shopee, sinkronkan penawaran, buat tautan, perbarui harga dan tampilkan waktu sinkronisasi. | TH-03, akses penawaran dan tautan |
| TH-11 | R11 | Cocokkan konversi, validasi, pembatalan dan atribusi. Tampilkan status data dan total yang dapat direkonsiliasi. | TH-06, akses laporan |
| TH-12 | R10 | Tambahkan gambar berizin dan seri Threads. Simpan urutan serta ID induk. Uji pemulihan mulai bagian yang gagal. | TH-08 |

**Demo pertama** mencakup TH-01 sampai TH-06. Gunakan satu produk dan dua kanal simulasi. Selesaikan alur [contoh kreator](UX.md) hingga kedua status dapat dijelaskan. Demo ini tidak memerlukan akun penyedia.

**Pilot terbatas** dimulai per kanal setelah TH-07 atau TH-08 lulus uji integrasi yang relevan. Nyatakan dukungan dua kanal hanya setelah keduanya lulus. Templat menjadi jalur utama sampai TH-09 lolos validasi. TH-10 sampai TH-12 dapat diaktifkan secara terpisah.

## Matriks uji penerimaan

Gunakan fixture [CSV](API-DATA.md) dan jam awal 17 Desember 2026 pukul 13.15 WIB. Semua pengujian otomatis menggunakan pengirim tiruan. Uji nyata hanya pada akun uji yang dikonfigurasi pemilik.

| Uji | Kebutuhan | Langkah | Hasil yang harus terlihat |
| --- | --- | --- | --- |
| T01 | R01 | Panggil API dengan sesi kosong, identitas lain, lalu pemilik. | Dua pertama ditolak. Pemilik melihat kanal yang benar. Rahasia tidak muncul di respons dan log. |
| T02 | R02 | Pratinjau satu baris valid, salinan identik dan harga negatif. Konfirmasi lalu ulangi. | Satu produk tersimpan. Duplikat dilewati. Nomor baris dan alasan penolakan terlihat. |
| T03 | R03 | Hitung skor rak, lalu kosongkan rating dan ulangi filter. | Skor awal 66,0. Setelah rating kosong, skor belum lengkap dan produk tetap bisa dipilih. |
| T04 | R04 | Matikan AI. Masukkan deskripsi yang meminta penggantian URL dan coba sunting tautan. | Templat tersedia. Hanya URL resmi dari katalog dan pengungkapan final yang muncul. |
| T05 | R05 | Setujui revisi 1, jadwalkan, lalu sunting di tab lain. Coba jadwalkan versi 1 lagi. | Jadwal lama dibatalkan. Konflik 409. Revisi baru perlu persetujuan sendiri. |
| T06 | R06 | Jadwalkan 19.30 WIB, muat ulang, coba waktu lampau, lalu batalkan sebelum klaim. | Tersimpan 12.30 UTC. Waktu lampau ditolak. Nol permintaan kirim setelah pembatalan. |
| T07 | R06, R07 | Ajukan dua POST dengan kunci sama dan jalankan dua pemicu serentak. | Satu ID jadwal dan satu panggilan pengirim. Isi berbeda pada kunci yang sama ditolak. |
| T08 | R05, R07 | Ubah harga sebelum waktu kirim, lalu uji produk lain dengan verifikasi yang melewati 24 jam. | Tidak ada publikasi. Perubahan memerlukan revisi dan harga usang memerlukan verifikasi. |
| T09 | R07, R08 | Simulasikan Telegram sukses dan Threads kehilangan respons sesudah kirim. Jalankan cron lagi. | Telegram tetap sukses. Threads menunggu bukti. Tidak ada pengiriman ulang otomatis. |
| T10 | R07 | Simulasikan penolakan sementara yang pasti, lalu penolakan permanen dan klaim kedaluwarsa. | Hanya kegagalan yang aman diulang sesuai batas. Klaim sebelum kirim dapat dipulihkan. Hasil setelah mulai kirim harus diperiksa. |
| T11 | R01, R06 | Jeda sebelum waktu kirim. Aktifkan kembali setelah jadwal. Isi lima slot berbeda lalu coba slot keenam di hari yang sama. | Tidak ada kiriman susulan massal. Slot keenam ditolak. Pengguna melihat penyebabnya. |
| T12 | R09 | Cabut akses Shopee di tengah pengambilan katalog. | Data lama tetap bertanda waktu. Input manual dapat dipakai. Tidak ada fallback scraping. |
| T13 | R10 | Putuskan penerbitan bagian kedua dari tiga bagian. | Bagian ketiga menunggu bagian kedua. Bagian pertama tidak terbit ulang. |
| T14 | R11 | Impor dua kali transaksi yang sama, estimasi Rp2.000 lalu validasi Rp1.800 tanpa ID atribusi. | Satu transaksi, estimasi tertunda Rp0, tervalidasi Rp1.800, dan kelompok “Tanpa atribusi”. |

## Keputusan sebelum produksi

| Keputusan | Cara memutuskan | Jika belum siap |
| --- | --- | --- |
| Akun dan media yang boleh digunakan | Pemilik memeriksa persetujuan media Shopee, izin aplikasi Threads dan hak bot per kanal | Gunakan simulasi untuk kanal terkait |
| Akses per operasi Shopee | Uji satu permintaan resmi per fitur, cek unit dan cakupan data | Gunakan input manual. Sembunyikan indikator yang tidak tersedia. |
| Nilai batas awal | Bandingkan frekuensi, masa verifikasi dan skor dengan hasil pilot dan batas penyedia | Gunakan batas konservatif di PRD atau batas penyedia yang lebih ketat |
| Biaya dan retensi | Ukur penggunaan D1, Workers, AI, dan sepakati anggaran serta masa penyimpanan sebelum menggunakan data riil | Pakai data sintetis dan templat |

## Daftar periksa rilis

- [ ] Build, analisis statis, uji unit dan integrasi lulus untuk fitur yang diaktifkan. Lampirkan hasil uji pada PR.
- [ ] Periksa layar kecil dan desktop, kontrol keyboard, waktu WIB, keadaan kosong dan kesalahan. Pastikan aktivitas simulasi terpisah dari metrik pilot.
- [ ] Jalankan migrasi dan pemulihan pada salinan terisolasi. Pastikan produksi tetap dijeda sampai konfigurasi tujuan diverifikasi.
- [ ] Uji penghentian darurat, hilangnya izin, serta pemulihan kiriman ambigu. Periksa bahwa log bebas token dan data pembeli.
- [ ] Lakukan satu publikasi uji yang disetujui pemilik per kanal aktif, cocokkan ID dengan platform, baru buka jadwal pilot.
- [ ] Hentikan pengiriman jika terjadi duplikasi, publikasi tanpa persetujuan atau salah tujuan. Ikuti [langkah pemulihan](ARCHITECTURE.md) dan ulangi uji terkait sebelum melanjutkan.
