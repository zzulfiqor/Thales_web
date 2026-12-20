import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { connect, disconnect, deliver, publications, tick, validParts } from "../server/publish.js";
import handler from "../api/threads.js";
import worker from "../api/publish.js";

Object.assign(process.env, {
  THREADS_APP_ID:"1", THREADS_APP_SECRET:"test", THREADS_TOKEN_KEY:"f".repeat(64),
  THREADS_PUBLISH_IDS:"123", THREADS_WORKER_SECRET:"w".repeat(32),
  SUPABASE_URL:"https://db.invalid", SUPABASE_SECRET_KEY:"sb_secret_test",
});

const account = { id:"123",username:"test" };
const job = { account:"123",username:"test",approved:true,requestId:"draft-1",
  action:"submit",mode:"now",parts:["First post","Second post"] };
let tables, calls, problem;
const json = (body,status=200)=>Response.json(body,{status});
function rest(url,opts) {
  const data = tables[url.pathname.split("thales_")[1]];
  const body = opts.body && JSON.parse(opts.body);
  if (opts.method==="POST") {
    if (data===tables.publications) {
      if(data.some(r=>r.request_id===body.request_id && r.account_id===body.account_id)) return json([]);
      Object.assign(body,{revision:0,attempts:0,published:[],state:"queued",id:randomUUID()});
    } else {
      data.length = 0;
      body.generation = randomUUID();
    }
    data.push(body);
    return json([body]);
  }
  const selected = data.filter(row=>Array.from(url.searchParams).every(([key,v])=>{
    if (["order","limit"].includes(key)) return true;
    if(v.startsWith("eq.")) return String(row[key])===v.slice(3);
    if(v.startsWith("in.")) return v.slice(4,-1).split(",").includes(row[key]);
    if(v.startsWith("lt.")) return row[key]<v.slice(3);
    if(v.startsWith("lte.")) return row[key]<=v.slice(4);
    throw new Error(key);
  }));
  if (opts.method==="PATCH") selected.forEach(r=>Object.assign(r,body));
  if (opts.method==="DELETE") selected.forEach(r=>data.splice(data.indexOf(r),1));
  return json(selected);
}
test.beforeEach(async()=>{
  problem = "";
  tables = {connections:[],publications:[],scheduler:[]};
  calls = [];
  global.fetch = async (input,opts)=>{
    const url = new URL(input);
    if(url.host==="db.invalid") return rest(url,opts);
    assert.equal(url.host,"graph.threads.net");
    if(url.pathname==="/access_token" || url.pathname==="/refresh_access_token")
      return json({access_token:"private-test-token",expires_in:5184000});
    if(url.pathname.endsWith("/threads_publishing_limit"))
      return json({data:[{quota_usage:problem==="quota"?250:0,config:{quota_total:250}}]});
    if(url.searchParams.get("fields")==="status") return json({status:problem==="building"?"IN_PROGRESS":"FINISHED"});
    calls.push({path:url.pathname,params:Object.fromEntries(opts.body)});
    if (url.pathname.endsWith("/threads_publish") && problem==="timeout") throw new Error("timeout");
    return json({id:String(100+calls.length)});
  };
  account.generation = await connect(account.id,account.username,"short");
  await tick();
});
test("only validated, explicitly approved text from the correct account can enter the queue",async()=>{
  assert(!validParts(["x".repeat(501)]));
  assert(!validParts(["https://example.invalid/p/1"]));
  assert(!tables.connections[0].credential.includes("private-test-token"));
  await assert.rejects(publications(null,job),/session/);
  await assert.rejects(publications({...account,id:"456"},job),/session/);
  await assert.rejects(publications(account,{...job,approved:false}),/invalid/);
  await assert.rejects(publications(account,{...job,username:"other"}),/invalid/);
  await assert.rejects(publications(account,{...job,mode:"schedule",at:"2001-01-01"}),/date/);
  tables.scheduler.length=0;
  await assert.rejects(publications(account,job),/scheduler/);
  assert.equal(calls.length,0);
});
test("repeated submission and concurrent workers publish a single ordered series",async()=>{
  await Promise.all([publications(account,job),publications(account,job)]);
  assert.equal(calls.length,2);
  const j = structuredClone(tables.publications[0]);
  await Promise.all([deliver(j),deliver(j)]);
  assert.equal(calls.length,4);
  assert.equal(calls[2].params.reply_to_id,"102");
  assert.deepEqual(tables.publications[0].published,["102","104"]);
  assert.equal(tables.publications[0].state,"sent");
  await assert.rejects(publications(account,{...job,parts:["Edited"]}),/changed/);
});
test("scheduled messages can be cancelled before dispatch",async()=>{
  const result=await publications(account,{...job,mode:"schedule",at:new Date(Date.now()+3600000).toISOString()});
  await tick();
  await publications(account,{action:"cancel",id:result.job.id});
  tables.publications[0].due_at=new Date(0).toISOString();
  await tick();
  assert.equal(calls.length,0);
  assert.equal(tables.publications[0].state,"cancelled");
});
test("disconnect revokes queued replies",async()=>{
  await publications(account,job);
  await disconnect(account);
  await tick();
  assert.equal(calls.length,2);
  assert.equal(tables.publications[0].state,"cancelled");
});
test("a lost publish response never replays automatically",async()=>{
  problem="timeout";
  const result=await publications(account,job);
  assert.equal(result.job.state,"review");
  await tick();
  await publications(account,job);
  assert.equal(calls.length,2);
});
test("quota backoff before publishing and automatic token refresh",async()=>{
  const row=tables.connections[0];
  row.expires_at=new Date(Date.now()+86400000).toISOString();
  row.updated_at=new Date(0).toISOString();
  problem="quota";
  await publications(account,job);
  assert(Date.parse(row.expires_at)>Date.now()+86400000);
  assert.equal(calls.length,0);
  assert.equal(tables.publications[0].issue,"quota");
  problem="";
  tables.publications[0].due_at=new Date(0).toISOString();
  await tick();
  assert.equal(calls.length,2);
});
test("worker and browser routes reject unauthenticated and cross-site requests",async()=>{
  const res={setHeader(){},end(){}};
  const req={url:"/api/threads?publication",method:"POST",headers:{host:"thales-web.vercel.app","content-type":"application/json"},body:job};
  await worker(req,res);assert.equal(res.statusCode,403);
  await handler(req,res);assert.equal(res.statusCode,403);
  req.headers.origin="https://thales-web.vercel.app";
  await handler(req,res);assert.equal(res.statusCode,401);
  assert.equal(calls.length,0);
});
test("single immediate post can run without QStash; scheduled jobs cannot", async()=>{
  tables.scheduler.length=0;
  await assert.rejects(publications(account,{...job,mode:"schedule",at:new Date(Date.now()+60000).toISOString()}),/scheduler/);
  const r=await publications(account,{...job,parts:["Standalone"]});
  assert.equal(r.job.state,"sent");
});
test("a container still processing is reused, not re-created",async()=>{
  problem="building";
  await publications(account,job);
  assert.equal(calls.length,1);
  problem="";
  tables.publications[0].due_at=new Date(0).toISOString();
  await tick();
  assert.equal(calls[1].params.creation_id,"101");
});

test("Radar requires separate authorization, explicit approval and a single verified target",async()=>{
  const request={...job,parts:["reply"]};
  await assert.rejects(publications(account, request, "777"),/invalid/);
  const session={...account,radar:true};
  await assert.rejects(publications(session,{...request,requestId:"radar_777"}),/invalid/);
  await assert.rejects(publications(session,{...request,approved:false},"777"),/invalid/);
  await assert.rejects(publications(session,job,"777"),/invalid/);
  assert.equal(calls.length,0);
  const result=await publications(session,request,"777");
  assert.equal(result.job.state,"sent");
  assert.equal(calls[0].params.reply_to_id,"777");
  assert.equal(result.job.replyTo,"777");
  await publications(session,request,"777");
  await assert.rejects(publications(session,{...request,parts:["other"]},"777"),/changed/);
  assert.equal(calls.length,2);
});

test("Radar OAuth scopes are opt-in",async()=>{
  for(const radar of [false,true]){
    const headers={};
    const res={setHeader(k,v){headers[k]=v},end(){}};
    await handler({method:"POST",url:"/api/threads?connect"+(radar?"&radar":""),
      headers:{origin:"https://thales-web.vercel.app",host:"thales-web.vercel.app"}},res);
    const scopes=new URL(headers.Location).searchParams.get("scope").split(",");
    assert.equal(scopes.includes("threads_keyword_search"),radar);
    assert.equal(scopes.includes("threads_manage_replies"),radar);
  }
});
