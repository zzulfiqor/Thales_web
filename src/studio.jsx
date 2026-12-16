import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  CalendarDays,
  ChevronLeft,
  Search,
  Plus,
  Bookmark,
} from "lucide-react";
import { Channel, Pic, Badge } from "./ui";
import {
  money,
  channels,
  caption,
  finalText,
  commission,
  score,
  fmt,
  offset,
} from "./data";

export function Catalog({ data, toggle, product, add, select }) {
  const [q, search] = useState(""),
    [cat, setCat] = useState("Semua kategori"),
    [sort, order] = useState("Skor tertinggi"),
    [fav, setFav] = useState(false),
    [price, limit] = useState("");
  const items = data.products
    .filter(
      (p) =>
        (!fav || data.saved.includes(p.id)) &&
        (cat === "Semua kategori" || p.cat === cat) &&
        (!price || p.price <= Number(price)) &&
        p.name.toLowerCase().includes(q.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Skor tertinggi"
        ? score(b) - score(a)
        : sort === "Harga terendah"
          ? a.price - b.price
          : sort === "Terbaru"
            ? b.id - a.id
            : commission(b) - commission(a),
    );
  return (
    <>
      <div className="filters">
        <label className="search">
          <Search size={17} />
          <input
            placeholder="Cari produk"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <select
          aria-label="Kategori"
          value={cat}
          onChange={(e) => setCat(e.target.value)}
        >
          {["Semua kategori", ...new Set(data.products.map((p) => p.cat))].map(
            (c) => (
              <option key={c}>{c}</option>
            ),
          )}
        </select>
        <input
          aria-label="Harga maksimal"
          type="number"
          placeholder="Maks. harga (Rp)"
          value={price}
          min="0"
          onChange={(e) => limit(e.target.value)}
        />
        <select
          aria-label="Urutan produk"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          {[
            "Skor tertinggi",
            "Komisi terbesar",
            "Harga terendah",
            "Terbaru",
          ].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <button className="btn" aria-pressed={fav} onClick={() => setFav(!fav)}>
          <Bookmark fill={fav ? "currentColor" : "none"} />
          Tersimpan
        </button>
      </div>
      <div className="grid">
        {items.map((p) => (
          <article key={p.id}>
            <button
              className="prod"
              onClick={() => (select ? select(p) : product(p))}
            >
              <Pic p={p} />
              <b>{p.name}</b>
              <span>
                {money(p.price)} · Komisi {p.fee}%
              </span>
              <span className="gold">
                {select
                  ? "Pilih produk"
                  : score(p)
                    ? "Skor " + score(p).toLocaleString("id-ID")
                    : "Lihat detail"}{" "}
                <ArrowRight size={15} />
              </span>
            </button>
            <button
              className="fav"
              aria-pressed={data.saved.includes(p.id)}
              aria-label={"Simpan " + p.name}
              onClick={() => toggle(p)}
            >
              <Bookmark
                size={18}
                fill={data.saved.includes(p.id) ? "currentColor" : "none"}
              />
            </button>
          </article>
        ))}
      </div>
      {!items.length && (
        <div className="empty">
          Produk tidak ditemukan.
          <button
            className="link"
            onClick={() => {
              search("");
              setCat("Semua kategori");
              limit("");
              setFav(false);
            }}
          >
            Hapus filter
          </button>
        </div>
      )}
      {select && (
        <button className="btn mt" onClick={add}>
          <Plus />
          Tambah produk
        </button>
      )}
    </>
  );
}
export function Add({ save }) {
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(e.target));
        if (!v.name.trim()) return;
        save({
          ...v,
          name: v.name.trim(),
          price: +v.price,
          fee: +v.fee,
          tip: v.tip.trim(),
          url: v.url || "https://example.invalid/produk",
          id: Date.now(),
        });
      }}
    >
      <label>
        Nama produk
        <input
          autoFocus
          name="name"
          maxLength={65}
          placeholder="Misalnya, rak serbaguna"
          required
          pattern=".*\S.*"
        />
      </label>
      <div className="split">
        <label>
          Harga (Rp)
          <input
            type="number"
            name="price"
            min="1"
            max="999999999999"
            required
          />
        </label>
        <label>
          Komisi (%)
          <input
            type="number"
            name="fee"
            required
            min="0"
            max="100"
            step="0.1"
          />
        </label>
      </div>
      <label>
        Kategori
        <select name="cat">
          {["Rumah", "Teknologi", "Audio", "Gaya hidup", "Lainnya"].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Catatan produk
        <textarea
          name="tip"
          maxLength={170}
          placeholder="Bahan, ukuran, atau kegunaan"
        />
      </label>
      <label>
        Tautan afiliasi (opsional)
        <input
          type="url"
          pattern="https://.+"
          name="url"
          placeholder="https://…"
        />
      </label>
      <p className="muted">
        Data tersimpan di browser ini. Gunakan tautan contoh untuk simulasi.
      </p>
      <button className="btn primary">Simpan produk</button>
    </form>
  );
}
export function Composer({ p, data, day, submit, back, initial, save }) {
  const tomorrow = data.now >= "20:30" && day === data.day;
  const [d, set] = useState(
    initial || {
      pid: p.id,
      day: tomorrow ? offset(day, 1) : day,
      time: "20:30",
      texts: [caption(p, 0), caption(p, 1)],
      targets: [0, 1],
    },
  );
  const [preview, view] = useState(false),
    [ch, channel] = useState(d.targets[0]),
    [ok, approve] = useState([]),
    [error, warn] = useState("");
  function change(patch) {
    set({ ...d, ...patch });
    approve([]);
    warn("");
  }
  const canSend =
    d.targets.every((i) => ok.includes(i)) && d.targets.length > 0;
  function send() {
    if (!d.day || !d.time || d.day + d.time <= data.day + data.now)
      return warn("Pilih waktu setelah jam simulasi saat ini.");
    for (let c of d.targets) {
      const onDay = data.posts.filter(
        (a) => a.ch === c && a.day === d.day && a.state !== 3,
      );
      if (data.paused[c])
        return warn(
          channels[c] +
            " sedang dijeda. Aktifkan di Koneksi atau ubah pilihan kanal.",
        );
      if (
        data.posts.some(
          (a) =>
            a.ch === c &&
            a.pid === p.id &&
            a.state !== 3 &&
            Math.abs(
              Date.parse(a.day + "T" + a.time + "Z") -
                Date.parse(d.day + "T" + d.time + "Z"),
            ) < 86400000,
        )
      )
        return warn(
          "Produk ini sudah ada di " +
            channels[c] +
            " dalam rentang 24 jam. Pilih hari atau kanal lain.",
        );
      if (onDay.length >= 5)
        return warn(
          "Batas lima unggahan tercapai di " +
            channels[c] +
            ". Pilih hari lain.",
        );
    }
    submit(d);
  }
  return (
    <div className="stack">
      <div className="summary">
        <Pic p={p} />
        <div>
          <b>{p.name}</b>
          <small>
            {money(p.price)} · Komisi {p.fee}%
          </small>
        </div>
        {!preview && (
          <button className="link" onClick={back}>
            Ganti
          </button>
        )}
      </div>
      {!preview ? (
        <>
          <div>
            <h3>Pilih kanal tujuan</h3>
            <div className="split">
              {channels.map((n, i) => (
                <button
                  key={i}
                  className="option"
                  aria-pressed={d.targets.includes(i)}
                  onClick={() => {
                    const targets = d.targets.includes(i)
                      ? d.targets.filter((c) => c !== i)
                      : [...d.targets, i];
                    change({ targets });
                    channel(targets.includes(i) ? i : (targets[0] ?? 0));
                  }}
                >
                  <Channel ch={i} />
                  {d.targets.includes(i) && <Check size={17} />}
                </button>
              ))}
            </div>
          </div>
          {d.targets.length > 0 && (
            <>
              <div className="tabs">
                {d.targets.map((i) => (
                  <button
                    key={i}
                    aria-pressed={ch === i}
                    onClick={() => channel(i)}
                  >
                    {channels[i]}
                  </button>
                ))}
              </div>
              <label>
                Teks untuk {channels[ch]}
                <textarea
                  value={d.texts[ch]}
                  onChange={(e) =>
                    change({
                      texts: d.texts.map((t, i) =>
                        i === ch ? e.target.value : t,
                      ),
                    })
                  }
                  rows={4}
                  maxLength={340}
                />
              </label>
              <div className="btwn">
                <button
                  className="link"
                  onClick={() =>
                    change({
                      texts: d.texts.map((t, i) =>
                        i === ch
                          ? caption(p, ch, Number(t !== caption(p, ch, 1)))
                          : t,
                      ),
                    })
                  }
                >
                  Ganti templat
                </button>
                <small>{d.texts[ch].length}/340</small>
              </div>
              <small>
                Harga, tautan, dan keterangan afiliasi ditambahkan otomatis.
              </small>
            </>
          )}
          <div className="actions">
            <button
              className="btn"
              disabled={!d.targets.length}
              onClick={() => save(d)}
            >
              Simpan draf
            </button>
            <button
              className="btn primary"
              disabled={
                !d.targets.length || d.targets.some((i) => !d.texts[i].trim())
              }
              onClick={() => view(true)}
            >
              Tinjau konten <ArrowRight />
            </button>
          </div>
        </>
      ) : (
        <>
          {d.targets.map((c) => (
            <div key={c} className="post">
              <Channel ch={c} />
              <p>{finalText(p, d.texts[c])}</p>
              <label className="approve">
                <input
                  type="checkbox"
                  checked={ok.includes(c)}
                  onChange={() =>
                    approve(
                      ok.includes(c) ? ok.filter((i) => i !== c) : [...ok, c],
                    )
                  }
                />
                Setujui untuk {channels[c]}
              </label>
            </div>
          ))}
          <div className="split">
            <label>
              Tanggal
              <input
                type="date"
                value={d.day}
                min={data.day}
                onChange={(e) => {
                  set({ ...d, day: e.target.value });
                  warn("");
                }}
              />
            </label>
            <label>
              Jam (WIB)
              <input
                type="time"
                value={d.time}
                onChange={(e) => {
                  set({ ...d, time: e.target.value });
                  warn("");
                }}
              />
            </label>
          </div>
          <small>
            Simulasi · {fmt(data.day)} pukul {data.now} WIB. Tidak ada unggahan
            sungguhan.
          </small>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="actions">
            <button
              className="btn"
              onClick={() => {
                view(false);
                warn("");
              }}
            >
              <ChevronLeft />
              Edit
            </button>
            <button disabled={!canSend} className="btn primary" onClick={send}>
              <CalendarDays /> Jadwalkan
            </button>
          </div>
        </>
      )}
    </div>
  );
}
export function Detail({ item, data, update }) {
  const [ref, edit] = useState(""),
    [cancel, ask] = useState(false),
    [date, setDate] = useState(item.day),
    [time, setTime] = useState(item.time),
    [error, warn] = useState("");
  const p = data.products.find((p) => p.id === item.pid);
  function reschedule() {
    if (!date || !time || date + time <= data.day + data.now)
      return warn(
        "Waktu harus setelah " + fmt(data.day) + " pukul " + data.now + " WIB.",
      );
    const rest = data.posts.filter(
      (i) => i.id !== item.id && i.ch === item.ch && i.state !== 3,
    );
    if (
      rest.filter((i) => i.day === date).length >= 5 ||
      rest.some(
        (i) =>
          i.pid === item.pid &&
          Math.abs(
            Date.parse(i.day + "T" + i.time + "Z") -
              Date.parse(date + "T" + time + "Z"),
          ) < 86400000,
      )
    )
      return warn("Batas harian atau jarak unggahan 24 jam terlampaui.");
    update({ ...item, day: date, time }, "Jadwal diubah");
  }
  return (
    <div className="stack">
      <div className="summary">
        <Pic p={p} />
        <div>
          <b>{p.name}</b>
          <small>
            {fmt(item.day)} · {item.time} WIB
          </small>
        </div>
      </div>
      <div className="post">
        <div className="btwn">
          <Channel ch={item.ch} />
          <Badge {...{ item, paused: data.paused }} />
        </div>
        <p>{finalText(p, item.text)}</p>
      </div>
      {item.state === 0 && (
        <>
          <div>
            <h3>Sudah terbit di Threads?</h3>
            <p>
              Threads belum memberi konfirmasi. Di simulasi ini, unggahan sudah
              terbit. Masukkan ID untuk menandainya tanpa mengirim ulang.
            </p>
          </div>
          <label>
            ID unggahan Threads
            <input
              placeholder="sim_183092"
              value={ref}
              onChange={(e) => edit(e.target.value)}
            />
          </label>
          <button className="link" onClick={() => edit("sim_183092")}>
            Gunakan ID contoh
          </button>
          <button
            className="btn primary"
            disabled={!ref.trim()}
            onClick={() =>
              update(
                { ...item, state: 2, ref: ref.trim() },
                "Unggahan Threads dikonfirmasi",
              )
            }
          >
            <Check /> Konfirmasi terbit
          </button>
        </>
      )}
      {item.state === 1 &&
        (cancel ? (
          <>
            <p>Batalkan jadwal {channels[item.ch]} untuk produk ini?</p>
            <div className="actions">
              <button className="btn" onClick={() => ask(false)}>
                Kembali
              </button>
              <button
                className="btn danger"
                onClick={() =>
                  update({ ...item, state: 3 }, "Jadwal dibatalkan")
                }
              >
                Ya, batalkan
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="split">
              <label>
                Tanggal
                <input
                  type="date"
                  min={data.day}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              <label>
                Jam (WIB)
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </label>
            </div>
            {error && <p className="error">{error}</p>}
            <div className="actions">
              <button className="link danger" onClick={() => ask(true)}>
                Batalkan jadwal
              </button>
              <button
                disabled={date === item.day && time === item.time}
                className="btn primary"
                onClick={reschedule}
              >
                Simpan waktu
              </button>
            </div>
          </>
        ))}
      {item.state === 2 && (
        <p className="notice">ID unggahan simulasi · {item.ref}</p>
      )}
    </div>
  );
}
