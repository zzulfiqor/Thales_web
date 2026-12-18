const alarm = "thales-recommendations";
const origin = "https://affiliate.shopee.co.id";
const defaults = {
  target: null,
  enabled: false,
  sharing: false,
  items: [],
  status: "idle",
  lastScan: null,
};
const read = async () => ({
  ...defaults,
  ...((await chrome.storage.local.get("companion")).companion || {}),
});
async function update(patch) {
  const next = { ...(await read()), ...patch };
  await chrome.storage.local.set({ companion: next });
  return next;
}
let busy = false;
let queue = Promise.resolve();
function serial(work) {
  const result = queue.then(work);
  queue = result.catch(() => {});
  return result;
}
async function fingerprint(url) {
  const bytes = new TextEncoder().encode(url.href);
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
async function readVisibleProducts(target) {
  const send = () =>
    chrome.tabs.sendMessage(
      target.tabId,
      {
        type: "capture-recommendations",
        path: target.path,
      },
      { frameId: 0 },
    );
  try {
    return (await send()) || { status: "unavailable" };
  } catch (error) {
    if (!/Receiving end does not exist/i.test(error?.message || "")) {
      return { status: "unavailable" };
    }
  }
  // Content scripts declared in the manifest may be missing from tabs that
  // were already open when the extension was installed or reloaded.
  try {
    const tab = await chrome.tabs.get(target.tabId);
    const url = new URL(tab.url);
    if (
      url.origin !== origin ||
      (await fingerprint(url)) !== target.fingerprint
    )
      return { status: "changed" };
    await chrome.scripting.executeScript({
      target: { tabId: target.tabId, frameIds: [0] },
      files: ["extract.js", "shopee.js"],
    });
    return (await send()) || { status: "unavailable" };
  } catch (error) {
    return {
      status: /cannot access|permission/i.test(error?.message || "")
        ? "permission"
        : "unavailable",
    };
  }
}
async function capture() {
  if (busy) return read();
  busy = true;
  try {
    const s = await read();
    if (!s.target || !s.sharing) return s;
    let response;
    try {
      const tab = await chrome.tabs.get(s.target.tabId);
      const url = new URL(tab.url);
      if (
        url.origin !== origin ||
        url.pathname !== s.target.path ||
        (await fingerprint(url)) !== s.target.fingerprint
      ) {
        response = { status: "changed" };
      }
    } catch {
      response = { status: "changed" };
    }
    if (!response) response = await readVisibleProducts(s.target);
    // Discard the response if the user disabled sharing or switched tabs during capture.
    const current = await read();
    if (
      !current.sharing ||
      current.target?.tabId !== s.target.tabId ||
      current.target?.path !== s.target.path
    )
      return current;
    if (
      [
        "blocked",
        "changed",
        "permission",
        "unavailable",
        "category_offers",
      ].includes(response.status)
    ) {
      await chrome.alarms.clear(alarm);
      return update({ enabled: false, status: response.status });
    }
    if (response.status !== "ok")
      return update({ status: "empty", lastScan: new Date().toISOString() });
    const merged = new Map(
      [...current.items, ...response.items].map((p) => [p.key, p]),
    );
    const items = [...merged.values()]
      .sort((a, b) => b.capturedAt.localeCompare(a.capturedAt))
      .slice(0, 200);
    return update({ items, status: "ok", lastScan: new Date().toISOString() });
  } finally {
    busy = false;
  }
}
chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === alarm)
    serial(async () => {
      const s = await read();
      if (s.enabled && s.sharing) return capture();
    }).catch(console.error);
});
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local
    .setAccessLevel?.({ accessLevel: "TRUSTED_CONTEXTS" })
    .catch(console.error);
});
chrome.runtime.onStartup.addListener(() => {
  serial(async () => {
    await chrome.alarms.clear(alarm);
    await update({ enabled: false, target: null, status: "idle" });
  });
});
chrome.tabs.onRemoved.addListener((id) => {
  serial(async () => {
    const s = await read();
    if (s.target?.tabId === id) {
      await chrome.alarms.clear(alarm);
      await update({ enabled: false, target: null, status: "changed" });
    }
  });
});
function fromThales(sender) {
  try {
    return (
      sender.frameId === 0 &&
      (sender.origin || new URL(sender.url).origin) ===
        "https://thales-web.vercel.app"
    );
  } catch {
    return false;
  }
}

chrome.runtime.onMessage.addListener((m, sender, respond) => {
  if (sender.id !== chrome.runtime.id) return;
  const popup = sender.url === chrome.runtime.getURL("popup.html");
  if (m?.type === "read-recommendations") {
    if (!fromThales(sender)) return;
    // Read the last completed snapshot while a new scan runs in the queue.
    read().then(
      (s) =>
        respond({
          connected: true,
          version: chrome.runtime.getManifest().version,
          enabled: s.enabled,
          status: s.sharing ? s.status : "private",
          lastScan: s.sharing ? s.lastScan : null,
          items: s.sharing ? s.items : [],
        }),
      () => respond({ connected: false, status: "unavailable" }),
    );
    return true;
  }
  if (!popup) return;
  serial(async () => {
    if (m.type === "status") return read();
    if (m.type === "start") {
      if (m.confirmed !== true)
        throw new Error("Konfirmasi izin terlebih dahulu.");
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      const url = new URL(tab?.url || "about:blank");
      if (url.origin !== origin || /login|captcha|verify/i.test(url.pathname))
        throw new Error(
          "Buka tab rekomendasi Shopee Affiliate yang sudah login.",
        );
      await chrome.alarms.clear(alarm);
      const before = await read();
      // Starting a different target clears old offers so different account sessions are not mixed.
      const routeFingerprint = await fingerprint(url);
      const items =
        before.target?.tabId === tab.id &&
        before.target.fingerprint === routeFingerprint
          ? before.items
          : [];
      await update({
        sharing: true,
        enabled: m.auto === true,
        target: {
          tabId: tab.id,
          path: url.pathname,
          fingerprint: routeFingerprint,
        },
        items,
        status: "idle",
      });
      if (m.auto === true)
        await chrome.alarms.create(alarm, {
          delayInMinutes: 30,
          periodInMinutes: 30,
        });
      return capture();
    }
    if (m.type === "stop") {
      await chrome.alarms.clear(alarm);
      return update({ enabled: false, status: "paused", target: null });
    }
    if (m.type === "clear") {
      await chrome.alarms.clear(alarm);
      return update({ ...defaults });
    }
    throw new Error("Permintaan tidak dikenal.");
  }).then(respond, (e) => respond({ error: e.message || "Gagal." }));
  return true;
});
