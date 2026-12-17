import { useState, useEffect } from "react";
export function useThreads(url, revision = 0) {
  const [response, save] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(url, { cache: "no-store", signal: controller.signal })
      .then(async (r) => {
        if (!r.headers.get("content-type")?.includes("application/json"))
          return url === "/api/threads" ? { enabled: false } : { error: true };
        const result = await r.json();
        return r.ok ? result : { error: result.error || true };
      })
      .then((value) => {
        if (!controller.signal.aborted) save({ url, revision, value });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          save({ url, revision, value: { error: true } });
      });
    return () => controller.abort();
  }, [url, revision]);
  return response?.url === url && response.revision === revision
    ? response.value
    : null;
}
