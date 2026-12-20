import React, { useState } from "react";
import { ArrowUpRight, BellPlus, MessageCircle, Radar, Search, Send, Sparkles, X } from "lucide-react";
import { affiliateLink, analyze, compose, suggestions } from "./radarModel";
import { radarCall } from "./useRadar";
import { Modal } from "./ui";
import "./radar.css";

const status = {sent:"Sudah dibalas",review:"Periksa di Threads",failed:"Gagal · cek antrean",
  queued:"Mengantre",processing:"Diproses",publishing:"Mengirim",cancelled:"Dibatalkan"};
const stamp = new Intl.DateTimeFormat("id-ID",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Jakarta"});

function Reply({ hit, account, onClose, onResult }) {
  const [selected, select] = useState(hit.matches.length ? "0" : "");
  const [text, edit] = useState("");
  const [include, toggle] = useState(false);
  const [busy, working] = useState("");
  const [error, warn] = useState("");
  const [ai, setAI] = useState(null);
  const product = hit.matches[selected]?.product;
  const url = affiliateLink(product);
  const final = compose(text,include && url);
  const count = Array.from(final).length;
  const target = {target:hit.id,author:hit.username,ticket:hit.ticket};
  async function generate() {
    working("ai"); warn("");
    try {
      const r=await radarCall(account,{...target,action:"suggest",text:hit.text.slice(0,3000),
        product:product?.name.slice(0,160) || ""});
      setAI(r.suggestions);
    } catch { warn("Saran AI belum tersedia. Kamu tetap bisa menulis sendiri."); }
    finally { working(""); }
  }
  async function submit() {
    if (busy || !text.trim() || count>500) return;
    if (!window.confirm("Kirim balasan publik dari @"+account.username+" ke @"+hit.username+"?\n\n"+final)) return;
    working("send");warn("");
    try {
      const {job}=await radarCall(account,{...target,action:"reply",mode:"now",approved:true,parts:[final]});
      onResult(hit.id,job.state);
    } catch(e) {
      warn(e.message+" Cek Threads atau Kalender sebelum mencoba ulang.");
    } finally { working(""); }
  }
  return <Modal title={"Balas @"+hit.username} close={busy?()=>{}:onClose}>
    <div className="stack radarReply">
      <blockquote>{hit.text}</blockquote>
      {hit.matches.length>0 && <label>Produk yang relevan
        <select value={selected} disabled={!!busy} onChange={e=>{select(e.target.value);toggle(false);setAI(null);}}>
          <option value="">Tanpa produk</option>
          {hit.matches.map(({product:p},i)=><option key={p.id} value={i}>{p.name}</option>)}
        </select>
      </label>}
      <div className="btwn">
        <strong>{ai?"Saran AI":"Ide balasan"}</strong>
        {account.radarAI && <button className="link" disabled={!!busy} onClick={generate}>
          <Sparkles size={15}/>{busy==="ai"?"Menulis…":"Buat dengan AI"}
        </button>}
      </div>
      <div className="radarIdeas">
        {ai && <small>Analisis AI · {{cari_produk:"Mencari produk",diskusi:"Diskusi",promosi:"Promosi"}[ai.intent]}</small>}
        {(ai?.replies || suggestions(product,hit.intent)).map((idea,i)=><button key={i} disabled={!!busy}
          onClick={()=>{if(!text || window.confirm("Ganti isi balasan?")) edit(idea);}}>{idea}</button>)}
      </div>
      <label>Balasan dari @{account.username}
        <textarea rows={4} value={text} placeholder="Tulis balasanmu…" disabled={!!busy}
          onChange={e=>edit(e.target.value)}/>
      </label>
      {url && <label className="radarCheck"><input type="checkbox" checked={include} disabled={!!busy}
        onChange={e=>toggle(e.target.checked)}/> Sertakan tautan dan keterangan afiliasi</label>}
      {include && <small>Tautan afiliasi · {url}</small>}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <small className={count>500?"danger":""}>{count}/500</small>
        <button className="btn" disabled={!!busy} onClick={onClose}>Batal</button>
        <button className="btn primary" disabled={!!busy || !text.trim() || count>500} onClick={submit}>
          <Send/>{busy==="send"?"Mengirim…":"Kirim balasan"}
        </button>
      </div>
    </div>
  </Modal>;
}

export default function RadarPage({ radar, handle, products }) {
  const {account,profile,watch,change,feed}=radar;
  const [query, type]=useState("");
  const [sort, choose]=useState("TOP");
  const [result, update]=useState(null);
  const [busy, loading]=useState(false);
  const [message, say]=useState("");
  const [reply, open]=useState(null);
  const [only, filter]=useState(false);
  const term=query.trim();
  const saved=watch.some(q=>q.toLowerCase()===term.toLowerCase());
  async function run(q=term, mode=sort) {
    if (!q || busy || !account) return;
    type(q);choose(mode);loading(true);say("");update(null);
    try {
      const {hits}=await radarCall(account,{action:"search",query:q,sort:mode});
      update({hits,q,mode});
    } catch(e) {say(e.message);}
    finally {loading(false);}
  }
  function finish(id,state) {
    radar.mark(id,state);
    update(old=>old && {...old,hits:old.hits.map(h=>h.id===id?{...h,state}:h)});
    open(null);say(status[state]+" · Lihat detail di Kalender.");
  }
  const rows=(result?.hits || feed.hits).map(h=>analyze(h,products))
    .filter(h=>!only || h.opportunity);
  if (!result) rows.sort((a,b)=>Number(b.opportunity)-Number(a.opportunity) || b.priority-a.priority);
  return <main className="container page radarPage">
    <header className="pageTitle"><h1>Radar <em>Threads</em></h1>
      {handle && <a href="#akun-threads" className="link">@{handle}</a>}
    </header>
    <div className="radarLayout">
      <div>
        <section className="radarSearch">
          <form onSubmit={e=>{e.preventDefault();run();}}>
            <label><Search size={19}/><input aria-label="Kata kunci" value={query} maxLength={80}
              disabled={busy} onChange={e=>type(e.target.value)} placeholder="Cari topik atau pertanyaan…"/></label>
            <button className="btn primary" disabled={busy || !account || !term}>{busy?"Mencari…":"Cari"}</button>
          </form>
          <div className="radarTools">
            {[["TOP","Populer"],["RECENT","Terbaru"]].map(([key,label])=>
              <button key={key} disabled={busy} aria-pressed={sort===key} onClick={()=>{
                choose(key);if(term && account)run(term,key);
              }}>{label}</button>)}
            <button disabled={!term || saved || watch.length>=8 || busy}
              onClick={()=>change([...watch,term])}><BellPlus size={15}/>{saved?"Dipantau":"Pantau"}</button>
          </div>
        </section>
        {!account ? <section className="radarCard stack">
          <h2>{profile?"Sambungkan Radar":"Memeriksa koneksi…"}</h2>
          {profile && <>
            <p>Cari percakapan publik dan tinjau setiap balasan sebelum mengirimnya.</p>
            {!handle || !profile.enabled || !profile.accounts?.some(a=>a.username===handle && a.publish) ?
              <a className="link" href="#akun-threads">Pilih akun dengan izin publikasi →</a> :
              <form method="post" action="/api/threads?connect&radar">
                <button className="btn primary"><Radar/>Izinkan Radar untuk @{handle}</button>
                <p>Pilih akun yang sama di Meta dan izinkan pencarian kata kunci serta pengelolaan balasan.</p>
              </form>}
          </>}
        </section> : <>
          <div className="radarHeading">
            <strong>{result ? "Hasil · "+result.q : "Pantauan"}</strong>
            {result && <button className="link" onClick={()=>{update(null);say("");}}>Kembali ke pantauan</button>}
            <label className="radarCheck"><input type="checkbox" checked={only}
              onChange={e=>filter(e.target.checked)}/> Peluang saja</label>
          </div>
          {(message || (!result && feed.error)) && <p className="notice" role="status">{message || feed.error}</p>}
          {!busy && !rows.length && !message && (result || !feed.error) &&
            <div className="radarCard stack">
              <h2>{only?"Belum ada peluang yang cocok":result?"Belum ada hasil":"Mulai dari kata kunci"}</h2>
              <p>{only?"Matikan filter untuk melihat semua percakapan.":"Coba nama produk atau pertanyaan seperti “rekomendasi headset”."}</p>
            </div>}
          {!busy && rows.map(hit=><article key={hit.id} className="radarCard">
            <header><b>@{hit.username}</b><small>{stamp.format(new Date(hit.timestamp))} WIB</small>
              <a href={hit.permalink} target="_blank" rel="noreferrer">Buka <ArrowUpRight size={15}/></a>
            </header>
            <p>{hit.text}</p>
            <div className="radarTags">
              {hit.intent && <span>Mencari rekomendasi</span>}
              {hit.recent && <span>24 jam terakhir</span>}
              {hit.hasReplies && <span>Ada balasan</span>}
              {hit.keyword && <span>{hit.keyword}</span>}
            </div>
            <footer>
              <div>{hit.matches[0] && <><small>{hit.opportunity?"Peluang · ":""}Produk terkait</small><br/>
                <b>{hit.matches[0].product.name}</b></>}</div>
              {hit.state ? <a href="#kalender" className="link">{status[hit.state]}</a> :
                <button className="btn" onClick={()=>open(hit)}><MessageCircle/> Balas</button>}
            </footer>
          </article>)}
        </>}
      </div>
      <aside className="radarCard">
        <div className="btwn"><h2>Kata kunci</h2><small>{watch.length}/8</small></div>
        {!watch.length && <p>Masukkan kata kunci lalu pilih Pantau.</p>}
        {watch.map(q=><div className="radarTerm" key={q}>
          <button disabled={busy} onClick={()=>{type(q);if(account)run(q,"RECENT");}}>{q}</button>
          <button aria-label={"Berhenti memantau "+q} onClick={()=>change(watch.filter(v=>v!==q))}><X size={15}/></button>
        </div>)}
        <small>Satu kata kunci diperiksa bergiliran setiap 10 menit saat tab Thales terlihat.</small>
        {feed.checked && <small>Terakhir dicek {stamp.format(new Date(feed.checked))} WIB</small>}
        <hr/>
        <strong>Peluang</strong>
        <p>Thread dalam 24 jam terakhir dengan tanda minat beli dan kata yang cocok dengan nama produk di katalog.</p>
        <a href="#produk" className="link">Buka katalog →</a>
      </aside>
    </div>
    {reply && account && <Reply hit={reply} account={account} onClose={()=>open(null)} onResult={finish}/>}
  </main>;
}
