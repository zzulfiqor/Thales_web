/* Only the production Thales origin may read the explicitly shared product cache. */
if (
  location.origin === "https://thales-web.vercel.app" &&
  window === window.top
) {
  window.addEventListener("message", async (e) => {
    if (
      e.source !== window ||
      e.origin !== location.origin ||
      e.data?.type !== "THALES_COMPANION_REQUEST" ||
      typeof e.data.id !== "string" ||
      e.data.id.length > 100
    )
      return;
    try {
      const result = await chrome.runtime.sendMessage({
        type: "read-recommendations",
      });
      window.postMessage(
        { type: "THALES_COMPANION_RESPONSE", id: e.data.id, result },
        location.origin,
      );
    } catch {
      window.postMessage(
        {
          type: "THALES_COMPANION_RESPONSE",
          id: e.data.id,
          result: { connected: false, status: "reload" },
        },
        location.origin,
      );
    }
  });
}
