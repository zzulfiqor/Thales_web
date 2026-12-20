import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  Plus,
  X,
  ArrowUpRight,
  Check,
  Save,
  Link2,
  Unlink,
  AlignLeft,
  MessageCircle,
  Layers,
} from "lucide-react";
import ShopeeConnection from "./ShopeeConnection";
import { useThreads } from "./useThreads";
import { ThreadsIcon } from "./ui";
import {
  accountDefaults,
  addAccounts,
  selectAccount,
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
  ok: "Akun Threads berhasil terhubung.",
  cancelled: "Login dibatalkan. Pengaturanmu tetap sama.",
  disconnect_failed: "Koneksi belum diputus. Periksa antrean dan coba lagi.",
  closed: "Sesi Threads di browser ini sudah ditutup.",
  disabled: "Login Threads belum aktif di server.",
  invalid: "Sesi login tidak cocok atau sudah berakhir. Coba lagi.",
  failed: "Login belum berhasil. Silakan coba lagi.",
};

function Connection({ handle, useProfile, dirty }) {
  const [retry, reload] = useState(0);
  const [result] = useState(() =>
    new URLSearchParams(location.hash.split("?")[1]).get("login"),
  );
  useEffect(() => {
    if (result) history.replaceState(null, "", "#akun-threads");
  }, [result]);
  const profile = useThreads("/api/threads", retry);
  const accounts = profile?.accounts || [];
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
            Login lewat Meta belum aktif. Profil dan draf disimpan di browser ini.
          </p>
          <button className="link" onClick={() => reload(retry + 1)}>
            Periksa lagi
          </button>
        </>
      ) : (
        <>
          <p>
            {profile.publishing
              ? "Hubungkan ulang akun untuk memberi izin publikasi. Hanya thread yang kamu setujui yang masuk antrean."
              : "Akses profil dan statistik aktif. Publikasi otomatis belum dikonfigurasi."}
          </p>
          {accounts.map(({ id, username, publish }) => (
            <div className="linkedProfile" key={id}>
              <b>@{username}</b>
              <small>
                ID integrasi <code>{id}</code> · {publish ? "Publikasi diizinkan" : "Baca saja"}
              </small>
              {username !== handle && (
                <button
                  className="link"
                  disabled={dirty}
                  onClick={() => useProfile(username)}
                >
                  Gunakan @{username}
                </button>
              )}
              <form action={"/api/threads?disconnect=" + id} method="post"
                onSubmit={(e) => {
                  if (publish && !window.confirm("Putuskan akun dan batalkan semua publikasi yang masih mengantre?")) e.preventDefault();
                }}>
                <button type="submit" className="link" disabled={dirty}>
                  <Unlink size={14} />
                  Putuskan akun
                </button>
              </form>
            </div>
          ))}
          {accounts.length > 0 && (
            <a className="link" href="#statistik">
              Lihat statistik live ↗
            </a>
          )}
          <form action="/api/threads?connect" method="post">
            <button type="submit" className="btn" disabled={dirty}>
              <ThreadsIcon />
              {accounts.length ? "Hubungkan akun lain" : "Hubungkan Threads"}
            </button>
          </form>
          {dirty && (
            <small>Simpan atau batalkan perubahan sebelum melanjutkan.</small>
          )}
        </>
      )}
      <a className="link connectionTutorial" href="#tutorial?provider=threads">
        Tutorial koneksi Threads <ArrowUpRight size={14} />
      </a>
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
  const keep =
    handle === saved.handle
      ? 0
      : data.posts.filter(
          (p) => p.state === 1 && postHandle(p) === saved.handle,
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
      <Profiles {...{ data, onSave }} dirty={changed} />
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
          {changed && !name && (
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
              aria-invalid={changed && !handle}
              aria-describedby="handleTip"
              onChange={(e) => update({ handle: e.target.value })}
              onBlur={() => handle && update({ handle })}
              placeholder="@namakamu"
              required
            />
          </div>
          <small id="handleTip" className={changed && !handle ? "error" : ""}>
            {handle
              ? "Nama baru akan ditambahkan sebagai akun aktif. Akun lama tetap tersimpan."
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
              {keep} rencana tetap tersimpan di ruang sebelumnya.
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
            useProfile={(value) =>
              onSave(selectAccount(data, value), "Akun aktif · @" + value)
            }
            dirty={changed}
          />
          <ShopeeConnection />
        </aside>
      </div>
    </main>
  );
}

function Profiles({ data, onSave, dirty }) {
  const { handle, handles } = data.threads;
  const [input, setInput] = useState(null);
  const result = input?.trim() ? addAccounts(data, input) : null;
  function add(e) {
    e.preventDefault();
    if (!result?.workspace || dirty) return;
    onSave(
      result.workspace,
      result.workspace.threads.handles.length -
        handles.length +
        " akun ditambahkan",
    );
    setInput(null);
  }
  function remove(h) {
    if (
      !window.confirm(
        "Keluarkan @" +
          h +
          " dari daftar? Draf dan riwayat akan muncul lagi jika akun ditambahkan kembali.",
      )
    )
      return;
    onSave(
      {
        ...data,
        threads: { ...data.threads, handles: handles.filter((v) => v !== h) },
      },
      "@" + h + " dikeluarkan dari daftar",
    );
  }
  return (
    <section className="profiles">
      <div className="btwn">
        <h2>Akun di ruang kerja</h2>
        <button
          className="link"
          aria-expanded={input !== null}
          onClick={() => setInput(input === null ? "" : null)}
        >
          {input === null ? (
            <>
              <Plus size={17} />
              Tambah akun
            </>
          ) : (
            <>Batal</>
          )}
        </button>
      </div>
      <p>
        Draf, kalender, dan riwayat mengikuti akun aktif. Untuk statistik live,
        sambungkan akun lewat Meta.
      </p>
      <div className="profileList">
        {handles.map((h) => {
          const pending = data.posts.some(
            (item) => postHandle(item) === h && [0, 1].includes(item.state),
          );
          return (
            <div key={h} className={h === handle ? "current" : ""}>
              <button
                disabled={dirty || h === handle}
                aria-pressed={h === handle}
                onClick={() =>
                  onSave(selectAccount(data, h), h ? "Akun aktif · @" + h : "Ruang lokal")
                }
              >
                {h === handle ? <Check size={16} /> : <ThreadsIcon />}
                <span>{h ? "@" + h : "Lokal"}</span>
              </button>
              {h && h !== handle && (
                <button
                  disabled={dirty || pending}
                  aria-label={"Keluarkan @" + h}
                  title={
                    pending
                      ? "Selesaikan unggahan yang tertunda dahulu"
                      : "Keluarkan dari daftar"
                  }
                  onClick={() => remove(h)}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          );
        })}
      </div>
      {dirty && (
        <small>
          Simpan atau batalkan perubahan profil sebelum beralih akun.
        </small>
      )}
      {input !== null && (
        <form onSubmit={add} className="addProfiles">
          <label htmlFor="profiles">
            Masukkan nama pengguna atau tautan profil, pisahkan dengan koma atau
            baris baru.
          </label>
          <textarea
            id="profiles"
            autoFocus
            rows={2}
            value={input}
            placeholder="@kopipagi, @rumahsenja"
            onChange={(e) => setInput(e.target.value)}
          />
          {result?.error && (
            <small role="alert" className="error">
              {result.error}
            </small>
          )}
          <button
            className="btn primary"
            disabled={!result?.workspace || dirty}
          >
            Tambahkan
            {result?.workspace
              ? " " + (result.workspace.threads.handles.length - handles.length)
              : ""}{" "}
            akun
          </button>
        </form>
      )}
    </section>
  );
}
