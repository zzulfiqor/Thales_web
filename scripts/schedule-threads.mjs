// Run once from a trusted terminal after the production worker has been deployed.
const { QSTASH_TOKEN, QSTASH_URL, THREADS_WORKER_SECRET, THREADS_REDIRECT_URI } = process.env;
if (!QSTASH_TOKEN || !(THREADS_WORKER_SECRET?.length >= 32))
  throw new Error("Set QSTASH_TOKEN and THREADS_WORKER_SECRET");
const api = new URL(QSTASH_URL || "https://qstash.upstash.io");
const app = new URL(THREADS_REDIRECT_URI || "https://thales-web.vercel.app/api/threads");
if (!/^https:\/\/qstash(?:-[a-z0-9-]+)?\.upstash\.io$/.test(api.origin) ||
  app.protocol !== "https:" || app.pathname !== "/api/threads")
  throw new Error("Check QSTASH_URL and THREADS_REDIRECT_URI");
const destination = app.origin + "/api/publish";
const response = await fetch(api.origin + "/v2/schedules/" + destination, {
  method:"POST",redirect:"error",
  headers:{
    Authorization:"Bearer "+QSTASH_TOKEN,
    "Upstash-Forward-Authorization":"Bearer "+THREADS_WORKER_SECRET,
    "Upstash-Method":"POST",
    "Upstash-Schedule-Id":"thales-threads-publisher",
    "Upstash-Cron":"* * * * *",
    "Upstash-Retries":"0",
    "Content-Type":"application/json",
  },
  body:"{}",
});
if(!response.ok) throw new Error("QStash returned HTTP " + response.status);
console.log("Scheduled",destination,(await response.json()).scheduleId);
