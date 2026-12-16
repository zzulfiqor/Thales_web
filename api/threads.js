import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

const RETURN = "/#akun-threads";
const stateCookie = "__Host-thales-oauth",
  sessionCookie = "__Host-thales-threads";
const lifetime = 3600;
const cookie = (key, value, ttl) =>
  key +
  "=" +
  value +
  "; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=" +
  ttl;
const read = (req, key) =>
  (req.headers.cookie || "")
    .split(/;\s*/)
    .find((c) => c.startsWith(key + "="))
    ?.slice(key.length + 1);

// Only the same-origin function can decrypt this short-lived, read-only session.
function seal(token, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(
      JSON.stringify({ token, until: Date.now() + lifetime * 1000 }),
    ),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString(
    "base64url",
  );
}
function unseal(value, key) {
  try {
    const bytes = Buffer.from(value, "base64url");
    const cipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12));
    cipher.setAuthTag(bytes.subarray(12, 28));
    const payload = JSON.parse(
      Buffer.concat([
        cipher.update(bytes.subarray(28)),
        cipher.final(),
      ]).toString("utf8"),
    );
    return payload.until > Date.now() ? payload.token : null;
  } catch {
    return null;
  }
}
async function request(path, options) {
  const result = await fetch("https://graph.threads.net/" + path, {
    ...options,
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
  if (!result.ok) throw new Error("Threads unavailable");
  return result.json();
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Content-Type-Options", "nosniff");
  function json(data, status = 200) {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(data));
  }
  function redirect(target) {
    res.statusCode = 303;
    res.setHeader("Location", target);
    res.end();
  }
  const app = process.env.THREADS_APP_ID,
    secret = process.env.THREADS_APP_SECRET;
  const redirectUri =
    process.env.THREADS_REDIRECT_URI ||
    "https://thales-web.vercel.app/api/threads";
  let callback;
  try {
    callback = new URL(redirectUri);
  } catch {
    return json({ enabled: false });
  }
  const params = new URL(req.url, callback.origin).searchParams;
  const enabled = Boolean(
    app &&
    secret &&
    callback.protocol === "https:" &&
    callback.host === req.headers.host &&
    callback.pathname === "/api/threads" &&
    !callback.search &&
    !callback.hash,
  );
  if (req.method !== "GET" && req.method !== "POST")
    return json({ error: "method" }, 405);
  if (req.method === "POST" && req.headers.origin !== callback.origin)
    return json({ error: "origin" }, 403);
  if (req.method === "POST" && params.has("disconnect")) {
    res.setHeader("Set-Cookie", [
      cookie(sessionCookie, "", 0),
      cookie(stateCookie, "", 0),
    ]);
    return redirect(RETURN + "?login=closed");
  }
  if (!enabled) {
    if (req.method === "POST" || params.has("code") || params.has("error"))
      return redirect(RETURN + "?login=disabled");
    return json({ enabled: false });
  }
  const key = createHash("sha256")
    .update("thales:threads:session:" + app + ":" + secret)
    .digest();
  if (req.method === "POST") {
    if (!params.has("connect")) return json({ error: "action" }, 400);
    const state = randomBytes(32).toString("hex");
    res.setHeader("Set-Cookie", cookie(stateCookie, state, 600));
    const query = new URLSearchParams({
      client_id: app,
      redirect_uri: redirectUri,
      scope: "threads_basic",
      response_type: "code",
      state,
    });
    return redirect("https://threads.com/oauth/authorize?" + query);
  }
  if (params.has("code") || params.has("error")) {
    const state = read(req, stateCookie);
    const clear = cookie(stateCookie, "", 0);
    res.setHeader("Set-Cookie", clear);
    if (!state || params.get("state") !== state)
      return redirect(RETURN + "?login=invalid");
    if (params.has("error") || !params.get("code"))
      return redirect(RETURN + "?login=cancelled");
    try {
      const result = await request("oauth/access_token", {
        method: "POST",
        body: new URLSearchParams({
          client_id: app,
          client_secret: secret,
          grant_type: "authorization_code",
          redirect_uri: redirectUri,
          code: params.get("code"),
        }),
      });
      if (!result.access_token) throw new Error("No token");
      res.setHeader("Set-Cookie", [
        clear,
        cookie(sessionCookie, seal(result.access_token, key), lifetime),
      ]);
      return redirect(RETURN + "?login=ok");
    } catch {
      return redirect(RETURN + "?login=failed");
    }
  }
  const session = read(req, sessionCookie);
  if (!session) return json({ enabled: true });
  const token = unseal(session, key);
  if (!token) {
    res.setHeader("Set-Cookie", cookie(sessionCookie, "", 0));
    return json({ enabled: true, expired: true });
  }
  try {
    const profile = await request("v1.0/me?fields=id,username", {
      headers: { Authorization: "Bearer " + token },
    });
    if (!profile.username) throw new Error("Missing handle");
    return json({ enabled: true, username: profile.username });
  } catch {
    return json({ enabled: true, unavailable: true });
  }
}
