import { foldGeometry } from "../src/pageTurn.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calendarDates,
  moveMonth,
  freeTimes,
  indexPosts,
} from "../src/calendarModel.js";
import { seed } from "../src/data.js";

test("whole weeks start on Monday and include spillover dates", () => {
  const month = calendarDates("2026-12-17", false);
  assert.equal(month.length, 35);
  assert.equal(month[0], "2026-11-30");
  assert.equal(month.at(-1), "2027-01-03");
  assert.deepEqual(calendarDates("2027-01-02", true), month.slice(-7));
  assert.equal(calendarDates("2026-03-01", false).length, 42);
  assert.equal(calendarDates("2027-02-17", false).length, 28);
});
test("month changes clamp to the last date, including leap years", () => {
  assert.equal(moveMonth("2028-01-31", 1), "2028-02-29");
  assert.equal(moveMonth("2027-03-30", -1), "2027-02-28");
  assert.equal(moveMonth("2027-01-01", -1), "2026-12-01");
  assert.equal(moveMonth("2026-12-31", 1), "2027-01-31");
});
test("timeline stays chronological and excludes cancellations", () => {
  const data = seed(),
    copy = structuredClone(data.posts);
  const days = indexPosts([
    ...data.posts,
    { day: data.day, time: "08:00", state: 3 },
  ]);
  assert.deepEqual(
    days.get(data.day).map((x) => x.time),
    ["13:00", "15:30", "17:30", "19:00"],
  );
  assert.deepEqual(data.posts, copy);
});
test("day shortcuts never suggest the past, another date, occupied hours, full or paused days", () => {
  const data = seed();
  assert.deepEqual(freeTimes(data, data.day), ["20:30", "21:30"]);
  assert.deepEqual(freeTimes(data, "2026-12-16"), []);
  assert.deepEqual(freeTimes({ ...data, paused: true }, data.day), []);
  assert.deepEqual(freeTimes({ ...data, now: "21:31" }, data.day), []);
  data.posts.push({ day: data.day, time: "20:30", pid: 0, id: 99, state: 1 });
  assert.deepEqual(freeTimes(data, data.day), []);
  data.posts.at(-1).state = 3;
  assert.deepEqual(freeTimes(data, data.day), ["20:30", "21:30"]);
});

test("a turning page peels from the right corner and closes at the binding", () => {
  for (const [w, h] of [
    [320, 250],
    [390, 358],
    [648, 430],
    [648, 503],
  ]) {
    let last = foldGeometry(w, h, 0);
    assert.ok(last.left > h);
    assert.equal(last.right, h);
    for (let step = 1; step <= 100; step++) {
      const fold = foldGeometry(w, h, step / 100);
      assert.ok(fold.left <= last.left && fold.right <= last.right);
      assert.ok(fold.right <= fold.left);
      const [a, b, c, d, tx, ty] = fold.reflection;
      assert.ok(a * d - b * c < 0);
      // Mirroring must leave both ends of the crease anchored.
      for (const [x, y] of [
        [0, fold.left],
        [w, fold.right],
      ]) {
        assert.ok(Math.abs(a * x + c * y + tx - x) < 1e-6);
        assert.ok(Math.abs(b * x + d * y + ty - y) < 1e-6);
      }
      last = fold;
    }
    assert.equal(last.left, 0);
    assert.equal(last.right, 0);
  }
});
