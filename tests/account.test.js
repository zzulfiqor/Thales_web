import test from "node:test";
import assert from "node:assert/strict";
import {
  accountChanges,
  activeHandle,
  postHandle,
  parseHandle,
} from "../src/account.js";
import { seed, batchDrafts, makeDraft } from "../src/data.js";
import handler from "../api/threads.js";

test("normalize profile handles and reject unrelated links", () => {
  for (const input of [
    "@Kopi.Pagi",
    "kopi.pagi",
    "https://www.threads.com/@Kopi.Pagi?x=1",
    "threads.net/@kopi.pagi/",
  ])
    assert.equal(parseHandle(input), "kopi.pagi");
  for (const input of [
    "",
    "@",
    "..test",
    "a b",
    "www.threads.com/@test/post/id",
    "https://example.org/@user",
    "z".repeat(31),
  ])
    assert.equal(parseHandle(input), "");
});
test("new settings preserve existing captions, queued identities and history", () => {
  const old = seed();
  old.drafts = [makeDraft(old, old.products[0], old.day, ["Teks lama"])];
  const next = accountChanges(old, {
    handle: "@kopi.pagi",
    name: " Senja ",
    format: "Seri",
  });
  assert.equal(activeHandle(next), "kopi.pagi");
  assert.equal(next.name, "Senja");
  assert.equal(postHandle(next.posts[0]), "ruangkos");
  assert.equal(postHandle({ handle: "tes" }), "tes");
  assert.deepEqual(next.drafts[0].parts, ["Teks lama"]);
  assert.ok(
    batchDrafts(next, next.products.slice(1, 4)).every(
      (d) => d.parts.length === 2,
    ),
  );
  assert.equal(
    accountChanges(old, { handle: "", name: "Senja", format: "Seri" }),
    null,
  );
});
function invoke(
  path = "",
  method = "GET",
  cookie = "",
  origin = "https://thales-web.vercel.app",
) {
  const req = {
    method,
    url: "/api/threads" + path,
    headers: { host: "thales-web.vercel.app", origin, cookie },
  };
  const res = {
    headers: {},
    setHeader(k, v) {
      this.headers[k] = v;
    },
    end(text) {
      this.body = text;
    },
  };
  return handler(req, res).then(() => res);
}
test("Threads login is opt-in, checks state and never returns the token as profile data", async (t) => {
  const original = process.env;
  t.after(() => {
    process.env = original;
  });
  process.env = {
    ...original,
    THREADS_APP_ID: "",
    THREADS_APP_SECRET: "",
    THREADS_REDIRECT_URI: "",
  };
  assert.equal(JSON.parse((await invoke()).body).enabled, false);
  process.env.THREADS_APP_ID = "123";
  process.env.THREADS_APP_SECRET = "mock-app-secret";
  const mock = t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url.endsWith("/oauth/access_token")) {
      assert.equal(options.body.get("code"), "demo-code");
      return Response.json({ access_token: "mock-access-token" });
    }
    assert.equal(options.headers.Authorization, "Bearer mock-access-token");
    return Response.json({ username: "kopi.pagi" });
  });
  assert.equal(
    (await invoke("?connect", "POST", "", "https://example.org")).statusCode,
    403,
  );
  const auth = await invoke("?connect", "POST");
  const url = new URL(auth.headers.Location);
  assert.equal(url.origin, "https://threads.com");
  assert.equal(url.searchParams.get("scope"), "threads_basic");
  assert.equal(
    url.searchParams.get("redirect_uri"),
    "https://thales-web.vercel.app/api/threads",
  );
  const cookie = auth.headers["Set-Cookie"].split(";")[0];
  assert.equal(
    (await invoke("?code=abc&state=bad", "GET", cookie)).headers.Location,
    "/#akun-threads?login=invalid",
  );
  assert.equal(mock.mock.calls.length, 0);
  const callback = await invoke(
    "?code=demo-code&state=" + url.searchParams.get("state"),
    "GET",
    cookie,
  );
  assert.equal(callback.headers.Location, "/#akun-threads?login=ok");
  const encrypted = callback.headers["Set-Cookie"][1];
  assert.match(encrypted, /HttpOnly/);
  assert.doesNotMatch(encrypted, /mock-access-token/);
  const session = encrypted.split(";")[0];
  const profile = await invoke("", "GET", session);
  assert.deepEqual(JSON.parse(profile.body), {
    enabled: true,
    username: "kopi.pagi",
  });
  assert.equal(
    JSON.parse((await invoke("", "GET", session + "abc")).body).expired,
    true,
  );
  const disconnected = await invoke("?disconnect", "POST", session);
  assert.ok(
    disconnected.headers["Set-Cookie"].every((c) => c.includes("Max-Age=0")),
  );
});
