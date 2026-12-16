import { offset, slots } from "./data.js";

const atNoon = (day) => new Date(day + "T12:00:00Z");
const weekday = (day) => (atNoon(day).getUTCDay() + 6) % 7;
export function moveMonth(day, step) {
  const target = atNoon(day);
  const wanted = target.getUTCDate();
  target.setUTCMonth(target.getUTCMonth() + step + 1, 0);
  target.setUTCDate(Math.min(wanted, target.getUTCDate()));
  return target.toISOString().slice(0, 10);
}

export function calendarDates(day, weekly) {
  const start = weekly ? day : day.slice(0, 8) + "01";
  const monday = offset(start, -weekday(start));
  const count = weekly
    ? 7
    : Math.ceil(
        (weekday(start) + Number(offset(moveMonth(start, 1), -1).slice(-2))) /
          7,
      ) * 7;
  return Array.from({ length: count }, (_, i) => offset(monday, i));
}

export function indexPosts(posts) {
  const days = new Map();
  for (const item of posts) {
    if (item.state === 3) continue;
    if (!days.has(item.day)) days.set(item.day, []);
    days.get(item.day).push(item);
  }
  for (const items of days.values())
    items.sort((a, b) => a.time.localeCompare(b.time));
  return days;
}

// These are suggestions for the day. A product's own cooldown is checked in the editor.
export function freeTimes(data, day) {
  if (day < data.day || data.paused) return [];
  return slots(data, null, day)
    .filter((s) => s.day === day)
    .map((s) => s.time);
}
