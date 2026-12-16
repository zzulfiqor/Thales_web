import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutGrid,
  Package,
  PenLine,
  CalendarDays,
  History,
  Link2,
  Bell,
  ChevronDown,
  ArrowRight,
  Plus,
  Sun,
  RotateCcw,
  Bookmark,
  Pause,
  Play,
  Menu,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "@fontsource/instrument-serif/latin.css";
import "@fontsource/instrument-serif/latin-italic.css";
import "./style.css";
import logo from "../docs/assets/thales-logo-dark.png";
import { seed, money, commission, channels, score, fmt } from "./data";
import { Modal, Pic, Channel, Agenda, Calendar, Carousel } from "./ui";
import { Detail, Composer, Catalog, Add } from "./studio";
const links = [
  ["hari-ini", "Hari ini", LayoutGrid],
  ["produk", "Produk", Package],
  ["studio", "Studio", PenLine],
  ["kalender", "Kalender", CalendarDays],
  ["riwayat", "Riwayat", History],
  ["koneksi", "Koneksi", Link2],
];
const storage = "thales:demo-v1";
function getPage() {
  return links.find((l) => l[0] === location.hash.slice(1)) || links[0];
}
function App() {
  const [data, set] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storage)) || seed();
    } catch {
      return seed();
    }
  });
  const [[page, label], route] = useState(getPage),
    [modal, open] = useState(null),
    [msg, toast] = useState(""),
    timer = useRef(),
    [mobile, menu] = useState(false);
  const [local, allow] = useState(true);
  useEffect(() => {
    try {
      localStorage.setItem(storage, JSON.stringify(data));
    } catch {
      allow(false);
    }
  }, [data]);
  useEffect(() => {
    function nav() {
      route(getPage());
      open(null);
      menu(false);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", nav);
    return () => window.removeEventListener("hashchange", nav);
  }, []);
  function notify(text) {
    toast(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => toast(""), 3200);
  }
  function go(to) {
    menu(false);
    open(null);
    location.hash = to;
  }
  const close = () => open(null),
    add = () => open({ type: "add", title: "Tambah produk" }),
    product = (p) => open({ type: "product", title: "Detail produk", p }),
    detail = (item) =>
      open({
        type: "detail",
        item,
        title: item.state === 0 ? "Periksa unggahan" : "Detail unggahan",
      });
  function create(p = null, day = data.day, initial = null) {
    open({
      type: p ? "edit" : "select",
      title: p ? "Studio konten" : "Pilih produk",
      day,
      p,
      initial,
    });
  }
  const toggle = (p) => {
    const has = data.saved.includes(p.id);
    set({
      ...data,
      saved: has ? data.saved.filter((i) => i !== p.id) : [...data.saved, p.id],
    });
    notify(has ? "Dihapus dari tersimpan" : "Disimpan di Produk");
  };
  const update = (next, message) => {
    set({
      ...data,
      posts: data.posts.map((i) => (i.id === next.id ? next : i)),
    });
    close();
    notify(message);
  };
  const catalog = { data, toggle, product, add };
  const pending = data.posts.filter((i) => i.state === 0);
  const today = data.posts.filter((i) => i.day === data.day),
    upcoming = today.filter((i) => i.state === 1 && !data.paused[i.ch]);
  const greet =
    data.now < "11:00"
      ? "pagi"
      : data.now < "15:00"
        ? "siang"
        : data.now < "18:00"
          ? "sore"
          : "malam";
  const shortlist = data.products
    .filter((p) => p.rating)
    .sort((a, b) => score(b) - score(a))
    .slice(0, 5);
  const draft = data.draft,
    dp = draft && data.products.find((p) => p.id === draft.pid);
  function advance() {
    const active = data.posts
      .filter(
        (i) =>
          i.state === 1 &&
          !data.paused[i.ch] &&
          i.day + i.time > data.day + data.now,
      )
      .sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
    if (!active.length) {
      notify("Tidak ada jadwal aktif");
      return;
    }
    const { day, time } = active[0],
      ids = active
        .filter((i) => i.day === day && i.time === time)
        .map((i) => i.id);
    set({
      ...data,
      day,
      now: time,
      posts: data.posts.map((i) =>
        ids.includes(i.id) ? { ...i, state: 2, ref: "sim_" + i.id } : i,
      ),
    });
    notify(ids.length + " unggahan terkirim dalam simulasi");
    return day;
  }
  function schedule(d) {
    const posts = d.targets.map((ch) => ({
      id: Date.now() + ch,
      ch,
      day: d.day,
      time: d.time,
      state: 1,
      text: d.texts[ch],
      pid: d.pid,
    }));
    set({
      ...data,
      posts: [...data.posts, ...posts],
      draft: draft?.pid === d.pid ? null : draft,
    });
    close();
    notify(
      "Dijadwalkan untuk " +
        fmt(d.day, { day: "numeric", month: "short" }) +
        ", " +
        d.time +
        " WIB",
    );
    if (d.day === data.day) go("hari-ini");
    else {
      open({ type: "result", title: "Konten terjadwal", items: posts });
    }
  }
  const openInfo = () => open({ type: "info", title: "Ruang simulasi" });
  const cta = (
    <button className="btn primary" onClick={() => create()}>
      <Plus />
      Buat konten
    </button>
  );
  const pageAction =
    page === "produk" ? (
      <button className="btn primary" onClick={add}>
        <Plus />
        Tambah produk
      </button>
    ) : page === "studio" ? (
      <button className="btn" onClick={add}>
        <Plus />
        Tambah produk
      </button>
    ) : page === "koneksi" ? null : (
      cta
    );
  const nav = links.map(([id, name, Icon]) => (
    <a
      href={"#" + id}
      key={id}
      onClick={() => menu(false)}
      aria-current={page === id ? "page" : undefined}
    >
      <Icon size={17} />
      {name}
    </a>
  ));
  const p = modal?.p;
  return (
    <>
      <div className="top">
        <div className="container bar">
          <button
            className="menu square"
            aria-label="Menu"
            aria-expanded={mobile}
            onClick={() => menu(!mobile)}
          >
            <Menu />
          </button>
          <a href="#hari-ini" onClick={() => menu(false)} className="brand">
            <img src={logo} alt="Thales" />
          </a>
          <nav className={mobile ? "show" : ""}>{nav}</nav>
          <div className="tools account">
            <button className="sim" onClick={openInfo}>
              <span />
              Simulasi
            </button>
            <button
              className="bell square"
              onClick={() => open({ type: "bell", title: "Notifikasi" })}
              aria-label="Notifikasi"
            >
              <Bell />
              {pending.length > 0 && <i />}
            </button>
            <button
              className="profile"
              aria-label="Profil dan pengaturan simulasi"
              onClick={openInfo}
            >
              <span>AR</span>
              <ChevronDown size={14} />
            </button>
          </div>
        </div>
      </div>
      {mobile && (
        <button
          aria-label="Tutup menu"
          className="veil"
          onClick={() => menu(false)}
        />
      )}
      {!local && (
        <p role="alert" className="container error">
          Penyimpanan lokal tidak tersedia. Perubahan hilang saat halaman dimuat
          ulang.
        </p>
      )}
      {page === "hari-ini" ? (
        <>
          <div className="hero">
            <div className="container">
              <div className="date">
                <Sun size={17} />
                {fmt(data.day)}
                <i />
                {data.now.replace(":", ".")} WIB
              </div>
              <h1>
                Selamat {greet}, <em>Arka.</em>
              </h1>
              <p>
                {pending.length ? (
                  <button onClick={() => detail(pending[0])}>
                    {pending.length} unggahan perlu diperiksa
                  </button>
                ) : (
                  "Semua unggahan sudah diperiksa"
                )}
                {upcoming.length
                  ? " dan " + upcoming.length + " terjadwal hari ini."
                  : "."}
              </p>
              <div className="tools">
                {cta}
                <button className="btn subtle" onClick={add}>
                  <Package />
                  Tambah produk
                </button>
              </div>
            </div>
          </div>
          <main className="container home">
            <Agenda {...{ data, go, detail }} />
            <Carousel
              items={shortlist}
              {...{ create, toggle, product, saved: data.saved }}
            />
          </main>
        </>
      ) : (
        <main className="container page">
          <header className="pageTitle">
            <h1>{label}</h1>
            {pageAction}
          </header>
          {page === "produk" && <Catalog {...catalog} />}
          {page === "studio" && (
            <>
              {draft && (
                <div className="summary draft">
                  <Pic p={dp} />
                  <div>
                    <small>Draf terakhir</small>
                    <b>{dp.name}</b>
                  </div>
                  <button
                    className="link"
                    onClick={() => create(dp, draft.day, draft)}
                  >
                    Lanjutkan <ArrowRight size={16} />
                  </button>
                </div>
              )}
              <h2 className="choose">Pilih produk untuk mulai menulis</h2>
              <Catalog {...catalog} select={(p) => create(p)} />
            </>
          )}
          {page === "kalender" && (
            <Calendar {...{ data, detail, create, advance }} />
          )}
          {page === "riwayat" && <Agenda {...{ data, go, detail }} history />}
          {page === "koneksi" && (
            <section>
              <p>
                Atur pengiriman simulasi untuk Ruang Kos. Akun asli tidak
                terhubung.
              </p>
              {channels.map((n, i) => (
                <div className="connection" key={n}>
                  <Channel ch={i} />
                  <span>{data.paused[i] ? "Dijeda" : "Aktif"}</span>
                  <button
                    className="btn"
                    onClick={() => {
                      const paused = [...data.paused];
                      paused[i] = !paused[i];
                      set({ ...data, paused });
                      notify(n + (paused[i] ? " dijeda" : " diaktifkan"));
                    }}
                  >
                    {data.paused[i] ? <Play /> : <Pause />}
                    {data.paused[i] ? "Aktifkan" : "Jeda"}
                  </button>
                </div>
              ))}
              <div className="notice">
                Jadwal yang terlewat saat dijeda perlu diatur ulang. Buka
                Kalender untuk memperbarui waktunya.
              </div>
            </section>
          )}
        </main>
      )}
      {msg && (
        <div role="status" className="toast">
          {msg}
        </div>
      )}
      {modal && (
        <Modal
          key={modal.type}
          title={modal.title}
          close={close}
          wide={modal.type === "select"}
        >
          {modal.type === "add" && (
            <Add
              save={(p) => {
                set({ ...data, products: [p, ...data.products] });
                product(p);
                notify("Produk tersimpan");
              }}
            />
          )}
          {modal.type === "detail" && (
            <Detail item={modal.item} {...{ data, update }} />
          )}
          {modal.type === "select" && (
            <Catalog {...catalog} select={(p) => create(p, modal.day)} />
          )}
          {modal.type === "edit" && (
            <Composer
              {...{
                data,
                p,
                day: modal.day,
                initial: modal.initial,
                submit: schedule,
                back: () => create(null, modal.day),
              }}
              save={(draft) => {
                set({ ...data, draft });
                close();
                notify("Draf terakhir tersimpan di Studio");
              }}
            />
          )}
          {modal.type === "product" && (
            <div className="stack">
              <Pic p={p} cls="large" />
              <div>
                <h2>{p.name}</h2>
                <p>{p.tip}</p>
              </div>
              <div className="btwn">
                <b>{money(p.price)}</b>
                <span>
                  Komisi {p.fee}% ·{" "}
                  <strong className="gold">{money(commission(p))}</strong>
                </span>
              </div>
              {p.rating && (
                <details>
                  <summary>Skor {score(p)} · Lihat perhitungan</summary>
                  <p>
                    Rating {p.rating} / 5 (40%), penjualan{" "}
                    {p.sold.toLocaleString("id-ID")} dari target 1.000 (30%),
                    komisi {p.fee}% dari target 10% (30%). Tiap komponen
                    dibatasi bobot maksimalnya.
                  </p>
                </details>
              )}
              <div className="actions">
                <button
                  className="btn"
                  aria-pressed={data.saved.includes(p.id)}
                  onClick={() => toggle(p)}
                >
                  <Bookmark />
                  {data.saved.includes(p.id) ? "Tersimpan" : "Simpan"}
                </button>
                <button className="btn primary" onClick={() => create(p)}>
                  <PenLine />
                  Buat konten
                </button>
              </div>
            </div>
          )}
          {modal.type === "bell" && (
            <div className="stack">
              {pending.length ? (
                pending.map((i) => (
                  <button
                    key={i.id}
                    className="summary"
                    onClick={() => detail(i)}
                  >
                    <Pic p={data.products.find((p) => p.id === i.pid)} />
                    <span>
                      Periksa status Threads
                      <small>
                        {data.products.find((p) => p.id === i.pid).name} ·{" "}
                        {i.time} WIB
                      </small>
                    </span>
                    <ArrowRight />
                  </button>
                ))
              ) : (
                <p>Semua unggahan sudah diperiksa.</p>
              )}
            </div>
          )}
          {modal.type === "info" && (
            <div className="stack">
              <h3>Arka · Ruang Kos</h3>
              <p>
                Ini ruang latihan dengan tanggal dan waktu simulasi. Perubahan
                hanya disimpan di browser ini. Tidak ada kiriman atau komisi
                nyata.
              </p>
              <p>
                Untuk mencoba publikasi, jadwalkan konten lalu pilih “Jalankan
                jadwal berikutnya” di Kalender.
              </p>
              <button className="btn" onClick={() => go("kalender")}>
                <CalendarDays />
                Buka kalender
              </button>
              <button
                className="link"
                onClick={() =>
                  open({ type: "reset", title: "Reset simulasi?" })
                }
              >
                <RotateCcw size={16} />
                Kembalikan data contoh
              </button>
            </div>
          )}
          {modal.type === "reset" && (
            <div className="stack">
              <p>
                Semua suntingan, produk tambahan, dan jadwal lokal akan diganti
                dengan data awal.
              </p>
              <div className="actions">
                <button className="btn" onClick={close}>
                  Batal
                </button>
                <button
                  className="btn primary"
                  onClick={() => {
                    set(seed());
                    go("hari-ini");
                    notify("Simulasi direset");
                  }}
                >
                  Reset simulasi
                </button>
              </div>
            </div>
          )}
          {modal.type === "result" && (
            <div className="stack">
              <p>
                {fmt(modal.items[0].day)} pukul {modal.items[0].time} WIB
              </p>
              {modal.items.map((i) => (
                <Channel key={i.ch} ch={i.ch} />
              ))}
              <button className="btn primary" onClick={() => go("kalender")}>
                Lihat kalender
              </button>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
