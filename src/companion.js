// Accept only bounded product snapshots from the extension bridge, never arbitrary URLs or HTML.
const validDate = (v) =>
  typeof v === "string" &&
  Number.isFinite(Date.parse(v)) &&
  Date.parse(v) <= Date.now() + 60000;
export function allowedAffiliateUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" &&
      !u.port &&
      !u.username &&
      !u.password &&
      ["s.shopee.co.id", "shope.ee"].includes(u.hostname) &&
      u.pathname.length > 1 &&
      u.href.length <= 250
      ? u.href
      : "";
  } catch {
    return "";
  }
}
function imageUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" &&
      !u.port &&
      !u.username &&
      !u.password &&
      /(^|\.)(susercontent\.com|shopee\.co\.id)$/.test(u.hostname) &&
      u.href.length <= 500
      ? u.href
      : "";
  } catch {
    return "";
  }
}
const numeric = (v, min, max, integer = false) =>
  typeof v === "number" &&
  Number.isFinite(v) &&
  v >= min &&
  v <= max &&
  (!integer || Number.isSafeInteger(v))
    ? v
    : null;
export function normalizeRecommendations(value) {
  if (!Array.isArray(value)) return [];
  const unique = new Map();
  for (const p of value.slice(0, 200)) {
    if (
      !p ||
      typeof p.key !== "string" ||
      !/^shopee-(?:\d{1,20}|offer)-\d{1,20}$/.test(p.key) ||
      typeof p.name !== "string" ||
      !p.name.trim() ||
      !validDate(p.capturedAt)
    )
      continue;
    const [, shop, item] = p.key.split("-");
    unique.set(p.key, {
      key: p.key,
      name: p.name.trim().slice(0, 180),
      productUrl: shop === "offer"
        ? `https://affiliate.shopee.co.id/offer/product_offer/${item}`
        : `https://shopee.co.id/product/${shop}/${item}`,
      image: imageUrl(p.image),
      affiliateUrl: allowedAffiliateUrl(p.affiliateUrl),
      price: numeric(p.price, 1, 999999999999, true),
      fee: numeric(p.fee, 0, 100),
      rating: numeric(p.rating, 0, 5),
      sold: numeric(p.sold, 0, Number.MAX_SAFE_INTEGER, true),
      capturedAt: p.capturedAt,
    });
  }
  return [...unique.values()].sort(
    (a, b) => Date.parse(b.capturedAt) - Date.parse(a.capturedAt),
  );
}
export function recommendationToProduct(p, values) {
  const name = String(values.name || "").trim();
  const url = allowedAffiliateUrl(values.url);
  const price = Number(values.price),
    fee = Number(values.fee);
  if (
    !name ||
    name.length > 65 ||
    !url ||
    values.price === "" ||
    values.fee === "" ||
    numeric(price, 1, 999999999999, true) === null ||
    numeric(fee, 0, 100) === null
  )
    return null;
  return {
    sourceKey: p.key,
    name,
    cat: "Rekomendasi Shopee",
    price,
    fee,
    url,
    rating: p.rating ?? 0,
    sold: p.sold ?? 0,
    tip: "",
    image: p.image,
    productUrl: p.productUrl,
    source: "shopee-companion",
    capturedAt: p.capturedAt,
    verifiedAt: new Date().toISOString(),
  };
}
export function requestRecommendations(windowObject = window, timeout = 1800) {
  return new Promise((resolve) => {
    const id = crypto.randomUUID();
    let timer;
    let failure = "missing";
    const done = (result) => {
      clearTimeout(timer);
      windowObject.removeEventListener("message", receive);
      resolve(result);
    };
    function receive(e) {
      if (
        e.source !== windowObject ||
        e.origin !== windowObject.location.origin ||
        e.data?.type !== "THALES_COMPANION_RESPONSE" ||
        e.data.id !== id
      )
        return;
      const r = e.data.result;
      if (r?.connected !== true) {
        if (["reload", "unavailable"].includes(r?.status)) failure = r.status;
        return;
      }
      done({
        connected: true,
        version: typeof r.version === "string" ? r.version.slice(0, 20) : null,
        enabled: r.enabled === true,
        status: [
          "idle",
          "ok",
          "empty",
          "category_offers",
          "blocked",
          "changed",
          "paused",
          "private",
          "permission",
          "unavailable",
        ].includes(r.status)
          ? r.status
          : "idle",
        lastScan: validDate(r.lastScan) ? r.lastScan : null,
        items: normalizeRecommendations(r.items),
      });
    }
    windowObject.addEventListener("message", receive);
    timer = setTimeout(
      () => done({ connected: false, status: failure, items: [] }),
      timeout,
    );
    windowObject.postMessage(
      { type: "THALES_COMPANION_REQUEST", id },
      windowObject.location.origin,
    );
  });
}
