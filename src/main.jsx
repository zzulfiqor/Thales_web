import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutGrid,
  Package,
  PenLine,
  CalendarDays,
  History,
  ChartNoAxesCombined,
  ChevronDown,
  Files,
  FileUp,
  Settings2,
  Plus,
  Sun,
  RotateCcw,
  Bookmark,
  Trash2,
  Pause,
  Play,
  Menu,
  BookOpen,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "@fontsource/instrument-serif/latin.css";
import "@fontsource/instrument-serif/latin-italic.css";
import "./style.css";
import Miletus from "./Miletus";
import { Calendar } from "./Calendar";
import { AccountPage } from "./AccountPage";
import Stats from "./Stats";
import Tutorial from "./Tutorial";
import "./multi.css";
import {
  migrateAccounts,
  selectAccount,
  accountView,
  editAccount,
  activeHandle,
} from "./account";
import "./account.css";
import NavbarSky from "./NavbarSky";
import "./navbar.css";
import Notifications from "./Notifications";
import ProductImport from "./ProductImport";
import ProductPhoto from "./ProductPhoto";
import { applyMissingPhotos } from "./productImage";
import CompanionProducts from "./CompanionProducts";
import logo from "../docs/assets/thales-logo-dark.png";
import {
  seed,
  clearDemoProducts,
  removeProducts,
  money,
  commission,
  storage,
  loadWorkspace,
  batchDrafts,
  makeDraft,
  makeSeries,
  productIds,
  entryTitle,
  score,
  fmt,
} from "./data";
import { Modal, Pic, Channel, Agenda, Carousel } from "./ui";
import { Detail, Composer, Catalog, Add, Drafts } from "./studio";
const links = [
  ["hari-ini", "Hari ini", LayoutGrid],
  ["produk", "Produk", Package],
  ["draf", "Draf", Files],
  ["kalender", "Kalender", CalendarDays],
  ["riwayat", "Riwayat", History],
  ["statistik", "Statistik", ChartNoAxesCombined],
  ["tutorial", "Tutorial", BookOpen],
];

function getPage() {
  const [slug, search] = location.hash.slice(1).split("?");
  if (slug === "akun-threads") return ["akun-threads", "Akun Threads"];
  if (slug === "tutorial")
    return [
      "tutorial",
      "Tutorial",
      new URLSearchParams(search).get("provider"),
    ];
  return (
    links.find(([id]) => id === (slug === "studio" ? "draf" : slug)) || links[0]
  );
}
function Brand({ onClick }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <a href="#hari-ini" onClick={onClick} className="brand">
      <span className="brandArtwork">
        <img src={logo} alt="Thales" onLoad={() => setLoaded(true)} />
        <svg
          className={loaded ? "brandCompass is-ready" : "brandCompass"}
          viewBox="0 0 194 217"
          aria-hidden="true"
          focusable="false"
        >
          <ellipse
            cx="103"
            cy="111.5"
            rx="61.8"
            ry="62.8"
            fill="none"
            stroke="#f7f7f9"
            strokeWidth="25.5"
          />
          <g className="brandNeedle">
            <path
              d="M3 142 191 84"
              stroke="var(--nav-ink, #0c1119)"
              strokeWidth="20"
            />
            <path d="M16 137 97 98 190 85 108 125Z" fill="#f5bf63" />
          </g>
        </svg>
      </span>
    </a>
  );
}
function App() {
  const [workspace, write] = useState(() => {
    try {
      return migrateAccounts(clearDemoProducts(loadWorkspace(localStorage)));
    } catch {
      return migrateAccounts(seed());
    }
  });
  const data = React.useMemo(() => accountView(workspace), [workspace]);
  const set = (action) => write((prev) => editAccount(prev, action));
  const handles = workspace.threads.handles;
  function changeAccount(next, message) {
    if (activeHandle(next) !== activeHandle(workspace)) {
      setDay(next.day);
      close();
      menu(false);
    }
    write(next);
    notify(message || "Akun aktif · @" + activeHandle(next));
  }
  const [[page, label, provider], route] = useState(getPage),
    [modal, open] = useState(null),
    [msg, toast] = useState(""),
    timer = useRef(),
    [mobile, menu] = useState(false);
  const [day, setDay] = useState(data.day);
  const [local, allow] = useState(true);
  const navbar = useRef(null);
  useEffect(() => {
    function syncPaperEdge() {
      navbar.current?.toggleAttribute("data-scrolled", window.scrollY > 12);
    }
    syncPaperEdge();
    window.addEventListener("scroll", syncPaperEdge, { passive: true });
    window.addEventListener("pageshow", syncPaperEdge);
    return () => {
      window.removeEventListener("scroll", syncPaperEdge);
      window.removeEventListener("pageshow", syncPaperEdge);
    };
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(storage, JSON.stringify(workspace));
      allow(true);
    } catch {
      allow(false);
    }
  }, [workspace]);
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
  function create(p = null, date = data.day, initial = null, time) {
    if (!p) {
      open({
        type: "select",
        title: time ? "Pilih produk · " + time + " WIB" : "Pilih produk",
        day: date,
        time,
      });
      return;
    }
    const draft = initial || makeDraft(data, p, date);
    if (time && !initial) Object.assign(draft, { day: date, time });
    open({ type: "edit", title: "Tulis thread", p, draft });
  }
  function keep(draft) {
    set((prev) => ({
      ...prev,
      drafts: [draft, ...prev.drafts.filter((d) => d.id !== draft.id)],
    }));
  }
  function batch(items) {
    const drafts = batchDrafts(data, items);
    set({ ...data, drafts: [...drafts, ...data.drafts] });
    go("draf");
    notify(
      drafts.length +
        " draf dibuat" +
        (drafts.length !== items.length
          ? " · " + (items.length - drafts.length) + " sudah ada"
          : ""),
    );
  }
  function series(items) {
    const draft = makeSeries(data, items);
    create(items[0], draft.day, draft);
  }
  function confirmRemoval(items, onDone) {
    open({
      type: "removeProducts",
      title: items.length === 1 ? "Hapus produk?" : "Hapus " + items.length + " produk?",
      items,
      onDone,
    });
  }
  function importProducts(items, photos = []) {
    set((prev) => {
      const visible = prev.products.filter((p) => !p.removed);
      const urls = new Set(visible.map((p) => p.url));
      const keys = new Set(visible.map((p) => p.sourceKey));
      const firstId =
        Math.max(Date.now(), ...prev.products.map((p) => p.id)) + 1;
      const added = items.filter(
        (p) => !urls.has(p.url) && !keys.has(p.sourceKey),
      );
      return {
        ...prev,
        products: [
          ...added.map((p, i) => ({ ...p, id: firstId + i })),
          ...applyMissingPhotos(visible, photos),
          ...prev.products.filter((p) => p.removed),
        ],
      };
    });
    close();
    notify(items.length ? "Impor katalog selesai" : "Foto produk ditambahkan");
  }
  function flip() {
    set({ ...data, paused: !data.paused });
    close();
    notify(data.paused ? "Jadwal kembali aktif" : "Pengiriman dijeda");
  }
  useEffect(() => {
    const onKey = (e) => {
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.repeat ||
        modal ||
        e.target.matches("input,textarea,select,[contenteditable]")
      )
        return;
      if (e.key === "Escape") menu(false);
      if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        menu(false);
        create(null, page === "kalender" ? day : data.day);
      }
      if (e.key === "/") {
        const el = document.querySelector(".search input");
        if (el) {
          e.preventDefault();
          el.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal, data, page, day]);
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
  const products = React.useMemo(
    () => data.products.filter((p) => !p.removed),
    [data.products],
  );
  const catalog = { data: { ...data, products }, toggle, product, add };
  const pending = data.posts
    .filter((i) => i.state === 0)
    .sort((a, b) => (b.day + b.time).localeCompare(a.day + a.time));
  const today = data.posts.filter((i) => i.day === data.day),
    upcoming = today.filter((i) => i.state === 1 && !data.paused);
  const greet =
    data.now < "11:00"
      ? "pagi"
      : data.now < "15:00"
        ? "siang"
        : data.now < "18:00"
          ? "sore"
          : "malam";
  const shortlist = products
    .filter((p) => p.rating)
    .sort((a, b) => score(b) - score(a))
    .slice(0, 5);
  const latest = data.drafts[0];
  function resume(d) {
    create(
      data.products.find((p) => p.id === d.pid),
      d.day,
      d,
    );
  }
  function duplicate(d) {
    const copy = d.pids
      ? makeSeries(
          data,
          d.pids.map((id) => data.products.find((p) => p.id === id)),
        )
      : makeDraft(
          data,
          data.products.find((p) => p.id === d.pid),
          data.day,
        );
    copy.parts = [...d.parts];
    keep(copy);
    resume(copy);
  }
  function advance() {
    const active = data.posts
      .filter(
        (i) =>
          i.state === 1 && !data.paused && i.day + i.time > data.day + data.now,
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
    setDay(day);
  }
  function schedule(d) {
    const post = {
      ...d,
      state: 1,
      ref: "",
      handle: activeHandle(data),
      productSnapshot: productIds(d).map((id) =>
        data.products.find((p) => p.id === id),
      ),
    };
    set({
      ...data,
      posts: [...data.posts, post],
      drafts: data.drafts.filter((v) => v.id !== d.id),
    });
    setDay(d.day);
    go("kalender");
    notify(
      "Terjadwal · " +
        fmt(d.day, { day: "numeric", month: "short" }) +
        " pukul " +
        d.time +
        " WIB",
    );
  }
  const name = data.name || "Arka";
  const next = upcoming.slice().sort((a, b) => a.time.localeCompare(b.time))[0];
  const openInfo = () => {
    menu(false);
    open({ type: "info", title: "Ruang simulasi" });
  };
  const cta = (
    <button
      className="btn primary"
      onClick={() => create(null, page === "kalender" ? day : data.day)}
    >
      <Plus />
      Tulis thread
    </button>
  );
  const pageAction =
    page === "produk" ? (
      <div className="batchActions">
        <button
          className="btn"
          onClick={() => open({ type: "import", title: "Impor produk" })}
        >
          <FileUp /> Impor produk
        </button>
        <button className="btn primary" onClick={add}>
          <Plus />
          Tambah produk
        </button>
      </div>
    ) : (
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
      {id === "draf" && data.drafts.length > 0 && (
        <span className="draftcount">{data.drafts.length}</span>
      )}
    </a>
  ));
  const p =
    modal?.type === "product"
      ? data.products.find((item) => item.id === modal.p.id) || modal.p
      : modal?.p;
  return (
    <>
      <div className="top" ref={navbar}>
        <NavbarSky />
        <div className="container bar">
          <button
            className="menu square"
            aria-label="Menu"
            aria-expanded={mobile}
            aria-controls="main-nav"
            onClick={() => menu(!mobile)}
          >
            <Menu />
          </button>
          <Brand onClick={() => menu(false)} />
          <nav
            id="main-nav"
            aria-label="Navigasi utama"
            className={mobile ? "mainNav show" : "mainNav"}
          >
            {nav}
            <a
              className="mobileAccount"
              href="#akun-threads"
              aria-current={page === "akun-threads" ? "page" : undefined}
              onClick={() => menu(false)}
            >
              <Settings2 size={17} />
              Akun Threads
            </a>
          </nav>
          <div className="tools account">
            {handles.length > 1 && (
              <label className="switcher">
                <span>@{activeHandle(data)}</span>
                <ChevronDown size={14} />
                <select
                  aria-label="Ganti akun Threads"
                  value={activeHandle(data)}
                  onChange={(e) =>
                    changeAccount(selectAccount(workspace, e.target.value))
                  }
                >
                  {handles.map((h) => (
                    <option key={h} value={h}>
                      @{h}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button
              className="sim"
              aria-label={data.paused ? "Dijeda" : "Simulasi"}
              title="Ruang simulasi"
              onClick={openInfo}
            >
              <span />
              {data.paused ? "Dijeda" : "Simulasi"}
            </button>
            <Notifications
              key={activeHandle(data)}
              {...{ data, modal, detail }}
              closeMenu={() => menu(false)}
              markRead={(read) =>
                set((prev) => ({
                  ...prev,
                  read: [...new Set([...(prev.read || []), ...read])],
                }))
              }
              history={() => go("riwayat")}
            />
            <a
              className="profile"
              aria-label="Akun Threads"
              title="Akun Threads"
              href="#akun-threads"
              aria-current={page === "akun-threads" ? "page" : undefined}
              onClick={() => menu(false)}
            >
              <span>
                {Array.from(name).slice(0, 2).join("").toLocaleUpperCase("id")}
              </span>
              <Settings2 size={17} />
            </a>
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
      {data.paused && (
        <div className="container pausebar">
          Jadwal Threads dijeda.
          <button className="link" onClick={flip}>
            <Play size={15} />
            Aktifkan
          </button>
        </div>
      )}
      {page === "hari-ini" ? (
        <>
          <div className="hero">
            <Miletus />
            <div className="container">
              <div className="date">
                <Sun size={17} />
                {fmt(data.day)}
                <i />
                {data.now.replace(":", ".")} WIB
              </div>
              <h1>
                Selamat {greet}, <em>{name}.</em>
              </h1>
              <p>
                {pending.length ? (
                  <>
                    <button onClick={() => detail(pending[0])}>
                      {pending.length} thread perlu kamu cek
                    </button>
                    .{" "}
                  </>
                ) : (
                  "Semua sudah dicek. "
                )}
                {data.paused ? (
                  "Jadwal sedang dijeda."
                ) : next ? (
                  <button className="nextPost" onClick={() => detail(next)}>
                    Berikutnya pukul {next.time.replace(":", ".")}.
                  </button>
                ) : (
                  "Belum ada jadwal lagi hari ini."
                )}
              </p>
              <div className="tools">
                {cta}
                {latest ? (
                  <button className="btn subtle" onClick={() => resume(latest)}>
                    <PenLine />
                    Lanjutkan draf
                  </button>
                ) : (
                  <button className="btn subtle" onClick={add}>
                    <Package />
                    Tambah produk
                  </button>
                )}
              </div>
            </div>
          </div>
          <main className="container home">
            <Agenda {...{ data, go, detail }} />
            {shortlist.length ? (
              <Carousel
                items={shortlist}
                {...{ create, toggle, product, saved: data.saved }}
              />
            ) : (
              <aside className="stack">
                <h2>Produk</h2>
                <p>{products.length ? "Pilih produk untuk mulai menulis." : "Katalog masih kosong."}</p>
                <button className="btn" onClick={() => go("produk")}>
                  <Package /> Buka katalog
                </button>
              </aside>
            )}
          </main>
        </>
      ) : page === "kalender" ? (
        <Calendar {...{ data, detail, create, advance, day, setDay, cta }} />
      ) : page === "statistik" ? (
        <Stats
          data={data}
          onSelect={(h) => changeAccount(selectAccount(workspace, h))}
        />
      ) : page === "tutorial" ? (
        <Tutorial key={provider || "threads"} provider={provider} />
      ) : page === "akun-threads" ? (
        <AccountPage
          key={activeHandle(data)}
          data={workspace}
          local={local}
          onSave={(updated, message = "Pengaturan akun disimpan") =>
            changeAccount(updated, message)
          }
        />
      ) : (
        <main className="container page">
          <header className="pageTitle">
            <h1>{label}</h1>
            {(page !== "draf" || data.drafts.length > 0) && pageAction}
          </header>
          {page === "produk" && (
            <>
              <CompanionProducts
                products={products}
                save={importProducts}
              />
              <Catalog {...catalog} batch={batch} series={series} remove={confirmRemoval} />
            </>
          )}
          {page === "draf" && (
            <Drafts
              {...{ data, resume, duplicate, create }}
              remove={(d) =>
                open({ type: "discard", title: "Hapus draf?", draft: d })
              }
            />
          )}
          {page === "riwayat" && <Agenda {...{ data, go, detail }} history />}
        </main>
      )}
      {msg && (
        <div role="status" className="toast" key={msg}>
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
          {modal.type === "import" && (
            <ProductImport products={products} save={importProducts} />
          )}
          {modal.type === "detail" && (
            <Detail item={modal.item} {...{ data, update, duplicate }} />
          )}
          {modal.type === "select" && (
            <Catalog
              {...catalog}
              select={(p) => create(p, modal.day, null, modal.time)}
            />
          )}
          {modal.type === "edit" && (
            <Composer
              data={data}
              p={p}
              initial={modal.draft}
              onSave={keep}
              onDone={() => go("draf")}
              submit={schedule}
              local={local}
            />
          )}
          {modal.type === "discard" && (
            <div className="stack">
              <p>
                {entryTitle(
                  modal.draft,
                  data.products.find((p) => p.id === modal.draft.pid),
                )}{" "}
                · {modal.draft.parts.length} bagian. Jadwal yang sudah dibuat
                tidak akan berubah.
              </p>
              <div className="actions">
                <button className="btn" onClick={close}>
                  Kembali
                </button>
                <button
                  className="btn danger"
                  onClick={() => {
                    set({
                      ...data,
                      drafts: data.drafts.filter(
                        (d) => d.id !== modal.draft.id,
                      ),
                    });
                    close();
                    notify("Draf dihapus");
                  }}
                >
                  Hapus draf
                </button>
              </div>
            </div>
          )}
          {modal.type === "removeProducts" && (
            <div className="stack">
              <p>
                <strong>{modal.items.slice(0, 3).map((item) => item.name).join(", ")}</strong>
                {modal.items.length > 3 && " dan " + (modal.items.length - 3) + " lainnya"}
                {" "}akan dihapus dari katalog dan daftar tersimpan semua akun di browser ini.
              </p>
              <p>Draf, jadwal, dan riwayat tetap menyimpan informasi produk yang digunakan.</p>
              <div className="actions">
                <button className="btn" onClick={close}>Batal</button>
                <button
                  className="btn danger"
                  onClick={() => {
                    const ids = modal.items.map((item) => item.id);
                    write((prev) => removeProducts(prev, ids));
                    modal.onDone?.();
                    close();
                    notify(ids.length + " produk dihapus dari katalog");
                  }}
                >
                  <Trash2 /> Hapus
                </button>
              </div>
            </div>
          )}
          {modal.type === "product" && (
            <div className="stack">
              <Pic p={p} cls="large" />
              <ProductPhoto
                key={p.id}
                hasPhoto={Boolean(p.image) || p.id < 9}
                save={(image) => {
                  set((prev) => ({
                    ...prev,
                    products: prev.products.map((item) =>
                      item.id === p.id ? { ...item, image } : item,
                    ),
                  }));
                  notify("Foto produk disimpan");
                }}
              />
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
                  Tulis thread
                </button>
              </div>
              <button className="btn danger" onClick={() => confirmRemoval([p])}>
                <Trash2 /> Hapus produk
              </button>
            </div>
          )}
          {modal.type === "info" && (
            <div className="stack">
              <div className="btwn">
                <Channel handle={activeHandle(data)} />
                <button className="btn" onClick={flip}>
                  {data.paused ? <Play /> : <Pause />}
                  {data.paused ? "Aktifkan" : "Jeda jadwal"}
                </button>
              </div>
              <button className="btn" onClick={() => go("akun-threads")}>
                <Settings2 />
                Pengaturan akun Threads
              </button>
              <small>
                Pintasan keyboard · N untuk menulis, / untuk pencarian.
              </small>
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
                Reset simulasi
              </button>
            </div>
          )}
          {modal.type === "reset" && (
            <div className="stack">
              <p>
                Pengaturan akun, suntingan, produk tambahan, dan jadwal di
                browser ini akan kembali ke data awal. Sesi login Threads
                terpisah dari data simulasi.
              </p>
              <div className="actions">
                <button className="btn" onClick={close}>
                  Batal
                </button>
                <button
                  className="btn primary"
                  onClick={() => {
                    write(migrateAccounts(seed()));
                    setDay(seed().day);
                    go("hari-ini");
                    notify("Simulasi direset");
                  }}
                >
                  Reset simulasi
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
