import { test } from "node:test";
import assert from "node:assert/strict";
import { previewProductRows } from "../src/productImport.js";
import { applyMissingPhotos, productImageUrl } from "../src/productImage.js";

const header = [
  "source_key",
  "title",
  "category",
  "price_idr",
  "affiliate_url",
  "image_url",
];
const short = "https://s.shopee.co.id/sample";
const image = "https://down-id.img.susercontent.com/file/sample.webp";
const row = ["shopee-10-12", "Rak 3 susun", "Perlengkapan kos", 39000, short];

test("preview retains a direct photo or matches a captured photo by stable product reference", () => {
  const recommendations = [{ key: "shopee-99-99", affiliateUrl: short, image }];
  assert.equal(
    previewProductRows([header, [...row, image]], []).added[0].image,
    image,
  );
  assert.equal(
    previewProductRows([header, row], [], recommendations).added[0].image,
    image,
  );
  assert.equal(
    previewProductRows([header, row], [], [{ name: row[1], image }]).added[0]
      .image,
    undefined,
  );
  assert.equal(
    previewProductRows(
      [header, [...row, "https://user:pass@example.com/a.png"]],
      [],
    ).errors.length,
    1,
  );
  assert.equal(productImageUrl("data:image/png;base64,abc"), "");
});

test("reimport fills a missing photo without replacing catalog details or existing photos", () => {
  const existing = {
    id: 701,
    sourceKey: row[0],
    url: short,
    name: "Rak lama",
    price: 42000,
  };
  const pending = previewProductRows([header, [...row, image]], [existing]);
  assert.equal(pending.added.length, 0);
  assert.deepEqual(applyMissingPhotos([existing], pending.photos), [
    { ...existing, image },
  ]);
  const withPhoto = { ...existing, image: "https://example.com/existing.jpg" };
  assert.deepEqual(applyMissingPhotos([withPhoto], pending.photos), [
    withPhoto,
  ]);
  const result = previewProductRows(
    [header, [...row.slice(0, 4), "https://s.shopee.co.id/other", image]],
    [existing],
  );
  assert.equal(result.photos.length, 0);
});
