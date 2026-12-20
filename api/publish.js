import { timingSafeEqual } from "node:crypto";
import { configured, tick } from "../server/publish.js";

// QStash forwards the bearer credential. No job IDs or text are accepted here.
export default async function worker(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const secret = process.env.THREADS_WORKER_SECRET;
  const got = Buffer.from(req.headers.authorization || "");
  const expected = Buffer.from("Bearer " + secret);
  if (req.method !== "POST" || !secret || secret.length < 32 ||
      got.length !== expected.length || !timingSafeEqual(got,expected)) {
    res.statusCode = 403;
    return res.end();
  }
  try {
    if (!configured()) throw new Error();
    await tick();
    res.statusCode = 204;
  } catch {
    res.statusCode = 503;
  }
  res.end();
}
