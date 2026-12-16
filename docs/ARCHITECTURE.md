# Arsitektur Thales

[Beranda](../README.md) · [Kontrak API dan data](API-DATA.md) · [Rencana uji](DELIVERY.md)

**Prototipe di Vercel.** React menyimpan ruang kerja lokal di `thales:threads-v2`. Saat dibuka pertama kali, aplikasi mengambil katalog, produk tersimpan, jam simulasi, status jeda, unggahan dan draf Threads dari `thales:demo-v1` bila tersedia. Ruang kerja lama tetap utuh. Usulan waktu disusun di browser. Jam simulasi maju atas perintah pengguna.

**Usulan untuk pilot satu kreator.** Satu Worker menangani API dan pemicu terjadwal. D1 menyimpan status persisten agar jadwal tetap berjalan saat browser ditutup. Untuk volume awal, tabel pekerjaan di D1 mengurangi jumlah layanan yang harus dioperasikan.

```mermaid
flowchart TD
    UI["React dan JavaScript"] --> Access["Cloudflare Access"]
    Access --> API["Worker HTTP dan Hono"]
    API --> DB[("D1")]
    API --> AI["Workers AI atau templat"]
    API --> Shopee["Shopee Affiliate API"]
    Cron["Cron setiap menit"] --> Job["Worker terjadwal"]
    Job --> DB
    Job --> Gate{"Izin dan revisi valid?"}
    Gate -->|Tidak| Hold["Tahan dan catat alasan"]
    Hold --> DB
    Gate -->|Ya| Adapter["Pengirim Threads"]
    Adapter --> Threads["Threads"]
    Threads --> Result["Simpan hasil unggahan"]
    Result --> DB
```

## Batas tanggung jawab

| Bagian | Keputusan |
| --- | --- |
| Web | Dasbor berupa aplikasi satu halaman berbasis React dan JavaScript (JSX). Vite menangani pengembangan lokal dan build produksi. Sajikan aset statis melalui Vercel. Arahkan `/api/v1` ke Worker pada origin yang sama. Token penyedia tetap di server. |
| HTTP | TypeScript dan Hono memvalidasi identitas, masukan, kepemilikan, batas frekuensi, dan transisi. Hanya layanan ini yang dapat membuat persetujuan atas permintaan pemilik. |
| D1 | Simpan revisi, jadwal, percobaan, dan bukti. Gunakan kueri berparameter dan indeks untuk pekerjaan jatuh tempo. Hindari pemindaian seluruh tabel pada setiap menit. |
| Penjadwal | Cron memanggil logika domain yang sama dengan HTTP. Proses maksimal 10 tujuan per putaran sebagai asumsi awal. Jam server UTC, tampilan dan kuota harian WIB. |
| Pengirim | Antarmuka seragam menerima rekaman final dan mengembalikan sukses, ditolak sementara, ditolak permanen, atau hasil tidak diketahui. Sediakan pengirim simulasi untuk tes. |

## Satu jadwal, satu tujuan

1. Saat menyetujui, ikat versi konten, versi produk, akun tujuan, URL, harga yang ditampilkan, dan pengungkapan ke hash payload final. Setiap draf dari pilihan massal memiliki persetujuan dan jadwal sendiri. Untuk seri, sertakan urutan seluruh bagian dalam hash.
2. Saat menjadwalkan, validasi transisi dan kuota dalam operasi tulis bersyarat. Hindari pola baca kuota lalu tulis tanpa proteksi. Simpan audit dan pekerjaan secara atomik. Konflik tidak boleh meninggalkan sebagian perubahan.
3. Pada tiap putaran, cari pekerjaan jatuh tempo berdasarkan `next_attempt_at`. Klaim secara atomik dengan `UPDATE ... WHERE state IN ('scheduled','retry_wait') AND next_attempt_at <= ? RETURNING ...` yang dibatasi ID. Hanya penerima baris boleh lanjut. Beri `lease_token` unik dan masa klaim 90 detik.
4. Periksa lagi jeda, identitas akun, persetujuan, hash, kesegaran harga, dan status pembatalan. Sebelum panggilan eksternal, ubah `claimed` menjadi `sending` dengan syarat token masih valid dan izin masih berlaku. Simpan percobaan di transaksi yang sama. Jika tidak ada baris berubah, hentikan.
5. Simpan hasil dan ID eksternal sebelum mengambil tujuan berikutnya. Hasil terlambat harus cocok dengan ID percobaan aktif. Jika simpan gagal sesudah panggilan, perlakukan hasil sebagai ambigu. Deduplikasi lokal saja tidak menjamin penyedia menerima permintaan tepat satu kali.

| Keadaan | Transisi berikutnya |
| --- | --- |
| `scheduled`, `retry_wait` | `claimed` saat jatuh tempo, `cancelled` saat dibatalkan, atau `held` jika dijeda |
| `claimed` | `sending`, `held`, atau `cancelled`. Jika klaim kedaluwarsa sebelum kirim, kembalikan ke antrean. |
| `sending` | `sent` jika ID diterima, `retry_wait` jika jelas belum diterima dan layak diulang, `failed` jika ditolak definitif, `unknown` jika meragukan |
| `unknown` | Hanya setelah pemeriksaan. Simpan ID dan bukti jika terbit. Jika terbukti tidak terbit, catat keputusan pemilik dan pindah ke `failed` agar bisa dijadwalkan ulang. |
| `held`, `failed` | Setelah penyebab diperbaiki dan persetujuan valid, jadwalkan ulang secara eksplisit. Bila materi berubah, batalkan pekerjaan lama dan buat revisi baru. |
| `sent`, `cancelled` | Final. Riwayat tidak ditimpa. |

**Pemulihan.** Batas awal tiga percobaan otomatis termasuk panggilan pertama. Tunggu setidaknya 1 lalu 5 menit, hormati penundaan penyedia yang lebih lama. Jika melampaui jendela 15 menit dari jadwal, tahan untuk pemilik. Gangguan jaringan setelah permintaan dikirim, waktu habis, dan `sending` kedaluwarsa masuk `unknown`. Jeda tidak dapat membatalkan panggilan yang sudah berjalan.

## Integrasi dan batas izin

- **Shopee.** Gunakan [Explorer Indonesia](https://open-api.affiliate.shopee.co.id/explorer/v2) untuk menguji `productOfferV2`, `generateShortLink`, `conversionReport`, dan `validatedReport` secara terpisah. Verifikasi skema, unit uang, paginasi, cakupan dan hak akun sebelum aktivasi. Bila akses tidak tersedia, nonaktifkan fitur terkait tanpa mengganggu input manual.
- **Threads.** Ikuti [koleksi resmi Meta](https://www.postman.com/meta/threads/documentation/dht3nzz/threads-api). Simpan ID kontainer saat dibuat dan ID unggahan setelah publikasi. Jangan menandai kontainer sebagai unggahan sukses. Untuk seri, isi `reply_to_id` dari unggahan sebelumnya yang sudah terkonfirmasi.
- **AI.** Berikan hanya fakta produk terpilih. Perlakukan deskripsi penjual sebagai data yang tidak tepercaya. Model tidak diberi hak melakukan publikasi. Tambahkan URL, harga, dan pengungkapan dari kode. Jika kuota habis atau validasi keluaran gagal, sediakan templat lokal.

## Operasi dan keamanan

- Verifikasi tanda tangan, penerbit, audiens dan masa berlaku [JWT Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/) serta identitas pemilik pada setiap akses HTTP. Lindungi juga endpoint alternatif Worker. Tolak origin asing pada mutasi dan gunakan proteksi CSRF jika memakai cookie.
- Simpan rahasia statis di Worker Secrets. Enkripsi token OAuth yang harus diperbarui dengan kunci terpisah dari D1. Ikat OAuth ke sesi dan verifikasi `state`. Saat dicabut, hentikan pengiriman dan hapus token yang tidak diperlukan.
- Pisahkan lingkungan uji dan produksi, termasuk database serta tujuan pengiriman. Mode simulasi memakai ID berawalan `sim_` dan tidak memanggil layanan eksternal. Catat hanya ID internal, status, latensi, dan kode galat terfilter. Jangan simpan identitas pembeli.
- Pantau umur antrean, putaran cron terakhir, hasil ambigu, penolakan izin, pembacaan D1 dan konsumsi AI. Jika cron tidak tercatat selama lima menit, tampilkan peringatan. Tinjau kebutuhan Queues bila antrean rutin melewati target lima menit.
- Saat insiden, jeda pengiriman, amankan catatan percobaan, rekonsiliasi status ambigu, pulihkan versi Worker yang kompatibel, lalu uji satu tujuan sebelum membuka antrean. Uji pemulihan data di lingkungan terisolasi dengan pengiriman dimatikan.

## Referensi operasional

[Cloudflare Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/) · [D1 dan batch](https://developers.cloudflare.com/d1/worker-api/d1-database/) · [Batas Workers](https://developers.cloudflare.com/workers/platform/limits/) · [Biaya Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/)

Ukur pemakaian dalam uji beban, termasuk pembacaan saat antrean kosong. Kuota AI dihitung dalam neurons dan bergantung pada model. Catat biaya aktual sebelum memperluas pilot.
