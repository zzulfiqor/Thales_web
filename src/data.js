export const channels = ["Threads", "Telegram"];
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
export function caption(p, c, kind = 0) {
  if (kind === 1)
    return (
      p.name +
      " untuk kamu yang suka " +
      (p.cat === "Rumah" ? "menata sudut rumah." : "barang fungsional.") +
      " " +
      p.tip
    );
  return (
    (c
      ? "Pilihan dari Ruang Kos hari ini — " + p.name + ".\n\n"
      : p.name + ". ") + p.tip
  );
}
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
    [6, 0, "15:30", 0],
    [2, 1, "17:30", 1],
    [3, 0, "19:00", 1],
    [1, 1, "20:30", 1],
    [4, 0, "13:00", 2],
    [6, 1, "15:30", 2],
    [5, 1, "10:00", 2],
    [7, 0, "09:30", 1, 1],
    [8, 1, "16:00", 1, 2],
    [2, 0, "11:15", 2, -1],
  ].map(([pid, ch, time, state, n = 0], id) => ({
    id,
    pid,
    ch,
    time,
    state,
    day: offset(day, n),
    text: caption(products[pid], ch),
    ref: state === 2 ? "sim_1830" + id : "",
  }));
  return {
    products,
    posts,
    day,
    now: "16:20",
    saved: [],
    paused: [false, false],
    draft: null,
  };
}
