{
/* ================================================================ core */
const API="https://api.openf1.org/v1/";
const LS={get(k,d){try{const v=localStorage.getItem("pw:"+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem("pw:"+k,JSON.stringify(v))}catch(e){}}};
const S={token:LS.get("token",""),cache:new Map(),rid:0,timers:[],net:0,stamps:[]};
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const sleep=t=>new Promise(r=>setTimeout(r,t));
const ms=v=>{ if(v==null) return null; if(typeof v==="number") return v; const s=String(v); const t=Date.parse(/Z$|[+-]\d\d:?\d\d$/.test(s)?s:s+"Z"); return isNaN(t)?null:t; };
const okUrl=u=>typeof u==="string"&&/^https:\/\//i.test(u);
const hex=c=>/^[0-9a-f]{6}$/i.test(c||"")?"#"+c:null;
const NOW=()=>Date.now();
const by=(k,d=1)=>(a,b)=>{const x=typeof k==="function"?k(a):a[k], y=typeof k==="function"?k(b):b[k]; if(x==null&&y==null) return 0; if(x==null) return 1; if(y==null) return -1; return (x<y?-1:x>y?1:0)*d;};
const group=(rows,k)=>{const m=new Map(); for(const r of rows){const v=typeof k==="function"?k(r):r[k]; if(!m.has(v)) m.set(v,[]); m.get(v).push(r);} return m;};
const median=a=>{const s=a.filter(v=>v!=null).sort((x,y)=>x-y); if(!s.length) return null; const m=s.length>>1; return s.length%2?s[m]:(s[m-1]+s[m])/2;};
class ApiErr extends Error{constructor(m,s){super(m);this.status=s}}

function setNet(d){ S.net+=d; $("#net").classList.toggle("on",S.net>0); }
S.pause=0;
async function slot(){ // paced at ~3 req/s; pauses everything after a 429
  for(;;){ const n=NOW(); const last=S.stamps[S.stamps.length-1]||0;
    if(n>=S.pause && n-last>=340){ S.stamps.push(n); if(S.stamps.length>50) S.stamps.shift(); return; }
    await sleep(Math.max(30, S.pause-n, 340-(n-last))); }
}
const qs=p=>Object.entries(p).flatMap(([k,v])=>[].concat(v).filter(x=>x!=null&&x!=="").map(x=>(/[<>=]$/.test(k)?k:k+"=")+encodeURIComponent(x))).join("&");
function api(ep,p={}){
  const q=qs(p), url=API+ep+(q?"?"+q:"");
  if(S.cache.has(url)) return S.cache.get(url);
  const pr=(async()=>{
    for(let a=0;a<6;a++){
      await slot(); setNet(1); let r;
      try{ r=await OpenF1.fetch(url,{headers:S.token?{Authorization:"Bearer "+S.token}:{}}); }
      catch(e){ setNet(-1); if(a>=3) throw new ApiErr("Network error — check your connection.",0); await sleep(900*(a+1)); continue; }
      setNet(-1);
      if(r.status===404) return [];
      if(r.status===429||r.status>=500){ const ra=+r.headers.get("retry-after"); const w=ra>0?ra*1000:Math.min(15000,2000*2**a); if(r.status===429) S.pause=Math.max(S.pause,NOW()+w); await sleep(w); continue; }
      if(!r.ok){ let t=""; try{t=(await r.json()).detail||""}catch(e){} throw new ApiErr(t||("HTTP "+r.status),r.status); }
      const j=await r.json(); return Array.isArray(j)?j:(j&&typeof j==="object"&&!("detail" in j)?[j]:[]);
    }
    throw new ApiErr("OpenF1 is rate-limiting requests — wait a few seconds and reload.",429);
  })();
  S.cache.set(url,pr); pr.catch(()=>S.cache.delete(url));
  return pr;
}
const soft=p=>p.catch(()=>[]);

/* ================================================================ formatting */
const lapT=s=>s==null||isNaN(s)?"—":s>=60?`${Math.floor(s/60)}:${(s%60).toFixed(3).padStart(6,"0")}`:(+s).toFixed(3);
const durT=s=>{ if(s==null||isNaN(s)) return "—"; if(s<3600) return lapT(s); const h=Math.floor(s/3600), m=Math.floor(s%3600/60); return `${h}:${String(m).padStart(2,"0")}:${(s%60).toFixed(3).padStart(6,"0")}`; };
const gapT=g=>g==null?"":typeof g==="number"?"+"+g.toFixed(3):esc(g);
const fD=(t,o)=>t==null?"—":new Intl.DateTimeFormat(undefined,o).format(t);
const fTime=t=>fD(t,{hour:"2-digit",minute:"2-digit"});
const fDay=t=>fD(t,{weekday:"short",day:"numeric",month:"short"});
const dRange=(a,b)=>a==null?"—":`${fD(a,{day:"numeric",month:"short"})} – ${fD(b??a,{day:"numeric",month:"short",year:"numeric"})}`;
const fN=(v,d=1)=>v==null||isNaN(v)?"—":(+v).toFixed(d).replace(/\.0+$/,"");
const trackTime=(t,off)=>{ const m=/^(-)?(\d\d):(\d\d)/.exec(off||""); if(!m||t==null) return ""; const o=(m[1]?-1:1)*(+m[2]*60+ +m[3])*60000; return new Intl.DateTimeFormat(undefined,{hour:"2-digit",minute:"2-digit",timeZone:"UTC"}).format(t+o); };
const TY={SOFT:"#ff3333",MEDIUM:"#ffd12e",HARD:"#ececec",INTERMEDIATE:"#43b02a",WET:"#2f7fd8"};
const tyre=(c,extra="")=>`<span class="ty" style="--c:${TY[c]||"#777"}" title="${esc(c||"Unknown")}${extra?" · "+esc(extra):""}">${esc((c||"?")[0])}</span>`;
const FLAGC={GREEN:["#14532d","#86efac"],CLEAR:["#14532d","#86efac"],YELLOW:["#422006","#fde047"],"DOUBLE YELLOW":["#422006","#fde047"],RED:["#450a0a","#fca5a5"],BLUE:["#082f49","#7dd3fc"],CHEQUERED:["#f4f4f6","#0c0c12"],"BLACK AND WHITE":["#27272a","#f4f4f6"],BLACK:["#000","#ddd"]};
const SEG={2048:"#facc15",2049:"#22c55e",2051:"#a855f7",2064:"#38bdf8"};
const sStatus=s=>{ if(!s) return "done"; if(s.is_cancelled) return "can"; const a=ms(s.date_start), b=ms(s.date_end), n=NOW(); if(a!=null&&n<a) return "next"; if(b!=null&&n<=b) return "live"; return "done"; };
const stTag=st=>({done:'<span class="tag done">Completed</span>',live:'<span class="tag live">Live now</span>',next:'<span class="tag next">Upcoming</span>',can:'<span class="tag can">Cancelled</span>'}[st]);
const isTest=m=>/test/i.test(m.meeting_name||"");
const flagImg=(m,cls="flag")=>okUrl(m&&m.country_flag)?`<img class="${cls}" src="${esc(m.country_flag)}" alt="" onerror="this.remove()">`:"";

/* ================================================================ drivers */
function mkDrivers(rows){
  const D=new Map();
  for(const r of rows){ const n=r.driver_number; if(n==null) continue; const p=D.get(n)||{};
    const nm=[r.first_name,r.last_name].filter(Boolean).join(" ");
    D.set(n,{num:n,ac:r.name_acronym||p.ac||String(n),name:nm||r.full_name||p.name||("Car "+n),last:r.last_name||p.last||"",team:r.team_name||p.team||"—",col:hex(r.team_colour)||p.col||"#8a8a96",head:okUrl(r.headshot_url)?r.headshot_url:(p.head||null)}); }
  const seen={}; [...D.values()].sort(by("num")).forEach(d=>{ d.dash=!!seen[d.team]; seen[d.team]=1; });
  return D;
}
const dget=(D,n)=>D.get(n)||{num:n,ac:"#"+n,name:"Car "+n,last:"",team:"—",col:"#8a8a96",head:null};
const chip=(d,sk,extra="")=>`<a class="dchip" href="#/driver/${encodeURIComponent(sk)}/${d.num}" style="--tc:${d.col}"><i></i><b>${esc(d.ac)}</b>${extra}</a>`;
const headImg=(d,cls="hs")=>d.head?`<img class="${cls}" style="--tc:${d.col}" src="${esc(d.head)}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'${cls} ph',textContent:'${esc(d.ac)}'}))">`:`<span class="${cls} ph" style="--tc:${d.col}">${esc(d.ac)}</span>`;

/* ================================================================ data access */
const getMeetings=y=>api("meetings",{year:y}).then(r=>r.slice().sort(by(m=>ms(m.date_start))));
const getSessionsY=y=>api("sessions",{year:y}).then(r=>r.slice().sort(by(s=>ms(s.date_start))));
const getMeeting=async k=>(await api("meetings",{meeting_key:k}))[0];
const getSession=async k=>(await api("sessions",{session_key:k}))[0];
const getMSessions=k=>api("sessions",{meeting_key:k}).then(r=>r.slice().sort(by(s=>ms(s.date_start))));
const getDrivers=p=>api("drivers",p).then(mkDrivers);
function lapEnds(laps){ // add _t0/_t1 (ms) to laps of one driver
  const L=laps.slice().sort(by("lap_number"));
  L.forEach((l,i)=>{ l._t0=ms(l.date_start); const nx=L[i+1]; l._t1= l._t0!=null&&l.lap_duration!=null? l._t0+l.lap_duration*1000 : (nx?ms(nx.date_start):null); });
  return L;
}
function pitLapSet(pit){ const s=new Set(); for(const p of pit) if(p.lap_number!=null) s.add(p.driver_number+":"+p.lap_number); return s; }
function cleanLaps(laps,pit,cut=1.07){
  const ps=pitLapSet(pit); const base=laps.filter(l=>l.lap_duration!=null&&!l.is_pit_out_lap&&!ps.has(l.driver_number+":"+l.lap_number)&&l.lap_number>1);
  const best=Math.min(...base.map(l=>l.lap_duration)); if(!isFinite(best)) return base;
  return cut? base.filter(l=>l.lap_duration<=best*cut*1.0+ (cut>1.5?0:0)) : base;
}

/* ================================================================ page helpers */
const app=$("#app");
function crumbs(list){ $("#crumbs").innerHTML=list.map((c,i)=>i<list.length-1?`<a href="${c[1]}">${esc(c[0])}</a><span>›</span>`:`<b>${esc(c[0])}</b>`).join(""); }
function setNav(k){ $$(".nav nav a").forEach(a=>a.classList.toggle("on",a.dataset.nav===k)); }
const card=(id,title,sub="",tools="")=>`<section class="card" id="${id}"><div class="ch"><h2>${title}</h2>${sub?`<p>${sub}</p>`:""}${tools?`<div class="tools">${tools}</div>`:""}</div><div class="cb"><div class="skel"></div></div></section>`;
const empty=(t,s="")=>`<div class="empty"><b>${t}</b>${s}</div>`;
function errHtml(e){
  if(e&&(e.status===401||e.status===403)) return `<div class="empty warn"><b>Live data locked</b>OpenF1 restricts free access while a session is running. Add a token in Settings, or come back once the session ends.</div>`;
  return empty("Couldn't load this",esc((e&&e.message)||"Unknown error").slice(0,220));
}
function mkFill(live){ return async(id,fn)=>{ const el=document.getElementById(id); if(!el) return; const b=el.querySelector(".cb");
  try{ const r=await fn(b); if(!live()) return; if(typeof r==="string") b.innerHTML=r; }catch(e){ if(!live()) return; console.warn(id,e); b.innerHTML=errHtml(e); } }; }
function standingsPager(items){
  const size=10, pages=Math.ceil(items.length/size);
  return `<div class="standings-page" data-standings-page data-size="${size}" data-count="${items.length}" data-page="0">
    <div class="standings-rows">${items.map((html,i)=>`<div class="standings-item" data-index="${i}"${i>=size?" hidden":""}>${html}</div>`).join("")}</div>
    ${pages>1?`<nav class="pager" aria-label="Standings pages"><span class="pager-count" aria-live="polite">1–${Math.min(size,items.length)} of ${items.length}</span><div><button class="btn sm" data-standings="first" aria-label="First page" disabled>«</button><button class="btn sm" data-standings="prev" aria-label="Previous page" disabled>‹</button><span class="pager-page">1 / ${pages}</span><button class="btn sm" data-standings="next" aria-label="Next page">›</button><button class="btn sm" data-standings="last" aria-label="Last page">»</button></div></nav>`:""}
  </div>`;
}
app.addEventListener("click",e=>{
  if(e.target.closest("[data-refresh-session]")){ location.reload(); return; }
  const b=e.target.closest("[data-standings]"); if(!b) return;
  const root=b.closest("[data-standings-page]"); if(!root) return;
  const size=+root.dataset.size,count=+root.dataset.count,pages=Math.ceil(count/size); let page=+root.dataset.page;
  page=b.dataset.standings==="first"?0:b.dataset.standings==="last"?pages-1:b.dataset.standings==="prev"?page-1:page+1;
  page=Math.max(0,Math.min(pages-1,page)); root.dataset.page=page;
  root.querySelectorAll(".standings-item").forEach(item=>{const i=+item.dataset.index;item.hidden=i<page*size||i>=(page+1)*size;});
  root.querySelector(".pager-count").textContent=`${page*size+1}–${Math.min(count,(page+1)*size)} of ${count}`;
  root.querySelector(".pager-page").textContent=`${page+1} / ${pages}`;
  root.querySelector('[data-standings="first"]').disabled=root.querySelector('[data-standings="prev"]').disabled=page===0;
  root.querySelector('[data-standings="last"]').disabled=root.querySelector('[data-standings="next"]').disabled=page===pages-1;
});
function every(fn,t){ fn(); S.timers.push(setInterval(fn,t)); }
function countdown(target){
  const d=Math.max(0,target-NOW()), D=Math.floor(d/864e5), H=Math.floor(d%864e5/36e5), M=Math.floor(d%36e5/6e4), Sx=Math.floor(d%6e4/1e3);
  return `<div class="cd"><div><b>${D}</b><span>days</span></div><div><b>${String(H).padStart(2,"0")}</b><span>hrs</span></div><div><b>${String(M).padStart(2,"0")}</b><span>min</span></div><div><b>${String(Sx).padStart(2,"0")}</b><span>sec</span></div></div>`;
}

/* ================================================================ charts */
function niceTicks(a,b,n=5){ if(!isFinite(a)||!isFinite(b)) return []; if(a===b){a-=1;b+=1} const s0=(b-a)/n, mg=10**Math.floor(Math.log10(s0)), e=s0/mg; const st=(e>=7.5?10:e>=3.5?5:e>=1.5?2:1)*mg; const o=[]; for(let v=Math.ceil(a/st)*st; v<=b+st*1e-9; v+=st) o.push(+v.toPrecision(12)); return o; }
function timeTicks(a,b){ const sp=b-a, steps=[6e4,3e5,6e5,9e5,18e5,36e5,72e5,216e5,432e5,864e5]; const st=steps.find(s=>sp/s<=6)||864e5; const o=[]; for(let v=Math.ceil(a/st)*st; v<=b; v+=st) o.push(v); return o; }
function nearest(pts,x){ let lo=0,hi=pts.length-1; if(hi<0) return null; while(hi-lo>1){const m=(lo+hi)>>1; if(pts[m][0]<x) lo=m; else hi=m;} return Math.abs(pts[lo][0]-x)<=Math.abs(pts[hi][0]-x)?pts[lo]:pts[hi]; }
function syncGroup(){ const g={list:[],set(x){g.list.forEach(c=>c.cursor(x))}}; return g; }
/* chart(el,{series:[{id,name,color,dash,pts:[[x,y]]}],height,xFmt,yFmt,xTime,invY,step,dots,sync,hidden,xLabel,yTitle,readSort,yPad}) */
function chart(el,o){
  o=Object.assign({height:260,xFmt:v=>fN(v,2),yFmt:v=>fN(v,2),legend:true,yPad:.06},o);
  const hidden=new Set(o.hidden||[]);
  o.series.forEach(s=>{ s.pts=s.pts.filter(p=>p[0]!=null&&p[1]!=null&&isFinite(p[0])&&isFinite(p[1])).sort((a,b)=>a[0]-b[0]); });
  const series=o.series.filter(s=>s.pts.length);
  el.classList.add("chart");
  if(!series.length){ el.innerHTML=empty("No data to chart",""); return {cursor(){},redraw(){}}; }
  el.innerHTML=`<div class="ro"></div><div class="fig" style="height:${o.height}px"><svg role="img" aria-label="${esc(o.aria||"Chart")}"></svg></div>${o.legend&&series.length>1?'<div class="lg"></div>':""}`;
  const svg=$("svg",el), ro=$(".ro",el), lg=$(".lg",el); let sc=null;
  const vis=()=>series.filter(s=>!hidden.has(s.id));
  const hint=o.hint||"Hover or touch the chart to read values";
  ro.innerHTML=`<span class="dim">${esc(hint)}</span>`;
  function draw(){
    const W=svg.clientWidth||600, H=o.height, small=W<520, m={l:small?40:(o.ml||54),r:12,t:8,b:24};
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(const s of vis()) for(const p of s.pts){ if(p[0]<x0)x0=p[0]; if(p[0]>x1)x1=p[0]; if(p[1]<y0)y0=p[1]; if(p[1]>y1)y1=p[1]; }
    if(!isFinite(x0)){ svg.innerHTML=""; sc=null; return; }
    if(o.yMin!=null) y0=o.yMin; if(o.yMax!=null) y1=o.yMax;
    if(x0===x1){x0-=1;x1+=1} if(y0===y1){y0-=1;y1+=1}
    if(o.yMin==null&&o.yMax==null){ const pd=(y1-y0)*o.yPad; y0-=pd; y1+=pd; }
    const iw=W-m.l-m.r, ih=H-m.t-m.b;
    const X=v=>m.l+(v-x0)/(x1-x0)*iw, Y=v=>o.invY? m.t+(v-y0)/(y1-y0)*ih : m.t+ih-(v-y0)/(y1-y0)*ih;
    let yt=o.yTicks||niceTicks(y0,y1,small?4:5); if(o.yInt) yt=yt.filter(Number.isInteger);
    let xt=o.xTime?timeTicks(x0,x1):niceTicks(x0,x1,small?4:8); if(o.xInt) xt=xt.filter(Number.isInteger);
    let h=`<g>${yt.map(t=>`<line class="gl" x1="${m.l}" x2="${W-m.r}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${m.l-6}" y="${Y(t)+4}" text-anchor="end">${esc(o.yFmt(t))}</text>`).join("")}`;
    h+=xt.map(t=>`<text x="${X(t)}" y="${H-6}" text-anchor="middle">${esc(o.xTime?fTime(t):o.xFmt(t))}</text>`).join("")+"</g>";
    for(const s of vis()){
      const P=s.pts, st=Math.max(1,Math.ceil(P.length/2500)); let d="";
      for(let i=0;i<P.length;i+=st){ const x=X(P[i][0]).toFixed(1), y=Y(P[i][1]).toFixed(1); d+= d? (o.step?`H${x}V${y}`:`L${x},${y}`) : `M${x},${y}`; }
      if(!o.noLine) h+=`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.w||2}" stroke-linejoin="round" ${s.dash?'stroke-dasharray="6 4"':""} opacity="${s.op||.95}"/>`;
      if(o.dots||o.noLine){ const r=o.noLine?3.2:2.4; for(let i=0;i<P.length;i+=st) h+=`<circle cx="${X(P[i][0]).toFixed(1)}" cy="${Y(P[i][1]).toFixed(1)}" r="${r}" fill="${s.color}" ${s.dash?'fill-opacity=".55"':""}/>`; }
    }
    h+=`<g class="cur"></g>`;
    svg.setAttribute("viewBox",`0 0 ${W} ${H}`); svg.innerHTML=h;
    sc={X,Y,m,W,H,x0,x1};
  }
  function cursor(x){
    if(!sc) return; const g=$(".cur",svg);
    if(x==null){ g.innerHTML=""; ro.innerHTML=`<span class="dim">${esc(hint)}</span>`; return; }
    let h=`<line x1="${sc.X(x)}" x2="${sc.X(x)}" y1="${sc.m.t}" y2="${sc.H-sc.m.b}" stroke="#777" stroke-dasharray="3 3"/>`; const vals=[];
    for(const s of vis()){ const p=nearest(s.pts,x); if(!p) continue; if(o.snap!=null&&Math.abs(p[0]-x)>o.snap) continue; h+=`<circle cx="${sc.X(p[0])}" cy="${sc.Y(p[1])}" r="4.5" fill="${s.color}" stroke="#0c0c12" stroke-width="1.5"/>`; vals.push([s,p]); }
    g.innerHTML=h;
    if(o.readSort) vals.sort((a,b)=>(a[1][1]-b[1][1])*(o.readSort));
    ro.innerHTML=`<b>${esc(o.xLabel?o.xLabel+" ":"")}${esc(o.xTime?fD(x,{hour:"2-digit",minute:"2-digit",second:"2-digit"}):o.xFmt(x))}</b>`+vals.slice(0,o.readMax||8).map(([s,p])=>`<span><i style="background:${s.color}"></i>${esc(s.name)} ${esc(o.yFmt(p[1]))}${esc(o.unit||"")}</span>`).join("")+(vals.length>(o.readMax||8)?`<span class="dim">+${vals.length-(o.readMax||8)} more</span>`:"");
    if(o.onCursor) o.onCursor(x);
  }
  const move=e=>{ if(!sc) return; const r=svg.getBoundingClientRect(); const px=(e.clientX-r.left)*(sc.W/r.width); let x=sc.x0+(px-sc.m.l)/(sc.W-sc.m.l-sc.m.r)*(sc.x1-sc.x0); x=Math.max(sc.x0,Math.min(sc.x1,x)); o.sync?o.sync.set(x):cursor(x); };
  svg.addEventListener("pointermove",move); svg.addEventListener("pointerdown",move);
  svg.addEventListener("pointerleave",()=>o.sync?o.sync.set(null):cursor(null));
  if(lg){
    const paint=()=>{ lg.innerHTML=series.map(s=>`<button type="button" data-id="${esc(s.id)}" class="${hidden.has(s.id)?"off":""}" title="Click to show/hide · double-click to show only this"><i style="background:${s.color};${s.dash?"background:repeating-linear-gradient(90deg,"+s.color+" 0 4px,transparent 4px 6px)":""}"></i>${esc(s.name)}</button>`).join("")+(series.length>3?`<button type="button" data-all="1">Show all</button><button type="button" data-none="1">Hide all</button>`:""); };
    paint();
    lg.addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return; if(b.dataset.all) hidden.clear(); else if(b.dataset.none) series.forEach(s=>hidden.add(s.id)); else { const id=b.dataset.id; hidden.has(id)?hidden.delete(id):hidden.add(id); } paint(); draw(); });
    lg.addEventListener("dblclick",e=>{ const b=e.target.closest("button[data-id]"); if(!b) return; series.forEach(s=>s.id===b.dataset.id?hidden.delete(s.id):hidden.add(s.id)); paint(); draw(); });
  }
  const api={cursor,redraw:draw};
  new ResizeObserver(()=>draw()).observe(svg);
  if(o.sync) o.sync.list.push(api);
  return api;
}
const hbars=(items,{max,fmt=v=>fN(v,2)}={})=>{ const mx=max??Math.max(...items.map(i=>i.v),1e-9); return items.map(i=>`<div class="hb"><div>${i.label}</div><div class="tr"><i style="left:0;width:${Math.max(1.5,i.v/mx*100)}%;--c:${i.c||"var(--red)"}"></i></div><div class="v">${i.t??fmt(i.v)}</div></div>`).join(""); };

/* ================================================================ SEASON */
async function viewSeason(y){
  const rid=S.rid, live=()=>rid===S.rid, fill=mkFill(live);
  setNav("season"); $("#yearSel").value=y; crumbs([["Season "+y,"#/season/"+y]]);
  app.innerHTML=`<section class="hero"><div class="hero-in" id="sHero"><div class="skel big"></div></div></section>
  <div class="wrap season-wrap">
    <div class="season-content-grid">
      <div class="season-calendar">${card("sCal","Calendar","Pick any Grand Prix to open its weekend")}</div>
      <div class="season-standings">${card("sDrv","Drivers' championship","After the latest race")}${card("sTeam","Constructors' championship","After the latest race")}</div>
    </div>
    ${card("sProg","Points progression","How the title fight unfolded, race by race")}
  </div>`;
  let meetings,sessions;
  try{ [meetings,sessions]=await Promise.all([getMeetings(y),getSessionsY(y)]); }
  catch(e){ if(live()){ $("#sHero").innerHTML=`<h1>${y} <em>season</em></h1>`+errHtml(e); ["sDrv","sTeam","sCal","sProg"].forEach(id=>$("#"+id+" .cb").innerHTML=errHtml(e)); } return; }
  if(!live()) return;
  const gps=meetings.filter(m=>!isTest(m)); gps.forEach((m,i)=>m._round=i+1);
  const sBy=group(sessions,"meeting_key");
  const races=sessions.filter(s=>s.session_type==="Race"&&s.session_name==="Race"&&!s.is_cancelled);
  const done=races.filter(s=>sStatus(s)==="done");
  const last=done[done.length-1];
  const podiumResult=last?api("session_result",{session_key:last.session_key,"position<=":3}):Promise.resolve([]);
  const podiumDrivers=last?soft(getDrivers({session_key:last.session_key})).then(r=>r instanceof Map?r:new Map()):Promise.resolve(new Map());
  const liveS=sessions.find(s=>sStatus(s)==="live");
  const nextS=sessions.find(s=>sStatus(s)==="next");
  const sprints=gps.filter(m=>(sBy.get(m.meeting_key)||[]).some(s=>s.session_name==="Sprint")).length;
  const mStat=m=>{ if(m.is_cancelled) return "can"; const ss=sBy.get(m.meeting_key)||[]; if(ss.some(s=>sStatus(s)==="live")) return "live"; const e=ms(m.date_end); if(e!=null&&e<NOW()) return "done"; return "next"; };
  const nextM=gps.find(m=>mStat(m)==="next");
  const mByK=new Map(meetings.map(m=>[m.meeting_key,m]));

  /* hero */
  const heroRight=()=>{
    if(liveS){ const m=mByK.get(liveS.meeting_key)||{}; return `<a class="cdbox" href="#/session/${liveS.session_key}" style="display:block"><h3><span class="tag live">Live now</span></h3><div class="t">${esc(m.meeting_name||"")} · ${esc(liveS.session_name)}</div><div class="muted" style="margin-top:6px">Open the live session dashboard →</div></a>`; }
    if(nextS){ const m=mByK.get(nextS.meeting_key)||{}; const t=ms(nextS.date_start); return `<a class="cdbox" href="#/meeting/${nextS.meeting_key}" style="display:block"><h3>Next up · ${esc(nextS.session_name)}</h3><div class="t">${flagImg(m)} ${esc(m.meeting_name||m.country_name||"")}</div><div class="muted">${fDay(t)} · ${fTime(t)} your time</div><div id="cdT">${countdown(t)}</div></a>`; }
    return `<div class="cdbox"><h3>Season status</h3><div class="t">${done.length?"All races complete":"No sessions scheduled"}</div><div class="muted" id="champ">${done.length?"Final standings below":""}</div></div>`;
  };
  const heroPodium=()=>last?`<section class="hero-podium" id="heroPodium"><div class="hero-podium-head"><div><span>Latest race podium</span><b>${esc(mByK.get(last.meeting_key)?.meeting_name||"")}</b></div><a href="#/session/${last.session_key}">Race report →</a></div><div class="hero-podium-places"><div class="hp-loading"><span></span>Loading result</div></div></section>`:`<section class="hero-podium hero-podium-empty"><div class="hero-podium-head"><div><span>Latest race podium</span><b>Awaiting the first race</b></div></div><small>Results will appear here after the Grand Prix.</small></section>`;
  $("#sHero").innerHTML=`<div class="season-hero-layout"><div class="season-title"><h1>${y} <em>season</em></h1><p class="sub">${gps.length} Grands Prix · ${sprints} sprint weekends · ${done.length} of ${races.length} races run${meetings.length>gps.length?` · ${meetings.length-gps.length} test event${meetings.length-gps.length>1?"s":""}`:""}</p></div>${heroPodium()}<div class="season-next">${heroRight()}</div></div>
    <div class="strip" aria-label="Season rounds">${gps.map(m=>{const st=mStat(m); return `<a href="#/meeting/${m.meeting_key}" class="${st}${m===nextM&&st==="next"?" next":""}" title="Round ${m._round} · ${esc(m.meeting_name)}"><i></i>${esc(m.country_code||m._round)}</a>`;}).join("")}</div>`;
  if(last){ (async()=>{try{const [res,Dm]=await Promise.all([podiumResult,podiumDrivers]);if(!live())return;const el=$("#heroPodium .hero-podium-places");if(!el)return;const places=[2,1,3].map(pos=>res.find(r=>r.position===pos)).filter(Boolean);el.innerHTML=places.length?places.map(r=>{const d=dget(Dm,r.driver_number);return `<a class="hero-podium-place p${r.position}" href="#/driver/${last.session_key}/${d.num}" style="--tc:${d.col}"><span class="hp-rank">P${r.position}</span>${headImg(d,"hero-podium-photo")}<b>${esc(d.name)}</b><small>${esc(d.team)}</small></a>`;}).join(""):empty("Result pending","Official results appear after the chequered flag.");}catch(e){const el=$("#heroPodium .hero-podium-places");if(el)el.innerHTML=empty("Latest result unavailable","");}})(); }
  $$(".strip a.next").forEach((a,i)=>{ if(i>0) a.classList.remove("next"); });
  if(nextS&&!liveS){ const t=ms(nextS.date_start); every(()=>{ const el=$("#cdT"); if(el) el.innerHTML=countdown(t); },1000); }

  /* calendar */
  $("#sCal .cb").innerHTML=meetings.length?`<div class="cal">${meetings.map(m=>{ const st=mStat(m); const ss=sBy.get(m.meeting_key)||[]; const race=ss.find(s=>s.session_name==="Race"); const sp=ss.some(s=>s.session_name==="Sprint");
    return `<a class="gp ${st} ${isTest(m)?"test":""}" href="#/meeting/${m.meeting_key}">${okUrl(m.circuit_image)?`<img class="cimg" src="${esc(m.circuit_image)}" alt="" loading="lazy" onerror="this.remove()">`:""}
      <span class="rn">${isTest(m)?"TESTING":"ROUND "+m._round}${sp?" · SPRINT":""}</span>
      <span class="nm">${flagImg(m)} ${esc(m.meeting_name)}</span>
      <span class="loc">${esc([...new Set([m.circuit_short_name,m.location].filter(Boolean))].join(" · "))}</span>
      <span class="ft"><span>${dRange(ms(m.date_start),ms(m.date_end))}</span>${m===nextM?'<span class="tag next">Next</span>':stTag(st)}</span>
      ${race&&st==="done"?"":""}</a>`; }).join("")}</div>`:empty("No events found",`OpenF1 has no meetings for ${y} yet.`);

  /* standings */
  if(!last){ ["sDrv","sTeam"].forEach(id=>$("#"+id+" .cb").innerHTML=empty("No race yet","Standings appear after the first Grand Prix.")); }
  else{
    const D=podiumDrivers;
    fill("sDrv",async()=>{ const [cd,Dm]=await Promise.all([api("championship_drivers",{session_key:last.session_key}),D]);
      if(!cd.length) return empty("Standings unavailable","OpenF1's championship data (beta) has nothing for this race.");
      const rows=cd.slice().sort(by("position_current")); const row=r=>{ const d=dget(Dm,r.driver_number); const dlt=(r.position_start??r.position_current)-r.position_current; const gain=(r.points_current??0)-(r.points_start??0);
        return `<a class="st" href="#/driver/${last.session_key}/${d.num}" style="--tc:${d.col}"><span class="p">${r.position_current??"–"}</span><span class="dl ${dlt>0?"up":dlt<0?"dn":"eq"}">${dlt>0?"▲"+dlt:dlt<0?"▼"+(-dlt):"–"}</span>${headImg(d)}<span class="nm"><b>${esc(d.name)}</b><span>${esc(d.team)}</span></span><span class="pts">${fN(r.points_current,1)}${gain>0?`<small>+${fN(gain,1)}</small>`:""}</span></a>`; };
      if(sStatus(races[races.length-1])==="done"&&rows[0]){ const c=$("#champ"); if(c) c.textContent=`Champion: ${dget(Dm,rows[0].driver_number).name}`; }
      return standingsPager(rows.map(row)); });
    fill("sTeam",async()=>{ const [ct,Dm]=await Promise.all([api("championship_teams",{session_key:last.session_key}),D]);
      if(!ct.length) return empty("Standings unavailable","OpenF1's championship data (beta) has nothing for this race.");
      const tc={}; for(const d of Dm.values()) tc[d.team]=d.col; const mx=Math.max(...ct.map(r=>r.points_current||0),1);
      return standingsPager(ct.slice().sort(by("position_current")).map(r=>{ const dlt=(r.position_start??r.position_current)-r.position_current; const gain=(r.points_current??0)-(r.points_start??0);
        return `<div class="st t"><span class="p">${r.position_current??"–"}</span><span class="dl ${dlt>0?"up":dlt<0?"dn":"eq"}">${dlt>0?"▲"+dlt:dlt<0?"▼"+(-dlt):"–"}</span><span class="sw" style="background:${tc[r.team_name]||"#777"}"></span><span class="nm"><b>${esc(r.team_name)}</b><div class="tr" style="height:5px;background:#13131a;border-radius:3px;margin-top:4px;overflow:hidden"><div style="height:100%;width:${(r.points_current||0)/mx*100}%;background:${tc[r.team_name]||"#777"}"></div></div></span><span class="pts">${fN(r.points_current,1)}${gain>0?`<small>+${fN(gain,1)}</small>`:""}</span></div>`; })); });
  }

  /* progression (opt-in: one request per race) */
  const pb=$("#sProg .cb");
  if(done.length<2) pb.innerHTML=empty("Not enough races yet","The progression chart needs at least two completed races.");
  else{
    pb.innerHTML=`<div class="empty"><b>${done.length} races to load</b>This pulls the standings after every race (${done.length} requests, paced to respect OpenF1's rate limit — roughly ${Math.ceil(done.length*0.4)}+ s).<div style="margin-top:12px"><button class="btn red" id="progGo">Load points progression</button></div></div>`;
    $("#progGo").onclick=async()=>{
      pb.innerHTML=`<div class="empty"><b id="progN">Loading 0 / ${done.length}</b><div class="tr" style="height:6px;background:#13131a;border-radius:3px;max-width:340px;margin:10px auto 0;overflow:hidden"><div id="progB" style="height:100%;width:0;background:var(--red)"></div></div></div>`;
      let k=0; const tick=()=>{ k++; const n=$("#progN"),b=$("#progB"); if(n) n.textContent=`Loading ${k} / ${done.length}`; if(b) b.style.width=(k/done.length*100)+"%"; };
      const all=await Promise.all(done.map(s=>soft(api("championship_drivers",{session_key:s.session_key})).then(r=>{tick();return r;})));
      const Dm=await soft(getDrivers({session_key:last.session_key})).then(r=>r instanceof Map?r:new Map());
      if(!live()) return;
      const fin=all[all.length-1].slice().sort(by("position_current")).slice(0,10);
      if(!fin.length){ pb.innerHTML=empty("No standings data","OpenF1 has no championship data for this season."); return; }
      const lbl=done.map(s=>(mByK.get(s.meeting_key)||{}).country_code||"");
      pb.innerHTML=`<div id="progC"></div><div class="hint">Top 10 drivers. X axis: round (country code). Click legend names to show or hide drivers.</div>`;
      chart($("#progC"),{height:340,xInt:true,yInt:true,xLabel:"After",xFmt:v=>lbl[Math.round(v)-1]||"",yFmt:v=>fN(v,0),unit:" pts",readSort:-1,snap:.5,
        series:fin.map(f=>{ const d=dget(Dm,f.driver_number); return {id:String(d.num),name:d.ac,color:d.col,dash:d.dash,pts:all.map((rows,i)=>{const r=rows.find(x=>x.driver_number===f.driver_number); return [i+1,r?r.points_current:null];})}; })});
    };
  }
}

/* ================================================================ MEETING */
async function viewMeeting(mk){
  const rid=S.rid, live=()=>rid===S.rid, fill=mkFill(live); setNav("season");
  app.innerHTML=`<section class="hero"><div class="hero-in" id="mHero"><div class="skel big"></div></div></section><div class="wrap page-wrap">${card("mSch","Weekend schedule","Every session — open one for its full dashboard")}<div class="grid g21">${card("mWx","Weekend weather","Track and air temperature across all sessions")}${card("mInfo","Circuit","")}</div></div>`;
  let m,ss; try{ [m,ss]=await Promise.all([getMeeting(mk),getMSessions(mk)]); }catch(e){ if(live()) $("#mHero").innerHTML=errHtml(e); return; }
  if(!live()) return;
  if(!m){ app.innerHTML=`<div class="wrap">${empty("Grand Prix not found","<a href='#/'>Back to the season</a>")}</div>`; return; }
  $("#yearSel").value=m.year; crumbs([["Season "+m.year,"#/season/"+m.year],[m.meeting_name,"#/meeting/"+mk]]);
  const ys=await soft(getMeetings(m.year)); if(!live()) return;
  const gi=ys.findIndex(x=>x.meeting_key===m.meeting_key), prev=ys[gi-1], next=ys[gi+1];
  $("#mHero").innerHTML=`<div class="hrow"><div>
      <div class="muted" style="font-weight:700;letter-spacing:.4px">${flagImg(m,"flag lg")} &nbsp;${esc(m.country_name||"")} · ${esc(m.location||"")}</div>
      <h1 style="margin-top:10px">${esc(m.meeting_name)}</h1>
      <p class="sub">${esc(m.meeting_official_name||"")}</p>
      <div class="meta"><span><b>${dRange(ms(m.date_start),ms(m.date_end))}</b></span><span>${esc(m.circuit_short_name||"")}</span><span>${esc(m.circuit_type||"")}</span>${m.gmt_offset?`<span>Track time UTC${m.gmt_offset[0]==="-"?"":"+"}${esc(m.gmt_offset.slice(0,m.gmt_offset[0]==="-"?6:5))}</span>`:""}${m.is_cancelled?'<span class="tag can">Cancelled</span>':""}</div>
      <div class="pills">${prev?`<a class="pill" href="#/meeting/${prev.meeting_key}">← ${esc(prev.meeting_name)}</a>`:""}${next?`<a class="pill" href="#/meeting/${next.meeting_key}">${esc(next.meeting_name)} →</a>`:""}</div>
    </div><div>${okUrl(m.circuit_image)?`<img class="cimg-h" src="${esc(m.circuit_image)}" alt="Circuit layout" onerror="this.remove()">`:""}</div></div>`;
  /* schedule */
  const D=soft(getDrivers({meeting_key:mk})).then(r=>r instanceof Map?r:new Map());
  $("#mSch .cb").innerHTML=ss.length?`<div class="sched">${ss.map(s=>{ const t=ms(s.date_start), st=sStatus(s); return `<a class="ss" href="#/session/${s.session_key}"><span class="d">${fDay(t)}</span><span class="n">${esc(s.session_name)}</span><span class="muted" style="font-size:14px">${fTime(t)} – ${fTime(ms(s.date_end))} your time</span><span class="tz">${trackTime(t,m.gmt_offset)?"Track "+trackTime(t,m.gmt_offset):""}</span><span>${stTag(st)}</span><span class="top" id="top-${s.session_key}">${st==="next"?`<span class="muted">Starts in ${Math.max(0,Math.ceil((t-NOW())/864e5))} day(s)</span>`:""}</span></a>`; }).join("")}</div>`:empty("No sessions listed","");
  for(const s of ss.filter(s=>sStatus(s)==="done")){
    Promise.all([api("session_result",{session_key:s.session_key,"position<=":3}),D]).then(([r,Dm])=>{ if(!live()) return; const el=$("#top-"+s.session_key); if(!el) return;
      el.innerHTML=r.length? r.sort(by("position")).map(x=>{const d=dget(Dm,x.driver_number); return `<div><em>P${x.position}</em><span class="dchip" style="--tc:${d.col}"><i></i><b>${esc(d.ac)}</b></span><span class="muted" style="margin-left:auto">${s.session_type==="Race"?(x.position===1?durT(x.duration):gapT(x.gap_to_leader)):lapT(Array.isArray(x.duration)?x.duration.filter(v=>v!=null).pop():x.duration)}</span></div>`;}).join("") : '<span class="dim">No classification</span>';
    }).catch(()=>{});
  }
  /* weather */
  fill("mWx",async b=>{ const wx=await api("weather",{meeting_key:mk}); if(!wx.length) return empty("No weather data","");
    const pts=k=>wx.map(w=>[ms(w.date),w[k]]); const rain=wx.some(w=>w.rainfall&&+w.rainfall>0);
    const tt=wx.map(w=>w.track_temperature).filter(v=>v!=null), at=wx.map(w=>w.air_temperature).filter(v=>v!=null);
    b.innerHTML=`<div class="kpis" style="margin-bottom:8px"><div class="kpi"><div class="l">Track temp</div><div class="v">${fN(Math.min(...tt))}–${fN(Math.max(...tt))}°C</div></div><div class="kpi"><div class="l">Air temp</div><div class="v">${fN(Math.min(...at))}–${fN(Math.max(...at))}°C</div></div><div class="kpi"><div class="l">Rain</div><div class="v" style="color:${rain?"var(--blue)":"inherit"}">${rain?"Yes":"Dry"}</div></div></div><div id="mWxC"></div><div class="hint">Gaps are the hours between sessions.</div>`;
    chart($("#mWxC"),{height:230,xTime:true,unit:"°C",yFmt:v=>fN(v,1),series:[{id:"t",name:"Track",color:"#ff6b3d",pts:pts("track_temperature")},{id:"a",name:"Air",color:"#38bdf8",pts:pts("air_temperature")}]}); });
  $("#mInfo .cb").innerHTML=`<div class="st" style="grid-template-columns:1fr auto"><span class="muted">Circuit</span><b>${esc(m.circuit_short_name||"—")}</b></div><div class="st" style="grid-template-columns:1fr auto"><span class="muted">Type</span><b>${esc(m.circuit_type||"—")}</b></div><div class="st" style="grid-template-columns:1fr auto"><span class="muted">Location</span><b>${esc(m.location||"—")}</b></div><div class="st" style="grid-template-columns:1fr auto"><span class="muted">Country</span><b>${esc(m.country_name||"—")}</b></div><div class="st" style="grid-template-columns:1fr auto"><span class="muted">Sessions</span><b>${ss.length}</b></div>`;
}

/* ================================================================ SESSION */
async function viewSession(sk){
  const rid=S.rid, live=()=>rid===S.rid, fill=mkFill(live); setNav("");
  app.innerHTML=`<section class="hero shero"><div class="hero-in" id="xHero"><div class="skel big"></div></div></section><div class="wrap page-wrap" id="xBody"></div>`;
  let s,m,sibs,D;
  try{ s=await getSession(sk); if(!s){ if(live()) app.innerHTML=`<div class="wrap">${empty("Session not found","<a href='#/'>Back to the season</a>")}</div>`; return; }
    [m,sibs,D]=await Promise.all([getMeeting(s.meeting_key),getMSessions(s.meeting_key),soft(getDrivers({session_key:sk})).then(r=>r instanceof Map?r:new Map())]); }
  catch(e){ if(live()) $("#xHero").innerHTML=errHtml(e); return; }
  if(!live()) return; m=m||{};
  const isRace=s.session_type==="Race", isQ=s.session_type==="Qualifying", st=sStatus(s), t0=ms(s.date_start);
  $("#yearSel").value=s.year; crumbs([["Season "+s.year,"#/season/"+s.year],[m.meeting_name||"Grand Prix","#/meeting/"+s.meeting_key],[s.session_name,"#/session/"+sk]]);
  $("#xHero").innerHTML=`<div class="muted" style="font-weight:700;letter-spacing:.4px">${flagImg(m)} &nbsp;<a href="#/meeting/${s.meeting_key}">${esc(m.meeting_name||"")}</a> · ${esc(s.circuit_short_name||"")}</div>
    <h1 class="big" style="margin-top:6px">${esc(s.session_name)}</h1>
    <div class="meta"><span><b>${fDay(t0)}</b> · ${fTime(t0)}–${fTime(ms(s.date_end))} your time</span>${trackTime(t0,s.gmt_offset)?`<span>${trackTime(t0,s.gmt_offset)} at the track</span>`:""}<span>${stTag(st)}</span></div>
    <div class="pills">${sibs.map(x=>`<a class="pill ${x.session_key===s.session_key?"on":""}" href="#/session/${x.session_key}">${esc(x.session_name)}</a>`).join("")}</div>`;
  const body=$("#xBody");
  if(st==="next"){ body.innerHTML=`<section class="card"><div class="cb"><div class="empty"><b>This session hasn't started yet</b>Lights out at ${fTime(t0)} on ${fDay(t0)} (your time).<div id="xcd" style="display:flex;justify-content:center"></div></div></div></section>`; every(()=>{const el=$("#xcd"); if(el) el.innerHTML=countdown(t0);},1000); return; }
  if(st==="can"){ body.innerHTML=`<section class="card"><div class="cb">${empty("Session cancelled","")}</div></section>`; return; }
  body.innerHTML=`${st==="live"?`<section class="card live-banner"><div class="cb"><span class="tag live">Live</span><span class="muted">Data updates as OpenF1 receives it. Refresh to request the latest snapshot.</span><button class="btn sm" data-refresh-session>Refresh data</button><span class="dim live-note">Live access may require an OpenF1 token.</span></div></section>`:""}
    <div class="kpis" id="xKpi"><div class="kpi"><div class="skel" style="height:50px"></div></div><div class="kpi"><div class="skel" style="height:50px"></div></div><div class="kpi"><div class="skel" style="height:50px"></div></div><div class="kpi"><div class="skel" style="height:50px"></div></div></div>
    ${card("xCls","Classification","Click any driver for their full session breakdown")}
    ${isRace?`<section class="card story-card" id="xStory"><div class="ch"><h2>Race story</h2><p>Key changes and race-control moments, in order</p></div><div class="cb" id="xStoryBody"><div class="skel"></div></div></section><div class="grid g21">${card("xLapC","Position by lap","Running order at the end of every lap")}${card("xGain","Places gained or lost","Grid position minus finish position")}</div>`:""}
    ${card("xPace","Lap times",isRace?"Clean racing laps only — pit laps and safety-car laps filtered":"Every timed lap; slow, in- and out-laps filtered", `<label class="muted" style="font-size:13px;display:flex;gap:6px;align-items:center"><input type="checkbox" id="slowT" checked> Hide slow laps</label>`)}
    <div class="grid g2">${card("xTyre","Tyre strategy","Stints by compound, lap by lap")}${card("xPit","Pit stops",isRace?"Stationary time, fastest first":"Pit lane visits")}</div>
    <div class="grid g2">${card("xRc","Race control","Flags, safety cars, penalties and notes")}${card("xWx","Weather","Conditions during the session")}</div>
    <div class="grid g2">${isRace?card("xOt","Overtakes","Positions won on track, in the pits or by penalty"):""}${card("xRad","Team radio","Selected driver–team messages")}</div>`;
  const P={res:api("session_result",{session_key:sk}),laps:api("laps",{session_key:sk}),stints:api("stints",{session_key:sk}),pit:api("pit",{session_key:sk}),rc:api("race_control",{session_key:sk}),wx:api("weather",{session_key:sk}),radio:api("team_radio",{session_key:sk})};
  if(isRace){ P.pos=api("position",{session_key:sk}); P.ot=api("overtakes",{session_key:sk});
    P.grid=api("starting_grid",{session_key:sk}).then(async g=>{ if(g.length) return g; const q=sibs.find(x=>x.session_type==="Qualifying"&&(s.session_name==="Sprint"?/Sprint/.test(x.session_name):!/Sprint/.test(x.session_name))); return q?api("starting_grid",{session_key:q.session_key}):[]; }); }
  const allLaps=soft(P.laps), allPit=soft(P.pit), allSt=soft(P.stints), res=soft(P.res);
  // order of drivers: classification, else best lap
  const order=Promise.all([res,allLaps]).then(([r,l])=>{ if(r.length) return r.slice().sort(by(x=>x.position??99)).map(x=>x.driver_number); const b={}; l.forEach(x=>{ if(x.lap_duration!=null&&(b[x.driver_number]==null||x.lap_duration<b[x.driver_number])) b[x.driver_number]=x.lap_duration; }); return [...D.keys()].sort((a,c)=>(b[a]??1e9)-(b[c]??1e9)); });

  /* KPIs */
  (async()=>{ const [r,l,pit,rc,wx,ot,grid]=await Promise.all([res,allLaps,allPit,soft(P.rc),soft(P.wx),isRace?soft(P.ot):[],isRace?soft(P.grid):[]]); if(!live()) return;
    const k=[]; const top=r.slice().sort(by("position"))[0];
    if(top){ const d=dget(D,top.driver_number); k.push(`<div class="kpi acc" style="--tc:${d.col}"><div class="l">${isRace?"Winner":"P1"}</div><div class="v">${esc(d.last||d.name)}</div><div class="s">${esc(d.team)} · ${isRace?durT(top.duration):lapT(Array.isArray(top.duration)?top.duration.filter(v=>v!=null).pop():top.duration)}</div></div>`); }
    const fl=l.filter(x=>x.lap_duration!=null).sort(by("lap_duration"))[0];
    if(fl){ const d=dget(D,fl.driver_number); k.push(`<div class="kpi pur"><div class="l">Fastest lap</div><div class="v">${lapT(fl.lap_duration)}</div><div class="s">${esc(d.ac)} · lap ${fl.lap_number}</div></div>`); }
    if(isRace){ const pole=grid.find(g=>g.position===1); if(pole){ const d=dget(D,pole.driver_number); k.push(`<div class="kpi"><div class="l">Pole position</div><div class="v">${esc(d.ac)}</div><div class="s">${lapT(pole.lap_duration)}</div></div>`); } }
    const stp=pit.filter(p=>p.stop_duration!=null).sort(by("stop_duration"))[0];
    k.push(`<div class="kpi"><div class="l">Pit stops</div><div class="v">${pit.length}</div><div class="s">${stp?`Fastest ${fN(stp.stop_duration,1)}s · ${esc(dget(D,stp.driver_number).ac)}`:"Pit lane visits"}</div></div>`);
    if(isRace) k.push(`<div class="kpi"><div class="l">Overtakes</div><div class="v">${ot.length}</div><div class="s">Recorded position changes</div></div>`);
    const sc=rc.filter(x=>/^SAFETY CAR DEPLOYED/i.test(x.message||"")).length, vsc=rc.filter(x=>/VIRTUAL SAFETY CAR DEPLOYED/i.test(x.message||"")).length, red=rc.filter(x=>x.flag==="RED").length;
    k.push(`<div class="kpi"><div class="l">Neutralisations</div><div class="v">${sc+vsc+red}</div><div class="s">${sc} SC · ${vsc} VSC · ${red} red flag${red===1?"":"s"}</div></div>`);
    const tt=wx.map(w=>w.track_temperature).filter(v=>v!=null); const rain=wx.some(w=>w.rainfall&&+w.rainfall>0);
    if(tt.length) k.push(`<div class="kpi"><div class="l">Track temperature</div><div class="v">${fN(Math.min(...tt))}–${fN(Math.max(...tt))}°C</div><div class="s">${rain?"Rain during session":"Dry"}</div></div>`);
    $("#xKpi").innerHTML=k.join("")||""; })();

  /* classification */
  fill("xCls",async()=>{ const [r,l,pit,stn,ord]=await Promise.all([P.res,allLaps,allPit,allSt,order]);
    const best={},nl={}; l.forEach(x=>{ nl[x.driver_number]=Math.max(nl[x.driver_number]||0,x.lap_number||0); if(x.lap_duration!=null&&(best[x.driver_number]==null||x.lap_duration<best[x.driver_number])) best[x.driver_number]=x.lap_duration; });
    const fl=Math.min(...Object.values(best)); const stops=group(pit,"driver_number"), sts=group(stn,"driver_number");
    let rows=r.slice().sort(by(x=>x.position??99));
    if(!rows.length){ if(!l.length) return empty(st==="live"?"Waiting for timing data":"No classification published","Results show up a few minutes after the official classification."); rows=ord.map((n,i)=>({driver_number:n,position:best[n]!=null?i+1:null,number_of_laps:nl[n],duration:best[n],gap_to_leader:best[n]!=null&&i?best[n]-best[ord[0]]:null,_prov:true})); }
    const status=x=>x.dsq?"DSQ":x.dns?"DNS":x.dnf?"DNF":"";
    const tyres=n=>`<span class="tyres">${(sts.get(n)||[]).sort(by("stint_number")).map(z=>tyre(z.compound,`laps ${z.lap_start}–${z.lap_end}`)).join("")}</span>`;
    const drvCell=d=>`<td><div class="drv" style="--tc:${d.col}"><span class="bar"></span>${headImg(d)}<div><b>${esc(d.name)}</b><br><span>${esc(d.team)}</span></div></div></td>`;
    const posCell=x=>`<td>${x.position!=null&&!status(x)?`<span class="pos">${x.position}</span>`:`<span class="pos out">${status(x)||"NC"}</span>`}</td>`;
    let head,line;
    if(isQ){ head=`<th>Pos</th><th>Driver</th><th class="n">Q1</th><th class="n">Q2</th><th class="n">Q3</th><th class="n hide-m">Laps</th>`;
      line=x=>{ const d=dget(D,x.driver_number); const q=Array.isArray(x.duration)?x.duration:[x.duration]; return `<tr class="row" data-href="#/driver/${sk}/${d.num}">${posCell(x)}${drvCell(d)}${[0,1,2].map(i=>`<td class="n ${q[i]!=null&&q[i]===fl?"fl":""}">${lapT(q[i])}</td>`).join("")}<td class="n hide-m">${x.number_of_laps??nl[x.driver_number]??"—"}</td></tr>`; }; }
    else if(isRace){ head=`<th>Pos</th><th>Driver</th><th class="n">Time / gap</th><th class="n hide-m">Laps</th><th class="n hide-m">Best lap</th><th class="hide-m">Tyres</th><th class="n hide-m">Stops</th>`;
      line=x=>{ const d=dget(D,x.driver_number); return `<tr class="row" data-href="#/driver/${sk}/${d.num}">${posCell(x)}${drvCell(d)}<td class="n">${x.position===1?durT(x.duration):status(x)?`<span class="stat">${status(x)}</span>`:gapT(x.gap_to_leader)}</td><td class="n hide-m">${x.number_of_laps??"—"}</td><td class="n hide-m ${best[d.num]===fl?"fl":""}">${lapT(best[d.num])}</td><td class="hide-m">${tyres(d.num)}</td><td class="n hide-m">${(stops.get(d.num)||[]).length}</td></tr>`; }; }
    else { head=`<th>Pos</th><th>Driver</th><th class="n">Best lap</th><th class="n">Gap</th><th class="n hide-m">Laps</th><th class="hide-m">Tyres used</th>`;
      line=x=>{ const d=dget(D,x.driver_number); const b=Array.isArray(x.duration)?x.duration.filter(v=>v!=null).pop():x.duration; return `<tr class="row" data-href="#/driver/${sk}/${d.num}">${posCell(x)}${drvCell(d)}<td class="n ${b!=null&&b===fl?"fl":""}">${lapT(b)}</td><td class="n">${x.position===1?"":gapT(Array.isArray(x.gap_to_leader)?x.gap_to_leader.filter(v=>v!=null).pop():x.gap_to_leader)}</td><td class="n hide-m">${x.number_of_laps??"—"}</td><td class="hide-m">${tyres(d.num)}</td></tr>`; }; }
    return `${rows[0]&&rows[0]._prov?'<p class="hint" style="margin-top:0">Provisional order by best lap — official classification not published yet.</p>':""}<div class="scroll"><table class="tt"><thead><tr>${head}</tr></thead><tbody>${rows.map(line).join("")}</tbody></table></div><div class="hint"><span class="fl">Purple</span> = fastest lap of the session.</div>`; });

  /* lap chart + gained */
  if(isRace){
    fill("xStory",async b=>{ const [g,r,ot,rc,pit,l]=await Promise.all([P.grid,P.res,P.ot,P.rc,P.pit,P.laps]);
      const start=new Map(g.map(x=>[x.driver_number,x.position]));
      const classified=r.filter(x=>x.position!=null&&!x.dnf&&!x.dns&&!x.dsq&&start.has(x.driver_number)).map(x=>({n:x.driver_number,g:start.get(x.driver_number),f:x.position,v:start.get(x.driver_number)-x.position}));
      const gained=classified.slice().sort((a,c)=>c.v-a.v)[0], lost=classified.slice().sort((a,c)=>a.v-c.v)[0];
      const made=group(ot,"overtaking_driver_number"), most=[...made.entries()].sort((a,c)=>c[1].length-a[1].length)[0];
      const fastStop=pit.filter(x=>x.stop_duration!=null).sort(by("stop_duration"))[0];
      const neutral=rc.filter(x=>/SAFETY CAR DEPLOYED|VIRTUAL SAFETY CAR DEPLOYED|RED FLAG/i.test(x.message||""));
      const fastest=l.filter(x=>x.lap_duration!=null).sort(by("lap_duration"))[0];
      const highlights=[];
      if(gained&&gained.v>0) highlights.push({k:"Biggest gain",v:`${dget(D,gained.n).ac} +${gained.v}`,s:`P${gained.g} → P${gained.f}`,c:"var(--green)"});
      if(lost&&lost.v<0) highlights.push({k:"Places lost",v:`${dget(D,lost.n).ac} ${lost.v}`,s:`P${lost.g} → P${lost.f}`,c:"var(--red2)"});
      if(most) highlights.push({k:"Most passes made",v:dget(D,+most[0]).ac,s:`${most[1].length} recorded moves`,c:dget(D,+most[0]).col});
      if(fastStop) highlights.push({k:"Fastest stop",v:`${fN(fastStop.stop_duration,2)}s`,s:`${dget(D,fastStop.driver_number).ac} · lap ${fastStop.lap_number??"—"}`,c:dget(D,fastStop.driver_number).col});
      if(fastest) highlights.push({k:"Fastest lap",v:lapT(fastest.lap_duration),s:`${dget(D,fastest.driver_number).ac} · lap ${fastest.lap_number}`,c:"var(--purple)"});
      const events=[...neutral.map(x=>({t:ms(x.date),lap:x.lap_number,kind:"Race control",msg:x.message,flag:x.flag})),...pit.map(x=>({t:ms(x.date),lap:x.lap_number,kind:"Pit stop",msg:`${dget(D,x.driver_number).ac} pit stop${x.stop_duration!=null?` · ${fN(x.stop_duration,2)}s stationary`:""}`})),...ot.map(x=>({t:ms(x.date),lap:x.lap_number,kind:"Position change",msg:`${dget(D,x.overtaking_driver_number).ac} passed ${dget(D,x.overtaken_driver_number).ac}`}))].filter(x=>x.t!=null).sort(by("t"));
      const top=highlights.map(x=>`<div class="story-kpi" style="--story:${x.c}"><span>${esc(x.k)}</span><b>${esc(x.v)}</b><small>${esc(x.s)}</small></div>`).join("");
      const timeline=events.slice(0,12).map(x=>`<div class="story-event"><time>${fTime(x.t)}</time><b>${x.lap!=null?`L${x.lap}`:""}</b><span class="story-kind">${esc(x.kind)}</span><span>${esc(x.msg)}</span></div>`).join("");
      return `<div class="story-kpis">${top||empty("No race highlights available")}</div>${timeline?`<details class="story-feed"><summary>Race moments <span>${events.length} events · first ${Math.min(12,events.length)} shown</span></summary><div class="story-events">${timeline}</div></details>`:`<p class="hint">Race moments are unavailable for this session.</p>`}<p class="hint">Highlights are calculated from OpenF1 records; recorded overtakes can include pit-lane changes and may be incomplete.</p>`;
    });
    fill("xLapC",async b=>{ const [pos,l,ord]=await Promise.all([P.pos,allLaps,order]); if(!pos.length||!l.length) return empty("No position data","");
      const pBy=group(pos.map(p=>({...p,_t:ms(p.date)})).sort(by("_t")),"driver_number"), lBy=group(l,"driver_number");
      const series=ord.map(n=>{ const d=dget(D,n); const pp=pBy.get(n)||[]; const pts=[]; if(pp.length) pts.push([0,pp[0].position]);
        let j=0,cur=pp[0]?pp[0].position:null; for(const lap of lapEnds(lBy.get(n)||[])){ if(lap._t1==null) continue; while(j<pp.length&&pp[j]._t<=lap._t1+500){cur=pp[j].position;j++;} if(cur!=null) pts.push([lap.lap_number,cur]); }
        return {id:String(n),name:d.ac,color:d.col,dash:d.dash,pts}; });
      b.innerHTML='<div id="lapC"></div>';
      chart($("#lapC"),{height:400,invY:true,step:false,xInt:true,yInt:true,yMin:.5,yMax:Math.max(...series.map(s=>Math.max(...s.pts.map(p=>p[1]),1)))+.5,xLabel:"Lap",xFmt:v=>String(Math.round(v)),yFmt:v=>"P"+v,readSort:1,readMax:20,snap:.6,series,hint:"Hover to see the running order on any lap · click names to focus"}); });
    fill("xGain",async()=>{ const [g,r]=await Promise.all([P.grid,P.res]); if(!g.length||!r.length) return empty("Grid or result missing","");
      const gs=new Map(g.map(x=>[x.driver_number,x.position])); const rows=r.filter(x=>x.position!=null&&gs.has(x.driver_number)).map(x=>({d:dget(D,x.driver_number),v:gs.get(x.driver_number)-x.position,g:gs.get(x.driver_number),f:x.position})).sort((a,b)=>b.v-a.v);
      const mx=Math.max(1,...rows.map(x=>Math.abs(x.v)));
      return rows.map(x=>`<div class="hb dv"><div>${chip(x.d,sk)}</div><div class="tr"><span class="mid"></span><i style="${x.v>=0?`left:50%;width:${x.v/mx*50}%`:`right:50%;width:${-x.v/mx*50}%`};--c:${x.v>0?"var(--green)":x.v<0?"var(--red2)":"#555"}"></i></div><div class="v" title="Grid P${x.g} → P${x.f}">${x.v>0?"+"+x.v:x.v}</div></div>`).join("")+'<div class="hint">Grid position minus finishing position. DNFs excluded.</div>'; });
  }

  /* pace */
  fill("xPace",async b=>{ const [l,pit,ord]=await Promise.all([P.laps,allPit,order]); if(!l.length) return empty("No lap data","");
    const draw=()=>{ const cut=$("#slowT")&&$("#slowT").checked?1.07:0; const cl=cut?cleanLaps(l,pit,cut):l.filter(x=>x.lap_duration!=null); const by_=group(cl,"driver_number");
      const series=ord.filter(n=>by_.has(n)).map(n=>{const d=dget(D,n); return {id:String(n),name:d.ac,color:d.col,dash:d.dash,pts:by_.get(n).map(x=>[x.lap_number,x.lap_duration])};});
      b.innerHTML=`<div id="paceC"></div><div class="hint">Top 5 shown first — click any name to add or remove a driver.</div>`;
      chart($("#paceC"),{height:340,dots:!isRace,xInt:true,xLabel:"Lap",xFmt:v=>String(Math.round(v)),yFmt:lapT,readSort:1,snap:.6,hidden:series.slice(5).map(s=>s.id),series}); };
    draw(); const t=$("#slowT"); if(t) t.onchange=draw; });

  /* tyres */
  fill("xTyre",async()=>{ const [stn,ord,l]=await Promise.all([P.stints,order,allLaps]); if(!stn.length) return empty("No stint data","");
    const mx=Math.max(...stn.map(x=>x.lap_end||0),...l.map(x=>x.lap_number||0),1); const sBy=group(stn,"driver_number");
    const ticks=niceTicks(1,mx,6).filter(v=>v>=1&&v<=mx);
    return `<div class="gt">${ord.filter(n=>sBy.has(n)).map(n=>{ const d=dget(D,n); return `<div>${chip(d,sk)}</div><div class="lane">${sBy.get(n).sort(by("stint_number")).map(z=>{ const a=z.lap_start||1,e=z.lap_end||a; return `<span class="stn" style="left:${(a-1)/mx*100}%;width:${(e-a+1)/mx*100}%;--c:${TY[z.compound]||"#777"}" title="Stint ${z.stint_number}: ${esc(z.compound||"?")} · laps ${a}–${e} · ${z.tyre_age_at_start||0} laps old at start">${esc((z.compound||"?")[0])}${z.tyre_age_at_start?"<small style='font-weight:600'>&nbsp;+"+z.tyre_age_at_start+"</small>":""}</span>`; }).join("")}</div>`; }).join("")}<div></div><div class="ax">${ticks.map(t=>`<span style="left:${(t-.5)/mx*100}%">L${t}</span>`).join("")}</div></div>
      <div class="chips" style="margin-top:12px">${Object.entries(TY).filter(([c])=>stn.some(z=>z.compound===c)).map(([c])=>`<span class="muted" style="display:inline-flex;gap:6px;align-items:center;font-size:13px">${tyre(c)} ${c[0]+c.slice(1).toLowerCase()}</span>`).join("")}<span class="dim" style="font-size:13px">+n = tyre age at fitting</span></div>`; });

  /* pits */
  fill("xPit",async()=>{ const pit=await P.pit; if(!pit.length) return empty("No pit stops","");
    const hasStop=pit.some(p=>p.stop_duration!=null); const k=hasStop?"stop_duration":"lane_duration";
    const rows=pit.filter(p=>p[k]!=null).sort(by(k)).slice(0,20);
    return `<div style="max-height:520px;overflow:auto">${hbars(rows.map(p=>{const d=dget(D,p.driver_number); return {label:`${chip(d,sk)} <span class="dim" style="font-size:12px">L${p.lap_number??"?"}</span>`,v:p[k],c:d.col,t:fN(p[k],1)+"s"};}))}</div><div class="hint">${hasStop?"Time stationary in the box":"Time in the pit lane (stationary times not available for this session)"}. ${pit.length>20?"Fastest 20 of "+pit.length+".":""}</div>`; });

  /* race control */
  fill("xRc",async b=>{ const rc=(await P.rc).slice().sort(by(x=>ms(x.date))); if(!rc.length) return empty("No messages","");
    const cats=["All",...new Set(rc.map(x=>x.category).filter(Boolean))]; let cur="All";
    const paint=()=>{ const list=rc.filter(x=>cur==="All"||x.category===cur);
      $("#rcF").innerHTML=list.map(x=>{ const f=FLAGC[x.flag]; const d=x.driver_number!=null?D.get(x.driver_number):null; return `<div class="fi"><span class="tm">${fTime(ms(x.date))}</span><span class="lp">${x.lap_number!=null?"L"+x.lap_number:""}</span><span class="msg">${f?`<span class="fl-p" style="background:${f[0]};color:${f[1]}">${esc(x.flag)}</span>`:""}${esc(x.message)} ${d?chip(d,sk):""}</span></div>`; }).join("")||empty("Nothing in this category",""); };
    b.innerHTML=`<div class="chips" id="rcC" style="margin-bottom:10px">${cats.map(c=>`<button class="chipb ${c===cur?"on":""}" data-c="${esc(c)}">${esc(c.replace(/([a-z])([A-Z])/g,"$1 $2"))}</button>`).join("")}</div><div class="feed" id="rcF"></div>`;
    $("#rcC").onclick=e=>{ const t=e.target.closest("[data-c]"); if(!t) return; cur=t.dataset.c; $$("#rcC .chipb").forEach(x=>x.classList.toggle("on",x===t)); paint(); }; paint(); });

  /* weather */
  fill("xWx",async b=>{ const wx=await P.wx; if(!wx.length) return empty("No weather data","");
    const last=wx[wx.length-1]; const rain=wx.some(w=>w.rainfall&&+w.rainfall>0);
    b.innerHTML=`<div class="kpis mini" style="grid-template-columns:repeat(auto-fit,minmax(104px,1fr));margin-bottom:8px"><div class="kpi"><div class="l">Track</div><div class="v">${fN(last.track_temperature)}°</div></div><div class="kpi"><div class="l">Air</div><div class="v">${fN(last.air_temperature)}°</div></div><div class="kpi"><div class="l">Humidity</div><div class="v">${fN(last.humidity,0)}%</div></div><div class="kpi"><div class="l">Wind</div><div class="v">${fN(last.wind_speed)} m/s</div></div><div class="kpi"><div class="l">Rain</div><div class="v" style="color:${rain?"var(--blue)":"inherit"}">${rain?"Yes":"No"}</div></div></div><div id="wxC"></div><div class="hint">Latest reading in the tiles; temperatures over the session below.</div>`;
    chart($("#wxC"),{height:200,xTime:true,unit:"°C",yFmt:v=>fN(v,1),series:[{id:"t",name:"Track",color:"#ff6b3d",pts:wx.map(w=>[ms(w.date),w.track_temperature])},{id:"a",name:"Air",color:"#38bdf8",pts:wx.map(w=>[ms(w.date),w.air_temperature])}]}); });

  /* overtakes */
  if(isRace) fill("xOt",async()=>{ const ot=await P.ot; if(!ot.length) return empty("No overtakes recorded","OpenF1's overtake data may be incomplete.");
    const made={},lost={}; ot.forEach(o=>{ made[o.overtaking_driver_number]=(made[o.overtaking_driver_number]||0)+1; lost[o.overtaken_driver_number]=(lost[o.overtaken_driver_number]||0)+1; });
    const rows=Object.keys({...made,...lost}).map(Number).map(n=>({d:dget(D,n),m:made[n]||0,l:lost[n]||0})).sort((a,b)=>b.m-a.m||a.l-b.l);
    const mx=Math.max(...rows.map(r=>r.m),1);
    return `<div style="max-height:520px;overflow:auto">${rows.map(r=>`<div class="hb"><div>${chip(r.d,sk)}</div><div class="tr"><i style="left:0;width:${r.m/mx*100}%;--c:${r.d.col}"></i></div><div class="v">${r.m} <span class="dim" style="font-weight:400;font-size:12.5px">/ −${r.l}</span></div></div>`).join("")}</div><div class="hint">Moves made · <span class="dim">/ −times passed</span></div>`; });

  /* radio */
  fill("xRad",async()=>{ const rad=(await P.radio).slice().sort(by(x=>ms(x.date))); if(!rad.length) return empty("No radio for this session","Coverage is patchy, especially from 2026.");
    return `<div class="feed">${rad.map(x=>{const d=dget(D,x.driver_number); return `<div class="radio"><span>${chip(d,sk)}</span><span class="dim" style="font-size:13px">${fTime(ms(x.date))}</span>${okUrl(x.recording_url)?`<audio controls preload="none" src="${esc(x.recording_url)}"></audio>`:"<span></span>"}</div>`;}).join("")}</div>`; });

  body.addEventListener("click",e=>{ const tr=e.target.closest("tr[data-href]"); if(tr&&!e.target.closest("a")) location.hash=tr.dataset.href; });
}

/* ================================================================ DRIVER */
async function viewDriver(sk,dn){
  const rid=S.rid, live=()=>rid===S.rid, fill=mkFill(live); setNav("");
  app.innerHTML=`<section class="hero dhero"><div class="hero-in" id="dHero"><div class="skel big"></div></div></section><div class="wrap page-wrap" id="dBody"></div>`;
  let s,m,D;
  try{ s=await getSession(sk); if(!s){ if(live()) app.innerHTML=`<div class="wrap">${empty("Session not found","")}</div>`; return; }
    [m,D]=await Promise.all([getMeeting(s.meeting_key),soft(getDrivers({session_key:sk})).then(r=>r instanceof Map?r:new Map())]); }
  catch(e){ if(live()) $("#dHero").innerHTML=errHtml(e); return; }
  if(!live()) return; m=m||{};
  const d=dget(D,dn), isRace=s.session_type==="Race";
  $("#yearSel").value=s.year;
  crumbs([["Season "+s.year,"#/season/"+s.year],[m.meeting_name||"Grand Prix","#/meeting/"+s.meeting_key],[s.session_name,"#/session/"+sk],[d.name,"#/driver/"+sk+"/"+dn]]);
  const hero=$(".dhero"); hero.style.setProperty("--tc",d.col);
  const others=[...D.values()].sort(by("num"));
  $("#dHero").innerHTML=`<div class="dh">${headImg(d,"hs xl")}<div class="dnum">${d.num}</div><div class="who"><div class="muted" style="font-weight:700">${flagImg(m)} &nbsp;${esc(m.meeting_name||"")} · <a href="#/session/${sk}" style="text-decoration:underline">${esc(s.session_name)}</a></div><h1 style="margin:4px 0 2px">${esc(d.name)}</h1><div style="font-size:18px;color:${d.col};font-weight:700">${esc(d.team)}</div>
    <div class="pills"><select class="sel" id="dSw" aria-label="Switch driver">${others.map(o=>`<option value="${o.num}" ${o.num===dn?"selected":""}>${esc(o.ac)} · ${esc(o.name)}</option>`).join("")}</select><a class="pill" href="#/session/${sk}">← Session dashboard</a></div></div></div>`;
  $("#dSw").onchange=e=>location.hash=`#/driver/${sk}/${e.target.value}`;
  const body=$("#dBody");
  body.innerHTML=`<div class="kpis" id="dKpi"><div class="kpi"><div class="skel" style="height:50px"></div></div><div class="kpi"><div class="skel" style="height:50px"></div></div><div class="kpi"><div class="skel" style="height:50px"></div></div></div>
    ${card("dTel","Telemetry studio","Pick a lap — speed, throttle, brake and gear traces with a live track map. Compare against any rival.")}
    <div class="grid ${isRace?"g2":""}" ${isRace?"":'style="display:block"'}>${card("dPace","Lap times","Coloured by tyre compound")}${isRace?card("dGap","Gap to leader","Seconds behind P1 and to the car ahead"):""}</div>
    ${card("dLaps","Lap by lap","Sector times and mini-sectors · click a lap to load its telemetry")}
    <div class="grid g2">${card("dStr","Strategy","Stints and pit stops")}${card("dRc","Race control","Messages involving this car")}</div>
    ${card("dRad","Team radio","")}`;
  const P={res:soft(api("session_result",{session_key:sk})),laps:soft(api("laps",{session_key:sk})),stints:soft(api("stints",{session_key:sk})),pit:soft(api("pit",{session_key:sk})),rc:soft(api("race_control",{session_key:sk})),radio:soft(api("team_radio",{session_key:sk}))};
  if(isRace){ P.int=api("intervals",{session_key:sk,driver_number:dn}); P.ot=soft(api("overtakes",{session_key:sk})); P.grid=soft(api("starting_grid",{session_key:sk})); }
  const myLaps=P.laps.then(l=>lapEnds(l.filter(x=>x.driver_number===dn)));
  const myStints=P.stints.then(x=>x.filter(z=>z.driver_number===dn).sort(by("stint_number")));
  const compAt=(st,lap)=>{ const z=st.find(z=>lap>=(z.lap_start||1)&&lap<=(z.lap_end||1e9)); return z?z.compound:null; };

  /* KPIs */
  (async()=>{ const [r,l,pit,ot,grid,all]=await Promise.all([P.res,myLaps,P.pit,isRace?P.ot:[],isRace?P.grid:[],P.laps]); if(!live()) return;
    const me=r.find(x=>x.driver_number===dn); const k=[];
    const status=me&&(me.dsq?"DSQ":me.dns?"DNS":me.dnf?"DNF":"");
    if(me) k.push(`<div class="kpi acc" style="--tc:${d.col}"><div class="l">Result</div><div class="v">${status||("P"+me.position)}</div><div class="s">${(()=>{const g=grid.find(x=>x.driver_number===dn); if(!g||!me.position) return me.number_of_laps!=null?me.number_of_laps+" laps":""; const v=g.position-me.position; return `Started P${g.position} · ${v>0?"+"+v:v} places`;})()}</div></div>`);
    const bl=l.filter(x=>x.lap_duration!=null).sort(by("lap_duration"))[0]; const sb=Math.min(...all.filter(x=>x.lap_duration!=null).map(x=>x.lap_duration));
    if(bl) k.push(`<div class="kpi ${bl.lap_duration===sb?"pur":""}"><div class="l">Best lap</div><div class="v">${lapT(bl.lap_duration)}</div><div class="s">Lap ${bl.lap_number}${bl.lap_duration===sb?" · fastest of session":` · +${(bl.lap_duration-sb).toFixed(3)} to fastest`}</div></div>`);
    const cl=cleanLaps(l,pit,1.07).map(x=>x.lap_duration); if(cl.length) k.push(`<div class="kpi"><div class="l">Typical pace</div><div class="v">${lapT(median(cl))}</div><div class="s">Median of ${cl.length} clean laps</div></div>`);
    const ts=Math.max(...l.map(x=>x.st_speed||0)); if(ts>0) k.push(`<div class="kpi"><div class="l">Top speed trap</div><div class="v">${fN(ts,0)} km/h</div><div class="s">Max at the speed trap</div></div>`);
    const mp=pit.filter(p=>p.driver_number===dn); const fs=mp.filter(p=>p.stop_duration!=null).sort(by("stop_duration"))[0];
    k.push(`<div class="kpi"><div class="l">Pit stops</div><div class="v">${mp.length}</div><div class="s">${fs?"Best "+fN(fs.stop_duration,1)+"s stationary":"—"}</div></div>`);
    if(isRace) k.push(`<div class="kpi"><div class="l">Overtakes</div><div class="v">${ot.filter(o=>o.overtaking_driver_number===dn).length}</div><div class="s">Passed ${ot.filter(o=>o.overtaken_driver_number===dn).length} time(s)</div></div>`);
    $("#dKpi").innerHTML=k.join(""); })();

  /* pace by stint */
  fill("dPace",async b=>{ const [l,st,pit]=await Promise.all([myLaps,myStints,P.pit]); const ps=pitLapSet(pit);
    const ok=l.filter(x=>x.lap_duration!=null); if(!ok.length) return empty("No timed laps","");
    const best=Math.min(...ok.map(x=>x.lap_duration)); const keep=ok.filter(x=>x.lap_duration<=best*1.25);
    const groups=st.length? st.map(z=>({id:"s"+z.stint_number,name:`Stint ${z.stint_number} · ${(z.compound||"?").toLowerCase()}`,color:TY[z.compound]||"#999",pts:keep.filter(x=>x.lap_number>=(z.lap_start||1)&&x.lap_number<=(z.lap_end||1e9)).map(x=>[x.lap_number,x.lap_duration])})) : [{id:"all",name:d.ac,color:d.col,pts:keep.map(x=>[x.lap_number,x.lap_duration])}];
    b.innerHTML=`<div id="dPaceC"></div><div class="hint">Laps more than 25% off the best (in-laps, SC laps) hidden. ${[...ps].filter(k=>k.startsWith(dn+":")).length?"Pit laps: "+[...ps].filter(k=>k.startsWith(dn+":")).map(k=>"L"+k.split(":")[1]).join(", "):""}</div>`;
    chart($("#dPaceC"),{height:300,dots:true,xInt:true,xLabel:"Lap",xFmt:v=>String(Math.round(v)),yFmt:lapT,snap:.6,series:groups}); });

  /* gaps */
  if(isRace) fill("dGap",async b=>{ const iv=await P.int; if(!iv.length) return empty("No interval data","");
    const num=v=>typeof v==="number"?v:null;
    b.innerHTML='<div id="dGapC"></div><div class="hint">Lapped periods and laps as leader show as gaps in the line.</div>';
    chart($("#dGapC"),{height:300,xTime:true,unit:"s",yFmt:v=>fN(v,1),series:[{id:"g",name:"To leader",color:d.col,pts:iv.map(x=>[ms(x.date),num(x.gap_to_leader)])},{id:"i",name:"To car ahead",color:"#f4f4f6",op:.6,w:1.4,pts:iv.map(x=>[ms(x.date),num(x.interval)])}]}); });

  /* lap table */
  let selectLap=()=>{};
  fill("dLaps",async b=>{ const [l,all,st,pit]=await Promise.all([myLaps,P.laps,myStints,P.pit]); if(!l.length) return empty("No laps","");
    const ps=pitLapSet(pit); const sb=[1,2,3].map(i=>Math.min(...all.map(x=>x["duration_sector_"+i]).filter(v=>v!=null)));
    const pb=[1,2,3].map(i=>Math.min(...l.map(x=>x["duration_sector_"+i]).filter(v=>v!=null)));
    const bestLap=Math.min(...all.filter(x=>x.lap_duration!=null).map(x=>x.lap_duration)), myBest=Math.min(...l.filter(x=>x.lap_duration!=null).map(x=>x.lap_duration));
    const sc=(v,i)=>v==null?"—":`<span class="${v===sb[i]?"sec-p":v===pb[i]?"sec-g":""}">${v.toFixed(3)}</span>`;
    const segs=a=>Array.isArray(a)&&a.some(v=>v)?`<span class="segs">${a.map(v=>`<i style="background:${SEG[v]||"#2a2a33"}"></i>`).join("")}</span>`:"";
    b.innerHTML=`<div class="lapbox"><table class="laps"><thead><tr><th>Lap</th><th>Time</th><th>S1</th><th>S2</th><th>S3</th><th class="hide-m">Mini-sectors</th><th class="hide-m">Trap</th><th>Tyre</th></tr></thead><tbody>${l.map(x=>{ const pitL=x.is_pit_out_lap||ps.has(dn+":"+x.lap_number);
      return `<tr data-lap="${x.lap_number}" class="${pitL?"pit":""}"><td><b>${x.lap_number}</b>${x.is_pit_out_lap?' <span class="dim" style="font-size:12px">out</span>':ps.has(dn+":"+x.lap_number)?' <span class="dim" style="font-size:12px">in</span>':""}</td><td class="${x.lap_duration===bestLap?"sec-p":x.lap_duration===myBest?"sec-g":""}">${lapT(x.lap_duration)}</td><td>${sc(x.duration_sector_1,0)}</td><td>${sc(x.duration_sector_2,1)}</td><td>${sc(x.duration_sector_3,2)}</td><td class="hide-m">${segs(x.segments_sector_1)} ${segs(x.segments_sector_2)} ${segs(x.segments_sector_3)}</td><td class="hide-m">${x.st_speed??"—"}</td><td>${compAt(st,x.lap_number)?tyre(compAt(st,x.lap_number)):""}</td></tr>`; }).join("")}</tbody></table></div>
      <div class="hint"><span class="sec-p">Purple</span> session best · <span class="sec-g">green</span> personal best · mini-sectors: <span style="color:var(--purple)">■</span> fastest <span style="color:var(--green)">■</span> personal best <span style="color:var(--yellow)">■</span> slower</div>`;
    b.querySelector("tbody").onclick=e=>{ const tr=e.target.closest("tr[data-lap]"); if(tr){ selectLap(+tr.dataset.lap); $("#dTel").scrollIntoView({behavior:"smooth"}); } };
  });

  /* strategy */
  fill("dStr",async()=>{ const [st,pit,l]=await Promise.all([myStints,P.pit,myLaps]); const mp=pit.filter(p=>p.driver_number===dn).sort(by(p=>ms(p.date)));
    if(!st.length&&!mp.length) return empty("No strategy data","");
    const mx=Math.max(...st.map(z=>z.lap_end||0),...l.map(x=>x.lap_number||0),1);
    return `${st.length?`<div class="gt" style="grid-template-columns:0 minmax(0,1fr)"><div></div><div class="lane" style="height:34px">${st.map(z=>{const a=z.lap_start||1,e=z.lap_end||a; return `<span class="stn" style="left:${(a-1)/mx*100}%;width:${(e-a+1)/mx*100}%;--c:${TY[z.compound]||"#777"};font-size:12px">${esc(z.compound||"?")} · ${e-a+1}</span>`;}).join("")}</div></div>
      <table class="tt" style="margin-top:12px"><thead><tr><th>Stint</th><th>Tyre</th><th class="n">Laps</th><th class="n">Age at start</th></tr></thead><tbody>${st.map(z=>`<tr><td>${z.stint_number}</td><td>${tyre(z.compound)} ${esc(z.compound||"")}</td><td class="n">${z.lap_start}–${z.lap_end}</td><td class="n">${z.tyre_age_at_start??"—"}</td></tr>`).join("")}</tbody></table>`:""}
      ${mp.length?`<h3 style="font-size:15px;margin:16px 0 6px">Pit stops</h3><table class="tt"><thead><tr><th>Lap</th><th>Time</th><th class="n">Stationary</th><th class="n">Pit lane</th></tr></thead><tbody>${mp.map(p=>`<tr><td>${p.lap_number??"—"}</td><td>${fTime(ms(p.date))}</td><td class="n">${p.stop_duration!=null?fN(p.stop_duration,1)+"s":"—"}</td><td class="n">${fN(p.lane_duration??p.pit_duration,1)}s</td></tr>`).join("")}</tbody></table>`:""}`; });

  /* race control */
  fill("dRc",async()=>{ const rc=(await P.rc).filter(x=>x.driver_number===dn||new RegExp(`CAR ${dn}\\b`).test(x.message||"")).sort(by(x=>ms(x.date)));
    if(!rc.length) return empty("Clean session","No race-control messages mention this car.");
    return `<div class="feed">${rc.map(x=>{const f=FLAGC[x.flag]; return `<div class="fi"><span class="tm">${fTime(ms(x.date))}</span><span class="lp">${x.lap_number!=null?"L"+x.lap_number:""}</span><span class="msg">${f?`<span class="fl-p" style="background:${f[0]};color:${f[1]}">${esc(x.flag)}</span>`:""}${esc(x.message)}</span></div>`;}).join("")}</div>`; });

  /* radio */
  fill("dRad",async()=>{ const rad=(await P.radio).filter(x=>x.driver_number===dn).sort(by(x=>ms(x.date))); if(!rad.length) return empty("No radio published for this driver","");
    return `<div class="feed">${rad.map(x=>`<div class="radio" style="grid-template-columns:70px minmax(0,1fr)"><span class="dim">${fTime(ms(x.date))}</span>${okUrl(x.recording_url)?`<audio controls preload="none" src="${esc(x.recording_url)}"></audio>`:""}</div>`).join("")}</div>`; });

  /* telemetry studio */
  fill("dTel",async b=>{ const [l,all,pit]=await Promise.all([myLaps,P.laps,P.pit]);
    const timed=l.filter(x=>x._t0!=null&&x._t1!=null);
    if(!timed.length) return empty("No lap timing to anchor telemetry","");
    const clean=cleanLaps(timed,pit,0).filter(x=>x._t0!=null); const fast=(clean.length?clean:timed).filter(x=>x.lap_duration!=null).sort(by("lap_duration"))[0]||timed[0];
    const allBy=group(all,"driver_number");
    const lapOpts=(L,sel)=>L.map(x=>`<option value="${x.lap_number}" ${x.lap_number===sel?"selected":""}>Lap ${x.lap_number} · ${lapT(x.lap_duration)}${x.is_pit_out_lap?" (out)":""}</option>`).join("");
    b.innerHTML=`<div class="tctl"><label>Lap <select class="sel" id="tLap">${lapOpts(timed,fast.lap_number)}</select></label>
      <label>Compare with <select class="sel" id="tCmp"><option value="">Nobody</option>${others.filter(o=>o.num!==dn).map(o=>`<option value="${o.num}">${esc(o.ac)} · ${esc(o.name)}</option>`).join("")}</select></label>
      <label id="tCmpL" style="display:none">Their lap <select class="sel" id="tCmpLap"></select></label></div>
      <div id="tOut"><div class="skel big"></div></div>`;
    let lapA=fast.lap_number, cmp=null, lapB=null, seq=0;
    const lapsOf=n=>lapEnds((allBy.get(n)||[])).filter(x=>x._t0!=null&&x._t1!=null);
    const fetchLap=async(n,lap)=>{ const p={session_key:sk,driver_number:n,"date>=":new Date(lap._t0).toISOString(),"date<":new Date(lap._t1+300).toISOString()};
      const [cd,loc]=await Promise.all([api("car_data",p),soft(api("location",p))]);
      const T=r=>({...r,t:(ms(r.date)-lap._t0)/1000});
      return {cd:cd.map(T).sort(by("t")),loc:loc.map(T).sort(by("t")).filter(r=>r.x!=null&&r.y!=null&&!(r.x===0&&r.y===0)),lap}; };
    const run=async()=>{ const my=++seq; const out=$("#tOut"); if(!out) return; out.innerHTML='<div class="skel big"></div>';
      try{ const A=timed.find(x=>x.lap_number===lapA); const LB=cmp?lapsOf(cmp):[]; const Bl=cmp?LB.find(x=>x.lap_number===lapB):null;
        const [a,bb]=await Promise.all([fetchLap(dn,A),Bl?fetchLap(cmp,Bl):null]); if(my!==seq||!live()) return;
        renderTel(out,a,bb,d,cmp?dget(D,cmp):null); }
      catch(e){ if(my===seq&&live()) out.innerHTML=errHtml(e); } };
    $("#tLap").onchange=e=>{ lapA=+e.target.value; run(); };
    $("#tCmp").onchange=e=>{ cmp=e.target.value?+e.target.value:null; const box=$("#tCmpL");
      if(!cmp){ box.style.display="none"; lapB=null; run(); return; }
      const L=lapsOf(cmp); const cl=cleanLaps(L,pit,0); const f=(cl.length?cl:L).filter(x=>x.lap_duration!=null).sort(by("lap_duration"))[0];
      lapB=f?f.lap_number:(L[0]&&L[0].lap_number); $("#tCmpLap").innerHTML=lapOpts(L,lapB); box.style.display=L.length?"flex":"none"; run(); };
    $("#tCmpLap").onchange=e=>{ lapB=+e.target.value; run(); };
    selectLap=n=>{ if(!timed.some(x=>x.lap_number===n)) return; lapA=n; $("#tLap").value=n; run(); };
    run();
  });
}
function speedCol(v,lo,hi){ const t=Math.max(0,Math.min(1,(v-lo)/((hi-lo)||1))); const st=[[59,79,216],[79,193,198],[247,228,99],[232,69,44]]; const f=t*3, i=Math.min(2,Math.floor(f)), r=f-i; const c=st[i].map((x,k)=>Math.round(x+(st[i+1][k]-x)*r)); return `rgb(${c})`; }
function renderTel(out,a,b,dA,dB){
  if(!a.cd.length){ out.innerHTML=empty("No telemetry for this lap","OpenF1 has no car data in this lap's time window."); return; }
  const colB=dB?(dB.col.toLowerCase()===dA.col.toLowerCase()?"#f4f4f6":dB.col):null;
  const dt=b&&a.lap.lap_duration!=null&&b.lap.lap_duration!=null?b.lap.lap_duration-a.lap.lap_duration:null;
  out.innerHTML=`<div class="vs"><span><b style="color:${dA.col}">${esc(dA.ac)}</b> lap ${a.lap.lap_number} · <b>${lapT(a.lap.lap_duration)}</b></span>${b?`<span><b style="color:${colB}">${esc(dB.ac)}</b> lap ${b.lap.lap_number} · <b>${lapT(b.lap.lap_duration)}</b></span><span class="${dt>0?"sec-g":"dim"}">${dt!=null?(dt>0?`${esc(dA.ac)} faster by ${dt.toFixed(3)}s`:dt<0?`${esc(dB.ac)} faster by ${(-dt).toFixed(3)}s`:"Dead heat"):""}</span>`:""}<span class="dim">Top speed ${fN(Math.max(...a.cd.map(r=>r.speed||0)),0)} km/h · Max RPM ${fN(Math.max(...a.cd.map(r=>r.rpm||0)),0)}</span></div>
    <div class="tgrid"><div><div id="cSp"></div><div id="cTh"></div><div id="cBr"></div><div id="cGe"></div></div>
    <div><div class="tmap" id="tMap"></div><div class="scale"></div><div class="scl"><span id="sLo"></span><span>Speed along ${esc(dA.ac)}'s lap</span><span id="sHi"></span></div><div class="hint">Traces are aligned by seconds into the lap. Hover a trace to follow the car on the map.</div></div></div>`;
  const g=syncGroup();
  const ser=(k,f=v=>v)=>[{id:"a",name:dA.ac,color:dA.col,pts:a.cd.map(r=>[r.t,f(r[k])])},...(b?[{id:"b",name:dB.ac,color:colB,pts:b.cd.map(r=>[r.t,f(r[k])]),w:1.6}]:[])];
  const base={sync:g,xLabel:"",xFmt:v=>v.toFixed(1)+"s",legend:false};
  chart($("#cSp"),{...base,height:200,unit:" km/h",yFmt:v=>fN(v,0),series:ser("speed"),hint:"Speed (km/h)"});
  chart($("#cTh"),{...base,height:110,unit:"%",yMin:0,yMax:100,yFmt:v=>fN(v,0),series:ser("throttle"),hint:"Throttle (%)"});
  chart($("#cBr"),{...base,height:90,yMin:0,yMax:100,yTicks:[0,100],yFmt:v=>v>=50?"On":"Off",series:ser("brake"),step:true,hint:"Brake"});
  chart($("#cGe"),{...base,height:120,yMin:0,yMax:8.5,yInt:true,yFmt:v=>v===0?"N":String(v),series:ser("n_gear"),step:true,hint:"Gear"});
  /* track map */
  const map=$("#tMap"); const L=a.loc;
  if(L.length<5){ map.innerHTML=empty("No location data for this lap",""); g.list.push({cursor(){}}); return; }
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity; for(const p of L.concat(b?b.loc:[])){ if(p.x<x0)x0=p.x; if(p.x>x1)x1=p.x; if(p.y<y0)y0=p.y; if(p.y>y1)y1=p.y; }
  const pad=Math.max(x1-x0,y1-y0)*.06, vb=`${x0-pad} ${-(y1+pad)} ${x1-x0+2*pad} ${y1-y0+2*pad}`, sw=Math.max(x1-x0,y1-y0)/110;
  // speed at each location sample (nearest car_data by time)
  const sp=a.cd.filter(r=>r.speed!=null).map(r=>[r.t,r.speed]); const lo=Math.min(...sp.map(p=>p[1])), hi=Math.max(...sp.map(p=>p[1]));
  $("#sLo").textContent=fN(lo,0)+" km/h"; $("#sHi").textContent=fN(hi,0)+" km/h";
  let segs=""; for(let i=1;i<L.length;i++){ const v=nearest(sp,L[i].t); segs+=`<line x1="${L[i-1].x}" y1="${-L[i-1].y}" x2="${L[i].x}" y2="${-L[i].y}" stroke="${speedCol(v?v[1]:lo,lo,hi)}" stroke-width="${sw}" stroke-linecap="round"/>`; }
  const ghost=b&&b.loc.length>5?`<polyline points="${b.loc.map(p=>p.x+","+(-p.y)).join(" ")}" fill="none" stroke="${colB}" stroke-width="${sw*2.4}" stroke-opacity=".18" stroke-linejoin="round"/>`:"";
  const st=L[0];
  map.innerHTML=`<svg viewBox="${vb}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Track map coloured by speed">${ghost}${segs}<circle cx="${st.x}" cy="${-st.y}" r="${sw*1.6}" fill="#fff"/><g id="mk"></g></svg>`;
  const locAt=(arr,t)=>{ const P=arr.map(p=>[p.t,p]); return nearest(P,t); };
  const PA=a.loc.map(p=>[p.t,p]), PB=b?b.loc.map(p=>[p.t,p]):[];
  g.list.push({cursor(t){ const mk=$("#mk"); if(!mk) return; if(t==null){ mk.innerHTML=""; return; }
    const pa=nearest(PA,t), pb=PB.length?nearest(PB,t):null;
    mk.innerHTML=(pb?`<circle cx="${pb[1].x}" cy="${-pb[1].y}" r="${sw*2.6}" fill="${colB}" stroke="#0c0c12" stroke-width="${sw*.6}"/>`:"")+(pa?`<circle cx="${pa[1].x}" cy="${-pa[1].y}" r="${sw*3}" fill="${dA.col}" stroke="#fff" stroke-width="${sw*.7}"/>`:""); }});
  void locAt;
}

/* ================================================================ LATEST + router */
async function viewLatest(){
  setNav("latest"); app.innerHTML=`<div class="wrap"><div class="skel big" style="margin-top:20px"></div></div>`;
  try{ const s=(await api("sessions",{session_key:"latest"}))[0]; if(s) location.replace("#/session/"+s.session_key); else app.innerHTML=`<div class="wrap">${empty("No session found","")}</div>`; }
  catch(e){ app.innerHTML=`<div class="wrap" style="padding-top:20px">${errHtml(e)}</div>`; }
}
const curYear=()=>LS.get("year",new Date().getFullYear());
const routes=[[/^#?\/?$/,()=>viewSeason(curYear())],[/^#\/season\/(\d{4})$/,m=>{LS.set("year",+m[1]);return viewSeason(+m[1]);}],[/^#\/meeting\/([\w-]+)$/,m=>viewMeeting(m[1])],[/^#\/session\/([\w-]+)$/,m=>viewSession(m[1])],[/^#\/driver\/([\w-]+)\/(\d+)$/,m=>viewDriver(m[1],+m[2])],[/^#\/latest$/,()=>viewLatest()]];
function route(){
  S.rid++; S.timers.forEach(clearInterval); S.timers=[];
  const h=location.hash||"#/";
  for(const [re,fn] of routes){ const m=h.match(re); if(m){ window.scrollTo(0,0); Promise.resolve(fn(m)).catch(e=>{ console.error(e); app.innerHTML=`<div class="wrap" style="padding-top:20px">${errHtml(e)}</div>`; }); return; } }
  crumbs([["Not found",""]]); app.innerHTML=`<div class="wrap">${empty("Page not found","<a href='#/'>Go to the season</a>")}</div>`;
}
/* year select */
const ySel=$("#yearSel"); const cy=new Date().getFullYear();
for(let y=cy;y>=2023;y--) ySel.insertAdjacentHTML("beforeend",`<option value="${y}">${y}</option>`);
ySel.onchange=()=>location.hash="#/season/"+ySel.value;
/* settings */
const dlg=$("#settings");
$("#setBtn").onclick=()=>{ $("#tokIn").value=S.token; dlg.showModal?dlg.showModal():dlg.setAttribute("open",""); };
$("#closeSet").onclick=()=>dlg.close();
$("#saveSet").onclick=()=>{ S.token=$("#tokIn").value.trim(); LS.set("token",S.token); S.cache.clear(); dlg.close(); route(); };
$("#clrCache").onclick=()=>{ S.cache.clear(); dlg.close(); route(); };
window.addEventListener("hashchange",route);
route();
}
