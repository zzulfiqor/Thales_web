# Alur kreator dan rancangan layar

[Beranda](../README.md) · [PRD](PRD.md) · [Kontrak API](API-DATA.md)

## Tugas utama

Kreator ingin menerbitkan rekomendasi rak kos pada pukul 19.30 WIB di dua akun, lalu memastikan keduanya benar-benar terbit. Tab pertama yang dibuka adalah **Hari ini**. Prioritaskan pekerjaan yang membutuhkan keputusan sebelum angka performa.

| Layar | Isi dan tindakan utama | Keadaan khusus |
| --- | --- | --- |
| Hari ini | Perlu diperiksa, akan terbit, terkirim, dan tombol **Tambah produk**. Setiap hitungan membuka daftar terfilter. | Akun baru melihat panduan tiga langkah. Data laporan yang belum tersedia ditulis “Belum terhubung”. |
| Koneksi | Nama akun, kanal, mode simulasi atau produksi, hasil tes izin terakhir, status persetujuan media promosi, dan tombol **Jeda**. | Saat izin dicabut, tampilkan **Hubungkan ulang**. Sembunyikan seluruh nilai token. |
| Produk | Cari, filter harga dan kategori, urutkan skor, lihat komponen skor dan tanggal verifikasi, lalu **Buat konten**. | Tanpa API, tampilkan **Tambah manual** dan **Impor CSV**. Sediakan unduhan kesalahan per baris tanpa sel yang bisa dieksekusi sebagai rumus. |
| Studio | Fakta produk di kiri, editor kanal di tengah, pratinjau final di kanan. Pengguna dapat mengganti templat, menyunting teks, dan memilih tampilkan harga. | Jika AI gagal, pertahankan tulisan pengguna. Tawarkan **Gunakan templat**. Perubahan saat menyunting meminta perbandingan versi. |
| Persetujuan | Periksa identitas akun, versi, harga, tautan, pengungkapan, dan waktu. **Setujui** dan **Jadwalkan** adalah tindakan terpisah. | Setelah perubahan, beri tahu versi mana yang dibatalkan. Jangan menimpa jadwal aktif tanpa peringatan. |
| Kalender | Daftar per hari dengan jam WIB, filter kanal, ubah jadwal, batalkan. | Jika slot penuh, jelaskan aturan yang dilanggar dan tawarkan waktu berikutnya. |
| Riwayat | Satu baris per tujuan dengan riwayat percobaan dan bukti platform. | Bedakan gagal pasti, tertahan, dan belum diketahui. Sediakan tautan ke unggahan bila ada. |

## Contoh dari awal sampai akhir

1. Di **Koneksi**, verifikasi identitas kanal uji dan aktifkan simulasi. Mode ini memakai pengirim tiruan dan tidak menghubungi API publikasi.
2. Di **Produk**, impor contoh [CSV](API-DATA.md). Pilih rak. Periksa rating 4,5, 500 penjualan, tarif 5%, dan skor 66,0.
3. Di **Studio**, pilih Threads dan Telegram. Buat dua draf. Saat memilih templat baru, tampilkan perbandingan sebelum mengganti teks yang sudah disunting.
4. Di **Persetujuan**, periksa dua pratinjau di bawah. Setujui setiap versi. Jadwalkan untuk 17 Desember 2026 pukul 19.30 WIB dengan jam simulasi sebelum waktu itu.
5. Di **Riwayat**, simulasikan Telegram sukses dan Threads kehilangan respons. Tampilkan “1 dari 2 terkonfirmasi” dan tombol **Periksa Threads**. Jangan tampilkan aksi untuk mengirim ulang dua-duanya.

### Pratinjau Threads

> Meja kos mulai penuh? Rak tiga susun ini bisa jadi tempat terpisah untuk buku, alat tulis, dan kabel. Cek dulu ukuran ruang yang tersedia.
>
> Rp39.000 · [tautan produk dari katalog]
>
> Tautan afiliasi. Saya bisa menerima komisi dari pembelianmu.

### Pratinjau Telegram

> **Perlengkapan kos · Rak 3 susun**
>
> Untuk menata buku dan barang kecil. Cek dimensi rak sebelum membeli.
>
> Rp39.000 · [tautan produk dari katalog]
>
> Tautan afiliasi. Saya bisa menerima komisi dari pembelianmu.

Tanda kurung siku mewakili tautan pada pratinjau dokumen ini. Aplikasi menampilkan URL lengkap yang sama dengan payload final. Contoh bersifat sintetis.

## Teks saat ada kendala

| Pemicu | Pesan | Tindakan |
| --- | --- | --- |
| Harga berubah | “Harga berubah dari Rp39.000 menjadi Rp45.000. Jadwal ditahan.” | **Tinjau versi baru** |
| Respons tidak diterima | “Threads mungkin sudah menerbitkan konten ini. Periksa akun sebelum mencoba lagi.” | **Periksa hasil** |
| Jeda aktif | “Pengiriman dijeda. Jadwal yang terlewat perlu diatur ulang.” | **Lihat antrean** |
| Konflik versi | “Draf ini berubah di tab lain. Salinan suntinganmu masih tersedia.” | **Bandingkan versi** |
| Data komisi kosong | “Belum ada laporan untuk rentang tanggal ini.” | **Ubah rentang** |

## Aksesibilitas dan ukuran layar

Pada layar kecil gunakan urutan fakta → editor → pratinjau. Pertahankan draf saat berpindah panel. Nama kanal, status, dan zona waktu harus terbaca tanpa warna. Semua aksi tersedia lewat keyboard. Setelah validasi gagal, fokus pindah ke kesalahan pertama dan pembaca layar mendapat ringkasan. Uji minimal pada lebar 360 dan 1280 piksel, termasuk pembesaran teks 200%.
