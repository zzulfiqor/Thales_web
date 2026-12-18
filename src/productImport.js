import Papa from "papaparse";
import { companionImages, productImageUrl } from "./productImage.js";

const required = [
  "source_key",
  "title",
  "category",
  "price_idr",
  "affiliate_url",
];
const example = `source_key,title,category,price_idr,affiliate_url,rating,sold,commission_bps,verified_at,image_url
contoh-rak,Rak 3 susun,Perlengkapan kos,39000,https://example.invalid/rak,4.5,500,500,,`;
export const templateUrl =
  "data:text/csv;charset=utf-8," + encodeURIComponent(example);

export async function readProductFile(file) {
  if (!file.size || file.size > 1024 * 1024)
    throw new Error("Pilih berkas dengan ukuran maksimal 1 MB.");
  const ext = file.name.toLowerCase().split(".").at(-1);
  if (ext === "xlsx") {
    const { default: readXlsxFile } = await import("read-excel-file");
    return readXlsxFile(file);
  }
  if (ext !== "csv") throw new Error("Pilih berkas CSV atau Excel (.xlsx).");
  const result = Papa.parse(await file.text(), { skipEmptyLines: "greedy" });
  if (result.errors.some((error) => error.code !== "UndetectableDelimiter"))
    throw new Error(
      "Struktur CSV bermasalah. Periksa pemisah dan tanda kutip.",
    );
  return result.data;
}

function validate(row) {
  const {
    source_key,
    title,
    category,
    price_idr,
    affiliate_url,
    rating,
    sold,
    commission_bps,
    verified_at,
    image_url,
  } = row;
  if (required.some((key) => !row[key]))
    return "Isi kunci produk, judul, kategori, harga, dan tautan.";
  if (source_key.length > 80 || title.length > 65 || category.length > 60)
    return "Kunci produk, judul, atau kategori melebihi batas panjang.";
  const number = (value, min, max, integer) =>
    /^\d+(?:\.\d+)?$/.test(value) &&
    Number.isFinite(+value) &&
    +value >= min &&
    +value <= max &&
    (!integer || Number.isSafeInteger(+value));
  if (!number(price_idr, 1, 999999999999, true))
    return "Harga harus berupa rupiah utuh tanpa pemisah ribuan.";
  if (rating && !number(rating, 0, 5, false)) return "Rating harus 0–5.";
  if (sold && !number(sold, 0, Number.MAX_SAFE_INTEGER, true))
    return "Jumlah terjual harus berupa bilangan bulat nonnegatif.";
  if (commission_bps && !number(commission_bps, 0, 10000, true))
    return "Komisi harus 0–10.000 basis poin.";
  let link;
  try {
    link = new URL(affiliate_url);
  } catch {
    return "Tautan afiliasi tidak valid.";
  }
  if (link.protocol !== "https:" || link.username || link.password)
    return "Gunakan tautan HTTPS tanpa kredensial.";
  if (lengthOfUrl(link) > 250) return "Tautan afiliasi maksimal 250 karakter.";
  if (
    verified_at &&
    (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(verified_at) ||
      !Number.isFinite(Date.parse(verified_at)) ||
      Date.parse(verified_at) > Date.now())
  )
    return "Waktu verifikasi harus dalam format ISO dan tidak di masa depan.";
  const image = image_url ? productImageUrl(image_url) : "";
  if (image_url && !image)
    return "URL foto harus berupa tautan HTTPS tanpa kredensial.";
  return {
    ...(image && { image }),
    sourceKey: source_key,
    name: title,
    cat: category,
    price: +price_idr,
    url: link.href,
    rating: +rating || 0,
    sold: +sold || 0,
    fee: (+commission_bps || 0) / 100,
    tip: (row.notes || "").slice(0, 170),
    verifiedAt: verified_at || null,
  };
}
const lengthOfUrl = (url) => Array.from(url.href).length;

export function previewProductRows(rows, current, recommendations = []) {
  if (rows.length < 2 || rows.length > 501)
    throw new Error("Berkas harus memuat satu header dan 1–500 baris produk.");
  const columns = rows[0].map((cell) =>
    String(cell ?? "")
      .trim()
      .toLowerCase(),
  );
  if (
    !required.every((key) => columns.includes(key)) ||
    new Set(columns.filter(Boolean)).size !== columns.filter(Boolean).length
  )
    throw new Error("Header tidak cocok. Gunakan kolom yang ada di template.");
  const keys = new Map(
    current.filter((p) => p.sourceKey).map((p) => [p.sourceKey, p]),
  );
  const urls = new Map(current.map((p) => [p.url, p]));
  const images = companionImages(recommendations);
  const photos = new Map();
  const added = [],
    errors = [];
  let duplicates = 0;
  rows.slice(1).forEach((cells, index) => {
    if (!cells.some((cell) => String(cell ?? "").trim())) return;
    const row = Object.fromEntries(
      columns.map((col, i) => {
        const cell = cells[i];
        return [
          col,
          cell instanceof Date ? cell.toISOString() : String(cell ?? "").trim(),
        ];
      }),
    );
    const product = validate(row);
    if (typeof product === "string") {
      errors.push({ row: index + 2, reason: product });
      return;
    }
    const image =
      product.image || images.get(product.sourceKey) || images.get(product.url);
    if (image) product.image = image;
    const byKey = keys.get(product.sourceKey);
    const byUrl = urls.get(product.url);
    const existing = byKey || byUrl;
    if (existing) {
      // A duplicate may supply a missing photo only when it still points to the same product URL.
      if (
        existing.id != null &&
        existing.url === product.url &&
        (!byKey || !byUrl || byKey === byUrl) &&
        !existing.image &&
        image &&
        !photos.has(existing.id)
      ) {
        photos.set(existing.id, {
          id: existing.id,
          sourceKey: existing.sourceKey,
          url: existing.url,
          image,
        });
      } else duplicates++;
      return;
    }
    keys.set(product.sourceKey, product);
    urls.set(product.url, product);
    added.push(product);
  });
  return { added, errors, duplicates, photos: [...photos.values()] };
}
