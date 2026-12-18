import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const script = readFileSync(
  new URL("../companion/background.js", import.meta.url),
  "utf8",
);
const sourceScript = readFileSync(
  new URL("../companion/shopee.js", import.meta.url),
  "utf8",
);
const manifest = JSON.parse(
  readFileSync(new URL("../companion/manifest.json", import.meta.url), "utf8"),
);
const popup = { id: "thales", url: "chrome-extension://thales/popup.html" };
const web = {
  id: "thales",
  url: "https://thales-web.vercel.app/#produk",
  frameId: 0,
};
const sourceUrl = "https://affiliate.shopee.co.id/offer/product_offer";
const product = {
  key: "shopee-2-8",
  name: "Rak",
  capturedAt: "2026-12-18T06:00:00Z",
};

function harness({
  injectError,
  redirect,
  isBlocked = false,
  categoryOffers = false,
} = {}) {
  let saved,
    listener,
    injected = 0,
    sends = 0,
    gets = 0;
  const tab = { id: 41, url: sourceUrl };
  const noop = { addListener() {} };
  const chrome = {
    runtime: {
      id: "thales",
      onInstalled: noop,
      onStartup: noop,
      onMessage: {
        addListener(fn) {
          listener = fn;
        },
      },
      getURL: (path) => "chrome-extension://thales/" + path,
      getManifest: () => manifest,
    },
    storage: {
      local: {
        get: async () => ({ companion: saved }),
        set: async ({ companion }) => {
          saved = companion;
        },
      },
    },
    alarms: { onAlarm: noop, clear: async () => {}, create: async () => {} },
    tabs: {
      onRemoved: noop,
      query: async () => [tab],
      get: async () => ({ ...tab, url: (++gets >= 2 && redirect) || tab.url }),
      sendMessage: async (id, msg, options) => {
        sends++;
        assert.equal(id, tab.id);
        assert.equal(msg.path, "/offer/product_offer");
        assert.equal(options.frameId, 0);
        if (!injected)
          throw new Error(
            "Could not establish connection. Receiving end does not exist.",
          );
        return isBlocked
          ? { status: "blocked" }
          : categoryOffers
            ? { status: "category_offers" }
            : { status: "ok", items: [product] };
      },
    },
    scripting: {
      executeScript: async ({ target, files }) => {
        assert.equal(target.tabId, tab.id);
        assert.deepEqual(Array.from(target.frameIds), [0]);
        assert.deepEqual(Array.from(files), ["extract.js", "shopee.js"]);
        if (injectError) throw new Error(injectError);
        injected++;
      },
    },
  };
  runInNewContext(script, { chrome, URL, TextEncoder, crypto, console });
  return {
    call: (input, sender = popup) =>
      new Promise((resolve) => {
        if (listener(input, sender, resolve) !== true) resolve(null);
      }),
    counts: () => ({ sends, injected }),
  };
}

test("an already-open Shopee tab recovers its reader and Thales sees the cached results", async () => {
  const { call, counts } = harness();
  assert.equal(
    (await call({ type: "read-recommendations" }, web)).status,
    "private",
  );
  const scan = await call({ type: "start", confirmed: true, auto: false });
  assert.equal(scan.status, "ok");
  assert.deepEqual(counts(), { sends: 2, injected: 1 });
  const result = await call({ type: "read-recommendations" }, web);
  assert.equal(result.version, manifest.version);
  assert.equal(result.items[0].key, product.key);
  assert.equal(
    await call({ type: "read-recommendations" }, { ...web, origin: "null" }),
    null,
  );
  assert.equal(
    await call({ type: "read-recommendations" }, { ...web, frameId: 2 }),
    null,
  );
  await call({ type: "clear" });
  assert.equal(
    (await call({ type: "read-recommendations" }, web)).status,
    "private",
  );
});

test("recovery stops on a changed tab, blocked page or unavailable site access", async () => {
  for (const [setup, status] of [
    [{ redirect: "https://example.org/" }, "changed"],
    [{ isBlocked: true }, "blocked"],
    [{ categoryOffers: true }, "category_offers"],
    [{ injectError: "Cannot access contents of URL" }, "permission"],
  ]) {
    const { call, counts } = harness(setup);
    const result = await call({ type: "start", confirmed: true, auto: true });
    assert.equal(result.status, status);
    assert.equal(result.enabled, false);
    assert.equal(result.items.length, 0);
    if (["changed", "permission"].includes(status))
      assert.equal(counts().injected, 0);
  }
});

test("installing the Shopee reader twice does not duplicate its listener", () => {
  let listeners = 0;
  const context = {
    chrome: { runtime: { onMessage: { addListener: () => listeners++ } } },
  };
  runInNewContext(sourceScript, context);
  runInNewContext(sourceScript, context);
  assert.equal(listeners, 1);
});

test("a Shopee offer table is distinguished from an empty product list", () => {
  let listener;
  let matchesCategoryTable = true;
  let products = [];
  const source = "https://affiliate.shopee.co.id";
  runInNewContext(sourceScript, {
    chrome: {
      runtime: {
        id: "thales",
        onMessage: {
          addListener(fn) {
            listener = fn;
          },
        },
      },
    },
    location: { origin: source, pathname: "/offer/shopee_offer" },
    document: {
      title: "Shopee Affiliate Program",
      querySelector(selector) {
        return selector.startsWith(".shopee-offer-panel ") &&
          matchesCategoryTable
          ? {}
          : null;
      },
    },
    ThalesExtract: { extract: () => products },
  });
  const scan = () => {
    let result;
    listener(
      { type: "capture-recommendations", path: "/offer/shopee_offer" },
      { id: "thales" },
      (r) => {
        result = r;
      },
    );
    return result.status;
  };
  assert.equal(scan(), "category_offers");
  products = [product];
  assert.equal(scan(), "ok");
  products = [];
  matchesCategoryTable = false;
  assert.equal(scan(), "empty");
});
