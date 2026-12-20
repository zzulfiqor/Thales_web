import CaptionSuggestion from "./CaptionSuggestion";
import { activeHandle, postHandle } from "./account";
import React, { useState, useRef } from "react";
import {
  ArrowRight,
  Check,
  CalendarDays,
  ChevronLeft,
  Search,
  Plus,
  Bookmark,
  ArrowUp,
  ArrowDown,
  X,
  Copy,
  Trash2,
  Layers,
  CheckSquare,
  Square,
  Clock3,
  Undo2,
} from "lucide-react";
import { Channel, Pic, Badge } from "./ui";
import "./product-card.css";
import {
  money,
  conflict,
  slots,
  templates,
  entryTexts,
  entryTitle,
  productIds,
  lengthOf,
  commission,
  score,
  fmt,
} from "./data";

function ProductCard({ p, mode, selected, saved, onOpen, onSave }) {
  const ranking = score(p);
  return (
    <article className="productCard">
      <button
        type="button"
        className="prod"
        aria-pressed={mode === "pick" ? selected : undefined}
        onClick={onOpen}
      >
        <span className="productPhoto">
          <Pic p={p} as="span" decorative />
        </span>
        {mode === "pick" && (
          <span className="marker" aria-hidden="true">
            {selected ? <CheckSquare size={16} /> : <Square size={16} />}
          </span>
        )}
        <span className="productInfo">
          <span className="productCategory">{p.cat}</span>
          <b className="productName">{p.name}</b>
          <span className="productMeta">
            <strong className="productPrice">{money(p.price)}</strong>
            <span className="productCommission">Komisi {p.fee}%</span>
          </span>
        </span>
        <span className="productFoot">
          <span>
            {mode === "pick"
              ? selected
                ? "Dipilih"
                : "Pilih produk"
              : mode === "select"
                ? "Pilih produk"
                : ranking !== null
                  ? "Skor " + ranking.toLocaleString("id-ID")
                  : "Lihat detail"}
          </span>
          {mode !== "pick" && (
            <span className="productArrow" aria-hidden="true">
              <ArrowRight size={14} />
            </span>
          )}
        </span>
      </button>
      <button
        type="button"
        className="fav"
        aria-pressed={saved}
        aria-label={"Simpan " + p.name}
        onClick={onSave}
      >
        <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
      </button>
    </article>
  );
}

export function Catalog({ data, toggle, product, add, select, batch, series, remove }) {
  const [picking, pick] = useState(false),
    [ids, choose] = useState([]);
  const picked = () => ids.map((id) => data.products.find((p) => p.id === id));
  function mark(id) {
    choose(ids.includes(id) ? ids.filter((n) => n !== id) : [...ids, id]);
  }

  const [q, search] = useState(""),
    [cat, setCat] = useState("Semua kategori"),
    [sort, order] = useState("Skor tertinggi"),
    [fav, setFav] = useState(false),
    [price, limit] = useState("");
  const category = data.products.some((p) => p.cat === cat) ? cat : "Semua kategori";
  const items = data.products
    .filter(
      (p) =>
        (!fav || data.saved.includes(p.id)) &&
        (category === "Semua kategori" || p.cat === category) &&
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
          value={category}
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
        {batch && (
          <button
            className="btn"
            aria-pressed={picking}
            onClick={() => {
              pick(!picking);
              choose([]);
            }}
          >
            <Layers />
            {picking ? "Batal" : "Pilih banyak"}
          </button>
        )}
      </div>
      {picking && (
        <div className="batch">
          <span>
            {ids.length} dipilih{series && <small>2–7 produk per seri</small>}
          </span>
          <button
            className="link"
            onClick={() =>
              choose([...new Set([...ids, ...items.map((p) => p.id)])])
            }
          >
            Pilih semua hasil
          </button>
          <div className="batchActions">
            <button
              className="btn danger"
              disabled={!ids.length}
              onClick={() => remove(picked(), () => {
                choose([]);
                pick(false);
                setCat("Semua kategori");
              })}
            >
              <Trash2 /> Hapus
            </button>
            {series && (
              <button
                className="btn"
                disabled={ids.length < 2 || ids.length > 7}
                title="Pilih 2–7 produk untuk satu seri"
                onClick={() => series(picked())}
              >
                Buat satu seri
              </button>
            )}
            <button
              className="btn primary"
              disabled={!ids.length}
              onClick={() => batch(picked())}
            >
              Buat draf
            </button>
          </div>
        </div>
      )}
      <div className="grid">
        {items.map((p) => (
          <ProductCard
            key={p.id}
            p={p}
            mode={picking ? "pick" : select ? "select" : "detail"}
            selected={ids.includes(p.id)}
            saved={data.saved.includes(p.id)}
            onOpen={() =>
              picking ? mark(p.id) : select ? select(p) : product(p)
            }
            onSave={() => toggle(p)}
          />
        ))}
      </div>
      {!data.products.length ? (
        <div className="empty">Katalog masih kosong. Tambahkan produk untuk memulai.</div>
      ) : !items.length && (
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
export function Drafts({ data, resume, duplicate, create, remove }) {
  const [q, search] = useState("");
  const rows = data.drafts
    .map((d) => ({ ...d, p: data.products.find((p) => p.id === d.pid) }))
    .filter((d) =>
      [entryTitle(d, d.p), ...d.parts]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
    );
  if (!data.drafts.length)
    return (
      <div className="empty notebook">
        <img
          src="/draft-notebook.webp"
          alt=""
          width={256}
          height={160}
          decoding="async"
        />
        <h2>Mulai thread pertamamu</h2>
        <p>Setiap suntingan tersimpan otomatis di browser ini.</p>
        <button className="btn primary" onClick={() => create()}>
          Pilih produk
          <ArrowRight />
        </button>
        <a href="#produk" className="link">
          Buat beberapa draf sekaligus
        </a>
      </div>
    );
  return (
    <>
      <header className="draftHeader">
        <h2>{data.drafts.length} draf</h2>
        <label className="search">
          <Search size={16} />
          <input
            type="search"
            aria-label="Cari draf"
            placeholder="Cari draf"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      </header>
      {!rows.length && <p className="empty">Tidak ada draf yang cocok.</p>}
      {rows.map((d) => (
        <article key={d.id} className="draftrow">
          <button className="draftbtn" onClick={() => resume(d)}>
            <Pic p={d.p} />
            <span className="pinfo">
              <b>{entryTitle(d, d.p)}</b>
              <small className="snippet">
                {d.parts.length} bagian · {d.parts[0] || "Belum ada teks"}
              </small>
            </span>
          </button>
          <div className="tools">
            <button className="btn small" onClick={() => resume(d)}>
              Lanjutkan
            </button>
            <button
              className="bare"
              title="Duplikat"
              aria-label={"Duplikat " + d.p.name}
              onClick={() => duplicate(d)}
            >
              <Copy />
            </button>
            <button
              className="bare"
              title="Hapus"
              aria-label={"Hapus " + d.p.name}
              onClick={() => remove(d)}
            >
              <Trash2 />
            </button>
          </div>
        </article>
      ))}
    </>
  );
}
function CopyText({ text }) {
  const [state, set] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      set("Tersalin");
      setTimeout(() => set(""), 1800);
    } catch {
      set("Pilih teks dan salin manual");
    }
  }
  return (
    <button type="button" className="link" onClick={copy}>
      {state === "Tersalin" ? <Check size={14} /> : <Copy size={14} />}
      {state || "Salin teks"}
    </button>
  );
}
function Preview({ texts }) {
  return (
    <div>
      {texts.map((text, i) => (
        <div key={i} className="reviewPart">
          <p>{text}</p>
          <div className="btwn">
            <small>
              {i + 1}/{texts.length} · {lengthOf(text)} karakter
            </small>
            <CopyText text={text} />
          </div>
        </div>
      ))}
    </div>
  );
}
function Suggestions({ data, pid, day, time, ignoreId, choose }) {
  const options = slots(data, pid, day, ignoreId);
  if (!options.length) return null;
  return (
    <div className="suggest">
      <small>Waktu kosong · WIB</small>
      <div>
        {options.map((v) => (
          <button
            type="button"
            key={v.day + v.time}
            aria-pressed={v.day === day && v.time === time}
            onClick={() => choose(v)}
          >
            {v.day === data.day
              ? "Hari ini"
              : fmt(v.day, { day: "numeric", month: "short" })}{" "}
            · {v.time}
          </button>
        ))}
      </div>
    </div>
  );
}
export function Composer({ data, p, initial, onSave, onDone, submit, local }) {
  const [d, set] = useState(initial),
    [preview, view] = useState(false),
    [undo, remember] = useState(null),
    [custom, reveal] = useState(false);
  const box = useRef(null);
  const texts = entryTexts(data, d);
  const blocked = conflict(data, d);
  const invalid = d.parts.some(
    (part, i) => !part.trim() || lengthOf(texts[i]) > 500,
  );
  function change(patch) {
    const next = { ...d, ...patch };
    set(next);
    onSave(next);
  }
  function replace(parts, focus) {
    remember(d.parts);
    change({ parts });
    if (focus !== undefined)
      requestAnimationFrame(() =>
        box.current?.querySelectorAll("textarea")[focus]?.focus(),
      );
  }
  function swap(i, j) {
    const parts = [...d.parts];
    [parts[i], parts[j]] = [parts[j], parts[i]];
    replace(parts, j);
  }
  function review(value) {
    view(value);
    requestAnimationFrame(() => {
      box.current?.closest("dialog")?.scrollTo(0, 0);
      box.current?.focus({ preventScroll: true });
    });
  }
  return (
    <div className="threadform" ref={box} tabIndex={-1}>
      <div className="summary">
        <Pic p={p} />
        <div>
          <b>{entryTitle(d, p)}</b>
          <small>
            {d.pids
              ? "Satu produk per balasan"
              : money(p.price) + " · Komisi " + p.fee + "%"}
          </small>
        </div>
        <Channel handle={activeHandle(data)} />
      </div>
      {!preview ? (
        <>
          {!d.pids && (
            <div className="formats">
              <span>Templat</span>
              {templates(p).map(([label, ...parts]) => (
                <button
                  key={label}
                  aria-pressed={
                    JSON.stringify(parts) === JSON.stringify(d.parts)
                  }
                  onClick={() => replace(parts, 0)}
                >
                  {label}
                </button>
              ))}
              {undo && (
                <button
                  onClick={() => {
                    change({ parts: undo });
                    remember(null);
                  }}
                  title="Urungkan perubahan struktur atau templat"
                  aria-label="Urungkan"
                >
                  <Undo2 size={15} />
                </button>
              )}
            </div>
          )}
          {!d.pids && (
            <CaptionSuggestion
              product={p}
              count={d.parts.length}
              apply={(parts) => replace(parts, 0)}
            />
          )}
          <div className="parts">
            {d.parts.map((part, i) => (
              <div className="threadpart" key={i}>
                <div className="stepnum">{i + 1}</div>
                <div>
                  <div className="btwn">
                    <b>{i ? "Balasan " + i : "Pembuka"}</b>
                    <div className="tools">
                      {d.parts.length > 1 && !d.pids && (
                        <>
                          <button
                            disabled={!i}
                            className="bare"
                            aria-label={"Naikkan bagian " + (i + 1)}
                            onClick={() => swap(i, i - 1)}
                          >
                            <ArrowUp />
                          </button>
                          <button
                            disabled={i === d.parts.length - 1}
                            className="bare"
                            aria-label={"Turunkan bagian " + (i + 1)}
                            onClick={() => swap(i, i + 1)}
                          >
                            <ArrowDown />
                          </button>
                          <button
                            className="bare"
                            aria-label={"Hapus bagian " + (i + 1)}
                            onClick={() =>
                              replace(d.parts.filter((_, j) => j !== i))
                            }
                          >
                            <X />
                          </button>
                        </>
                      )}
                      <small
                        className={lengthOf(texts[i]) > 500 ? "error" : ""}
                      >
                        {lengthOf(texts[i])}/500
                      </small>
                    </div>
                  </div>
                  <textarea
                    rows={i ? 3 : 4}
                    placeholder={
                      i
                        ? "Lanjutkan pemikiranmu…"
                        : "Apa yang ingin kamu bagikan?"
                    }
                    aria-label={i ? "Balasan " + i : "Pembuka"}
                    value={part}
                    onChange={(e) => {
                      remember(null);
                      change({
                        parts: d.parts.map((v, j) =>
                          i === j ? e.target.value : v,
                        ),
                      });
                    }}
                  />
                  {(d.pids ? i > 0 : i === d.parts.length - 1) && (
                    <small>
                      Harga, tautan, dan keterangan afiliasi ikut dihitung di
                      bagian ini.
                    </small>
                  )}
                </div>
              </div>
            ))}
          </div>
          {!d.pids && (
            <button
              className="link"
              onClick={() => replace([...d.parts, ""], d.parts.length)}
            >
              <Plus size={16} />
              Tambah balasan
            </button>
          )}
          {invalid && (
            <small role="alert" className="error">
              Isi setiap bagian dengan maksimal 500 karakter termasuk keterangan
              otomatis.
            </small>
          )}
        </>
      ) : (
        <div className="post">
          <h3>Pratinjau Threads</h3>
          <Preview texts={texts} />
        </div>
      )}
      <div className="picktime">
        <div className="btwn">
          <h3>
            <Clock3 size={16} />{" "}
            {fmt(d.day || data.day, { day: "numeric", month: "short" })} ·{" "}
            {d.time || "—"} WIB
          </h3>
          <button
            className="link"
            aria-expanded={custom}
            onClick={() => reveal(!custom)}
          >
            {custom ? "Tutup pengaturan" : "Atur waktu"}
          </button>
        </div>
        {custom && (
          <div className="split">
            <label>
              Tanggal
              <input
                type="date"
                min={data.day}
                value={d.day}
                onChange={(e) => change({ day: e.target.value })}
              />
            </label>
            <label>
              Jam (WIB)
              <input
                type="time"
                value={d.time}
                onChange={(e) => change({ time: e.target.value })}
              />
            </label>
          </div>
        )}
        <Suggestions
          data={data}
          pid={productIds(d)}
          day={d.day}
          time={d.time}
          choose={change}
        />
        {(blocked || data.paused) && (
          <small role="alert" className="error">
            {blocked || "Jadwal dijeda. Aktifkan kembali lewat menu Simulasi."}
          </small>
        )}
      </div>
      {preview && (
        <small>Simulasi lokal. Thread ini tidak dikirim ke akun asli.</small>
      )}
      <div className="composerActions">
        <small>
          {!local
            ? "Penyimpanan lokal tidak tersedia"
            : data.drafts.some((x) => x.id === d.id)
              ? "Draf tersimpan otomatis"
              : "Tersimpan saat disunting"}
        </small>
        <div className="actions">
          {preview ? (
            <>
              <button className="btn" onClick={() => review(false)}>
                <ChevronLeft />
                Edit
              </button>
              <button
                className="btn primary"
                disabled={!!blocked || data.paused || invalid}
                onClick={() => submit(d)}
              >
                <CalendarDays />
                Setujui &amp; jadwalkan
              </button>
            </>
          ) : (
            <>
              <button
                className="btn"
                onClick={() => {
                  onSave(d);
                  onDone();
                }}
              >
                Simpan draf
              </button>
              <button
                className="btn primary"
                disabled={invalid}
                onClick={() => review(true)}
              >
                Tinjau thread
                <ArrowRight />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function Detail({ item, data, update, duplicate }) {
  const [ref, edit] = useState(""),
    [cancel, ask] = useState(false),
    [date, setDate] = useState(item.day),
    [time, setTime] = useState(item.time),
    [error, warn] = useState("");
  const p = data.products.find((p) => p.id === item.pid);
  function reschedule() {
    const reason = conflict(data, { ...item, day: date, time }, item.id);
    if (reason) return warn(reason);
    update({ ...item, day: date, time }, "Jadwal diubah");
  }
  return (
    <div className="stack">
      <div className="summary">
        <Pic p={p} />
        <div>
          <b>{entryTitle(item, p)}</b>
          <small>
            {fmt(item.day)} · {item.time} WIB
          </small>
        </div>
      </div>
      <div className="post">
        <div className="btwn">
          <Channel handle={postHandle(item)} />
          <Badge {...{ item, paused: data.paused }} />
        </div>
        <Preview texts={entryTexts(data, item)} />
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
            <p>Batalkan jadwal Threads untuk produk ini?</p>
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
            <Suggestions
              {...{
                data,
                pid: productIds(item),
                day: date,
                time,
                ignoreId: item.id,
              }}
              choose={(v) => {
                setDate(v.day);
                setTime(v.time);
                warn("");
              }}
            />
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
      {item.state !== 0 && (
        <button className="link" onClick={() => duplicate(item)}>
          <Copy size={16} />
          Salin ke draf baru
        </button>
      )}
      {item.state === 2 && (
        <p className="notice">ID unggahan simulasi · {item.ref}</p>
      )}
    </div>
  );
}
