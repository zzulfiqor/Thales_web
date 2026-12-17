export const status = ["Perlu dicek", "Terjadwal", "Terkirim", "Dibatalkan"];
export const money = (n) => "Rp" + n.toLocaleString("id-ID");
export const score = (p) =>
  p.rating
    ? Math.round(
        10 *
          (8 * p.rating +
            30 * Math.min(1, p.sold / 1000) +
            3 * Math.min(10, p.fee)),
      ) / 10
    : null;
export const commission = (p) => Math.round((p.price * p.fee) / 100);
export function offset(date, n = 0) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const fmt = (
  date,
  options = { weekday: "long", day: "numeric", month: "long", year: "numeric" },
) =>
  new Date(date + "T12:00:00Z").toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    ...options,
  });
export const finalText = (p, text) =>
  text.trim() +
  "\n\n" +
  money(p.price) +
  " · " +
  p.url +
  "\n\nTautan afiliasi. Saya bisa menerima komisi dari pembelianmu.";
export function seed() {
  const products = [
    [
      "Headphone Nara H1",
      349000,
      12,
      4.9,
      1640,
      "Audio",
      "Bantalan warna ivory dan desain over-ear yang pas buat menemani playlist sore.",
    ],
    [
      "Tumbler Kiyo 600 ml",
      128000,
      8,
      4.8,
      1480,
      "Gaya hidup",
      "Bodi stainless warna sage dengan pegangan untuk dibawa ke kampus.",
    ],
    [
      "Lampu Meja Sora",
      159000,
      10,
      4.9,
      874,
      "Rumah",
      "Cahaya hangat dan kap oranye untuk sudut baca yang lebih nyaman.",
    ],
    [
      "Keyboard Mekanik K68",
      425000,
      7,
      4.8,
      760,
      "Teknologi",
      "Layout ringkas menyisakan lebih banyak ruang untuk mouse.",
    ],
    [
      "Speaker Retro Mono",
      299000,
      9,
      4.7,
      630,
      "Audio",
      "Desain retro dengan pegangan untuk berpindah dari meja kerja ke balkon.",
    ],
    [
      "Tote Bag Canvas",
      89000,
      6,
      4.6,
      685,
      "Gaya hidup",
      "Kanvas warna natural untuk melengkapi gaya sehari-hari.",
    ],
    [
      "Rak Kayu 3 Susun",
      39000,
      5,
      4.5,
      500,
      "Rumah",
      "Buat tempat khusus untuk buku, alat tulis, dan kabel. Cek dimensi rak sebelum membeli.",
    ],
    [
      "Set Kopi Pour Over",
      185000,
      8,
      4.8,
      800,
      "Rumah",
      "Dripper dan teko kaca untuk ritual seduh kopi pagi di rumah.",
    ],
    [
      "Kamera Mini Retro",
      879000,
      5,
      4.7,
      784,
      "Teknologi",
      "Pilihan untuk mengabadikan detail perjalanan dengan gaya klasik.",
    ],
  ].map(([name, price, fee, rating, sold, cat, tip], id) => ({
    id,
    name,
    price,
    fee,
    rating,
    sold,
    cat,
    tip,
    url: "https://example.invalid/p/" + (id + 1),
  }));
  const day = "2026-12-17";
  const posts = [
    [
      6,
      "15:30",
      0,
      "Meja kos mulai penuh? Coba pindahkan buku dan kabel ke rak kecil ini.",
    ],
    [
      2,
      "17:30",
      1,
      "Sudut baca terasa terlalu dingin? Coba lampu dengan cahaya hangat.",
    ],
    [
      3,
      "19:00",
      1,
      "Meja kerja cuma selebar 80 cm? Cek ukuran keyboard sebelum membeli.",
    ],
    [4, "13:00", 2, "Satu speaker untuk meja kerja dan balkon."],
    [7, "09:30", 1, "Ritual kopi pagi dengan dua alat sederhana.", 1],
    [8, "16:00", 1, "Kamera kecil untuk mengabadikan perjalanan.", 2],
    [5, "11:15", 2, "Isi tas harian untuk ke kampus.", -1],
  ].map(([pid, time, state, text, n = 0], id) => ({
    id,
    pid,
    time,
    state,
    parts: id === 2 ? [text, products[pid].tip] : [text],
    day: offset(day, n),
    ref: state === 2 ? "sim_1830" + id : "",
  }));
  return {
    products,
    posts,
    day,
    now: "16:20",
    saved: [],
    paused: false,
    drafts: [],
  };
}

export const storage = "thales:threads-v2";
export function loadWorkspace(store) {
  const current = store.getItem(storage);
  if (current) return JSON.parse(current);
  const prior = JSON.parse(store.getItem("thales:demo-v1"));
  if (!prior) return seed();
  const { products, saved, day, now, posts, draft, paused } = prior;
  // Keep only the original Threads destination (index zero). Do not change the old workspace.
  return {
    products,
    saved,
    day,
    now,
    paused: !!paused[0],
    posts: posts
      .filter((i) => i.ch === 0)
      .map(({ ch, text, ...item }) => ({ ...item, parts: [text] })),
    drafts: draft?.targets?.includes(0)
      ? [
          {
            id: "imported",
            pid: draft.pid,
            parts: [draft.texts[0]],
            day: draft.day,
            time: draft.time,
          },
        ]
      : [],
  };
}

export function templates(p) {
  return [
    ["Singkat", p.name + ". " + p.tip],
    [
      "Pertanyaan",
      "Lagi cari rekomendasi " +
        p.cat.toLowerCase() +
        "? Coba lihat " +
        p.name +
        ".\n\n" +
        p.tip,
    ],
    [
      "Seri",
      "Lagi mempertimbangkan " + p.name + "? Ini yang perlu kamu tahu.",
      p.name + "\n\n" + p.tip,
    ],
  ];
}
export const renderParts = (p, parts) =>
  parts.map((text, i) =>
    i === parts.length - 1 ? finalText(p, text) : text.trim(),
  );
export const productIds = (entry) => entry.pids || [entry.pid];
export const entryTitle = (entry, product) =>
  entry.pids ? "Seri · " + entry.pids.length + " produk" : product.name;
export function entryTexts(data, entry) {
  const products =
    entry.productSnapshot ||
    productIds(entry).map((id) =>
      data.products.find((product) => product.id === id),
    );
  if (!entry.pids) return renderParts(products[0], entry.parts);
  return entry.parts.map((text, index) =>
    index === 0 ? text.trim() : finalText(products[index - 1], text),
  );
}
export function makeSeries(data, products) {
  const pids = products.map((p) => p.id);
  const parts = [
    "Lagi cari rekomendasi? Ini " +
      products.length +
      " produk yang bisa kamu pertimbangkan.",
    ...products.map((p, i) =>
      [i + 1 + ". " + p.name, p.tip].filter(Boolean).join("\n\n"),
    ),
  ];
  return {
    id: crypto.randomUUID(),
    pid: pids[0],
    pids,
    parts,
    ...(slots(data, pids, data.day)[0] || { day: data.day, time: "" }),
  };
}
export const lengthOf = (text) => Array.from(text).length;
export const dayLimit = 5;
export function conflict(data, slot, ignoreId) {
  const { day, time } = slot;
  const ids = productIds(slot);
  if (!day || !time || day + time <= data.day + data.now)
    return "Pilih waktu setelah jam simulasi.";
  const active = data.posts.filter((i) => i.id !== ignoreId && i.state !== 3);
  const today = active.filter((i) => i.day === day);
  if (today.length >= dayLimit)
    return "Jadwal hari ini penuh (" + dayLimit + " thread).";
  if (today.some((i) => i.time === time)) return "Jam ini sudah terisi.";
  const near = active.find(
    (i) =>
      productIds(i).some((id) => ids.includes(id)) &&
      Math.abs(
        Date.parse(day + "T" + time + "Z") -
          Date.parse(i.day + "T" + i.time + "Z"),
      ) < 86400000,
  );
  if (near)
    return (
      "Beri jeda 24 jam dari thread produk ini (" +
      fmt(near.day, { day: "numeric", month: "short" }) +
      ", " +
      near.time +
      ")."
    );
  return "";
}
export function slots(data, pid, start, ignoreId) {
  const result = [];
  for (let n = 0; n < 14 && result.length < 3; n++) {
    const day = offset(start && start >= data.day ? start : data.day, n);
    for (const time of [
      "08:00",
      "10:30",
      "12:00",
      "15:00",
      "17:30",
      "19:00",
      "20:30",
      "21:30",
    ]) {
      if (
        !conflict(
          data,
          Array.isArray(pid) ? { pids: pid, day, time } : { pid, day, time },
          ignoreId,
        )
      )
        result.push({ day, time });
      if (result.length === 3) break;
    }
  }
  return result;
}
export function makeDraft(data, p, day, parts) {
  return {
    id: crypto.randomUUID(),
    pid: p.id,
    parts:
      parts ||
      (
        templates(p).find(([label]) => label === data.threads?.format) ||
        templates(p)[0]
      ).slice(1),
    ...(slots(data, p.id, day)[0] || { day, time: "" }),
  };
}

// Suggest distinct times within this selection without reserving real calendar slots.
export function batchDrafts(data, items) {
  const plan = { ...data, posts: [...data.posts] };
  const selected = new Set(data.drafts.flatMap(productIds));
  const drafts = [];
  for (const p of items) {
    if (selected.has(p.id)) continue;
    selected.add(p.id);
    const draft = makeDraft(plan, p, data.day);
    drafts.push(draft);
    if (draft.time) plan.posts.push({ ...draft, state: 1 });
  }
  return drafts;
}
