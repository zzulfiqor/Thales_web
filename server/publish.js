import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const env = process.env;
const iso = (ms = Date.now()) => new Date(ms).toISOString();
const minute = 60000, day = 1440 * minute;
const validId = (id) => typeof id === "string" && /^\d{1,30}$/.test(id);
export const configured = () => Boolean(
  env.SUPABASE_URL?.startsWith("https://") && env.SUPABASE_SECRET_KEY &&
  /^[a-f0-9]{64}$/i.test(env.THREADS_TOKEN_KEY || "") &&
  env.THREADS_APP_SECRET && env.THREADS_APP_ID
);
const allowed = (id) => validId(id) &&
  (env.THREADS_PUBLISH_IDS || env.THALES_OWNER_THREADS_ID || "").split(",").map(s => s.trim()).includes(id);

function fail(code) { throw new Error(code); }
async function db(table, query = {}, method = "GET", data, prefer = "") {
  const key = env.SUPABASE_SECRET_KEY;
  const headers = { apikey: key, "Content-Type": "application/json",
    Prefer: "return=representation" + (prefer ? "," + prefer : "") };
  if (!key.startsWith("sb_secret_")) headers.Authorization = "Bearer " + key;
  const url = new URL("/rest/v1/thales_" + table, env.SUPABASE_URL);
  url.search = new URLSearchParams(query);
  const r = await fetch(url, { method, headers, body: JSON.stringify(data),
    signal: AbortSignal.timeout(5000), redirect: "error" });
  if (!r.ok) fail("storage");
  return r.json();
}

async function graph(path, token, fields) {
  const response = await fetch("https://graph.threads.net/" + path, {
    method: fields ? "POST" : "GET",
    headers: token ? { Authorization: "Bearer " + token } : {},
    body: fields ? new URLSearchParams(fields) : undefined,
    redirect: "error", signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) fail(response.status === 429 ? "quota" :
    response.status >= 500 ? "temporary" : "meta");
  return response.json();
}

function credential(id, token, ttl) {
  if (!token || !Number.isFinite(ttl) || ttl <= 0) fail("token");
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", Buffer.from(env.THREADS_TOKEN_KEY,"hex"),iv);
  c.setAAD(Buffer.from(id));
  const encrypted = Buffer.concat([c.update(token), c.final()]);
  return { credential: Buffer.concat([iv,c.getAuthTag(),encrypted]).toString("base64"),
    expires_at: iso(Date.now() + ttl * 1000), updated_at: iso() };
}

export async function connect(id, username, shortToken) {
  if (!configured() || !allowed(id)) return null;
  const query = new URLSearchParams({ grant_type:"th_exchange_token",
    client_secret:env.THREADS_APP_SECRET, access_token:shortToken });
  const t = await graph("access_token?" + query);
  const [row] = await db("connections", { on_conflict:"account_id" }, "POST", {
    account_id:id, username, ...credential(id,t.access_token,t.expires_in),
  }, "resolution=merge-duplicates");
  return row.generation;
}

async function tokenFor(row) {
  const id = row.account_id;
  const b = Buffer.from(row.credential,"base64");
  const c = createDecipheriv("aes-256-gcm", Buffer.from(env.THREADS_TOKEN_KEY,"hex"),b.subarray(0,12));
  c.setAAD(Buffer.from(id));
  c.setAuthTag(b.subarray(12,28));
  const token = Buffer.concat([c.update(b.subarray(28)),c.final()]).toString();
  const left = Date.parse(row.expires_at) - Date.now();
  if (left <= 0) fail("token");
  if (left > 7*day || Date.now()-Date.parse(row.updated_at) < day) return token;
  const t = await graph("refresh_access_token?" + new URLSearchParams({
    grant_type:"th_refresh_token",access_token:token }));
  const saved = await db("connections",{account_id:"eq."+id,generation:"eq."+row.generation,
    updated_at:"eq."+row.updated_at},"PATCH",credential(id,t.access_token,t.expires_in));
  if (!saved.length) fail("changed");
  return t.access_token;
}

export async function disconnect(session) {
  if (!session?.generation) return;
  const where = {account_id:"eq."+session.id, generation:"eq."+session.generation};
  await db("connections",where,"DELETE");
  await db("publications",{...where,state:"in.(queued,processing)"},"PATCH",
    {state:"cancelled",issue:"disconnect",updated_at:iso()});
}

const eq = (j) => ({id:"eq."+j.id, revision:"eq."+j.revision, state:"eq."+j.state});
async function move(j,state,fields = {}) {
  const [next] = await db("publications",eq(j),"PATCH",
    {...fields,state,updated_at:iso(),revision:j.revision+1});
  return next;
}
const replyTarget = (j) => /^radar_([0-9]{1,30})$/.exec(j.request_id)?.[1];
const publicJob = (j) => ({id:j.id, replyTo:replyTarget(j), state:j.state, at:j.scheduled_at, published:j.published,
  count:j.parts.length, title:j.parts[0].slice(0,110), issue:j.issue});

export async function deliver(j, retryEnabled = true) {
  // Only the worker winning the conditional PATCH may contact Meta.
  if (j.state !== "queued" || Date.parse(j.due_at)>Date.now()) return j;
  let job = await move(j,"processing");
  if (!job) return null;
  try {
    const id = job.account_id;
    const [row] = await db("connections",{account_id:"eq."+id,generation:"eq."+job.generation});
    if (!row || !allowed(id)) return move(job,"cancelled",{issue:"disconnect"});
    const token = await tokenFor(row);
    const base = "v1.0/" + id;
    const limit = await graph(base+"/threads_publishing_limit?fields=quota_usage,config",token);
    const quota = limit.data?.[0];
    const parent = job.published.at(-1) || replyTarget(job);
    if (!parent && quota && quota.quota_usage >= quota.config?.quota_total) fail("quota");
    const container = job.container_id ? {id:job.container_id} : await graph(base+"/threads",token,{
      media_type:"TEXT",text:job.parts[job.published.length],...(parent && {reply_to_id:parent}),
    });
    if (!validId(container.id)) fail("meta");
    const info = await graph("v1.0/"+container.id+"?fields=status",token);
    if (info.status === "IN_PROGRESS" && retryEnabled && job.attempts < 5) {
      return move(job,"queued",{container_id:container.id,attempts:job.attempts+1,due_at:iso(Date.now()+minute)});
    }
    if (info.status === "PUBLISHED") return move(job,"review",{issue:"check_threads"});
    if (info.status !== "FINISHED") fail("meta");
    // Once publication starts an ambiguous response must never trigger a second send.
    const locked = await move(job,"publishing",{container_id:container.id});
    if (!locked) return null;
    job = locked;
    const result = await graph(base+"/threads_publish",token,{creation_id:container.id});
    if (!validId(result.id)) fail("meta");
    const published = [...job.published,result.id];
    return await move(job,published.length===job.parts.length ? "sent" : "queued",
      {published,container_id:null,due_at:iso(),attempts:0,issue:null});
  } catch (e) {
    if (job.state === "publishing") return move(job,"review",{issue:"check_threads"});
    const attempts = job.attempts + 1;
    const retry = retryEnabled && attempts < 4 && !["meta","token"].includes(e.message);
    const issue = ["meta","token","quota"].includes(e.message) ? e.message : "temporary";
    return move(job,retry ? "queued" : "failed",
      {issue,attempts,due_at:iso(Date.now()+minute * (issue==="quota" ? 15 : 2**attempts))});
  }
}

export async function tick() {
  await db("scheduler",{on_conflict:"id"},"POST",{id:1,seen_at:iso()},"resolution=merge-duplicates");
  // A crashed worker may have already sent a request. Never blindly replay it.
  await db("publications",{state:"in.(processing,publishing)",updated_at:"lt."+iso(Date.now()-10*minute)},
    "PATCH",{state:"review",issue:"check_threads",updated_at:iso()});
  const rows = await db("publications",{state:"eq.queued",due_at:"lte."+iso(),order:"due_at.asc",limit:5});
  const results = await Promise.allSettled(rows.map(row => deliver(row)));
  if (results.some(r=>r.status==="rejected")) fail("worker");
  return rows.length;
}

export async function ready() {
  if (!configured() || !(env.THREADS_WORKER_SECRET?.length >= 32)) return false;
  const [heartbeat] = await db("scheduler",{id:"eq.1"});
  return Boolean(heartbeat && Date.parse(heartbeat.seen_at)>Date.now()-3*minute);
}

export function validParts(parts) {
  return Array.isArray(parts) && parts.length>0 && parts.length<=25 &&
    parts.every(p=>typeof p==="string" && p.trim() && Array.from(p).length<=500 &&
      !/https?:\/\/example\.invalid\b/i.test(p));
}

async function connection(session) {
  if (!configured() || !session?.generation || !allowed(session.id)) fail("session");
  const where = {account_id:"eq."+session.id};
  const [row] = await db("connections",{...where,generation:"eq."+session.generation});
  if (!row || row.username!==session.username || Date.parse(row.expires_at)<=Date.now()) fail("session");
  return {where,row};
}

export async function radarStates(session, hits) {
  const {where} = await connection(session);
  if (!hits.length) return [];
  const jobs = await db("publications", {
    ...where, select:"request_id,state",
    request_id:"in.(" + hits.map(h => "radar_" + h.id).join(",") + ")",
  });
  const states = new Map(jobs.map(j => [replyTarget(j), j.state]));
  return hits.map(hit => ({...hit, state: states.get(hit.id) || null}));
}

export async function publications(session, body, verifiedTarget = null) {
  const {where,row} = await connection(session);
  if (verifiedTarget !== null) {
    if (!validId(verifiedTarget) || !session.radar || body.action !== "submit" ||
        body.mode !== "now" || body.parts?.length !== 1) fail("invalid");
    body = {...body,requestId:"radar_" + verifiedTarget};
  } else if (String(body.requestId).startsWith("radar_")) fail("invalid");
  if (body.action==="list") {
    const jobs = await db("publications",{...where,order:"updated_at.desc",limit:100});
    return {jobs:jobs.map(publicJob),ready:await ready()};
  }
  if (body.action==="cancel") {
    if (!/^[a-f0-9-]{36}$/.test(body.id)) fail("invalid");
    const [job] = await db("publications",{...where,id:"eq."+body.id,state:"eq.queued"},"PATCH",
      {state:"cancelled",updated_at:iso()});
    if (!job) fail("changed");
    return {job:publicJob(job)};
  }
  if (body.action!=="submit" || body.approved!==true || body.username!==session.username ||
      typeof body.requestId!=="string" || !/^[\w-]{1,100}$/.test(body.requestId) ||
      !validParts(body.parts) || !["now","schedule"].includes(body.mode)) fail("invalid");
  const now = body.mode==="now";
  const at = now ? Date.now() : Date.parse(body.at);
  if (!Number.isFinite(at) || (!now && at<=Date.now()) || at>=Date.parse(row.expires_at)) fail("date");
  const online = await ready();
  if (!online && (!now || body.parts.length > 1)) fail("scheduler");
  const [job] = await db("publications",{on_conflict:"account_id,request_id"},"POST",{
    account_id:session.id,generation:row.generation,request_id:body.requestId,
    parts:body.parts,scheduled_at:iso(at),due_at:iso(at),
  },"resolution=ignore-duplicates");
  if (!job) {
    const [prior] = await db("publications",{...where,request_id:"eq."+body.requestId});
    if (!prior || JSON.stringify(prior.parts)!==JSON.stringify(body.parts) ||
        (!now && Date.parse(prior.scheduled_at)!==at)) fail("changed");
    return {job:publicJob(prior)};
  }
  const latest = now ? await deliver(job, online) : job;
  return {job:publicJob(latest || job)};
}
