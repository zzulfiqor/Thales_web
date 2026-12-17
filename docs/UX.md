# Evaluasi antarmuka Thales

[Beranda](../README.md) · [PRD](PRD.md) · [Pengujian](DELIVERY.md)

Prototipe ini melayani satu kreator dan beberapa akun Threads. Evaluasi dilakukan dengan menelusuri tugas di browser. Dampaknya terhadap waktu kerja kreator masih perlu diukur.

## Temuan dan perubahan

| Hambatan saat menyiapkan rekomendasi | Perubahan yang bisa dicoba |
| --- | --- |
| Kreator sulit memastikan akun tujuan saat berpindah profil. | Pemilih di navbar dan editor menampilkan identitas akun aktif. Persetujuan cukup sekali untuk satu rangkaian. |
| Studio mengulang katalog. Draf sebelumnya mudah tertimpa saat berpindah produk. | Produk khusus untuk memilih barang. Draf punya pencarian, simpan otomatis, duplikasi, dan konfirmasi hapus. Beranda membuka kembali draf terakhir. |
| Menyiapkan beberapa rekomendasi mengharuskan kreator membuka katalog berkali-kali. | Pilih banyak membuat satu draf per produk dan melewati produk yang sudah memiliki draf. Setiap draf tetap ditinjau sendiri. |
| Nama produk saja sulit membedakan dua unggahan. | Agenda menampilkan potongan pembuka, jumlah bagian untuk seri, dan status tertulis. Pencarian juga memeriksa isi. |
| Mengubah urutan balasan bisa memisahkan tautan dari penutup. | Editor menomori balasan. Harga, URL dan keterangan afiliasi selalu mengikuti bagian terakhir. Penghitung memakai teks final. |
| Bentrok waktu baru terlihat di akhir. | Tiga pilihan waktu tersedia di editor. Pengguna bisa mengatur waktu sendiri dan melihat alasan penolakan sebelum menyetujui. |
| Cuplikan panjang melebarkan halaman ponsel. | Baris memendek dengan elipsis. Buka detail untuk teks lengkap. Aksi tinjau dan simpan tetap terjangkau saat menggulir editor. |

## Kalender konten

- Tampilan **Bulan** dimulai pada Senin dan menampilkan minggu secara utuh. Foto menandai produk yang punya jadwal atau riwayat. Angka tambahan menunjukkan jumlah thread yang tidak muat di dalam tanggal.
- Tampilan **Minggu** mempertahankan tanggal terpilih dan menampilkan jumlah thread per hari. Panah di samping **Hari ini** mengikuti tampilan aktif. Di keyboard, gunakan tombol arah untuk memilih hari serta Page Up dan Page Down untuk mengganti periode.
- Agenda menampilkan waktu WIB, cuplikan tulisan, dan status. Klik baris untuk meninjau, memindahkan, atau membatalkan sesuai statusnya. Garis **Sekarang** mengikuti jam simulasi. Penghitung harian mengabaikan jadwal yang dibatalkan.
- **Jam kosong** menawarkan hingga tiga pilihan waktu dari daftar jam yang tersedia. Saat hanya tersisa satu slot, pilih salah satu jam. Slot terpakai setelah persetujuan. Pemeriksaan jeda 24 jam dilakukan setelah produk dipilih. Hari yang sudah lewat atau penuh tidak memiliki pintasan waktu.
- **Jalankan jadwal berikutnya** mengikuti antrean seluruh kalender. Tanggal terpilih berpindah ke hari yang baru diproses.

## Agenda dan notifikasi

Beranda memakai ilustrasi Miletus di atas agenda berwarna kertas. Jam pada agenda diurutkan dari pagi ke malam. Penanda **Sekarang** mengikuti waktu simulasi dan disembunyikan saat pengguna mencari atau memfilter isi agenda. Tombol pada sapaan membuka langsung thread yang perlu dicek atau jadwal berikutnya. Nama sapaan, nama pengguna dan templat awal tersedia di [Akun Threads](THREADS.md) lewat avatar atau menu ponsel.

Panel notifikasi menempel di bawah lonceng pada navbar yang tetap terlihat saat halaman digulir. Pengguna bisa membaca pemberitahuan sambil melihat agenda. Panel mengutamakan thread yang memerlukan pengecekan, lalu menampilkan hasil terkirim dari yang terbaru. Daftar bisa digulir terpisah.

- Titik pada lonceng menandai notifikasi yang belum dibaca. Membuka satu pemberitahuan menandainya sebagai dibaca dan membuka detail thread.
- **Tandai semua dibaca** hanya mengubah penanda baca di browser. Konfirmasi publikasi tetap memerlukan ID unggahan. Perubahan status menjadi terkirim menghasilkan notifikasi baru.
- Klik di luar panel, klik lonceng lagi, atau tekan Esc untuk menutup. Esc mengembalikan fokus ke tombol lonceng.

## Gerakan dan aksesibilitas

- Saat beranda dibuka, cahaya di ilustrasi Miletus, bintang dan pantulan air muncul sekali lalu berhenti dalam 3,45 detik. Di kalender, cahaya matahari memudar dalam 2,3 detik dan tidak diulang ketika memilih tanggal.
- Peralihan Bulan dan Minggu menggeser penanda pilihan. Mengganti tanggal memperbarui agenda dengan transisi 160 milidetik. Saat mengganti produk, bingkai dan tombol simpan tetap di tempatnya.
- Dengan pengaturan sistem untuk mengurangi gerakan (`prefers-reduced-motion: reduce`), ilustrasi tetap statis dan perubahan tampilan langsung terlihat. Teks, warna, ikon, dan status pilihan tetap tersedia.

## Alur uji

1. **Siapkan beberapa draf.** Buka Produk, klik Pilih banyak dan pilih dua produk. Buat draf. Ulangi pilihan yang sama. Pastikan tulisan lama tetap ada dan kalender belum berubah.
2. **Lanjutkan tulisan.** Pilih Seri, ubah pembuka, tambahkan balasan lalu naikkan urutannya. Tutup, muat ulang dan buka Draf. Periksa susunan, hitungan karakter dan tautan di pratinjau. Batas simulasi adalah 500 karakter per bagian termasuk teks otomatis.
3. **Hindari jadwal bentrok.** Dengan data contoh baru, pilih headphone dan atur jam 17.30 WIB hari ini. Lampu sudah mengisi jam itu. Pilih 20.30 WIB lalu tinjau dan setujui. Pastikan hanya draf tersebut yang berpindah ke kalender.
4. **Pulihkan hasil ambigu.** Buka rak kayu berstatus Perlu dicek. Gunakan ID contoh, konfirmasi, lalu periksa riwayat tanpa mengirim ulang.
5. **Gunakan kembali tulisan.** Buka item terkirim di Riwayat dan salin ke draf baru. Perubahan pada salinan tidak mengubah catatan lama.
6. **Periksa notifikasi.** Dengan data contoh, tandai semua dibaca. Segarkan halaman dan pastikan tanda pada lonceng hilang, sementara rak kayu tetap perlu dicek. Konfirmasi unggahan dan pastikan notifikasi baru muncul.
7. **Uji posisi panel.** Buka lonceng sebelum dan sesudah menggulir. Pastikan panel sejajar dengan tepi bawah navbar, penunjuk mengarah ke lonceng dan tidak ada bagian yang keluar dari layar.
8. **Uji gerakan.** Ganti foto rekomendasi, simpan produk, buka kalender, ganti tampilan, dan pilih tanggal. Periksa bahwa animasi berhenti sendiri. Aktifkan pengurangan gerakan dan ulangi alur untuk memastikan semua kontrol tetap bekerja tanpa animasi.

## Batas dan pengujian lanjutan

- Waktu yang disarankan berasal dari daftar jam dan ketersediaan kalender. Jadwal yang belum disetujui tidak memesan slot. Periksa ulang saat persetujuan. Semua waktu tampil dalam WIB.
- Simpan otomatis berlaku di browser yang sama. Tampilkan peringatan jika penyimpanan gagal. Saat tersambung ke server, tangani konflik revisi sebelum mengganti tulisan.
- Uji lima halaman pada lebar 360, 390, 768, 1024 dan 1440 piksel. Lanjutkan dengan pengujian pembaca layar, pembesaran teks 200% dan papan ketik virtual pada perangkat fisik.
- Untuk uji bersama kreator, ukur waktu dari pemilihan tiga produk sampai semua draf siap ditinjau, jumlah bentrok saat persetujuan, dan keberhasilan melanjutkan draf setelah interupsi. Bandingkan dengan proses manual.
