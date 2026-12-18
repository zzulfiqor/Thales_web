import React, { useState, useEffect, useRef } from "react";
import {
  ArrowUpRight,
  Download,
  RefreshCw,
  Package,
  ChevronDown,
} from "lucide-react";
import { money } from "./data";
import { recommendationToProduct, requestRecommendations } from "./companion";
import "./companion.css";
const statusLabels = {
  category_offers:
    "Tab Shopee berisi penawaran kategori. Buka daftar produk dengan harga Rp, lalu pindai ulang dari ikon Companion.",
  permission:
    "Izinkan akses situs Shopee di pengaturan ekstensi, lalu pindai ulang.",
  unavailable:
    "Pembaca halaman belum siap. Muat ulang tab Shopee, tunggu produk tampil, lalu pindai ulang.",
  idle: "Belum ada pemindaian.",
  ok: "Rekomendasi tersinkron ke browser.",
  empty:
    "Tidak ada kartu yang dikenali pada pemindaian terakhir. Buka/gulir rekomendasi di Shopee secara manual.",
  blocked: "Shopee memerlukan login atau verifikasi. Pemindaian dihentikan.",
  changed:
    "Tab sumber ditutup atau alamatnya berubah. Mulai pindai lagi dari Companion.",
  paused: "Otomatisasi dijeda.",
  private: "Izinkan berbagi produk melalui popup Companion.",
};
function ImportRecommendation({ p, save, close, products }) {
  const [values, set] = useState({
    name: p.name.slice(0, 65),
    url: p.affiliateUrl,
    price: p.price ?? "",
    fee: p.fee ?? "",
  });
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(false);
  const field = (key, value) => {
    set((v) => ({ ...v, [key]: value }));
    setVerified(false);
    setError("");
  };
  return (
    <form
      className="companionForm"
      onSubmit={(e) => {
        e.preventDefault();
        const result = recommendationToProduct(p, values);
        if (!result || !verified)
          return setError(
            "Periksa judul, harga, komisi, dan tautan affiliate resmi.",
          );
        if (
          products.some(
            (x) => x.sourceKey === result.sourceKey || x.url === result.url,
          )
        )
          return setError("Produk atau tautan sudah ada di katalog.");
        save([result]);
        close();
      }}
    >
      <label>
        Judul produk
        <input
          required
          maxLength={65}
          value={values.name}
          onChange={(e) => field("name", e.target.value)}
        />
      </label>
      <div className="companionFields">
        <label>
          Harga (Rp)
          <input
            required
            type="number"
            min="1"
            max="999999999999"
            step="1"
            value={values.price}
            onChange={(e) => field("price", e.target.value)}
          />
        </label>
        <label>
          Komisi (%)
          <input
            required
            type="number"
            min="0"
            max="100"
            step="0.01"
            value={values.fee}
            onChange={(e) => field("fee", e.target.value)}
          />
        </label>
      </div>
      <label>
        Tautan affiliate
        <input
          required
          type="url"
          placeholder="https://s.shopee.co.id/..."
          value={values.url}
          onChange={(e) => field("url", e.target.value)}
        />
      </label>
      <small>
        Salin tautan dari fitur resmi Shopee Affiliate. Tautan produk biasa
        tidak dianggap tautan affiliate.
      </small>
      <label className="companionCheck">
        <input
          type="checkbox"
          checked={verified}
          onChange={(e) => setVerified(e.target.checked)}
        />{" "}
        Saya sudah memeriksa harga, komisi, dan tautan affiliate.
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button className="btn" type="button" onClick={close}>
          Batal
        </button>
        <button className="btn primary" disabled={!verified}>
          Simpan ke katalog
        </button>
      </div>
    </form>
  );
}
export default function CompanionProducts({ products, save }) {
  const [state, setState] = useState(null),
    [busy, setBusy] = useState(false),
    [expanded, setExpanded] = useState(true),
    [selected, setSelected] = useState(null),
    [limit, setLimit] = useState(12);
  const running = useRef(false),
    mounted = useRef(true);
  async function refresh() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      const next = await requestRecommendations();
      if (mounted.current) setState(next);
    } finally {
      running.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  useEffect(() => {
    mounted.current = true;
    refresh();
    const timer = setInterval(refresh, 15000);
    return () => {
      mounted.current = false;
      clearInterval(timer);
    };
  }, []);
  const items = state?.items || [];
  const existing = new Set(products.map((p) => p.sourceKey));
  return (
    <section className="companionPanel" aria-label="Rekomendasi Shopee">
      <div className="companionHeader">
        <div>
          <h2>Rekomendasi Shopee</h2>
          <p>
            {state?.connected
              ? (state.enabled
                  ? "Pindai berkala aktif"
                  : "Companion terhubung") +
                (state.version ? " · v" + state.version : "")
              : "Impor menggunakan Thales Companion"}
          </p>
        </div>
        <div className="companionActions">
          <button className="btn" onClick={refresh} disabled={busy}>
            <RefreshCw size={15} /> {busy ? "Memeriksa…" : "Sinkronkan"}
          </button>
          <button
            className="square"
            aria-label={
              expanded ? "Sembunyikan rekomendasi" : "Tampilkan rekomendasi"
            }
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            <ChevronDown
              style={{ transform: expanded ? "rotate(180deg)" : "none" }}
            />
          </button>
        </div>
      </div>
      {expanded && (
        <>
          <p role="status" className="companionStatus">
            {!state
              ? "Memeriksa Companion…"
              : !state.connected
                ? {
                    reload:
                      "Companion baru dimuat ulang. Refresh tab Thales lalu klik Sinkronkan.",
                    unavailable:
                      "Cache Companion belum bisa dibaca. Muat ulang tab Thales dan coba lagi.",
                  }[state.status] ||
                  "Pasang Companion di profil Chrome yang sama dan muat ulang tab Thales. Buka rekomendasi Shopee Affiliate lalu pindai dari ikon ekstensi."
                : `${statusLabels[state.status]} ${items.length} produk ditemukan.${state.lastScan ? " · " + new Date(state.lastScan).toLocaleString("id-ID") : ""}`}
          </p>
          <div className="companionLinks">
            <a href="/thales-companion.zip?v=0.1.2" download>
              <Download size={15} /> Unduh Companion
            </a>
            <a
              href="https://affiliate.shopee.co.id/"
              target="_blank"
              rel="noreferrer"
            >
              Buka Shopee <ArrowUpRight size={15} />
            </a>
            <a href="#tutorial?provider=shopee">Panduan pemasangan</a>
          </div>
          {items.length > 0 && (
            <div className="companionGrid">
              {items.slice(0, limit).map((p) => (
                <article key={p.key} className="companionOffer">
                  <div className="companionImage">
                    {p.image ? (
                      <img
                        src={p.image}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.hidden = true;
                        }}
                      />
                    ) : (
                      <Package />
                    )}
                  </div>
                  <div className="companionOfferBody">
                    <b>{p.name}</b>
                    <span>
                      {p.price === null
                        ? "Harga belum terbaca"
                        : money(p.price)}{" "}
                      ·{" "}
                      {p.fee === null
                        ? "Komisi belum terbaca"
                        : `Komisi ${p.fee}%`}
                    </span>
                    <small>
                      {p.rating !== null ? `Rating ${p.rating} · ` : ""}
                      {p.sold !== null
                        ? `${p.sold.toLocaleString("id-ID")} terjual · `
                        : ""}
                      Dibaca{" "}
                      {new Date(p.capturedAt).toLocaleDateString("id-ID")}
                    </small>
                    <div className="companionLinks">
                      <a href={p.productUrl} target="_blank" rel="noreferrer">
                        Lihat produk <ArrowUpRight size={13} />
                      </a>
                      <button
                        className="btn"
                        disabled={existing.has(p.key)}
                        onClick={() =>
                          setSelected(selected === p.key ? null : p.key)
                        }
                      >
                        {existing.has(p.key) ? "Tersimpan" : "Tinjau & impor"}
                      </button>
                    </div>
                  </div>
                  {selected === p.key && (
                    <ImportRecommendation
                      p={p}
                      products={products}
                      save={save}
                      close={() => setSelected(null)}
                    />
                  )}
                </article>
              ))}
            </div>
          )}
          {items.length > limit && (
            <button className="btn" onClick={() => setLimit((n) => n + 12)}>
              Tampilkan lainnya
            </button>
          )}
        </>
      )}
    </section>
  );
}
