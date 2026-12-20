import { useThreads } from "./useThreads";
import React, { useState } from "react";
import {
  ArrowUpRight,
  RefreshCw,
  Link2,
} from "lucide-react";
import { ThreadsIcon } from "./ui";
import { activeHandle } from "./account";
import { metrics, totals } from "./stats";

const number = (n) => (Number.isFinite(n) ? n.toLocaleString("id-ID") : "—");
const stamp = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function Summary({ items }) {
  return (
    <dl className="statTotals">
      {Object.entries(items).map(([label, n]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{number(n)}</dd>
        </div>
      ))}
    </dl>
  );
}

function LiveReport({ id, refresh }) {
  const result = useThreads("/api/threads?stats=" + id);
  const [sort, order] = useState("views");
  if (!result) return <p role="status">Mengambil statistik dari Threads…</p>;
  if (!result.posts)
    return (
      <p role="alert">
        {result.error === "session"
          ? "Sesi berakhir. "
          : "Statistik belum bisa dimuat. "}
        <a className="link" href="#akun-threads">
          Periksa koneksi
        </a>{" "}
        atau{" "}
        <button className="link" onClick={refresh}>
          coba lagi
        </button>
        .
      </p>
    );
  const posts = result.posts;
  if (!posts.length)
    return <p>Belum ada unggahan yang tersedia dari Threads.</p>;
  const counts = totals(posts);
  const rows = [...posts].sort((a, b) =>
    sort === "latest"
      ? Date.parse(b.timestamp) - Date.parse(a.timestamp)
      : (b[sort] ?? -1) - (a[sort] ?? -1),
  );
  const peak = rows[0][sort];
  return (
    <>
      <p>
        Total sejak terbit untuk {posts.length} unggahan terbaru dari Threads.
      </p>
      <Summary
        items={Object.fromEntries(
          Object.entries(metrics).map(([key, label]) => [label, counts[key]]),
        )}
      />
      {Object.values(counts).includes(null) && (
        <p role="status">
          Tanda — berarti data belum lengkap. Periksa izin statistik di Meta
          jika angka belum muncul.
        </p>
      )}
      <div className="btwn">
        <h2>Per unggahan</h2>
        <select
          aria-label="Urutkan unggahan"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          <option value="latest">Terbaru</option>
          {Object.entries(metrics).map(([key, label]) => (
            <option key={key} value={key}>
              {label} terbanyak
            </option>
          ))}
        </select>
      </div>
      <ol className="ranking">
        {rows.map((post) => (
          <li key={post.id}>
            <div className="statCopy">
              <small>{stamp.format(new Date(post.timestamp))} WIB</small>
              <p>{post.text || "Unggahan media"}</p>
              {post.link && (
                <a
                  className="link"
                  href={post.link}
                  target="_blank"
                  rel="noreferrer"
                >
                  Buka di Threads <ArrowUpRight size={14} />
                </a>
              )}
            </div>
            <div>
              <dl>
                {Object.entries(metrics).map(([key, label]) => (
                  <div key={key} className={sort === key ? "gold" : ""}>
                    <dt>{label}</dt>
                    <dd>{number(post[key])}</dd>
                  </div>
                ))}
              </dl>
              {peak > 0 && post[sort] != null && (
                <div className="statTrack">
                  <i style={{ width: (100 * post[sort]) / peak + "%" }} />
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

function Live({ handle, onSelect }) {
  const [revision, reload] = useState(0);
  const profile = useThreads("/api/threads", revision);
  const refresh = () => reload((v) => v + 1);
  if (!profile) return <p role="status">Memeriksa koneksi Threads…</p>;
  if (profile.error)
    return (
      <p role="alert">
        Koneksi belum bisa diperiksa.{" "}
        <button className="link" onClick={refresh}>
          Coba lagi
        </button>
      </p>
    );
  const accounts = profile.accounts || [];
  const current = accounts.find((a) => a.username === handle);
  return (
    <>
      <div className="btwn statControls">
        <h2>
          <ThreadsIcon /> {handle ? "@" + handle : "Akun Threads"}
        </h2>
        {current && (
          <button className="link" onClick={refresh}>
            <RefreshCw size={15} />
            Perbarui
          </button>
        )}
      </div>
      {accounts.some((a) => a.username !== handle) && (
        <div className="linkedChoices">
          Beralih ke{" "}
          {accounts
            .filter((a) => a.username !== handle)
            .map((a) => (
              <button
                className="link"
                key={a.id}
                onClick={() => onSelect(a.username)}
              >
                @{a.username}
              </button>
            ))}
        </div>
      )}
      {current ? (
        <LiveReport id={current.id} key={current.id} refresh={refresh} />
      ) : (
        <section className="statEmpty">
          <img
            className="statIllustration"
            src="/stats-telescope.webp"
            alt=""
            width={256}
            height={160}
            decoding="async"
          />
          <div>
            <h2>
              {profile.enabled
                ? "Hubungkan akun ini"
                : "Statistik live belum aktif"}
            </h2>
            <p>
              {profile.enabled
                ? "Masuk lewat Meta untuk melihat hasil unggahan akun ini."
                : "Login Meta belum dikonfigurasi di server."}
            </p>
            <div className="statLinks">
              <a href="#akun-threads" className="btn primary">
                <Link2 />
                Atur koneksi
              </a>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

export default function Stats({ data, onSelect }) {
  return (
    <main className="container settingsPage insights">
      <div className="btwn statTitle">
        <h1>
          Statistik <em>Threads</em>
        </h1>
      </div>
      <Live handle={activeHandle(data)} onSelect={onSelect} />
    </main>
  );
}
