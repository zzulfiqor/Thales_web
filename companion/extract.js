/* Shared pure helpers and DOM adapter. Read rendered products only. */
(() => {
  'use strict';
  const text = (s, n = 180) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
  function productIdentity(href) {
    try {
      const u = new URL(href);
      if (u.protocol !== 'https:' || u.port || !['shopee.co.id', 'www.shopee.co.id', 'affiliate.shopee.co.id'].includes(u.hostname) || u.username || u.password) return null;
      if (u.hostname === 'affiliate.shopee.co.id') {
        const offer = u.pathname.match(/^\/offer\/product_offer\/(\d{1,20})\/?$/);
        if (offer) return {
          key: `shopee-offer-${offer[1]}`,
          productUrl: `https://affiliate.shopee.co.id/offer/product_offer/${offer[1]}`,
        };
      }
      const ids = u.pathname.match(/(?:\/product\/|\/i\.)(\d+)[/.](\d+)(?:$|\/)/) || u.pathname.match(/-i\.(\d+)\.(\d+)(?:$|\/)/);
      if (!ids || ids[1].length > 20 || ids[2].length > 20) return null;
      return { key: `shopee-${ids[1]}-${ids[2]}`, productUrl: `https://shopee.co.id/product/${ids[1]}/${ids[2]}` };
    } catch { return null; }
  }
  function imageUrl(href) {
    try {
      const u = new URL(href);
      if (u.protocol !== 'https:' || u.port || u.username || u.password || !/(^|\.)(susercontent\.com|shopee\.co\.id)$/.test(u.hostname)) return '';
      return u.href.slice(0, 500);
    } catch { return ''; }
  }
  function affiliateUrl(href) {
    try {
      const u = new URL(href);
      return u.protocol === 'https:' && !u.port && !u.username && !u.password && ['s.shopee.co.id', 'shope.ee'].includes(u.hostname) && u.pathname.length > 1 && u.href.length <= 250 ? u.href : '';
    } catch { return ''; }
  }
  function metrics(raw) {
    const s = text(raw, 1600);
    const priceText = s.match(/Rp\s*([\d.]+)(?:,(\d{2}))?/i);
    const price = priceText ? Number(priceText[1].replace(/\./g, '')) : null;
    const rate = s.match(/(?:komisi|commission)\s*(?:hingga|up to|maks\.?|:)?\s*(\d+(?:[.,]\d+)?)\s*%/i) || s.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:komisi|commission)/i);
    const fee = rate ? Number(rate[1].replace(',', '.')) : null;
    const ratingMatch = s.match(/(?:rating|penilaian)\s*:?\s*([0-5](?:[.,]\d+)?)/i);
    const rating = ratingMatch ? Number(ratingMatch[1].replace(',', '.')) : null;
    const soldMatch = s.match(/(\d[\d.,]*)\s*(rb|ribu|k|jt|juta)?\s*(?:\+\s*)?(?:terjual|sold)/i);
    let sold = null;
    if (soldMatch) {
      const unit = soldMatch[2]?.toLowerCase();
      const scale = /^(jt|juta)$/.test(unit) ? 1e6 : unit ? 1e3 : 1;
      const amount = unit ? soldMatch[1].replace(',', '.') : soldMatch[1].replace(/\./g, '');
      sold = Math.round(Number(amount) * scale);
    }
    return { price: Number.isSafeInteger(price) && price > 0 && price < 1e12 ? price : null, fee: fee !== null && fee >= 0 && fee <= 100 ? fee : null, rating: rating !== null && rating >= 0 && rating <= 5 ? rating : null, sold: Number.isSafeInteger(sold) && sold >= 0 ? sold : null };
  }
  function visible(el) {
    return !!el?.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
  }
  function extract(doc, now = new Date().toISOString()) {
    const results = new Map();
    for (const link of [...doc.querySelectorAll('a[href]')].slice(0, 3000)) {
      if (results.size >= 100) break;
      const id = productIdentity(link.href);
      if (!id || !visible(link)) continue;
      // Select the nearest individual card with price; never read the whole dashboard.
      let card = link;
      for (let i = 0; i < 6 && card.parentElement; i++) {
        if (/Rp\s*\d/i.test(card.innerText || '')) break;
        const parent = card.parentElement;
        if (['BODY', 'MAIN', 'HTML'].includes(parent.tagName)) break;
        const identities = new Set([...parent.querySelectorAll('a[href]')].map(a => productIdentity(a.href)?.key).filter(Boolean));
        if (identities.size > 1) break;
        card = parent;
      }
      const contents = text(card.innerText, 1600);
      const facts = metrics(contents);
      const img = [...card.querySelectorAll('img')].find(i => visible(i) && imageUrl(i.currentSrc || i.src));
      const named = card.querySelector('[data-product-name], [class*="product-name" i], [class*="productName"], [class*="item-name" i]');
      const name = [named?.innerText, link.getAttribute('title'), img?.alt, link.innerText?.split(/Rp\s*\d/i)[0], contents.split(/Rp\s*\d/i)[0]].map(s => text(s, 180)).find(s => s.length >= 4 && !/^(lihat|salin|bagikan|link|produk|Rp\s*\d)/i.test(s) && !/^https?:/i.test(s));
      if (!name || facts.price === null) continue;
      const share = [...card.querySelectorAll('a[href]')].find(a => visible(a) && /afiliasi|affiliate|komisi/i.test(a.innerText || a.title || '') && affiliateUrl(a.href));
      const item = { ...id, name, ...facts, image: imageUrl(img?.currentSrc || img?.src), affiliateUrl: affiliateUrl(share?.href), capturedAt: now };
      if (!results.has(id.key)) results.set(id.key, item);
    }
    return [...results.values()];
  }
  globalThis.ThalesExtract = { productIdentity, imageUrl, affiliateUrl, metrics, extract };
})();
