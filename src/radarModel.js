const ignore = new Set("dan atau yang buat untuk dari bisa item produk ada ini itu sama dengan apa dong lagi aku kamu yg kalau buatnya pakai nya lebih aja banget cari nyari minta rekomendasi rekomend bagus murah butuh spill".split(" "));
const tokens = (s) => new Set((s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
  .filter(w => w.length > 2 && !ignore.has(w)));
const buying = /\b(rekomendasi(?:in)?|rekomen|saran|spill|cari|nyari|butuh|beli|budget|bujet|mending|worth it|linknya|linknya mana)\b/i;
const selling = /\b(afiliasi|affiliate|checkout|gratis ongkir|link di bio|diskon|promo)\b/i;

export function analyze(hit, products, now = Date.now()) {
  const words = tokens(hit.text);
  const intent = buying.test(hit.text) && !selling.test(hit.text);
  const recent = now - Date.parse(hit.timestamp) < 86400000;
  const matches = products.filter(p => !p.removed).map(p => {
    const title = tokens(p.name), category = tokens(p.cat || "");
    const shared = [...title].filter(w => words.has(w));
    const cat = [...category].some(w => words.has(w));
    const rank = shared.length * 3 + Number(cat);
    return { product:p, rank, shared };
  }).filter(x=>x.rank).sort((a,b)=>b.rank-a.rank);
  const best = matches[0];
  const priority = Number(intent)*4 + Number(recent) + Math.min(5,best?.rank || 0);
  return { ...hit, matches, intent, recent, priority,
    opportunity: !hit.state && intent && recent && Boolean(best?.shared.length) };
}

export function suggestions(product, intent) {
  const result = intent ? [
    "Kisaran budget kamu berapa? Biar lebih gampang milih yang sesuai.",
    "Buat dipakai sehari-hari atau ada kebutuhan khusus yang paling penting?",
  ] : [
    "Bagian mana yang paling berkesan buat kamu?",
    "Menarik, boleh cerita lebih lanjut soal itu?",
  ];
  if (product) result.push("Kalau masih cari alternatif, " + product.name +
    " bisa masuk daftar pertimbangan. Ada fitur yang wajib ada?");
  return result;
}

export function affiliateLink(p) {
  try {
    const u = new URL(p.url);
    return u.protocol === "https:" && !u.username && !u.password &&
      !u.hostname.endsWith(".invalid") ? p.url : "";
  } catch { return ""; }
}
export function compose(text, link) {
  return text.trim() + (link ? "\n\nTautan afiliasi · " + link : "");
}
