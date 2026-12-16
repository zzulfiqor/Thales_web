import React, { useState, useRef, useEffect } from "react";
import {
  X,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Clock3,
  AlertCircle,
  Bookmark,
  ArrowUpRight,
  Star,
  Package,
  SlidersHorizontal,
  CalendarDays,
  CheckCircle2,
  ArrowRight,
  PenLine,
  PauseCircle,
} from "lucide-react";
import {
  fmt,
  offset,
  money,
  channels,
  score,
  commission,
  status,
} from "./data";

export function Channel({ ch }) {
  return (
    <span className={"channel ch" + ch}>
      {ch ? (
        <svg viewBox="0 0 24 24" width="19" aria-hidden="true">
          <circle fill="#40a9e4" cx="12" cy="12" r="12" />
          <path
            fill="white"
            d="M5 11.5 18 6.3q1-.3.8 1L16.6 18q-.3.9-1.3.4l-5-3.8q-.6-.4 0-1l5.4-5-7.2 4.5-3.4-1Q4.4 12 5 11.5Z"
          />
        </svg>
      ) : (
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
      )}
      {channels[ch]}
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
        <h2>Pilihan produk</h2>
        <div className="arrows">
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
        <div className="pips">
          {items.map((a, i) => (
            <button
              key={a.id}
              className={i === idx ? "lit" : ""}
              aria-label={a.name}
              onClick={() => set(i)}
            />
          ))}
        </div>
      </div>
      <button className="itemname" onClick={() => product(p)}>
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
          Buat konten
        </button>
      </div>
    </aside>
  );
}
export function Badge({ item, paused }) {
  const hold = item.state === 1 && paused[item.ch],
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
export function List({ data, rows, detail, dates = false }) {
  return (
    <div className="rows">
      {rows.map((item) => {
        const p = data.products.find((p) => p.id === item.pid);
        return (
          <button key={item.id} className="row" onClick={() => detail(item)}>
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
              <Channel ch={item.ch} />
            </span>
            <Badge item={item} paused={data.paused} />
            <ChevronRight className="chev" size={17} />
          </button>
        );
      })}
    </div>
  );
}
export function Agenda({ data, detail, go, history = false }) {
  const [tab, set] = useState(-1),
    [ch, channel] = useState(-1),
    [date, setDate] = useState("");
  const entries = data.posts.filter(
    (i) =>
      (history
        ? i.state !== 1 && (!date || i.day === date)
        : i.day === data.day && i.state !== 3) &&
      (ch < 0 || ch === i.ch),
  );
  const rows = entries
    .filter((i) => tab < 0 || tab === i.state)
    .sort((a, b) =>
      history
        ? (b.day + b.time).localeCompare(a.day + a.time)
        : a.state - b.state ||
          (a.state === 2 ? -1 : 1) * a.time.localeCompare(b.time),
    );
  return (
    <section className="agenda">
      <header>
        <h2>{history ? "Riwayat publikasi" : "Agenda hari ini"}</h2>
        <div className="tools">
          {history && (
            <input
              type="date"
              aria-label="Tanggal riwayat"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          )}
          <label className="select">
            <SlidersHorizontal size={15} />
            {channels[ch] || "Semua kanal"}
            <ChevronDown size={14} />
            <select
              aria-label="Filter kanal"
              value={ch}
              onChange={(e) => {
                channel(+e.target.value);
                set(-1);
              }}
            >
              <option value="-1">Semua kanal</option>
              {channels.map((n, i) => (
                <option key={i} value={i}>
                  {n}
                </option>
              ))}
            </select>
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
        <List {...{ data, rows, detail }} dates={history} />
      ) : (
        <Empty text="Tidak ada unggahan di tampilan ini.">
          <button
            className="link"
            onClick={() => {
              set(-1);
              channel(-1);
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
export function Calendar({ data, detail, create, advance }) {
  const [day, setDay] = useState(data.day);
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
                {Array.from({ length: Math.min(4, num) }, (_, k) => (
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
            + Buat konten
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
