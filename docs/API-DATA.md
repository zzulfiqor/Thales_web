# Kontrak HTTP dan model data

[Beranda](../README.md) · [PRD](PRD.md) · [Arsitektur](ARCHITECTURE.md) · [Uji penerimaan](DELIVERY.md)

Kontrak internal rancangan v0.2 untuk klien React yang ditulis dalam JavaScript. Prototipe lokal belum memanggil API ini. Pilot memakai beberapa akun Threads. Semua rute relatif terhadap `/api/v1` dan memerlukan identitas pemilik. Nama properti di bawah hanya berlaku untuk Thales. Adapter memetakan format masing-masing penyedia setelah akses diuji.

## Konvensi

- JSON UTF-8, ID berupa string buram, waktu RFC 3339 UTC, harga dan komisi rupiah bulat, tarif dalam basis poin. `500` basis poin berarti 5%. Jika satuan sumber belum diketahui, blokir impor nilai uang tersebut.
- Daftar mengembalikan `{ "items": [], "next_cursor": null }`. Parameter `limit` default 25, maksimum 100. Urutan stabil menggunakan ID sebagai pembeda terakhir.
- Setiap POST menyertakan `Idempotency-Key`. Simpan hasil sukses dengan kunci unik pemilik + metode + path + kunci selama 24 jam. Permintaan identik mengembalikan hasil awal. Isi berbeda atau permintaan masih berjalan menghasilkan 409. Batas unik pekerjaan tetap berlaku setelah kunci kedaluwarsa.
- Server memeriksa versi saat menulis. Respons 401 untuk sesi tidak sah, 403 jika akses ditolak, 404 jika sumber tidak ditemukan, 409 untuk konflik, 422 untuk masukan tidak valid, dan 429 saat kuota tercapai. Hindari menyertakan respons mentah platform.

## Rute pilot

| Metode dan path | Masukan utama | Hasil |
| --- | --- | --- |
| GET `/channels` | — | 200 · ID, jenis, nama tujuan, mode, status izin dan waktu pengujian |
| POST `/channels/{id}/verify` | Akun tujuan yang dikonfigurasi server | 200 · identitas dan kemampuan kirim, tanpa publikasi |
| POST `/publishing/pause` | `paused`, `reason` | 200 · keadaan antrean Threads dan jumlah jadwal terdampak |
| GET `/products` | `q`, `category`, `max_price_idr`, `cursor` | 200 · produk beserta rincian skor dan verifikasi |
| POST `/products` | Satu rekaman seperti baris CSV | 201 · ID dan versi 1 |
| POST `/imports/preview` | CSV melalui multipart | 200 · ID pratinjau, ringkasan, nomor baris dan galat |
| POST `/imports/{id}/confirm` | `accepted_rows` | 200 · jumlah baru, diubah, dilewati. Tolak pratinjau yang berubah atau kedaluwarsa. |
| POST `/products/{id}/verify` | `expected_version`, `price_idr`, `affiliate_url` | 200 · waktu verifikasi. Fakta berubah menaikkan versi dan mencabut persetujuan terdampak. |
| POST `/drafts` | `product_id`, `channel_id`, `show_price`, `generator` | 201 · satu draf Threads. Pilihan generator `template` atau `ai`. |
| POST `/drafts/batch` | `product_ids[]`, `template` | 201 · draf baru dan ID yang dilewati karena sudah memiliki draf. Tidak ada persetujuan otomatis. |
| GET `/drafts` | `q`, `cursor` | 200 · cari nama produk atau teks, terbaru dahulu |
| GET `/deliveries/slots` | `product_id`, `from`, `exclude_delivery_id` opsional saat memindah | 200 · hingga tiga waktu kosong tanpa reservasi. Periksa kepemilikan jadwal yang dikecualikan. |
| POST `/drafts/{id}/revisions` | `expected_revision`, `parts[]`, `show_price` | 201 · revisi baru dan pratinjau final. Tolak cabang revisi usang. |
| POST `/drafts/{id}/approve` | `revision`, `product_version`, `payload_hash` | 201 · ID persetujuan sesuai pratinjau server |
| POST `/deliveries` | Satu persetujuan dan waktu | 201 · jadwal untuk satu revisi yang disetujui. Validasi ulang ketersediaan slot. |
| GET `/deliveries` | `from` inklusif, `to` eksklusif, `channel_id`, `state` | 200 · daftar kalender dan riwayat |
| GET `/deliveries/{id}` | — | 200 · versi, status, percobaan, bukti dan tindakan yang tersedia |
| POST `/deliveries/{id}/cancel` | `expected_version` | 200 · dibatalkan. Kembalikan 409 jika sedang atau sudah dikirim. |
| POST `/deliveries/{id}/reschedule` | `expected_version`, `scheduled_at` | 200 · waktu baru untuk `scheduled`, `held` atau `failed` yang memenuhi syarat |
| POST `/deliveries/{id}/resolve` | `expected_version`, `outcome`, `evidence`, `external_id` bila terbit | 200 · hasil pemeriksaan `unknown`. Jangan langsung mengirim ulang. |

### Contoh menjadwalkan satu versi yang sudah disetujui

```http
POST /api/v1/deliveries HTTP/1.1
Content-Type: application/json
Idempotency-Key: demo-rak-threads-01

{
  "approval_id": "apr_7",
  "scheduled_at": "2026-12-17T12:30:00Z"
}
```

Respons 201 untuk 19.30 WIB pada 17 Desember 2026, dengan jam uji sebelum jadwal tersebut.

```json
{
  "id": "dlv_19",
  "channel_id": "chn_threads_1",
  "approval_id": "apr_7",
  "state": "scheduled",
  "version": 1,
  "scheduled_at": "2026-12-17T12:30:00Z"
}
```

Jika harga berubah sebelum penjadwalan, kembalikan 409. Jangan membuat pekerjaan.

```json
{
  "error": {
    "code": "PRODUCT_VERSION_CHANGED",
    "message": "Harga berubah. Periksa kembali pratinjau produk.",
    "request_id": "req_120",
    "retryable": false
  }
}
```

## CSV dan validasi

Format UTF-8 dengan header tetap. Batas awal 500 baris atau 1 MiB per unggahan. Contoh memakai domain cadangan khusus simulasi. Tolak domain itu di produksi.

```csv
source_key,title,category,price_idr,affiliate_url,rating,sold,commission_bps,verified_at,image_url
demo-rak-1,Rak 3 susun,Perlengkapan kos,39000,https://example.invalid/rak,4.5,500,500,2026-12-17T06:00:00Z,
```

`source_key`, judul, kategori, harga positif dan tautan HTTPS wajib ada. Rating 0–5, terjual bilangan bulat nonnegatif, tarif 0–10000 basis poin. Kosongkan metrik yang belum diketahui. Verifikasi kosong menahan konten berharga sampai diperiksa. Gunakan jam simulasi 17 Desember 2026 pukul 13.15 WIB untuk contoh di atas. Tolak waktu verifikasi di masa depan, URL berkredensial, dan host di luar daftar resmi yang dikonfigurasi. Jangan membuka URL impor dari server.

Kolom opsional `image_url` berisi URL foto langsung dalam HTTPS. Jika baris menunjuk ke URL produk yang sudah ada, pratinjau dapat menawarkan pengisian foto yang kosong. Foto lama dan data produk lainnya tetap tersimpan.

Gunakan kombinasi sumber dan kunci produk. Baris identik dilewati, konflik dalam satu berkas ditampilkan untuk dikoreksi. Simpan pratinjau per pemilik selama 15 menit dengan versi katalog yang dibaca. Saat konfirmasi, periksa versi lagi. Baris ditolak tidak boleh masuk melalui manipulasi daftar yang dipilih.

## Model logis D1

Gunakan ID primer pada tiap tabel, foreign key untuk relasi, dan kolom waktu audit. Versi merupakan bilangan bulat yang bertambah saat objek berubah. Simpan waktu internal dalam satu format UTC yang konsisten.

| Tabel | Kolom dan batas penting |
| --- | --- |
| `settings` | `owner_id, publishing_paused, updated_at`. Satu baris pengaturan pilot. |
| `channels` | `platform, destination_id, mode, permission_state, verified_at`. Unik per platform, tujuan, dan mode. |
| `products` | `source, source_key, version, title, category, price_idr, affiliate_url, rating, sold, commission_bps, verified_at`. Unik per sumber dan kunci. |
| `imports` | `owner_id, digest, preview, expires_at, confirmed_at`. Bersihkan pratinjau kedaluwarsa. |
| `drafts` | `campaign_id, product_id, channel_id, current_revision, selected_at`. Tujuan tetap selama umur draf. |
| `revisions` | `draft_id, revision, product_version, product_snapshot, parts_json, final_text, payload_hash`. Unik per draf dan revisi. Isi tidak bisa ditimpa. |
| `approvals` | `revision_id, actor_id, approved_at, revoked_at, payload_hash`. Maksimal satu persetujuan aktif per revisi. |
| `deliveries` | `approval_id, channel_id, state, version, scheduled_at, next_attempt_at, lease_token, lease_until, external_id, sent_at`. Unik per persetujuan. Indeks `(state, next_attempt_at)` dan `(channel_id, scheduled_at)`. |
| `attempts` | `delivery_id, sequence, started_at, ended_at, provider_stage, container_id, error_code, outcome`. Unik per pekerjaan dan nomor percobaan. |
| `audit_events` | `actor_id, entity_id, event, request_id, reason, created_at`. Catat perubahan dan bukti rekonsiliasi tanpa rahasia. |
| `idempotency_keys` | `owner_id, method, path, key, request_hash, result, expires_at`. Unik per pemilik, metode, path dan kunci. |
| `conversions` · P1 | `provider, line_key, delivery_id, status, gmv_idr, estimated_idr, validated_idr, source_updated_at`. Unik per penyedia dan baris transaksi. |

Untuk menjadwalkan ulang setelah pembatalan final, buat persetujuan baru setelah mencabut persetujuan lama. Jangan ubah riwayat yang sudah final. Saat beberapa revisi berubah bersamaan, persetujuan dan perubahan pekerjaan yang dipengaruhi harus konsisten dalam satu transaksi.

## Laporan P1

Tetapkan kunci baris berdasarkan pengenal stabil yang benar-benar tersedia di laporan. Uji kesesuaiannya antara data konversi dan validasi sebelum menyatukan keduanya. Perbarui hanya dengan data yang lebih baru. Dedupkan jumlah pesanan menurut ID pesanan, jumlahkan GMV per baris yang memenuhi kriteria, pisahkan estimasi tertunda, komisi tervalidasi, dan transaksi ditolak. Jangan menjumlahkan estimasi dan validasi untuk baris yang sama.

Hubungkan baris ke tujuan hanya jika identifier pelacakan resmi mendukungnya dan cocok secara unik. Jika tidak, gunakan “Tanpa atribusi”. Klik yang tidak tersedia tampil sebagai “Tidak tersedia”. Simpan waktu sinkronisasi terakhir dan lanjutkan dari halaman terakhir yang sudah tersimpan.
