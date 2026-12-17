import React, { useRef, useState, useMemo } from "react";
import {
  CalendarDays,
  CalendarRange,
  ChevronRight,
  ChevronLeft,
  Clock3,
  Plus,
  Play,
  CalendarOff,
  Check,
  AlertCircle,
  Pause,
  Sun,
} from "lucide-react";
import { fmt, offset, dayLimit, status } from "./data";
import { activeHandle, postHandle } from "./account";
import { Pic } from "./ui";
import {
  moveMonth,
  calendarDates,
  indexPosts,
  freeTimes,
} from "./calendarModel.js";
import "./calendar.css";
import Miletus from "./Miletus";

const shortDay = { day: "numeric", month: "short" };
const clock = (time) => time.replace(":", ".");
function CalendarSheet({ data, day, setDay, weekly, days, products }) {
  const dates = calendarDates(day, weekly);
  const grid = useRef(null);
  const layer = useRef(null);
  const turn = useRef(null);
  function choose(next) {
    turn.current?.cancel();
    if (
      !weekly &&
      next.slice(0, 7) !== day.slice(0, 7) &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      grid.current.animate
    ) {
      // The inert copy preserves the old page. Only the real grid receives focus.
      const old = grid.current.cloneNode(true);
      old.querySelectorAll("[data-date]").forEach((cell) => {
        if (cell.getAttribute("aria-pressed") === "true")
          cell.classList.add("wasSelected");
        for (const attribute of [
          "data-date",
          "aria-pressed",
          "aria-label",
          "tabindex",
        ])
          cell.removeAttribute(attribute);
      });
      layer.current.replaceChildren(old);
      const forward = next > day;
      layer.current.style.zIndex = forward ? "1" : "-1";
      const page = forward ? old : grid.current;
      const animation = page.animate(
        [
          {
            transform: "perspective(1600px) rotateX(0deg)",
            filter: "brightness(1)",
          },
          {
            transform: "perspective(1600px) rotateX(52deg)",
            filter: "brightness(.91)",
            boxShadow: "0 12px 24px #40322233",
            offset: 0.68,
          },
          {
            transform: "perspective(1600px) rotateX(90deg)",
            filter: "brightness(.78)",
          },
        ],
        {
          duration: 360,
          easing: "cubic-bezier(.3,.05,.35,1)",
          direction: forward ? "normal" : "reverse",
        },
      );
      turn.current = animation;
      animation.onfinish = animation.oncancel = () => {
        if (turn.current !== animation) return;
        turn.current = null;
        old.remove();
      };
    }
    setDay(next);
  }
  const spansYears = weekly && dates[0].slice(0, 4) !== dates[6].slice(0, 4);
  const bookedWeeks = new Set(
    dates.flatMap((date, i) => (days.has(date) ? [Math.floor(i / 7)] : [])),
  );
  const unit = weekly ? "Minggu" : "Bulan";
  function move(direction) {
    return weekly ? offset(day, direction * 7) : moveMonth(day, direction);
  }
  function navigate(e) {
    const delta = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: weekly ? -1 : -7,
      ArrowDown: weekly ? 1 : 7,
    }[e.key];
    const page = { PageDown: 1, PageUp: -1 }[e.key];
    if (!delta && !page) return;
    e.preventDefault();
    const next = page ? move(page) : offset(day, delta);
    choose(next);
    requestAnimationFrame(() =>
      grid.current
        ?.querySelector('[aria-pressed="true"]')
        ?.focus({ preventScroll: true }),
    );
  }
  return (
    <section className="sheet" aria-label="Pilih tanggal">
      <div className="print">
        <Miletus compact />
        <div className="binder" aria-hidden="true">
          <i />
          <i />
        </div>
        <h2 aria-live="polite">
          {spansYears ? (
            <>
              {fmt(dates[0], shortDay)} <em>’{dates[0].slice(2, 4)}</em> –{" "}
              {fmt(dates[6], shortDay)} <em>’{dates[6].slice(2, 4)}</em>
            </>
          ) : (
            <>
              {weekly ? (
                <>
                  {fmt(
                    dates[0],
                    dates[0].slice(0, 7) === dates[6].slice(0, 7)
                      ? { day: "numeric" }
                      : shortDay,
                  )}
                  –{fmt(dates[6], shortDay)}
                </>
              ) : (
                fmt(day, { month: "long" })
              )}{" "}
              <em>{day.slice(0, 4)}</em>
            </>
          )}
        </h2>
        <div className="paging">
          <button
            aria-label={unit + " sebelumnya"}
            onClick={() => choose(move(-1))}
          >
            <ChevronLeft />
          </button>
          <button onClick={() => choose(data.day)}>Hari ini</button>
          <button
            aria-label={unit + " berikutnya"}
            onClick={() => choose(move(1))}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="calendarPaper">
        {!weekly && (
          <div className="oldPaper" inert aria-hidden="true" ref={layer} />
        )}
        <div
          ref={grid}
          className={weekly ? "weekList" : "monthGrid"}
          onKeyDown={navigate}
        >
          {!weekly &&
            dates.slice(0, 7).map((date) => (
              <div key={date} className="weekday">
                {fmt(date, { weekday: "short" })}
              </div>
            ))}
          {dates.map((date, i) => {
            const items = days.get(date) || [];
            const today = date === data.day;
            const max = weekly ? 5 : 2;
            const label = fmt(date) + ", " + items.length + " thread";
            const pics = items.slice(0, max);
            return (
              <button
                key={date}
                data-date={date}
                className={
                  "dateCell" +
                  (bookedWeeks.has(Math.floor(i / 7)) ? " bookedWeek" : "") +
                  (!weekly && date.slice(0, 7) !== day.slice(0, 7)
                    ? " outside"
                    : "")
                }
                aria-pressed={day === date}
                aria-current={today ? "date" : undefined}
                tabIndex={date === day ? 0 : -1}
                aria-label={label}
                onClick={() => choose(date)}
              >
                <span className="dayNumber">{Number(date.slice(-2))}</span>
                {weekly && (
                  <span className="weekName">
                    {fmt(date, { weekday: "long" })}
                    {today && <small>Hari ini</small>}
                  </span>
                )}
                {!!pics.length && (
                  <span className="photoStack" aria-hidden="true">
                    {pics.map((item) => (
                      <Pic p={products.get(item.pid)} key={item.id} />
                    ))}
                    {items.length > max && (
                      <span className="morePhotos">+{items.length - max}</span>
                    )}
                  </span>
                )}
                {weekly && (
                  <span className="weekTotal">
                    {items.length ? items.length + " thread" : "Kosong"}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Event({ data, item, product, detail }) {
  const hold = data.paused && item.state === 1;
  const Icon = hold ? Pause : [AlertCircle, Clock3, Check][item.state];
  const original = postHandle(item);
  return (
    <button
      className={"row calEvent event" + (hold ? 3 : item.state)}
      onClick={() => detail(item)}
    >
      <time dateTime={item.day + "T" + item.time + ":00+07:00"}>
        {clock(item.time)}
      </time>
      <span className="spine" aria-hidden="true">
        <i />
      </span>
      <Pic p={product} />
      <span className="calCopy">
        <b>{product.name}</b>
        <small className="eventSnippet">{item.parts[0]}</small>
        <span className="eventDetails">
          <span>
            <Icon size={14} />
            {hold ? "Dijeda" : status[item.state]}
          </span>
          {item.parts.length > 1 && <small>{item.parts.length} bagian</small>}
          {original !== activeHandle(data) && <small>@{original}</small>}
        </span>
      </span>
      <ChevronRight className="eventArrow" size={17} />
    </button>
  );
}
function DaySchedule({ data, rows, products, day, create, detail, advance }) {
  const today = data.day === day,
    past = day < data.day;
  const remaining = dayLimit - rows.length;
  const times = freeTimes(data, day);
  const marker = today ? rows.findIndex((i) => i.time > data.now) : -1;
  const now = (
    <div className="nowLine">
      <time>{clock(data.now)}</time>
      <span className="spine">
        <i />
      </span>
      Sekarang
    </div>
  );
  const next = data.posts
    .filter((i) => i.state === 1 && i.day + i.time > data.day + data.now)
    .sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time))[0];
  return (
    <section className="daySchedule" aria-label="Agenda tanggal terpilih">
      <header>
        <div aria-live="polite">
          <span className="agendaLabel">
            {today ? (
              <>
                <Sun size={15} />
                Hari ini
              </>
            ) : (
              <>
                <CalendarDays size={15} />
                Agenda
              </>
            )}
            <i />
            WIB
          </span>
          <h2>
            {fmt(day, { weekday: "long", day: "numeric", month: "long" })}
          </h2>
        </div>
        <div
          className="dayCapacity"
          aria-label={rows.length + " dari " + dayLimit + " slot terisi"}
        >
          <span>
            {rows.length} / {dayLimit} slot
          </span>
          <div>
            {Array.from({ length: dayLimit }, (_, i) => (
              <i key={i} className={i < rows.length ? "occupied" : ""} />
            ))}
          </div>
        </div>
      </header>
      {rows.length ? (
        <div className="dayEvents" key={day}>
          {rows.map((item, index) => (
            <React.Fragment key={item.id}>
              {marker === index && now}
              <Event
                data={data}
                item={item}
                product={products.get(item.pid)}
                detail={detail}
              />
            </React.Fragment>
          ))}
          {today && marker === -1 && now}
        </div>
      ) : (
        <div className="dayEmpty" key={day}>
          <CalendarOff size={26} />
          <h3>{past ? "Tidak ada unggahan" : "Belum ada jadwal"}</h3>
          <p>
            {past
              ? "Pilih tanggal lain untuk melihat agenda."
              : times.length
                ? "Pilih jam di bawah untuk mulai menulis."
                : "Buat draf untuk tanggal ini lewat tombol Tulis thread."}
          </p>
        </div>
      )}
      {!past && (
        <div className="suggestedTimes">
          {times.length ? (
            <>
              <span>Jam kosong</span>
              <div>
                {times.map((time) => (
                  <button
                    key={time}
                    onClick={() => create(null, day, null, time)}
                    aria-label={"Tulis thread pukul " + time}
                  >
                    <Plus size={14} />
                    {clock(time)}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <small>
              {data.paused
                ? "Jadwal sedang dijeda."
                : remaining <= 0
                  ? "Semua slot terisi. Pilih hari lain untuk menambah thread."
                  : "Tidak ada saran jam lagi. Kamu bisa mengatur waktu sendiri di editor."}
            </small>
          )}
        </div>
      )}
      <div className="simAdvance">
        <span>
          Simulasi · {fmt(data.day, shortDay)}, {clock(data.now)} WIB
        </span>
        <button
          className="link"
          disabled={!next || data.paused}
          title={
            next
              ? "Jadwal berikutnya · " +
                fmt(next.day, shortDay) +
                ", " +
                clock(next.time) +
                " WIB"
              : undefined
          }
          onClick={advance}
        >
          <Play size={14} />
          Jalankan jadwal berikutnya
        </button>
      </div>
    </section>
  );
}

export function Calendar({ data, day, setDay, detail, create, advance, cta }) {
  const [weekly, changeView] = useState(false);
  const days = useMemo(() => indexPosts(data.posts), [data.posts]);
  const products = useMemo(
    () => new Map(data.products.map((p) => [p.id, p])),
    [data.products],
  );
  return (
    <main className="container planner">
      <header className="calendarHeading">
        <h1>
          Kalender <em>konten</em>
        </h1>
        <div className="viewModes" role="group" aria-label="Tampilan kalender">
          <button aria-pressed={!weekly} onClick={() => changeView(false)}>
            <CalendarDays size={16} />
            Bulan
          </button>
          <button aria-pressed={weekly} onClick={() => changeView(true)}>
            <CalendarRange size={16} />
            Minggu
          </button>
        </div>
        {cta}
      </header>
      <div className="calendarLayout">
        <CalendarSheet {...{ data, day, setDay, weekly, days, products }} />
        <DaySchedule
          {...{ data, day, products, create, detail, advance }}
          rows={days.get(day) || []}
        />
      </div>
    </main>
  );
}
