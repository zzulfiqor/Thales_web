export const status = ["Perlu dicek", "Direncanakan", "Dikonfirmasi", "Dibatalkan"];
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
  (p.url && !p.url.startsWith("https://example.invalid/")
    ? " · " + p.url + "\n\nTautan afiliasi. Saya bisa menerima komisi dari pembelianmu."
    : "");

const wib = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit",
  day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function currentTime(date = new Date()) {
  const { year, month, day, hour, minute } = Object.fromEntries(
    wib.formatToParts(date).map(({ type, value }) => [type, value]),
  );
  return { day: [year, month, day].join("-"), now: hour + ":" + minute };
}

export function refreshPlans(workspace, { day, now }) {
  const due = (p) => p.state === 1 && p.day + p.time <= day + now;
  if (!workspace.posts.some(due)) return workspace;
  return {
    ...workspace,
    posts: workspace.posts.map((p) => due(p) ? { ...p, state: 0 } : p),
  };
}

export function prepareWorkspace(input) {
  const { paused, day, now, ...workspace } = clearDemoProducts(input);
  // Legacy local confirmations are not evidence of publication.
  const posts = workspace.posts.map((p) =>
    p.state === 2 && (!p.ref || String(p.ref).startsWith("sim_"))
      ? { ...p, state: 0, ref: "" }
      : p
  );
  return refreshPlans({ ...workspace, posts }, currentTime());
}
export function seed() {
  return {
    products: [],
    posts: [],
    saved: [],
    drafts: [],
  };
}

// The catalog is shared. Keep references for content owned by any account.
export function removeProducts(workspace, ids) {
  const selected = new Set(ids);
  const linked = new Set([...workspace.drafts, ...workspace.posts].flatMap(productIds));
  return {
    ...workspace,
    saved: workspace.saved.filter((id) => !selected.has(id)),
    products: workspace.products.flatMap((p) => {
      if (!selected.has(p.id) && !p.removed) return [p];
      return linked.has(p.id) ? [{ ...p, removed: true }] : [];
    }),
  };
}

export function clearDemoProducts(workspace) {
  // Manual products can also use example.invalid, but never these seed URLs and IDs.
  const ids = new Set(workspace.products.filter(({ id, url }) =>
    Number.isInteger(id) && id >= 0 && id < 9 &&
    url === "https://example.invalid/p/" + (id + 1)
  ).map((p) => p.id));
  if (!ids.size) return workspace;
  const originalPosts = [
    "Meja kos mulai penuh? Coba pindahkan buku dan kabel ke rak kecil ini.",
    "Sudut baca terasa terlalu dingin? Coba lampu dengan cahaya hangat.",
    "Meja kerja cuma selebar 80 cm? Cek ukuran keyboard sebelum membeli.",
    "Satu speaker untuk meja kerja dan balkon.",
    "Ritual kopi pagi dengan dua alat sederhana.",
    "Kamera kecil untuk mengabadikan perjalanan.",
    "Isi tas harian untuk ke kampus."
  ];
  const posts = workspace.posts.filter((post) =>
    !ids.has(post.pid) || post.handle || post.pids || post.productSnapshot ||
    post.parts[0] !== originalPosts[post.id] ||
    post.parts.length !== (post.id === 2 ? 2 : 1) ||
    (post.id === 2 && post.parts[1] !== "Layout ringkas menyisakan lebih banyak ruang untuk mouse.")
  );
  return removeProducts({ ...workspace, posts }, ids);
}

export const storage = "thales:threads-v2";
export function loadWorkspace(store) {
  const current = store.getItem(storage);
  if (current) return JSON.parse(current);
  const prior = JSON.parse(store.getItem("thales:demo-v1"));
  if (!prior) return seed();
  const { products, saved, day, now, posts, draft } = prior;
  // Keep only the original Threads destination (index zero). Do not change the old workspace.
  return {
    products,
    saved,
    day,
    now,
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
    return "Pilih waktu setelah waktu saat ini (WIB).";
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
