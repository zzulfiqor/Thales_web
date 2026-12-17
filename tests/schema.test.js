import { test } from "node:test";
import assert from "node:assert/strict";
import { conflict, entryTexts, makeSeries, seed } from "../src/data.js";
import { readProductFile, previewProductRows } from "../src/productImport.js";
import {
  aiAvailable,
  readCaptionRequest,
  suggestCaption,
} from "../server/workersAi.js";

test("preview checks required fields and skips invalid or duplicate catalog records", async () => {
  const csv =
    "source_key,title,category,price_idr,affiliate_url,commission_bps\r\n" +
    'rak-01,"Rak, 3 susun",Rumah,39000,https://shopee.co.id/rak,250\r\n' +
    "rak-02,Dobel,Rumah,43000,https://shopee.co.id/rak,250\r\n" +
    "rak-03,Tautan salah,Rumah,43000,https://user:pass@shopee.co.id/rak,250\r\n";
  const rows = await readProductFile({
    name: "produk.csv",
    size: csv.length,
    text: async () => csv,
  });
  const result = previewProductRows(rows, []);
  assert.equal(result.added[0].name, "Rak, 3 susun");
  assert.equal(result.added[0].fee, 2.5);
  assert.equal(result.errors[0].row, 4);
  assert.equal(result.duplicates, 1);
  assert.equal(previewProductRows(rows, result.added).added.length, 0);
  await assert.rejects(
    readProductFile({ name: "produk.csv", size: 2 * 1024 * 1024 }),
    /1 MB/,
  );
});

test("every reply has its own facts, approval snapshot, and product cooldown", () => {
  const data = seed();
  data.posts = [];
  const products = data.products.slice(0, 2);
  const series = makeSeries(data, products);
  assert.equal(series.parts.length, 3);
  const approved = {
    ...series,
    state: 1,
    productSnapshot: structuredClone(products),
  };
  const texts = entryTexts(data, approved);
  assert.doesNotMatch(texts[0], /https:/);
  assert.ok(texts[1].includes(products[0].url));
  assert.ok(texts[2].includes(products[1].url));
  assert.ok(texts[2].includes("Tautan afiliasi"));
  data.products[0].price += 1000;
  assert.deepEqual(entryTexts(data, approved), texts);
  data.posts.push(approved);
  assert.match(
    conflict(data, { pid: products[1].id, day: series.day, time: "21:30" }),
    /jeda 24 jam/,
  );
});

test("Workers AI requires the configured owner and rejects output with links", async (t) => {
  const env = {
    CLOUDFLARE_ACCOUNT_ID: "a".repeat(32),
    CLOUDFLARE_AI_TOKEN: "token-tiruan",
    THALES_OWNER_THREADS_ID: "52",
  };
  assert.equal(aiAvailable(new Map([["51", {}]]), env), false);
  assert.equal(aiAvailable(new Map([["52", {}]]), env), true);
  const input = readCaptionRequest({
    product: { name: "Rak", cat: "Rumah", tip: "3 susun", url: "hidden" },
    count: 1,
  });
  assert.deepEqual(input, {
    product: { name: "Rak", cat: "Rumah", tip: "3 susun" },
    count: 1,
  });
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.match(url, /^https:\/\/api\.cloudflare\.com\/client\/v4\//);
    assert.doesNotMatch(options.body, /hidden|token-tiruan/);
    return Response.json({
      result: { response: '["Beli di https://example.com"]' },
    });
  });
  await assert.rejects(suggestCaption(input, env), /Invalid model output/);
});
