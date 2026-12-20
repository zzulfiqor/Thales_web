import test from "node:test";
import assert from "node:assert/strict";
import { searchThreads, verifyTarget } from "../server/radar.js";
import { analyze, affiliateLink, compose } from "../src/radarModel.js";

const user={id:"1",username:"me",radar:true,generation:"a",token:"test-token"};
const post={id:"23",username:"author",text:"Ada rekomendasi headset?",
  timestamp:new Date().toISOString(),permalink:"https://www.threads.com/@author/post/abc"};

test("TOP and RECENT preserve the search term and discard own, repeated and unsafe results",async()=>{
  for(const sort of ["TOP","RECENT"]){
    const query="headset & mic";
    global.fetch=async (input,opts)=>{
      const url=new URL(input);
      assert.equal(url.searchParams.get("q"),query);
      assert.equal(url.searchParams.get("search_type"),sort);
      assert.equal(opts.headers.Authorization,"Bearer test-token");
      return Response.json({data:[post,post,{...post,id:"42",username:"me"},
        {...post,id:"55",permalink:"https://threads.com.invalid/a"}]});
    };
    const results=await searchThreads(user,{query,sort},data=>data);
    assert.equal(results.length,1);
    const ticket=results[0].ticket;
    assert.equal(verifyTarget(user,{target:"23",author:"author"},ticket),"23");
    assert.throws(()=>verifyTarget(user,{target:"77",author:"author"},ticket));
    assert.throws(()=>verifyTarget({...user,id:"3"},{target:"23",author:"author"},ticket));
  }
});
test("reject unrequested permissions and unsupported search mode",async()=>{
  await assert.rejects(searchThreads({...user,radar:false},{query:"x",sort:"TOP"}),/session/);
  await assert.rejects(searchThreads(user,{query:"x",sort:"other"}),/invalid/);
  global.fetch=async()=>Response.json({error:{code:10}},{status:400});
  await assert.rejects(searchThreads(user,{query:"x",sort:"RECENT"}),/permission/);
});
test("fresh buying intent requires a visible product match and no prior reply",()=>{
  const products=[{name:"Headset USB",cat:"Audio"}];
  assert(analyze(post,products).opportunity);
  assert(!analyze({...post,state:"sent"},products).opportunity);
  assert(!analyze(post,[{...products[0],removed:true}]).opportunity);
  assert(!analyze(post,products,Date.now()+86400001).opportunity);
  assert(!analyze({...post,text:"Promo headset, beli hari ini"},products).opportunity);
  assert(!analyze(post,[{name:"Kipas meja"}]).opportunity);
});
test("affiliate URL requires HTTPS and an explicit disclosure",()=>{
  assert.equal(affiliateLink({url:"javascript:test"}),"");
  assert.equal(affiliateLink({url:"https://example.invalid/a"}),"");
  assert.equal(compose("test",""),"test");
  assert.match(compose("test","https://shop.test"),/Tautan afiliasi/);
});

test("AI output is validated independently from the caption path",async()=>{
  const {suggestCaption}=await import("../server/workersAi.js");
  const replies=["a","b","c"];
  global.fetch=async()=>Response.json({result:{response:JSON.stringify({intent:"diskusi",replies})}});
  assert.deepEqual(await suggestCaption({count:3},{},true),{intent:"diskusi",replies});
  global.fetch=async()=>Response.json({result:{response:JSON.stringify(replies)}});
  assert.deepEqual(await suggestCaption({count:3},{}),replies);
  await assert.rejects(suggestCaption({count:3},{},true));
});
