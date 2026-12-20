import React, { useState } from "react";
import { ArrowRight, Check, Copy, ShoppingBag } from "lucide-react";
import { ThreadsIcon } from "./ui";
import "./tutorial.css";

const vercelSettings =
  "https://vercel.com/zzulfiqors-projects/thales-web/settings/environment-variables";

function External({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children} ↗
    </a>
  );
}

function Callback() {
  const callback = location.origin + "/api/threads";
  const [message, setMessage] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(callback);
      setMessage("Alamat disalin.");
    } catch {
      setMessage("Pilih alamat di atas untuk menyalinnya.");
    }
  }
  return (
    <>
      <div className="tutorialCallback">
        <code>{callback}</code>
        <button
          type="button"
          className="btn"
          onClick={copy}
          aria-label="Salin alamat pengalihan"
        >
          {message === "Alamat disalin." ? <Check /> : <Copy />} Salin
        </button>
      </div>
      {message && <small role="status">{message}</small>}
    </>
  );
}

function ThreadsSteps() {
  return (
    <>
      <li>
        <h3>Buat aplikasi di Meta</h3>
        <p>
          Buka{" "}
          <External href="https://developers.facebook.com/apps/">
            Meta for Developers
          </External>{" "}
          dan pilih use case Threads. Siapkan izin <code>threads_basic</code>{" "}
          <code>threads_manage_insights</code> dan <code>threads_content_publish</code>. Jika aplikasi masih dalam
          mode pengembangan, beri akses ke akun yang akan kamu hubungkan di
          Meta.
        </p>
      </li>
      <li>
        <h3>Daftarkan alamat pengalihan OAuth</h3>
        <p>
          Tambahkan alamat berikut di pengaturan aplikasi Threads. Jika kamu
          menggunakan domain produksi lain, isi juga{" "}
          <code>THREADS_REDIRECT_URI</code> di Vercel agar sama dengan alamat
          yang didaftarkan.
        </p>
        <Callback />
      </li>
      <li>
        <h3>Simpan kredensial di Vercel</h3>
        <p>
          Di <External href={vercelSettings}>Environment Variables</External>{" "}
          untuk <b>Production</b>, isi <code>THREADS_APP_ID</code> dan{" "}
          <code>THREADS_APP_SECRET</code> dari Meta. Simpan App Secret sebagai{" "}
          <b>Secret</b>, lalu deploy ulang.
        </p>
      </li>
      <li>
        <h3>Hubungkan akun Threads</h3>
        <p>
          Buka <a href="#akun-threads">Akun Threads</a>, klik{" "}
          <b>Hubungkan Threads</b>, lalu izinkan akses di Meta. Untuk
          menyambungkan Shopee berikutnya, catat <b>ID integrasi</b> dari kartu
          akun pemilik.
        </p>
      </li>
      <li>
        <h3>Aktifkan publikasi otomatis</h3>
        <p>
          Pasang migrasi Supabase dan penjadwal sesuai panduan publikasi di repositori.
          Tambahkan ID akun ke <code>THREADS_PUBLISH_IDS</code>, lalu hubungkan ulang.
          Di editor, pilih Tinjau thread dan konfirmasi akun serta waktu. Simpan lokal
          hanya mencatat rencana di browser. Antrean otomatis tetap berjalan saat browser ditutup.
        </p>
      </li>
      <li>
        <h3>Aktifkan Radar</h3>
        <p>
          Aktifkan <code>threads_keyword_search</code> dan <code>threads_manage_replies</code>
          {" "}di Meta. Pilih akun yang sudah punya izin publikasi, lalu buka{" "}
          <a href="#radar">Radar</a> dan izinkan akses tambahan untuk akun yang sama.
          Gunakan Populer atau Terbaru, lalu tinjau balasan sebelum mengirim.
        </p>
      </li>
    </>
  );
}

function ShopeeSteps() {
  return (
    <>
      <li>
        <h3>Alternatif tanpa Open API: Thales Companion</h3>
        <p>
          Jika kamu memiliki izin dari Shopee untuk membaca rekomendasi melalui
          ekstensi, unduh{" "}
          <a href="/thales-companion.zip?v=0.1.2" download>
            Thales Companion (.zip)
          </a>
          , ekstrak, buka <code>chrome://extensions</code>, aktifkan Developer
          mode, lalu pilih Load unpacked dan folder hasil ekstraksi. Muat ulang
          tab Shopee dan Thales setelah instalasi.
        </p>
        <p>
          Login sendiri ke Shopee Affiliate, buka halaman rekomendasi produk,
          lalu klik ikon Companion. Konfirmasi izin dan pilih Pindai
          rekomendasi. Centang pindai ulang bila ingin membaca ulang tab yang
          sama setiap 30 menit. Companion tidak memuat halaman atau melewati
          login secara otomatis.
        </p>
        <p>
          Jika yang terbuka adalah tabel <b>Penawaran Shopee</b>, pindah ke
          daftar dengan nama barang, harga Rp, dan tautan produk. Lakukan
          pemindaian dari tab daftar produk itu.
        </p>
        <p>
          Buka <a href="#produk">Produk</a> di Thales, pilih Sinkronkan, lalu
          tinjau dan impor produk menggunakan tautan affiliate resmi. Kamu dapat
          menjeda atau menghapus data lewat popup ekstensi. Chrome dan tab
          Shopee harus tetap terbuka.
        </p>
      </li>
      <li>
        <h3>Siapkan akses Affiliate Open API</h3>
        <p>
          Masuk ke{" "}
          <External href="https://affiliate.shopee.co.id/">
            Shopee Affiliate Indonesia
          </External>{" "}
          dan ajukan akses Open API bila belum tersedia. Ambil App ID dan App
          Secret setelah akses disetujui.
        </p>
      </li>
      <li>
        <h3>Catat ID akun Threads pemilik</h3>
        <p>
          Hubungkan akun lewat{" "}
          <a href="#tutorial?provider=threads">tutorial Threads</a>. Lalu ambil{" "}
          <b>ID integrasi</b> dari kartu akun yang muncul di{" "}
          <a href="#akun-threads">pengaturan akun</a>.
        </p>
      </li>
      <li>
        <h3>Simpan kredensial di Vercel</h3>
        <p>
          Di <External href={vercelSettings}>Environment Variables</External>{" "}
          untuk <b>Production</b>, isi <code>SHOPEE_AFFILIATE_APP_ID</code> dan{" "}
          <code>SHOPEE_AFFILIATE_APP_SECRET</code>. Simpan App Secret sebagai{" "}
          <b>Secret</b>. Isi <code>THALES_OWNER_THREADS_ID</code> dengan ID
          integrasi tadi, lalu deploy ulang.
        </p>
      </li>
      <li>
        <h3>Uji koneksi Shopee</h3>
        <p>
          Masuk dengan akun Threads pemilik, buka{" "}
          <a href="#akun-threads">Akun Threads</a>, lalu klik{" "}
          <b>Uji koneksi Shopee</b>. Jika permintaan ditolak, cek App ID, App
          Secret, dan akses <code>productOfferV2</code> di{" "}
          <External href="https://open-api.affiliate.shopee.co.id/explorer/v2">
            Shopee Open API Explorer
          </External>
          .
        </p>
      </li>
    </>
  );
}

export default function Tutorial({ provider }) {
  const shopee = provider === "shopee";
  return (
    <main className="container page tutorial">
      <header className="pageTitle">
        <h1>Tutorial</h1>
      </header>
      <nav className="tutorialTopics" aria-label="Topik tutorial">
        <a
          href="#tutorial?provider=threads"
          aria-current={!shopee ? "location" : undefined}
        >
          <ThreadsIcon /> Threads
        </a>
        <a
          href="#tutorial?provider=shopee"
          aria-current={shopee ? "location" : undefined}
        >
          <ShoppingBag size={17} /> Shopee Affiliate
        </a>
      </nav>
      <article className="tutorialGuide" aria-labelledby="tutorial-title">
        <h2 id="tutorial-title">
          Hubungkan {shopee ? "Shopee Affiliate" : "Threads"}
        </h2>
        <p className="muted">
          {shopee
            ? "Hubungkan API resmi atau gunakan Companion untuk membaca rekomendasi yang tampil di browser apabila diizinkan Shopee."
            : "Hubungkan akun untuk statistik dan publikasi teks. Periksa status antrean di Kalender."}
        </p>
        <ol className="tutorialSteps">
          {shopee ? <ShopeeSteps /> : <ThreadsSteps />}
        </ol>
        <a className="btn primary" href="#akun-threads">
          Buka pengaturan akun <ArrowRight size={16} />
        </a>
      </article>
    </main>
  );
}
