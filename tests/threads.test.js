import test from "node:test";
import assert from "node:assert/strict";
import {
  seed,
  loadWorkspace,
  storage,
  renderParts,
  lengthOf,
  slots,
  conflict,
  batchDrafts,
  offset,
} from "../src/data.js";

test("only the final part carries the affiliate details", () => {
  const p = seed().products[0];
  const [opening, last] = renderParts(p, [" 🎧 ", " Detail "]);
  assert.equal(opening, "🎧");
  assert.equal(lengthOf(opening), 1);
  assert.ok(last.includes(p.url));
  assert.ok(last.includes("Rp349.000"));
  assert.ok(last.includes("Tautan afiliasi"));
});

test("suggestions skip the past, occupied hours and the daily limit", () => {
  const data = seed();
  const first = slots(data, 0, data.day);
  assert.equal(first.length, 3);
  assert.equal(first[0].time, "20:30");
  assert.ok(conflict(data, { pid: 0, day: data.day, time: data.now }));
  assert.ok(conflict(data, { pid: 0, day: data.day, time: "17:30" }));
  data.posts.push({ ...first[0], pid: 0, state: 1, id: 50 });
  assert.ok(slots(data, 1, data.day).every((s) => s.day > data.day));
  data.posts.at(-1).state = 3;
  assert.equal(conflict(data, { pid: 1, ...first[0] }), "");
});

test("same product waits 24 hours in either direction except when moving its own post", () => {
  const data = seed();
  const post = data.posts.find((i) => i.time === "17:30");
  assert.equal(conflict(data, post, post.id), "");
  assert.ok(
    conflict(data, { ...post, time: "17:29", day: offset(data.day, 1) }),
  );
  assert.equal(conflict(data, { ...post, day: offset(data.day, 1) }), "");
  assert.ok(conflict(data, { pid: 7, day: data.day, time: "21:00" }));
});

test("batch skips existing drafts, proposes distinct times and never publishes", () => {
  const data = seed();
  data.drafts = [{ pid: 0, parts: ["edited"] }];
  const before = structuredClone(data);
  const result = batchDrafts(data, [...data.products, data.products[1]]);
  assert.equal(result.length, data.products.length - 1);
  assert.ok(result.every((d) => d.pid !== 0 && d.time && !conflict(data, d)));
  assert.equal(new Set(result.map((d) => d.day + d.time)).size, result.length);
  assert.deepEqual(data, before);
});

test("legacy import retains only Threads and subsequent loads prefer the new workspace", () => {
  const old = {
    ...seed(),
    posts: [
      { ch: 0, text: "Keep" },
      { ch: 1, text: "Skip" },
    ],
    paused: [true, false],
    draft: { targets: [1, 0], texts: ["Edited", "Skip"], pid: 1 },
  };
  const store = new Map([["thales:demo-v1", JSON.stringify(old)]]);
  const input = { getItem: (k) => store.get(k) ?? null };
  const migrated = loadWorkspace(input);
  assert.deepEqual(migrated.posts, [{ parts: ["Keep"] }]);
  assert.deepEqual(migrated.drafts[0].parts, ["Edited"]);
  assert.equal(migrated.paused, true);
  assert.equal(store.get("thales:demo-v1"), JSON.stringify(old));
  store.set(storage, JSON.stringify(seed()));
  assert.deepEqual(loadWorkspace(input), seed());
});
