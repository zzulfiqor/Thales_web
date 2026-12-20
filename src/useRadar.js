import { useEffect, useRef, useState } from "react";
import { useThreads } from "./useThreads";
import { analyze } from "./radarModel";

const errors = {
  session:"Sesi berakhir. Hubungkan ulang Radar lewat Meta.",
  permission:"Meta belum mengizinkan pencarian. Periksa izin threads_keyword_search.",
  target:"Hasil kedaluwarsa atau akun berubah. Cari ulang sebelum membalas.",
  changed:"Sudah ada balasan untuk thread ini. Periksa antrean di Kalender.",
  invalid:"Periksa kata kunci atau panjang balasan.",
  quota:"Batas pencarian Meta tercapai. Coba lagi nanti.",
  search:"Meta belum bisa memuat hasil pencarian.",
  ai:"Saran AI belum tersedia untuk akun ini.",
};
export async function radarCall(account, data) {
  const r = await fetch("/api/threads?publication", {
    method:"POST", headers:{"Content-Type":"application/json"},
    body:JSON.stringify({...data,account:account.id,username:account.username}),
  });
  const response = await r.json();
  if (!r.ok) throw new Error(errors[response.error] || "Permintaan gagal. Periksa koneksi akun.");
  return response;
}

function load(key) {
  try {
    const list = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(list)) return list.filter(x=>typeof x==="string" && x.length<=80).slice(0,8);
  } catch { /* Storage can be disabled. */ }
  return [];
}

// One keyword per interval while Thales is visible. No background publishing.
export function useRadar(handle, active, products) {
  const profile = useThreads("/api/threads");
  const account = profile?.accounts?.find(a=>a.username===handle && a.radar);
  const key = "thales:radar:"+handle;
  const [watch, setWatch] = useState(()=>({key,items:load(key)}));
  const [feed, setFeed] = useState({key,hits:[],unread:0});
  const catalog = useRef(products);
  catalog.current = products;
  const current = useRef(active);
  current.current = active;
  useEffect(()=>{
    setWatch({key,items:load(key)});
    setFeed({key,hits:[],unread:0});
  },[key]);
  useEffect(()=>{
    if(active) setFeed(prev=>({...prev,unread:0}));
  },[active]);
  useEffect(()=>{
    if(!account || watch.key!==key || !watch.items.length) return;
    let stopped=false, running=false, index=0;
    async function check() {
      if (running || document.hidden) return;
      running=true;
      const query=watch.items[index++ % watch.items.length];
      try {
        const {hits}=await radarCall(account,{action:"search",query,sort:"RECENT"});
        if(stopped) return;
        setFeed(prev=>{
          const seen=new Set(prev.hits.map(h=>h.id));
          const batch=hits.map(h=>({...h,keyword:query}));
          const fresh=batch.filter(h=>!seen.has(h.id) && analyze(h,catalog.current).opportunity);
          const ids=new Set(batch.map(h=>h.id));
          const merged=[...batch,...prev.hits.filter(h=>!ids.has(h.id))].slice(0,60);
          return {key,hits:merged,unread:current.current?0:prev.unread+fresh.length,checked:Date.now()};
        });
      } catch(e) {
        if(!stopped) setFeed(prev=>({...prev,error:e.message}));
      } finally { running=false; }
    }
    check();
    const timer=setInterval(check,600000);
    return ()=>{ stopped=true; clearInterval(timer); };
  },[account,watch,key]);
  function change(items) {
    try { localStorage.setItem(key,JSON.stringify(items)); } catch { /* Session only */ }
    setWatch({key,items});
    setFeed(prev=>({...prev,hits:prev.hits.filter(h=>items.includes(h.keyword)),unread:0}));
  }
  function mark(id,state) {
    setFeed(prev=>({...prev,hits:prev.hits.map(h=>h.id===id?{...h,state}:h)}));
  }
  return {account,profile,watch:watch.key===key?watch.items:[],change,mark,
    feed:feed.key===key?feed:{hits:[],unread:0}};
}
