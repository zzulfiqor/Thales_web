/* Passive DOM reader. No navigation, network calls, login or clicks. */
if (!globalThis.ThalesAffiliateReaderInstalled) {
  globalThis.ThalesAffiliateReaderInstalled = true;
  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (
      sender.id !== chrome.runtime.id ||
      message?.type !== "capture-recommendations"
    )
      return;
    if (
      location.origin !== "https://affiliate.shopee.co.id" ||
      location.pathname !== message.path
    )
      return respond({ status: "changed" });
    const pageTitle = document.title || "";
    const blocked =
      /login|masuk akun|captcha|security verification|verifikasi keamanan/i.test(
        pageTitle,
      ) ||
      !!document.querySelector(
        'input[type="password"], iframe[src*="captcha" i]',
      );
    if (blocked) return respond({ status: "blocked" });
    const items = ThalesExtract.extract(document);
    respond({ status: items.length ? "ok" : "empty", items });
  });
}
