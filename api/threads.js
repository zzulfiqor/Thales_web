import {
  checkShopeeAffiliate,
  shopeeConnectionState,
} from "../server/shopeeAffiliate.js";
import {
  aiAvailable,
  readCaptionRequest,
  suggestCaption,
} from "../server/workersAi.js";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

const RETURN = "/#akun-threads";
const stateCookie = "__Host-thales-oauth",
  sessionCookie = "__Host-thales-threads-";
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
function seal(account, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(
      JSON.stringify({ ...account, until: Date.now() + lifetime * 1000 }),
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
    return payload.until > Date.now() ? payload : null;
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
  const shopee = params.has("shopee");
  if (req.method === "POST" && !shopee && params.has("disconnect")) {
    const id = params.get("disconnect");
    if (!validId(id)) return json({ error: "account" }, 400);
    res.setHeader("Set-Cookie", cookie(sessionCookie + id, "", 0));
    return redirect(RETURN + "?login=closed");
  }
  if (!enabled) {
    if (shopee)
      return json(
        { status: shopeeConnectionState(new Map(), process.env) },
        req.method === "POST" ? 403 : 200,
      );
    if (req.method === "POST" && params.has("caption"))
      return json({ error: "unavailable" }, 503);
    if (req.method === "POST" || params.has("code") || params.has("error"))
      return redirect(RETURN + "?login=disabled");
    return json({ enabled: false });
  }
  const key = createHash("sha256")
    .update("thales:threads:session:" + app + ":" + secret)
    .digest();
  if (req.method === "POST" && !shopee && !params.has("caption")) {
    if (!params.has("connect")) return json({ error: "action" }, 400);
    const state = randomBytes(32).toString("hex");
    res.setHeader("Set-Cookie", cookie(stateCookie, state, 600));
    const query = new URLSearchParams({
      client_id: app,
      redirect_uri: redirectUri,
      scope: "threads_basic,threads_manage_insights",
      response_type: "code",
      state,
    });
    return redirect("https://threads.com/oauth/authorize?" + query);
  }
  if (
    !shopee &&
    req.method === "GET" &&
    (params.has("code") || params.has("error"))
  ) {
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
      const token = result.access_token;
      const profile = await request("v1.0/me?fields=id,username", auth(token));
      const id = String(profile.id);
      if (!validId(id) || !profile.username)
        throw new Error("Missing identity");
      const username = profile.username.toLowerCase();
      res.setHeader("Set-Cookie", [
        clear,
        cookie(
          sessionCookie + id,
          seal({ token, id, username }, key),
          lifetime,
        ),
      ]);
      return redirect(RETURN + "?login=ok");
    } catch {
      return redirect(RETURN + "?login=failed");
    }
  }
  const sessions = new Map();
  for (const part of (req.headers.cookie || "").split(/;\s*/)) {
    if (!part.startsWith(sessionCookie)) continue;
    const [name, value] = part.split("=");
    const id = name.slice(sessionCookie.length);
    if (!validId(id)) continue;
    const account = unseal(value, key);
    if (account?.id === id) sessions.set(id, account);
  }
  if (shopee) {
    const status = shopeeConnectionState(sessions, process.env);
    if (req.method === "GET" || status !== "ready")
      return json({ status }, req.method === "GET" ? 200 : 403);
    try {
      return json({ status: await checkShopeeAffiliate(process.env) });
    } catch {
      return json({ status: "unavailable" }, 502);
    }
  }
  const aiEnabled = aiAvailable(sessions, process.env);
  if (req.method === "POST") {
    if (!aiEnabled) return json({ error: "unavailable" }, 403);
    let input;
    try {
      input = readCaptionRequest(req.body);
    } catch {
      return json({ error: "body" }, 400);
    }
    if (!input) return json({ error: "body" }, 400);
    try {
      return json({ parts: await suggestCaption(input, process.env) });
    } catch {
      return json({ error: "unavailable" }, 502);
    }
  }
  if (!params.has("stats"))
    return json({
      enabled: true,
      ...(aiEnabled && { aiEnabled }),
      accounts: Array.from(sessions.values(), ({ id, username }) => ({
        id,
        username,
      })),
    });
  const account = sessions.get(params.get("stats"));
  if (!account) return json({ error: "session" }, 401);
  try {
    const posts = await insights(account.token);
    return json({ posts });
  } catch {
    return json({ error: "unavailable" }, 502);
  }
}

const validId = (id) => /^\d{1,30}$/.test(id);
const auth = (token) => ({ headers: { Authorization: "Bearer " + token } });
const metrics = ["views", "likes", "replies", "reposts", "quotes"];
async function insights(token) {
  const options = auth(token);
  const { data } = await request(
    "v1.0/me/threads?fields=id,text,timestamp,permalink&limit=10",
    options,
  );
  if (!Array.isArray(data)) throw new Error("Missing posts");
  return Promise.all(
    data
      .slice(0, 10)
      .filter((post) => validId(post.id))
      .map(async (post) => {
        const { id, text, timestamp, permalink } = post;
        const link = /^https:\/\/(?:www\.)?threads\.(?:net|com)\//i.test(
          permalink,
        )
          ? permalink
          : null;
        const counts = Object.fromEntries(metrics.map((m) => [m, null]));
        try {
          const result = await request(
            "v1.0/" + id + "/insights?metric=" + metrics.join(","),
            options,
          );
          for (const row of result.data) {
            const value = row.values?.[0]?.value ?? row.total_value?.value;
            if (
              metrics.includes(row.name) &&
              Number.isSafeInteger(value) &&
              value >= 0
            )
              counts[row.name] = value;
          }
        } catch {
          // Keep the published post visible even when its metrics are inaccessible.
        }
        return { id, text, timestamp, link, ...counts };
      }),
  );
}
