import { createHash } from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import {
  accountChanges,
  accountView,
  editAccount,
  migrateAccounts,
  addAccounts,
  selectAccount,
  activeHandle,
  postHandle,
  parseHandle,
} from "../src/account.js";
import { seed, batchDrafts, makeDraft } from "../src/data.js";
import { totals, sentPosts } from "../src/stats.js";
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
    SHOPEE_AFFILIATE_APP_ID: "",
    SHOPEE_AFFILIATE_APP_SECRET: "",
    THALES_OWNER_THREADS_ID: "",
  };
  assert.equal(JSON.parse((await invoke()).body).enabled, false);
  assert.deepEqual(JSON.parse((await invoke("?shopee")).body), {
    status: "unconfigured",
  });
  process.env.THREADS_APP_ID = "123";
  process.env.THREADS_APP_SECRET = "mock-app-secret";
  let denyShopee = false;
  const mock = t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url === "https://open-api.affiliate.shopee.co.id/graphql") {
      const header = options.headers.Authorization;
      const timestamp = header.match(/Timestamp=(\d+)/)[1];
      const signature = createHash("sha256")
        .update("990" + timestamp + options.body + "shopee-mock-secret")
        .digest("hex");
      assert.equal(
        header,
        "SHA256 Credential=990, Timestamp=" +
          timestamp +
          ", Signature=" +
          signature,
      );
      assert.match(options.body, /productOfferV2\(page: 1, limit: 1\)/);
      assert.doesNotMatch(options.body, /shopee-mock-secret/);
      return Response.json(
        denyShopee
          ? { errors: [{ message: "private error" }] }
          : {
              data: {
                productOfferV2: { nodes: [{ productName: "private product" }] },
              },
            },
      );
    }
    if (url.endsWith("/oauth/access_token")) {
      if (options.body.get("code") === "second")
        return Response.json({ access_token: "second-token" });
      assert.equal(options.body.get("code"), "demo-code");
      return Response.json({ access_token: "mock-access-token" });
    }
    if (options.headers.Authorization === "Bearer second-token") {
      if (url.includes("/me/threads?"))
        return Response.json({
          data: [
            {
              id: "142",
              text: "Kopi",
              permalink: "javascript:noop",
              secret: "private",
            },
            { id: "143", text: "Dua" },
          ],
        });
      if (url.includes("142/insights?"))
        return Response.json({
          data: [
            { name: "views", values: [{ value: 0 }] },
            { name: "likes", values: [{ value: 8 }] },
          ],
        });
      if (url.includes("143/insights?"))
        return new Response(null, { status: 403 });
      return Response.json({ id: "431", username: "second" });
    }
    assert.equal(options.headers.Authorization, "Bearer mock-access-token");
    return Response.json({ id: "200", username: "kopi.pagi" });
  });
  assert.equal(
    (await invoke("?connect", "POST", "", "https://example.org")).statusCode,
    403,
  );
  const auth = await invoke("?connect", "POST");
  const url = new URL(auth.headers.Location);
  assert.equal(url.origin, "https://threads.com");
  assert.equal(
    url.searchParams.get("scope"),
    "threads_basic,threads_manage_insights",
  );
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
    accounts: [{ id: "200", username: "kopi.pagi" }],
  });
  assert.deepEqual(
    JSON.parse((await invoke("", "GET", session + "abc")).body).accounts,
    [],
  );
  assert.equal((await invoke("?stats=431", "GET", session)).statusCode, 401);
  const next = await invoke("?connect", "POST", session);
  const state = new URL(next.headers.Location).searchParams.get("state");
  const result = await invoke(
    "?code=second&state=" + state,
    "GET",
    next.headers["Set-Cookie"].split(";")[0] + "; " + session,
  );
  const second = result.headers["Set-Cookie"][1].split(";")[0];
  const both = session + "; " + second;
  assert.deepEqual(
    JSON.parse((await invoke("", "GET", both)).body).accounts.map(
      (a) => a.username,
    ),
    ["kopi.pagi", "second"],
  );
  const report = await invoke("?stats=431", "GET", both);
  assert.equal(report.statusCode, 200);
  assert.doesNotMatch(report.body, /private|token|javascript/);
  const { posts } = JSON.parse(report.body);
  assert.equal(posts[0].views, 0);
  assert.equal(posts[0].likes, 8);
  assert.equal(posts[0].replies, null);
  assert.equal(posts[1].views, null);
  assert.equal(totals(posts).likes, null);
  assert.equal(totals(posts.slice(0, 1)).views, 0);
  process.env.SHOPEE_AFFILIATE_APP_ID = "990";
  process.env.SHOPEE_AFFILIATE_APP_SECRET = "shopee-mock-secret";
  process.env.THALES_OWNER_THREADS_ID = "200";
  const beforeShopee = mock.mock.calls.length;
  assert.deepEqual(JSON.parse((await invoke("?shopee", "GET", session)).body), {
    status: "ready",
  });
  assert.deepEqual(JSON.parse((await invoke("?shopee", "GET", second)).body), {
    status: "owner_required",
  });
  assert.equal((await invoke("?shopee", "POST", second)).statusCode, 403);
  assert.equal(
    (await invoke("?shopee", "POST", session, "https://example.org"))
      .statusCode,
    403,
  );
  assert.equal(mock.mock.calls.length, beforeShopee);
  assert.deepEqual(
    JSON.parse((await invoke("?shopee", "POST", session)).body),
    { status: "connected" },
  );
  denyShopee = true;
  assert.deepEqual(
    JSON.parse((await invoke("?shopee", "POST", session)).body),
    { status: "rejected" },
  );

  const disconnected = await invoke("?disconnect=431", "POST", both);
  assert.match(disconnected.headers["Set-Cookie"], /threads-431=.*Max-Age=0/);
  assert.equal(
    (await invoke("?disconnect=431", "POST", both, "https://example.org"))
      .statusCode,
    403,
  );
  assert.equal(
    (
      await invoke(
        "?stats=431",
        "GET",
        second.replace("threads-431", "threads-200"),
      )
    ).statusCode,
    401,
  );
});

test("bulk add, migrate, switch and edit without changing another account's timeline", () => {
  const data = seed();
  data.threads = { handle: "kopi" };
  data.drafts = [makeDraft(data, data.products[0], data.day)];
  const old = migrateAccounts(data);
  assert.deepEqual(old.threads.handles, ["kopi", "ruangkos"]);
  assert.ok(addAccounts(old, "a,b,@!!!").error);
  const { workspace } = addAccounts(
    old,
    "@Pagi,@Kopi,https://threads.com/@Sore\n@Pagi",
  );
  assert.deepEqual(workspace.threads.handles, [
    "kopi",
    "ruangkos",
    "pagi",
    "sore",
  ]);
  const next = selectAccount(workspace, "sore");
  assert.equal(accountView(next).drafts.length, 0);
  const edited = editAccount(next, (v) => ({
    ...v,
    paused: true,
    now: "18:10",
    drafts: [makeDraft(v, v.products[2], v.day)],
  }));
  const back = selectAccount(edited, "kopi");
  assert.equal(accountView(back).drafts[0].pid, 0);
  assert.equal(back.now, data.now);
  assert.equal(back.paused, false);
  assert.equal(sentPosts(accountView(back)).length, 0);
  assert.equal(
    sentPosts(accountView(selectAccount(back, "ruangkos"))).length,
    2,
  );
  assert.equal(accountView(selectAccount(back, "sore")).drafts[0].pid, 2);
  assert.equal(selectAccount(back, "sore").paused, true);
});
