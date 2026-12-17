import React, { useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  ShoppingBag,
  RefreshCw,
} from "lucide-react";
import { useThreads } from "./useThreads";

const statusLabels = {
  unconfigured: "Kredensial Shopee belum dikonfigurasi.",
  owner_required: "Masuk dengan akun Threads pemilik untuk menguji koneksi.",
  ready: "Kredensial tersimpan di server. Uji untuk memeriksa akses penawaran.",
  connected: "Terhubung. Shopee berhasil menjawab permintaan penawaran produk.",
  rejected:
    "Shopee menolak permintaan. Periksa App ID, App Secret, dan akses productOfferV2 di Explorer Indonesia.",
  unavailable: "Shopee tidak dapat diperiksa saat ini. Coba lagi.",
};

export const vercelSettings =
  "https://vercel.com/zzulfiqors-projects/thales-web/settings/environment-variables";

export default function ShopeeConnection() {
  const profile = useThreads("/api/threads?shopee");
  const [result, setResult] = useState("");
  const [checking, setChecking] = useState(false);
  const status = result || profile?.status;
  async function check() {
    setResult("");
    setChecking(true);
    try {
      const response = await fetch("/api/threads?shopee", { method: "POST" });
      const data = await response.json();
      setResult(statusLabels[data.status] ? data.status : "unavailable");
    } catch {
      setResult("unavailable");
    } finally {
      setChecking(false);
    }
  }
  return (
    <section className="metaConnection shopeeConnection">
      <h2>
        <ShoppingBag size={19} /> Koneksi Shopee Affiliate
      </h2>
      <p role="status">
        {checking
          ? "Menguji akses penawaran…"
          : statusLabels[status] ||
            (profile ? statusLabels.unavailable : "Memeriksa konfigurasi…")}
      </p>
      {profile?.status === "ready" && (
        <button className="btn" disabled={checking} onClick={check}>
          <RefreshCw size={15} /> Uji koneksi Shopee
        </button>
      )}
      <details>
        <summary>
          Cara menyambungkan Shopee <ChevronDown size={16} />
        </summary>
        <ol>
          <li>
            Buka{" "}
            <a
              href="https://affiliate.shopee.co.id/"
              target="_blank"
              rel="noreferrer"
            >
              Shopee Affiliate Indonesia <ArrowUpRight size={13} />
            </a>{" "}
            dan minta akses Open API jika akunmu belum punya akses. Salin App ID
            dan App Secret dari panel Open API setelah akses disetujui.
          </li>
          <li>
            Hubungkan akun Threads pemilik di atas. Catat ID akun yang muncul di
            kartu koneksi.
          </li>
          <li>
            Buka{" "}
            <a href={vercelSettings} target="_blank" rel="noreferrer">
              Environment Variables di Vercel
            </a>
            . Tambah <code>SHOPEE_AFFILIATE_APP_ID</code> dan{" "}
            <code>SHOPEE_AFFILIATE_APP_SECRET</code> untuk Production. Isi{" "}
            <code>THALES_OWNER_THREADS_ID</code> dengan ID akun Threads tadi.
            Simpan App Secret sebagai Secret.
          </li>
          <li>
            Deploy ulang, muat halaman ini, lalu pilih <b>Uji koneksi Shopee</b>
            .
          </li>
        </ol>
        <small>
          Uji ini memeriksa akses baca penawaran. Sinkronisasi katalog dan
          laporan komisi belum aktif.
        </small>
        <a
          className="link"
          href="https://open-api.affiliate.shopee.co.id/explorer/v2"
          target="_blank"
          rel="noreferrer"
        >
          Buka Shopee Open API Explorer <ArrowUpRight size={14} />
        </a>
      </details>
    </section>
  );
}
