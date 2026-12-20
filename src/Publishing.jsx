import React, { useEffect, useRef, useState } from "react";
import { Send, CalendarClock, RefreshCw } from "lucide-react";
import { useThreads } from "./useThreads";
import "./publishing.css";

const errors = {
  invalid: "Periksa isi thread. Maksimal 25 bagian, masing-masing 500 karakter, tanpa tautan contoh.",
  session: "Hubungkan ulang akun Threads dan izinkan publikasi.",
  date: "Pilih waktu mendatang sebelum izin akun berakhir.",
  changed: "Status sudah berubah. Periksa antrean sebelum mencoba lagi.",
  scheduler: "Penjadwal belum aktif. Simpan sebagai draf dulu.",
};
const labels = {
  queued: "Dalam antrean", processing: "Menyiapkan", publishing: "Mengirim",
  sent: "Terbit", cancelled: "Dibatalkan", failed: "Gagal", review: "Periksa Threads",
};
const reasons = {
  token: "Hubungkan ulang akun.", meta: "Periksa izin dan konten di Meta.",
  quota: "Kuota akun tercapai.", temporary: "Layanan belum tersedia.",
  check_threads: "Hasil pengiriman belum pasti. Cek Threads sebelum mengirim ulang.",
  disconnect: "Koneksi akun diputus.",
};
const stamp = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta",
});

async function call(account, command) {
  const r = await fetch("/api/threads?publication", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ account, ...command }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error);
  return data;
}

export function PublishActions({ handle, draft, texts, invalid, blocked, accepted }) {
  const profile = useThreads("/api/threads");
  const account = profile?.accounts?.find((a) => a.username === handle && a.publish);
  const [error, warn] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  if (!account) return (
    <small>{profile ? "Untuk publikasi otomatis, " : "Memeriksa koneksi… "}
      {profile && <a href="#akun-threads">periksa koneksi dan izin Threads.</a>}
    </small>
  );
  async function send(mode) {
    if (lock.current) return;
    const now = mode === "now";
    const when = now ? "sekarang" : "pada " + draft.day + " pukul " + draft.time + " WIB";
    if (!window.confirm("Terbitkan " + texts.length + " bagian di @" + handle + " " + when +
      "? Konten akan tampil di Threads. Balasan diterbitkan secara berurutan.")) return;
    lock.current = true;
    setBusy(true);
    warn("");
    try {
      const { job } = await call(account.id, {
        action: "submit", username: handle, approved: true, requestId: String(draft.id),
        mode, parts: texts, at: now ? null : draft.day + "T" + draft.time + ":00+07:00",
      });
      if (!mounted.current) return;
      if (["failed","review","cancelled"].includes(job.state)) {
        warn(labels[job.state] + ". " + (reasons[job.issue] || "Periksa antrean di Kalender."));
      } else accepted(draft, job);
    } catch (e) {
      warn(errors[e.message] || "Belum ada kepastian. Periksa antrean di Kalender sebelum mengulang.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="publishPanel" aria-label="Publikasi Threads">
      <strong>@{handle} · {texts.length} bagian</strong>
      <div className="publishButtons">
        <button className="btn" disabled={busy || invalid || !!blocked}
          onClick={() => send("schedule")}><CalendarClock /> Jadwalkan otomatis</button>
        <button className="btn primary" disabled={busy || invalid}
          onClick={() => send("now")}><Send /> Publikasikan sekarang</button>
      </div>
      {busy && <small role="status">Memproses permintaan…</small>}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}

export function Queue({ handle }) {
  const profile = useThreads("/api/threads");
  const account = profile?.accounts?.find(a => a.username === handle && a.publish);
  if (!handle) return null;
  if (!account) return (
    <p className="publishNote">Antrean otomatis @{handle} · {profile ?
      <a href="#akun-threads">Periksa koneksi Threads</a> : "Memeriksa koneksi…"}</p>
  );
  return <QueueList key={account.id} id={account.id} handle={handle} />;
}

function QueueList({ id, handle }) {
  const [revision, refresh] = useState(0);
  const [result, set] = useState(null);
  const [error, warn] = useState("");
  useEffect(() => {
    let stopped = false, timer;
    async function poll() {
      try {
        const value = await call(id, {action:"list"});
        if (!stopped) { set(value); warn(""); }
      } catch (e) {
        if (!stopped) warn(errors[e.message] || "Antrean tidak dapat dimuat.");
      }
      if (!stopped) timer = setTimeout(poll, 30000);
    }
    poll();
    return () => { stopped = true; clearTimeout(timer); };
  }, [id, revision]);
  async function cancel(job) {
    if (!window.confirm("Batalkan bagian yang belum dikirim? Bagian yang sudah terbit tetap ada.")) return;
    try {
      await call(id,{action:"cancel",id:job.id});
      refresh(n=>n+1);
    } catch (e) { warn(errors[e.message] || "Pembatalan belum dikonfirmasi. Perbarui antrean."); }
  }
  return (
    <section className="publishPanel">
      <div className="btwn">
        <b>Antrean otomatis · @{handle}</b>
        <button className="square" aria-label="Perbarui antrean" onClick={()=>refresh(n=>n+1)}><RefreshCw size={16}/></button>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {result && !result.ready && <small role="alert">Penjadwal tidak merespons. Pengiriman bisa tertunda.</small>}
      {result?.jobs.length === 0 && <small>Belum ada publikasi otomatis.</small>}
      <div className="publishList">
        {result?.jobs.map(j => (
          <article key={j.id}>
            <div>
              <small>{stamp.format(new Date(j.at))} WIB · {labels[j.state]} · {j.published.length}/{j.count} terbit</small>
              <p>{j.replyTo && <b>Balasan · </b>}{j.title}</p>
              {j.issue && <small>{reasons[j.issue]}</small>}
              {j.published.length > 0 && <small>ID Threads · {j.published.join(", ")}</small>}
            </div>
            {j.state === "queued" && <button className="link danger" onClick={()=>cancel(j)}>Batalkan</button>}
          </article>
        ))}
      </div>
    </section>
  );
}
