import { searchThreads, verifyTarget } from "../server/radar.js";
import { configured, connect, disconnect, publications, radarStates } from "../server/publish.js";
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

// Only the same-origin function can decrypt this short-lived session.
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
    if (enabled) {
      const sessionKey = createHash("sha256")
        .update("thales:threads:session:" + app + ":" + secret).digest();
      const session = unseal(read(req,sessionCookie + id),sessionKey);
      try {
        if (session?.id === id) await disconnect(session);
      } catch {
        return redirect(RETURN + "?login=disconnect_failed");
      }
    }
    res.setHeader("Set-Cookie", cookie(sessionCookie + id, "", 0));
    return redirect(RETURN + "?login=closed");
  }
  if (params.has("publication") && !enabled) return json({error:"session"},401);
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
  if (req.method === "POST" && !shopee && !params.has("caption") && !params.has("publication")) {
    if (!params.has("connect")) return json({ error: "action" }, 400);
    const radar = params.has("radar") && configured();
    const state = (radar ? "radar-" : "") + randomBytes(32).toString("hex");
    res.setHeader("Set-Cookie", cookie(stateCookie, state, 600));
    const query = new URLSearchParams({
      client_id: app,
      redirect_uri: redirectUri,
      scope: configured()
        ? "threads_basic,threads_manage_insights,threads_content_publish" +
          (radar ? ",threads_keyword_search,threads_manage_replies" : "")
        : "threads_basic,threads_manage_insights",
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
      const generation = await connect(id, username, token);
      res.setHeader("Set-Cookie", [
        clear,
        cookie(
          sessionCookie + id,
          seal({ token, id, username, generation, radar: state.startsWith("radar-") }, key),
          lifetime,
        ),
      ]);
      return redirect(state.startsWith("radar-") ? "/#radar" : RETURN + "?login=ok");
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
  if (params.has("publication")) {
    if (req.method !== "POST" || !req.headers["content-type"]?.startsWith("application/json"))
      return json({error:"invalid"},400);
    try {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      if (!body || typeof body.account !== "string") return json({error:"invalid"},400);
      const session = sessions.get(body.account);
      if (body.action === "search") {
        const hits = await searchThreads(session, body, data => seal(data, key));
        return json({ hits: await radarStates(session, hits) });
      }
      if (body.action === "reply" || body.action === "suggest") {
        const target = verifyTarget(session, body, unseal(body.ticket,key));
        if (body.action === "suggest") {
          if (!aiAvailable(new Map([[session.id,session]]), process.env)) return json({error:"ai"},403);
          const { text, product } = body;
          if (typeof text !== "string" || text.length > 3000 ||
              typeof product !== "string" || product.length > 160) return json({error:"invalid"},400);
          return json({ suggestions: await suggestCaption({text,product,count:3},process.env,true) });
        }
        return json(await publications(session, {...body, action:"submit"},target));
      }
      return json(await publications(session,body));
    } catch (e) {
      const statuses = {target:403,permission:403,quota:429,search:502,session:401, invalid:400, date:400, changed:409, scheduler:503};
      return Object.hasOwn(statuses,e.message)
        ? json({error:e.message},statuses[e.message]) : json({error:"unavailable"},503);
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
      publishing: configured(),
      accounts: Array.from(sessions.values(), ({ id, username, generation, radar }) => ({
        radar: Boolean(radar && generation),
        radarAI: aiEnabled && id === process.env.THALES_OWNER_THREADS_ID,
        publish: Boolean(generation),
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
