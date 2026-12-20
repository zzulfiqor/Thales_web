import React, { useEffect, useRef, useState } from "react";
import { Bell, CheckCheck, ArrowRight, ChevronRight, X } from "lucide-react";
import { fmt } from "./data";
import { Pic } from "./ui";

// Read receipts belong to a specific state. Confirmation is a new notification.
function keyFor(post) {
  return [post.id, post.state, post.day, post.time].join(":");
}

export default function Notifications({
  data,
  markRead,
  detail,
  history,
  closeMenu,
  modal,
}) {
  const [visible, show] = useState(false);
  const anchor = useRef(null);
  const bell = useRef(null);
  const entries = data.posts
    .filter((i) => i.state === 0 || i.state === 2)
    .sort(
      (a, b) =>
        a.state - b.state || (b.day + b.time).localeCompare(a.day + a.time),
    );
  const read = new Set(data.read || []);
  const unread = entries.filter((i) => !read.has(keyFor(i))).length;

  function dismiss() {
    show(false);
    bell.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (modal) show(false);
  }, [modal]);
  useEffect(() => {
    if (!visible) return;
    const outside = (e) => {
      if (!anchor.current?.contains(e.target)) show(false);
    };
    const key = (e) => {
      if (e.key === "Escape") dismiss();
    };
    const close = () => show(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", key);
    window.addEventListener("hashchange", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", key);
      window.removeEventListener("hashchange", close);
    };
  }, [visible]);
  return (
    <div className="bellAnchor" ref={anchor}>
      <button
        ref={bell}
        className="bell square"
        aria-label="Notifikasi"
        aria-expanded={visible}
        aria-controls={visible ? "inbox" : undefined}
        title={unread ? unread + " notifikasi belum dibaca" : "Notifikasi"}
        onClick={() => {
          closeMenu();
          show(!visible);
        }}
      >
        <Bell />
        {unread > 0 && <i />}
      </button>
      {visible && (
        <section id="inbox" aria-label="Notifikasi" className="inbox">
          <header>
            <h2>Notifikasi</h2>
            <span aria-live="polite">
              {unread ? unread + " belum dibaca" : "Semua dibaca"}
            </span>
            <button
              className="bare"
              onClick={dismiss}
              aria-label="Tutup notifikasi"
            >
              <X />
            </button>
          </header>
          <div className="alerts">
            {!entries.length && <p>Belum ada kabar dari Threads.</p>}
            {entries.map((i) => {
              const p = data.products.find((p) => p.id === i.pid);
              const pending = i.state === 0;
              const fresh = !read.has(keyFor(i));
              return (
                <button
                  key={keyFor(i)}
                  className={"alertItem" + (fresh ? " unread" : "")}
                  onClick={() => {
                    markRead([...read, keyFor(i)]);
                    dismiss();
                    detail(i);
                  }}
                >
                  <Pic p={p} />
                  <span>
                    <small className={pending ? "attention" : "success"}>
                      {pending ? "Perlu dicek" : "Dikonfirmasi"} ·{" "}
                      {i.day === data.day
                        ? "Hari ini"
                        : fmt(i.day, { day: "numeric", month: "short" })}
                      , {i.time.replace(":", ".")}
                    </small>
                    <b>{p.name}</b>
                    <small>
                      {pending
                        ? "Waktu posting sudah tiba. Periksa rencana ini."
                        : "Kamu menandai thread ini sebagai terbit."}
                    </small>
                  </span>
                  {fresh ? (
                    <i role="img" aria-label="Belum dibaca" />
                  ) : (
                    <ChevronRight size={15} />
                  )}
                </button>
              );
            })}
          </div>
          <footer>
            <button
              aria-disabled={!unread}
              className="link"
              onClick={() => unread && markRead(entries.map(keyFor))}
            >
              <CheckCheck size={16} />
              Tandai semua dibaca
            </button>
            <button
              className="link"
              onClick={() => {
                dismiss();
                history();
              }}
            >
              Riwayat <ArrowRight size={15} />
            </button>
          </footer>
        </section>
      )}
    </div>
  );
}
