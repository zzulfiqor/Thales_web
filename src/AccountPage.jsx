import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Save,
  ChevronDown,
  Link2,
  Unlink,
  AlignLeft,
  MessageCircle,
  Layers,
  Copy,
} from "lucide-react";
import { ThreadsIcon } from "./ui";
import {
  accountDefaults,
  accountChanges,
  parseHandle,
  postHandle,
} from "./account";
const styles = [
  ["Singkat", "Satu unggahan", AlignLeft],
  ["Pertanyaan", "Buka percakapan", MessageCircle],
  ["Seri", "Dua bagian", Layers],
];
const results = {
  cancelled: "Login dibatalkan. Pengaturanmu tetap sama.",
  closed: "Sesi Threads di browser ini sudah ditutup.",
  disabled: "Login Threads belum aktif di server.",
  invalid: "Sesi login tidak cocok atau sudah berakhir. Coba lagi.",
  failed: "Login belum berhasil. Silakan coba lagi.",
};

function Connection({ handle, useProfile, dirty }) {
  const [profile, setProfile] = useState(null);
  const [retry, reload] = useState(0);
  const [copied, copy] = useState(false);
  const [result] = useState(() =>
    new URLSearchParams(location.hash.split("?")[1]).get("login"),
  );
  const callback = location.origin + "/api/threads";
  useEffect(() => {
    if (result) history.replaceState(null, "", "#akun-threads");
    const controller = new AbortController();
    setProfile(null);
    fetch("/api/threads", { cache: "no-store", signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        if (!r.headers.get("content-type")?.includes("application/json"))
          return { enabled: false };
        return r.json();
      })
      .then((value) => {
        if (!controller.signal.aborted) setProfile(value);
      })
      .catch(() => {
        if (!controller.signal.aborted) setProfile({ error: true });
      });
    return () => controller.abort();
  }, [retry, result]);
  const account = parseHandle(profile?.username || "");
  const connected = Boolean(account);
  return (
    <section className="metaConnection">
      <h2>
        <Link2 size={19} />
        Koneksi Threads
      </h2>
      {results[result] && <p role="status">{results[result]}</p>}
      {!profile ? (
        <p role="status">Memeriksa koneksi…</p>
      ) : profile.error ? (
        <>
          <p role="alert">Status koneksi belum bisa diperiksa.</p>
          <button className="link" onClick={() => reload(retry + 1)}>
            Coba lagi
          </button>
        </>
      ) : !profile.enabled ? (
        <>
          <p>
            Login lewat Meta belum aktif. Kamu bisa mengatur profil simulasi di
            sini.
          </p>
          <details>
            <summary>
              Cara mengaktifkan login <ChevronDown size={16} />
            </summary>
            <ol>
              <li>
                Buka{" "}
                <a
                  href="https://developers.facebook.com/apps/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Meta for Developers ↗
                </a>{" "}
                dan pilih aplikasi Threads.
              </li>
              <li>Daftarkan alamat pengalihan ini.</li>
            </ol>
            <div className="callback">
              <code>{callback}</code>
              <button
                type="button"
                className="bare"
                aria-label="Salin alamat pengalihan"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(callback);
                    copy(true);
                  } catch {
                    copy("manual");
                  }
                }}
              >
                {copied === true ? <Check /> : <Copy />}
              </button>
            </div>
            {copied && (
              <small role="status">
                {copied === true
                  ? "Alamat disalin"
                  : "Pilih alamat di atas untuk menyalinnya."}
              </small>
            )}
            <ol start={3}>
              <li>
                Di pengaturan proyek Vercel, isi <code>THREADS_APP_ID</code> dan{" "}
                <code>THREADS_APP_SECRET</code>, lalu deploy ulang.
              </li>
            </ol>
            <small>
              Rahasia aplikasi hanya untuk server. Jangan tempelkan di formulir
              profil.
            </small>
            <button className="link" onClick={() => reload(retry + 1)}>
              Periksa lagi
            </button>
          </details>
        </>
      ) : (
        <>
          <p>
            {connected
              ? "Masuk sebagai @" + account + "."
              : profile.unavailable
                ? "Profil belum dapat dimuat. Coba sambungkan ulang."
                : profile.expired
                  ? "Sesi telah berakhir. Masuk kembali untuk memuat profil."
                  : "Masuk lewat Meta untuk mengambil nama pengguna Threads milikmu."}
          </p>
          {connected && account !== handle && (
            <button className="link" onClick={() => useProfile(account)}>
              Gunakan @{account}
            </button>
          )}
          <p>Hanya untuk membaca profil. Publikasi tetap simulasi.</p>
          <form
            action={"/api/threads?" + (connected ? "disconnect" : "connect")}
            method="post"
          >
            <button type="submit" className="btn" disabled={dirty}>
              {connected ? (
                <>
                  <Unlink />
                  Putuskan sesi
                </>
              ) : (
                <>
                  <ThreadsIcon />
                  Hubungkan Threads
                </>
              )}
            </button>
          </form>
          {dirty && (
            <small>Simpan atau batalkan perubahan sebelum melanjutkan.</small>
          )}
        </>
      )}
    </section>
  );
}

export function AccountPage({ data, onSave, local }) {
  const saved = accountDefaults(data);
  const [draft, edit] = useState(saved);
  const handle = parseHandle(draft.handle);
  const changed =
    draft.name !== saved.name ||
    draft.handle !== saved.handle ||
    draft.format !== saved.format;
  const name = draft.name.trim();
  const updated = accountChanges(data, draft);
  const keep = data.posts.filter(
    (p) => p.state === 1 && postHandle(p) !== handle,
  ).length;
  const update = (patch) => edit((prev) => ({ ...prev, ...patch }));
  function save(e) {
    e.preventDefault();
    if (!updated || !changed) return;
    onSave(updated);
    edit(accountDefaults(updated));
  }
  return (
    <main className="container settingsPage">
      <a href="#hari-ini" className="link">
        <ArrowLeft size={16} />
        Hari ini
      </a>
      <h1>
        Akun <em>Threads</em>
      </h1>
      <div className="settingsBody">
        <form className="identity" onSubmit={save}>
          <h2>Profil di Thales</h2>
          <p>Atur sapaan di beranda dan akun yang tampil saat kamu menulis.</p>
          <label htmlFor="greeting">Nama sapaan</label>
          <input
            id="greeting"
            value={draft.name}
            maxLength={18}
            autoComplete="off"
            required
            onChange={(e) => update({ name: e.target.value })}
          />
          {!name && (
            <small className="error" role="alert">
              Isi nama sapaan.
            </small>
          )}
          <label htmlFor="handle">Nama pengguna Threads</label>
          <div className="handleInput">
            <ThreadsIcon />
            <input
              id="handle"
              value={draft.handle}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={!handle}
              aria-describedby="handleTip"
              onChange={(e) => update({ handle: e.target.value })}
              onBlur={() => handle && update({ handle })}
              placeholder="@namakamu"
              required
            />
          </div>
          <small id="handleTip" className={!handle ? "error" : ""}>
            {handle
              ? "Bisa juga tempel tautan profil Threads."
              : "Gunakan 1–30 huruf, angka, garis bawah, atau titik di antara karakter."}
          </small>
          <fieldset>
            <legend>Templat draf baru</legend>
            <p>Berlaku untuk satu produk maupun beberapa produk sekaligus.</p>
            <div className="formatOptions">
              {styles.map(([label, desc, Icon]) => (
                <label key={label}>
                  <input
                    type="radio"
                    name="format"
                    checked={draft.format === label}
                    onChange={() => update({ format: label })}
                  />
                  <Icon size={19} />
                  <b>{label}</b>
                  <small>{desc}</small>
                  {draft.format === label && (
                    <Check className="chosen" size={15} />
                  )}
                </label>
              ))}
            </div>
          </fieldset>
          {handle && keep > 0 && (
            <p className="keepPosts">
              {keep} jadwal yang sudah disetujui tetap memakai akun sebelumnya.
            </p>
          )}
          <div className="accountActions">
            <button className="btn primary" disabled={!updated || !changed}>
              <Save />
              Simpan perubahan
            </button>
            {changed ? (
              <button
                type="button"
                className="link"
                onClick={() => edit(saved)}
              >
                Batal
              </button>
            ) : (
              <small>
                {local ? "Tersimpan di browser ini" : "Hanya untuk sesi ini"}
              </small>
            )}
          </div>
        </form>
        <aside className="accountAside">
          <section className="idCard">
            <div className="portrait">
              <span>Pratinjau profil</span>
            </div>
            <div className="portraitText">
              <span className="initials">
                {Array.from(name).slice(0, 2).join("").toUpperCase() || "?"}
              </span>
              <div>
                <h2>{name || "Nama sapaan"}</h2>
                <span>{handle ? "@" + handle : "Belum diisi"}</span>
              </div>
              {handle && (
                <a
                  href={"https://www.threads.com/@" + handle}
                  aria-label="Buka profil di Threads"
                  title="Buka profil di Threads"
                  target="_blank"
                  rel="noreferrer"
                >
                  <ArrowUpRight size={19} />
                </a>
              )}
            </div>
          </section>
          <Connection
            handle={handle}
            useProfile={(value) => update({ handle: value })}
            dirty={changed}
          />
        </aside>
      </div>
    </main>
  );
}
