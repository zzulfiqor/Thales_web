import React, { useState, useRef, useEffect } from "react";
import {
  X,
  ChevronRight,
  ChevronLeft,
  Clock3,
  AlertCircle,
  Bookmark,
  ArrowUpRight,
  Star,
  Package,
  Search,
  CalendarDays,
  CheckCircle2,
  ArrowRight,
  PenLine,
  PauseCircle,
} from "lucide-react";
import { fmt, offset, money, score, commission, status } from "./data";

import { postHandle, activeHandle } from "./account";
export function ThreadsIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="19"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M21 9C19.6 3 16.4 2 12 2 5 2 3.5 7.2 3.5 12s1.9 10 8.5 10c11.4 0 11.8-11.2 1.2-11.2-6.4 0-6.4 6.5-1.3 6.5 5.6 0 6-10.6-.1-10.6-1.7 0-2.9.6-3.7 1.9" />
    </svg>
  );
}
export function Channel({ handle }) {
  return (
    <span className="channel ch0" title={"@" + handle}>
      <ThreadsIcon />
      <span>@{handle}</span>
    </span>
  );
}
export function Pic({ p, cls = "" }) {
  return p.id < 9 ? (
    <div
      role="img"
      aria-label={p.name}
      className={"pic " + cls}
      style={{
        "--x": (p.id % 3) * 50 + "%",
        "--y": Math.floor(p.id / 3) * 50 + "%",
      }}
    />
  ) : (
    <div className={"pic placeholder " + cls}>
      <Package size={28} />
    </div>
  );
}
export function Modal({ title, close, children, wide }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      aria-label={title}
      className={wide ? "wide" : ""}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="inside">
        <header>
          <h2>{title}</h2>
          <button className="square" onClick={close} aria-label="Tutup">
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
export function Carousel({ items, create, saved, toggle, product }) {
  const [idx, set] = useState(0);
  const p = items[idx % items.length];
  return (
    <aside className="spot">
      <header>
        <h2>
          Pilihan <em>produk</em>
        </h2>
        <div className="arrows">
          <label className="pageIndex" title="Pilih produk">
            {String(idx + 1).padStart(2, "0")} /{" "}
            {String(items.length).padStart(2, "0")}
            <select
              aria-label="Pilih rekomendasi"
              value={idx}
              onChange={(e) => set(Number(e.target.value))}
            >
              {items.map((product, i) => (
                <option key={product.id} value={i}>
                  {product.name}
                </option>
              ))}
            </select>
          </label>
          {[-1, 1].map((i) => (
            <button
              key={i}
              onClick={() => set((idx + i + items.length) % items.length)}
              aria-label={i === 1 ? "Produk berikutnya" : "Produk sebelumnya"}
              className="square"
            >
              {i === 1 ? <ChevronRight /> : <ChevronLeft />}
            </button>
          ))}
        </div>
      </header>
      <div className="feature" key={p.id}>
        <button
          className="featurePic"
          onClick={() => product(p)}
          aria-label={"Detail " + p.name}
        >
          <Pic p={p} />
        </button>
        <button
          aria-pressed={saved.includes(p.id)}
          aria-label={
            saved.includes(p.id) ? "Hapus dari tersimpan" : "Simpan produk"
          }
          className="fav"
          onClick={() => toggle(p)}
        >
          <Bookmark
            size={19}
            fill={saved.includes(p.id) ? "currentColor" : "none"}
          />
        </button>
      </div>
      <button
        aria-live="polite"
        className="itemname"
        onClick={() => product(p)}
      >
        {p.name}
        <ArrowUpRight size={18} />
      </button>
      <div className="fmeta">
        <span>{money(p.price)}</span>
        <span className="dot" /> <Star size={14} fill="currentColor" />
        {String(p.rating).replace(".", ",")}
        <span className="dot" />
        {p.sold.toLocaleString("id-ID")} terjual
      </div>
      <div className="foot">
        <span>
          Komisi {p.fee}% <strong>{money(commission(p))}</strong>
        </span>
        <button className="btn small" onClick={() => create(p)}>
          <PenLine />
          Tulis thread
        </button>
      </div>
    </aside>
  );
}
export function Badge({ item, paused }) {
  const hold = item.state === 1 && paused,
    Icon = hold
      ? PauseCircle
      : [AlertCircle, Clock3, CheckCircle2, X][item.state];
  return (
    <span className={"badge s" + (hold ? 3 : item.state)}>
      <Icon size={15} />
      {hold ? "Dijeda" : status[item.state]}
    </span>
  );
}
export function Empty({ text, children }) {
  return (
    <div className="empty">
      <CalendarDays size={28} />
      <p>{text}</p>
      {children}
    </div>
  );
}
export function List({ data, rows, detail, dates = false, timeline = false }) {
  const marker = timeline ? rows.findIndex((i) => i.time > data.now) : -1;
  const now = (
    <div className="timeMarker">
      <time>{data.now.replace(":", ".")}</time>
      <span>Sekarang</span>
    </div>
  );
  return (
    <div className={timeline ? "rows timeline" : "rows"}>
      {rows.map((item, index) => {
        const p = data.products.find((p) => p.id === item.pid);
        return (
          <React.Fragment key={item.id}>
            {index === marker && now}
            <button className="row" onClick={() => detail(item)}>
              <time>
                {dates && (
                  <small>
                    {fmt(item.day, { day: "numeric", month: "short" })}
                  </small>
                )}
                {item.time.replace(":", ".")}
              </time>
              <Pic p={p} />
              <span className="pinfo">
                <b>{p.name}</b>
                <small className="snippet">
                  {postHandle(item) !== activeHandle(data) && (
                    <span>@{postHandle(item)} · </span>
                  )}
                  {item.parts.length > 1 && (
                    <span>{item.parts.length} bagian · </span>
                  )}
                  {item.parts[0]}
                </small>
              </span>
              <Badge item={item} paused={data.paused} />
              <ChevronRight className="chev" size={17} />
            </button>
          </React.Fragment>
        );
      })}
      {timeline && marker < 0 && now}
    </div>
  );
}
export function Agenda({ data, detail, go, history = false }) {
  const [tab, set] = useState(-1),
    [q, search] = useState(""),
    [date, setDate] = useState("");
  const entries = data.posts.filter(
    (i) =>
      (history
        ? i.state !== 1 && (!date || i.day === date)
        : i.day === data.day && i.state !== 3) &&
      [data.products.find((p) => p.id === i.pid).name, ...i.parts]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  );
  const rows = entries
    .filter((i) => tab < 0 || tab === i.state)
    .sort((a, b) =>
      history
        ? (b.day + b.time).localeCompare(a.day + a.time)
        : a.time.localeCompare(b.time),
    );
  return (
    <section className="agenda">
      <header>
        <h2>
          {history ? (
            <span className="historySummary">
              {entries.length} thread
              {date || q.trim() ? " ditemukan" : " dalam riwayat"}
            </span>
          ) : (
            <>
              Agenda <em>hari ini</em>
            </>
          )}
        </h2>
        <div className="tools">
          {history && (
            <input
              type="date"
              aria-label="Tanggal riwayat"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          )}
          <label className="search agendaSearch">
            <Search size={16} />
            <input
              type="search"
              aria-label="Cari thread"
              placeholder="Cari thread"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
        </div>
      </header>
      <div className="tabs">
        {(history ? [-1, 0, 2, 3] : [-1, 0, 1, 2]).map((id) => (
          <button key={id} aria-pressed={tab === id} onClick={() => set(id)}>
            {status[id] || "Semua"}
            <span className={"n n" + id}>
              {entries.filter((r) => id === -1 || r.state === id).length}
            </span>
          </button>
        ))}
      </div>
      {rows.length ? (
        <List
          {...{ data, rows, detail }}
          dates={history}
          timeline={!history && tab < 0 && !q.trim()}
        />
      ) : (
        <Empty text="Belum ada thread yang cocok.">
          <button
            className="link"
            onClick={() => {
              set(-1);
              search("");
              setDate("");
            }}
          >
            Tampilkan semua
          </button>
        </Empty>
      )}
      {!history && (
        <button className="link" onClick={() => go("kalender")}>
          Lihat kalender <ArrowRight size={16} />
        </button>
      )}
    </section>
  );
}
export function Calendar({ data, detail, create, advance, day, setDay }) {
  const rows = data.posts
    .filter((i) => i.day === day && i.state !== 3)
    .sort((a, b) => a.time.localeCompare(b.time));
  const first = offset(day, -((new Date(day + "T12:00Z").getUTCDay() + 6) % 7));
  return (
    <section>
      <header className="wrap">
        <h2>{fmt(day, { month: "long", year: "numeric" })}</h2>
        <div className="tools">
          <button
            className="square"
            aria-label="Minggu sebelumnya"
            onClick={() => setDay(offset(day, -7))}
          >
            <ChevronLeft />
          </button>
          <button className="btn" onClick={() => setDay(data.day)}>
            Hari ini
          </button>
          <button
            aria-label="Minggu berikutnya"
            className="square"
            onClick={() => setDay(offset(day, 7))}
          >
            <ChevronRight />
          </button>
        </div>
      </header>
      <div className="week">
        {Array.from({ length: 7 }, (_, i) => {
          const d = offset(first, i),
            num = data.posts.filter((x) => x.day === d && x.state !== 3).length;
          return (
            <button key={d} aria-pressed={day === d} onClick={() => setDay(d)}>
              {fmt(d, { weekday: "short" })}
              <b>{+d.slice(-2)}</b>
              <div>
                {Array.from({ length: Math.min(5, num) }, (_, k) => (
                  <i key={k} />
                ))}
              </div>
            </button>
          );
        })}
      </div>
      <header className="wrap">
        <h3>{fmt(day)}</h3>
        {day >= data.day && (
          <button className="link" onClick={() => create(null, day)}>
            + Tulis thread
          </button>
        )}
      </header>
      {rows.length ? (
        <List {...{ rows, data, detail }} />
      ) : (
        <Empty text="Belum ada agenda pada hari ini." />
      )}
      <div className="notice wrap">
        <span>
          Jam simulasi · {fmt(data.day, { day: "numeric", month: "short" })},{" "}
          {data.now} WIB
        </span>
        <button
          className="link"
          disabled={data.paused}
          onClick={() => {
            const d = advance();
            if (d) setDay(d);
          }}
        >
          Jalankan jadwal berikutnya <ArrowRight size={17} />
        </button>
      </div>
    </section>
  );
}
