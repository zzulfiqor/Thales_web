import React, { useState } from "react";
import { ArrowUpRight, ShoppingBag, RefreshCw } from "lucide-react";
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
      <a className="link connectionTutorial" href="#tutorial?provider=shopee">
        Tutorial koneksi Shopee & Companion <ArrowUpRight size={14} />
      </a>
    <a className="link connectionTutorial" href="#produk">Buka rekomendasi Companion <ArrowUpRight size={14} /></a>
    </section>
  );
}

