"use strict";
/* ============================================================
   Endpoint catalogue (from https://openf1.org/docs/)
   type codes: i int · n number · s string · b bool · d date · u url · a array · k key (accepts "latest")
   ============================================================ */
const BASE = "https://api.openf1.org/v1/";
const C = {
  date:["d","UTC timestamp, ISO 8601."],
  driver_number:["i","Driver's season number."],
  meeting_key:["k","Meeting ID. Accepts `latest` for the most recent/current meeting."],
  session_key:["k","Session ID. Accepts `latest` for the most recent/current session."],
};
const ENDPOINTS = [
  {id:"meetings", group:"Event", desc:"Grand Prix or testing weekends. A meeting usually contains several sessions. Updated daily at midnight UTC.",
   fields:{circuit_key:["i","Circuit ID."],circuit_image:["u","Circuit image URL."],circuit_info_url:["u","URL of detailed circuit JSON (MultiViewer data)."],circuit_short_name:["s","Circuit short name."],circuit_type:["s","Permanent, Temporary - Street, or Temporary - Road."],country_code:["s","Country code."],country_flag:["u","Flag image URL."],country_key:["i","Country ID."],country_name:["s","Country name."],date_end:["d","UTC end time, ISO 8601."],date_start:["d","UTC start time, ISO 8601."],gmt_offset:["s","Local offset from GMT (HH:MM:SS)."],is_cancelled:["b","Whether the meeting was cancelled."],location:["s","City or location."],meeting_key:C.meeting_key,meeting_name:["s","Meeting name."],meeting_official_name:["s","Official meeting name."],year:["i","Year."]},
   samples:[{d:1,l:"Singapore 2026",q:"year=2026&country_name=Singapore"},{l:"All 2025 meetings",q:"year=2025"},{l:"Street circuits 2025",q:"year=2025&circuit_type=Temporary - Street"},{l:"Latest meeting",q:"meeting_key=latest"}],
   chart:null},
  {id:"sessions", group:"Event", desc:"Sessions within a meeting — practice, qualifying, sprint, race and so on. Updated daily at midnight UTC.",
   fields:{circuit_key:["i","Circuit ID."],circuit_short_name:["s","Circuit short name."],country_code:["s","Country code."],country_key:["i","Country ID."],country_name:["s","Country name."],date_end:["d","UTC end time, ISO 8601."],date_start:["d","UTC start time, ISO 8601."],gmt_offset:["s","Local offset from GMT (HH:MM:SS)."],is_cancelled:["b","Whether the session was cancelled."],location:["s","City or location."],meeting_key:C.meeting_key,session_key:C.session_key,session_name:["s","Session name (e.g. Practice 1, Qualifying, Race)."],session_type:["s","Session type (e.g. Practice, Qualifying, Race)."],year:["i","Year."]},
   samples:[{d:1,l:"Belgium 2023 Sprint Quali",q:"country_name=Belgium&session_name=Sprint Qualifying&year=2023"},{d:1,l:"September 2023",q:"date_start>=2023-09-01&date_end<=2023-09-30"},{d:1,l:"All 2023 (CSV)",q:"year=2023&csv=true"},{l:"2025 races",q:"year=2025&session_type=Race"},{l:"Latest session",q:"session_key=latest"}],
   chart:null},
  {id:"drivers", group:"Event", desc:"Driver details for a specific session.",
   fields:{broadcast_name:["s","Name as shown on TV."],country_code:["s","Country code (deprecated — to be removed after the 2026 season)."],driver_number:C.driver_number,first_name:["s","First name."],full_name:["s","Full name."],headshot_url:["u","URL of the driver's photo."],last_name:["s","Last name."],meeting_key:C.meeting_key,name_acronym:["s","Three-letter acronym."],session_key:C.session_key,team_colour:["s","Team colour as RRGGBB hex."],team_name:["s","Team name."]},
   samples:[{d:1,l:"Driver #1 · session 9158",q:"driver_number=1&session_key=9158"},{l:"Whole grid · 9158",q:"session_key=9158"},{l:"Latest session grid",q:"session_key=latest"}],
   chart:{type:"bar",x:"name_acronym",y:"driver_number",g:""}},

  {id:"session_result", group:"Results", desc:"Standings after a session. Available a few minutes after official results are published on the F1 website.",
   fields:{dnf:["b","Did not finish (race and qualifying only)."],dns:["b","Did not start (race and qualifying only)."],dsq:["b","Disqualified."],driver_number:C.driver_number,duration:["n","Best lap (practice/qualifying) or total race time, in seconds. In qualifying: array of Q1, Q2, Q3."],gap_to_leader:["n","Gap to leader in seconds, or +N LAP(S). In qualifying: array of Q1, Q2, Q3."],number_of_laps:["i","Laps completed."],meeting_key:C.meeting_key,position:["i","Final position."],session_key:C.session_key},
   samples:[{d:1,l:"Top 3 · 7782",q:"session_key=7782&position<=3"},{l:"Full result · 7782",q:"session_key=7782"},{l:"DNFs · 7782",q:"session_key=7782&dnf=true"}],
   chart:{type:"bar",x:"driver_number",y:"duration",g:""}},
  {id:"starting_grid", group:"Results", desc:"Starting grid for a race. Available a few minutes after official results are published.",
   fields:{driver_number:C.driver_number,lap_duration:["n","Duration of the qualifying lap, seconds."],meeting_key:C.meeting_key,position:["i","Grid position."],session_key:C.session_key},
   samples:[{d:1,l:"Front 3 · 7783",q:"session_key=7783&position<=3"},{l:"Full grid · 7783",q:"session_key=7783"}],
   chart:{type:"bar",x:"driver_number",y:"lap_duration",g:""}},
  {id:"championship_drivers", group:"Results", beta:1, desc:"Driver championship standings. Race sessions only.",
   fields:{driver_number:C.driver_number,meeting_key:C.meeting_key,points_current:["n","Points during or after the race (depends on call timing)."],points_start:["n","Points before the race."],position_current:["i","Position during or after the race (depends on call timing)."],position_start:["i","Position before the race."],session_key:C.session_key},
   samples:[{d:1,l:"#4 vs #81 · 9839",q:"session_key=9839&driver_number=4&driver_number=81"},{l:"All drivers · 9839",q:"session_key=9839"},{l:"Top 5 · 9839",q:"session_key=9839&position_current<=5"}],
   chart:{type:"bar",x:"driver_number",y:"points_current",g:""}},
  {id:"championship_teams", group:"Results", beta:1, desc:"Team (constructors') championship standings. Race sessions only.",
   fields:{meeting_key:C.meeting_key,points_current:["n","Points during or after the race (depends on call timing)."],points_start:["n","Points before the race."],position_current:["i","Position during or after the race."],position_start:["i","Position before the race."],session_key:C.session_key,team_name:["s","Team name."]},
   samples:[{d:1,l:"McLaren · 9839",q:"session_key=9839&team_name=McLaren"},{l:"All teams · 9839",q:"session_key=9839"}],
   chart:{type:"bar",x:"team_name",y:"points_current",g:""}},

  {id:"laps", group:"Timing", desc:"Detailed information about individual laps: sector times, intermediate and speed-trap speeds, mini-sector status.",
   fields:{date_start:["d","Approximate lap start time, UTC."],driver_number:C.driver_number,duration_sector_1:["n","Sector 1 time, seconds."],duration_sector_2:["n","Sector 2 time, seconds."],duration_sector_3:["n","Sector 3 time, seconds."],i1_speed:["n","Speed at intermediate point 1, km/h."],i2_speed:["n","Speed at intermediate point 2, km/h."],is_pit_out_lap:["b","Whether the lap is an out-lap from the pits."],lap_duration:["n","Total lap time, seconds."],lap_number:["i","Lap number within the session (starts at 1)."],meeting_key:C.meeting_key,segments_sector_1:["a","Mini-sector codes, sector 1 (array — not filterable)."],segments_sector_2:["a","Mini-sector codes, sector 2 (array — not filterable)."],segments_sector_3:["a","Mini-sector codes, sector 3 (array — not filterable)."],session_key:C.session_key,st_speed:["n","Speed trap speed, km/h."]},
   samples:[{d:1,l:"#63 lap 8 · 9161",q:"session_key=9161&driver_number=63&lap_number=8"},{d:1,l:"Slow pit-out laps #55 · 9222",q:"session_key=9222&driver_number=55&is_pit_out_lap=true&lap_duration>=120"},{l:"All laps #63 · 9161",q:"session_key=9161&driver_number=63"},{l:"#63 vs #81 · 9161",q:"session_key=9161&driver_number=63&driver_number=81"}],
   notes:["Segment codes: 2048 yellow · 2049 green · 2051 purple · 2064 pit lane · 0 n/a","Segments not available in races"],
   chart:{type:"line",x:"lap_number",y:"lap_duration",g:"driver_number"}},
  {id:"intervals", group:"Timing", desc:"Gap to the car ahead and to the race leader. Race sessions only, updated about every 4 seconds.",
   fields:{date:C.date,driver_number:C.driver_number,gap_to_leader:["n","Gap to leader in seconds; \"+1 LAP\" if lapped; null for the leader."],interval:["n","Gap to the car ahead in seconds; \"+1 LAP\" if lapped; null for the leader."],meeting_key:C.meeting_key,session_key:C.session_key},
   samples:[{d:1,l:"Very close gaps · 9165",q:"session_key=9165&interval>0&interval<0.005"},{l:"#1 whole race · 9165",q:"session_key=9165&driver_number=1"},{l:"#55 vs #4 · 9165",q:"session_key=9165&driver_number=55&driver_number=4"}],
   chart:{type:"line",x:"date",y:"gap_to_leader",g:"driver_number"}},
  {id:"position", group:"Timing", desc:"Driver positions through a session, including the initial placement and every change.",
   fields:{date:C.date,driver_number:C.driver_number,meeting_key:C.meeting_key,position:["i","Position (starts at 1)."],session_key:C.session_key},
   samples:[{d:1,l:"#40 in top 3 · meeting 1217",q:"meeting_key=1217&driver_number=40&position<=3"},{l:"Race positions · 9165",q:"session_key=9165"},{l:"Top 5 changes · 9165",q:"session_key=9165&position<=5"}],
   chart:{type:"line",x:"date",y:"position",g:"driver_number",inv:1,step:1}},
  {id:"overtakes", group:"Timing", desc:"Position exchanges between drivers — on-track passes plus changes from pit stops or post-race penalties. Race only; may be incomplete.",
   fields:{date:C.date,meeting_key:C.meeting_key,overtaken_driver_number:["i","Overtaken driver's number."],overtaking_driver_number:["i","Overtaking driver's number."],position:["i","Overtaking driver's position after the move (starts at 1)."],session_key:C.session_key},
   samples:[{d:1,l:"#63 passes #4 for P1 · 9636",q:"session_key=9636&overtaking_driver_number=63&overtaken_driver_number=4&position=1"},{l:"Moves for the podium · 9636",q:"session_key=9636&position<=3"},{l:"All overtakes · 9636",q:"session_key=9636"}],
   chart:{type:"scatter",x:"date",y:"position",g:"overtaking_driver_number",inv:1}},

  {id:"car_data", group:"Telemetry", desc:"Car telemetry sampled at about 3.7 Hz: brake, DRS, gear, RPM, speed and throttle.",
   fields:{brake:["i","Brake pedal pressed (100) or not (0)."],date:C.date,driver_number:C.driver_number,drs:["i","DRS status: 0/1 off · 8 detected, eligible in zone · 10/12/14 on · 2/3/9 unknown."],meeting_key:C.meeting_key,n_gear:["i","Gear 1–8; 0 = neutral / no gear."],rpm:["i","Engine RPM."],session_key:C.session_key,speed:["n","Speed, km/h."],throttle:["n","Percentage of maximum engine power."]},
   samples:[{d:1,l:"#55 above 315 km/h · 9159",q:"driver_number=55&session_key=9159&speed>=315"},{l:"#55 in 8th gear · 9159",q:"session_key=9159&driver_number=55&n_gear=8"},{l:"#55 DRS open · 9159",q:"session_key=9159&driver_number=55&drs>=10"}],
   notes:["High volume — always filter by driver_number plus a date range or value filter"],
   chart:{type:"line",x:"date",y:"speed",g:"driver_number"}},
  {id:"location", group:"Telemetry", desc:"Approximate car position on track at about 3.7 Hz. Shows progress along the track, not lateral placement. The (0,0,0) origin is arbitrary.",
   fields:{date:C.date,driver_number:C.driver_number,meeting_key:C.meeting_key,session_key:C.session_key,x:["n","X coordinate (3D Cartesian)."],y:["n","Y coordinate (3D Cartesian)."],z:["n","Z coordinate (3D Cartesian)."]},
   samples:[{d:1,l:"#81 · 0.6 s window · 9161",q:"session_key=9161&driver_number=81&date>2023-09-16T13:03:35.200&date<2023-09-16T13:03:35.800"},{l:"#81 · 5 min track map · 9161",q:"session_key=9161&driver_number=81&date>2023-09-16T13:03:00&date<2023-09-16T13:08:00"}],
   notes:["High volume — always narrow with driver_number and a date window","Chart X=x, Y=y draws a track map"],
   chart:{type:"scatter",x:"x",y:"y",g:"driver_number",eq:1}},

  {id:"stints", group:"Strategy", desc:"Stints — periods of continuous driving by a driver during a session — with compound and tyre age.",
   fields:{compound:["s","Tyre compound (SOFT, MEDIUM, HARD, INTERMEDIATE, WET)."],driver_number:C.driver_number,lap_end:["i","Last completed lap of the stint."],lap_start:["i","First lap of the stint (starts at 1)."],meeting_key:C.meeting_key,session_key:C.session_key,stint_number:["i","Stint number within the session (starts at 1)."],tyre_age_at_start:["i","Tyre age at stint start, in laps completed."]},
   samples:[{d:1,l:"Used tyres (age ≥ 3) · 9165",q:"session_key=9165&tyre_age_at_start>=3"},{l:"Race strategy · 9165",q:"session_key=9165"},{l:"Hard-tyre stints · 9165",q:"session_key=9165&compound=HARD"}],
   chart:{type:"gantt",x:"lap_start",y:"lap_end",g:"driver_number"}},
  {id:"pit", group:"Strategy", desc:"Cars passing through the pit lane: time in the lane and stationary time.",
   fields:{date:C.date,driver_number:C.driver_number,lane_duration:["n","Time spent in the pit lane, seconds."],lap_number:["i","Lap number within the session (starts at 1)."],meeting_key:C.meeting_key,pit_duration:["n","Same as lane_duration (deprecated — removed after the 2026 season)."],session_key:C.session_key,stop_duration:["n","Stationary time during the stop, seconds. From the 2024 US GP onward."]},
   samples:[{d:1,l:"Stops under 2.3 s · 9877",q:"session_key=9877&stop_duration<2.3"},{l:"All pit stops · 9877",q:"session_key=9877"}],
   chart:{type:"scatter",x:"lap_number",y:"stop_duration",g:"driver_number"}},

  {id:"race_control", group:"Track", desc:"Race control messages: session status, incidents, flags, safety car, DRS and more.",
   fields:{category:["s","Category (e.g. SessionStatus, CarEvent, Drs, Flag, SafetyCar)."],date:C.date,driver_number:C.driver_number,flag:["s","Flag (e.g. GREEN, YELLOW, DOUBLE YELLOW, CHEQUERED, BLACK AND WHITE)."],lap_number:["i","Lap number (race; starts at 1)."],meeting_key:C.meeting_key,message:["s","Event description."],qualifying_phase:["i","1, 2 or 3 in qualifying."],scope:["s","Scope (e.g. Track, Driver, Sector)."],sector:["i","Mini-sector where the event occurred (starts at 1)."],session_key:C.session_key},
   samples:[{d:1,l:"Black & white flags for #1 (2023)",q:"flag=BLACK AND WHITE&driver_number=1&date>=2023-01-01&date<2023-09-01"},{l:"All messages · 9165",q:"session_key=9165"},{l:"Safety car · 9165",q:"session_key=9165&category=SafetyCar"}],
   chart:{type:"scatter",x:"date",y:"lap_number",g:"category"}},
  {id:"weather", group:"Track", desc:"Track weather, updated every minute.",
   fields:{air_temperature:["n","Air temperature, °C."],date:C.date,humidity:["n","Relative humidity, %."],meeting_key:C.meeting_key,pressure:["n","Air pressure, mbar."],rainfall:["i","Whether it is raining."],session_key:C.session_key,track_temperature:["n","Track temperature, °C."],wind_direction:["i","Wind direction, 0°–359°."],wind_speed:["n","Wind speed, m/s."]},
   samples:[{d:1,l:"Hot & southerly · meeting 1208",q:"meeting_key=1208&wind_direction>=130&track_temperature>=52"},{l:"Race weather · 9165",q:"session_key=9165"},{l:"Latest session",q:"session_key=latest"}],
   chart:{type:"line",x:"date",y:"track_temperature",g:""}},
  {id:"team_radio", group:"Track", desc:"Selected driver–team radio recordings. Not every session has radio; coverage dropped significantly from 2026.",
   fields:{date:C.date,driver_number:C.driver_number,meeting_key:C.meeting_key,recording_url:["u","URL of the audio recording."],session_key:C.session_key},
   samples:[{d:1,l:"#11 radio · 9158",q:"session_key=9158&driver_number=11"},{l:"All radio · 9158",q:"session_key=9158"}],
   chart:{type:"scatter",x:"date",y:"driver_number",g:"driver_number"}},
];
const EP = Object.fromEntries(ENDPOINTS.map(e=>[e.id,e]));
const GROUPS = ["Event","Results","Timing","Telemetry","Strategy","Track"];
const OPS = ["=",">=","<=",">","<"];

/* ============================================================ state */
const LS = {get(k,d){try{const v=localStorage.getItem("of1x:"+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem("of1x:"+k,JSON.stringify(v))}catch(e){}}};
const state = {
  ep: null, params: LS.get("params",{}), csv: {}, auto: false, token: "",
  current: null, history: [], seq: 0, requestId: 0, ctrl: null,
  tab: "table", page: 0, pageSize: 100, sort: {k:null,dir:1}, filter: "",
  chartCfg: {}, hidden: new Set(),
  cmpA: null, cmpB: null, sweep: null,
  drivers: {}, driverFetch: new Set(), codeLang: "curl",
};

/* ============================================================ utils */
const $ = s=>document.querySelector(s);
const esc = s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const isUrl = s=>typeof s==="string" && /^https?:\/\//i.test(s);
const ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d/;
const fmtN = v=>{ if(v==null||isNaN(v)) return "—"; const a=Math.abs(v); return a>=1e5? v.toLocaleString(undefined,{maximumFractionDigits:0}) : a>=100? (+v.toFixed(1)).toLocaleString() : (+v.toFixed(3)).toString(); };
const fmtBytes = b=> b<1024? b+" B" : b<1048576? (b/1024).toFixed(1)+" KB" : (b/1048576).toFixed(2)+" MB";
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove("on"),1600)}
function copy(text){(navigator.clipboard?navigator.clipboard.writeText(text):Promise.reject()).then(()=>toast("Copied"),()=>{const ta=document.createElement("textarea");ta.value=text;document.body.appendChild(ta);ta.select();try{document.execCommand("copy");toast("Copied")}catch(e){}ta.remove()})}
function toNum(v){
  if(v==null) return null;
  if(typeof v==="number") return isFinite(v)?v:null;
  if(typeof v==="boolean") return v?1:0;
  if(Array.isArray(v)){ for(let i=v.length-1;i>=0;i--){const n=toNum(v[i]); if(n!=null) return n;} return null; }
  if(typeof v==="string"){ if(ISO.test(v)){const t=Date.parse(v.endsWith("Z")||/[+-]\d\d:?\d\d$/.test(v)?v:v+"Z");return isNaN(t)?null:t} if(/^-?\d+(\.\d+)?$/.test(v.trim())) return +v; }
  return null;
}
const PALETTE=["#e10600","#41a8ff","#2bd576","#ffd23f","#b26bff","#ff9f1c","#00d2be","#ff6fb5","#9be564","#7aa2ff","#f7768e","#e0af68","#73daca","#c0caf5","#ff8c42","#5eead4"];
const TYRES={SOFT:"#ff3b30",MEDIUM:"#ffd23f",HARD:"#f2f2f2",INTERMEDIATE:"#2bd576",WET:"#41a8ff",UNKNOWN:"#777",TEST_UNKNOWN:"#777"};
const FLAGS={GREEN:["#0d3d22","#2bd576"],CLEAR:["#0d3d22","#2bd576"],YELLOW:["#3d340d","#ffd23f"],"DOUBLE YELLOW":["#3d340d","#ffd23f"],RED:["#3d0f0d","#ff4a3d"],BLUE:["#0d243d","#41a8ff"],CHEQUERED:["#2a2a2a","#ffffff"],"BLACK AND WHITE":["#222","#ddd"],BLACK:["#000","#bbb"]};
const SEG={0:"#2a2e37",2048:"#ffd23f",2049:"#2bd576",2051:"#b26bff",2064:"#41a8ff"};
function drsInfo(v){ if(v===0||v===1) return ["off","#9aa1b0","#232731"]; if(v===8) return ["eligible","#ffd23f","rgba(255,210,63,.12)"]; if(v===10||v===12||v===14) return ["ON","#2bd576","rgba(43,213,118,.14)"]; return ["unknown","#7e8494","#1d2028"]; }

/* driver info cache: filled from any /drivers response */
function ingestDrivers(rows){ for(const r of rows){ if(r && r.driver_number!=null && (r.name_acronym||r.team_colour)){ const info={ac:r.name_acronym,col:/^[0-9a-f]{6}$/i.test(r.team_colour||"")?"#"+r.team_colour:null,team:r.team_name}; state.drivers[r.session_key+":"+r.driver_number]=info; state.drivers["*:"+r.driver_number]=info; } } }
function drvInfo(num, sk){ return state.drivers[sk+":"+num] || state.drivers["*:"+num] || null; }
async function ensureDrivers(rows){
  const sks=[...new Set(rows.slice(0,5000).map(r=>r.session_key).filter(v=>v!=null))];
  if(!sks.length||sks.length>3) return;
  let changed=false;
  await Promise.all(sks.filter(sk=>!state.driverFetch.has(sk)).map(async sk=>{
    state.driverFetch.add(sk);
    try{ const r=await OpenF1.fetch(BASE+"drivers?session_key="+encodeURIComponent(sk),{headers:hdrs()}); if(r.ok){ const j=await r.json(); if(Array.isArray(j)){ingestDrivers(j);changed=true;} } }catch(e){}
  }));
  if(changed && state.current && state.current.rows===rows) renderOut();
}

/* ============================================================ query building */
function parseQuery(qs){
  const rows=[]; let csv=null;
  qs=qs.replace(/^\?/,"");
  if(!qs) return {rows,csv};
  for(const part of qs.split("&")){
    if(!part) continue;
    let p; try{p=decodeURIComponent(part)}catch(e){p=part}
    const m=p.match(/^([^<>=]+?)(>=|<=|=|>|<)(.*)$/);
    if(!m) continue;
    if(m[1]==="csv"){ csv = m[3]==="true"; continue; }
    rows.push({on:true,f:m[1].trim(),op:m[2],v:m[3]});
  }
  return {rows,csv};
}
function buildQuery(rows, csv){
  const parts=rows.filter(r=>r.on&&r.f&&r.v!=="").map(r=>r.f+r.op+encodeURIComponent(r.v).replace(/%3A/gi,":"));
  if(csv) parts.push("csv=true");
  return parts.join("&");
}
function curRows(){ return state.params[state.ep] || (state.params[state.ep]=[]); }
function curUrl(){ const q=buildQuery(curRows(), !!state.csv[state.ep]); return BASE+state.ep+(q?"?"+q:""); }
function hdrs(){ return state.token? {Authorization:"Bearer "+state.token} : {}; }

/* ============================================================ sidebar */
function renderSidebar(){
  const q=$("#epSearch").value.trim().toLowerCase();
  let h="";
  for(const g of GROUPS){
    const eps=ENDPOINTS.filter(e=>e.group===g && (!q || e.id.includes(q) || Object.keys(e.fields).some(f=>f.includes(q)) || e.desc.toLowerCase().includes(q)));
    if(!eps.length) continue;
    h+=`<div class="grp">${g}</div>`;
    for(const e of eps){
      const last=state.history.find(x=>x.ep===e.id);
      h+=`<div class="ep ${e.id===state.ep?"on":""}" data-ep="${e.id}"><span class="get">GET</span><span class="nm">/${e.id}</span>${e.beta?'<span class="beta">beta</span>':""}${last&&last.ok?`<span class="cnt">${last.rows.length}</span>`:""}</div>`;
    }
  }
  $("#epList").innerHTML=h||'<div class="empty" style="padding:20px">No match</div>';
}

/* ============================================================ endpoint view */
function selectEndpoint(id){
  state.ep=id; const e=EP[id];
  if(!state.params[id]){ const p=parseQuery(e.samples[0].q); state.params[id]=p.rows; if(p.csv!=null) state.csv[id]=p.csv; }
  $("#epTitle").innerHTML=`<span class="v">/v1/</span>${id} ${e.beta?'<span class="beta" style="vertical-align:4px">beta</span>':""}`;
  $("#epDesc").textContent=e.desc;
  $("#epNotes").innerHTML=[`${Object.keys(e.fields).length} fields`,...(e.notes||[])].map((n,i)=>`<span class="note ${/volume/i.test(n)?"w":""}">${esc(n)}</span>`).join("");
  $("#samples").innerHTML=e.samples.map((s,i)=>`<button class="chip ${s.d?"":"x"}" data-s="${i}" title="${esc(s.q)}"><b>${s.d?"Docs":"Try"}</b>${esc(s.l)}</button>`).join("");
  $("#csv").checked=!!state.csv[id];
  // show last response for this endpoint, if any
  const last=state.history.find(x=>x.ep===id);
  state.current=last||null; state.page=0; state.sort={k:null,dir:1}; state.filter=""; state.hidden=new Set();
  renderSidebar(); renderParams(); renderStatus(); renderOut();
  try{history.replaceState(null,"","#"+id)}catch(e){}
}
function renderParams(){
  const e=EP[state.ep], rows=curRows();
  const fopts=f=>Object.keys(e.fields).map(k=>`<option ${k===f?"selected":""} ${e.fields[k][0]==="a"?"disabled":""}>${k}</option>`).join("")+(f&&!e.fields[f]?`<option selected>${esc(f)}</option>`:"");
  let h="";
  rows.forEach((r,i)=>{
    const fd=e.fields[r.f];
    const ph = !fd? "value" : fd[0]==="k"? "number or latest" : fd[0]==="d"? "2023-09-16T13:00:00" : fd[0]==="b"? "true / false" : (fd[0]==="i"||fd[0]==="n")? "number" : "text";
    h+=`<div class="prow ${r.on?"":"off"}" data-i="${i}">
      <input type="checkbox" class="ck" data-a="on" ${r.on?"checked":""} title="Enable / disable this filter">
      <select data-a="f"><option value="">— field —</option>${fopts(r.f)}</select>
      <select data-a="op">${OPS.map(o=>`<option ${o===r.op?"selected":""}>${o}</option>`).join("")}</select>
      <input type="text" data-a="v" value="${esc(r.v)}" placeholder="${ph}" spellcheck="false" ${fd&&fd[0]==="k"?'list="dl-latest"':""}>
      <button class="icon-btn" data-a="del" title="Remove">✕</button>
      ${fd?`<div class="hint">${esc(fd[1])}</div>`:""}
    </div>`;
  });
  if(!rows.length) h=`<div style="color:var(--dim);font-size:13px;padding:6px 2px">No filters — this requests the whole collection.</div>`;
  $("#params").innerHTML=h+'<datalist id="dl-latest"><option value="latest"></datalist>';
  updateUrl();
}
function updateUrl(){
  const u=curUrl(); $("#url").value=u;
  LS.set("params",state.params);
  // volume warning
  const e=state.ep, rows=curRows().filter(r=>r.on&&r.v!=="");
  const has=f=>rows.some(r=>r.f===f);
  let w="";
  if((e==="car_data"||e==="location") && !(has("driver_number") && (has("date")||rows.length>=3))) w="This endpoint streams ~3.7 samples/second per car. Without <code>driver_number</code> and a <code>date</code> window (or another value filter) the API may return a huge payload or refuse the request.";
  else if(!rows.length && !["meetings","sessions"].includes(e)) w="No filters set — this could return a very large response. Add a <code>session_key</code> or <code>meeting_key</code>.";
  const el=$("#warn"); el.innerHTML=w; el.style.display=w?"block":"none";
}
let autoT=null;
function changed(rerender){
  if(rerender) renderParams(); else updateUrl();
  if(state.auto){ clearTimeout(autoT); autoT=setTimeout(send,650); }
}

/* ============================================================ request */
function parseCSV(t){
  const out=[]; let row=[],f="",q=false;
  for(let i=0;i<t.length;i++){ const c=t[i];
    if(q){ if(c==='"'){ if(t[i+1]==='"'){f+='"';i++} else q=false } else f+=c; }
    else if(c==='"') q=true; else if(c===","){row.push(f);f=""} else if(c==="\n"){row.push(f);out.push(row);row=[];f=""} else if(c!=="\r") f+=c;
  }
  if(f!==""||row.length){row.push(f);out.push(row)}
  const h=out.shift()||[];
  const conv=s=>s===undefined||s===""?null: s==="True"||s==="true"?true: s==="False"||s==="false"?false: /^-?\d+(\.\d+)?$/.test(s)?+s: s;
  return out.filter(r=>!(r.length===1&&r[0]==="")).map(r=>Object.fromEntries(h.map((k,i)=>[k,conv(r[i])])));
}
async function send(urlOverride, opts={}){
  const url = urlOverride || curUrl();
  const ep = opts.ep || state.ep;
  const silent = !!opts.silent;
  if(!silent){ if(state.ctrl) state.ctrl.abort(); state.ctrl=new AbortController(); setLoading(true); }
  const my = silent ? null : ++state.seq;
  const t0=performance.now();
  let status=0, text="", err=null, ctype="";
  try{
    const r=await OpenF1.fetch(url,{headers:hdrs(), signal: silent?undefined:state.ctrl.signal});
    status=r.status; ctype=r.headers.get("content-type")||""; text=await r.text();
  }catch(e){ if(e.name==="AbortError") return null; err=e; }
  const ms=performance.now()-t0;
  let rows=[], json=null, detail=null;
  if(!err){
    const isCsv=/csv=true/.test(url) || /text\/csv/.test(ctype);
    if(isCsv && status<300){ rows=parseCSV(text); }
    else { try{ json=JSON.parse(text) }catch(e){}
      if(Array.isArray(json)) rows=json;
      else if(json && typeof json==="object"){ if("detail" in json || "error" in json) detail=json.detail||json.error; else rows=[json]; }
    }
  }
  const qs = url.split("?")[1]||"";
  const entry={id:++state.requestId, ep, url, qs, params:parseQuery(qs).rows, status, ok:!err&&status>=200&&status<300, ms, bytes:new Blob([text]).size, text, rows, err:err?String(err.message||err):null, detail, at:new Date(), csv:/csv=true/.test(url)};
  if(entry.ep==="drivers"&&entry.ok) ingestDrivers(rows);
  state.history.unshift(entry);
  if(state.history.length>40){ state.history.length=40; }
  // free memory of old raw text
  state.history.forEach((h,i)=>{ if(i>6) h.text=null; });
  if(silent) return entry;
  if(!silent&&my!==state.seq) return entry;
  setLoading(false);
  if(ep===state.ep){
    state.current=entry; state.page=0;
    // default compare: previous run of same endpoint vs this one
    const prev=state.history.find(h=>h.ep===ep && h!==entry && h.ok);
    state.cmpA=prev?prev.id:null; state.cmpB=entry.id;
    renderStatus(); renderOut(); renderSidebar();
    if(entry.ok && rows.length && rows[0] && ("driver_number" in rows[0] || "overtaking_driver_number" in rows[0])) ensureDrivers(rows);
  }
  return entry;
}
function setLoading(on){
  const b=$("#send"); b.disabled=on;
  b.innerHTML=on?'<span class="spin"></span> Sending':'Send <kbd style="background:rgba(0,0,0,.2);border-color:rgba(255,255,255,.2);color:#fff">Ctrl ↵</kbd>';
  if(on) $("#status").innerHTML='<span class="st"><span class="spin" style="width:11px;height:11px"></span> loading…</span>';
}
function renderStatus(){
  const c=state.current; const s=$("#status");
  if(!c){ s.innerHTML=""; return; }
  const cls=c.err?"bad":c.ok?"ok":c.status===404?"mid":"bad";
  s.innerHTML=`<span class="st ${cls}">${c.err?"NETWORK ERROR":c.status}</span>
    <span class="st">${c.rows.length.toLocaleString()} record${c.rows.length===1?"":"s"}</span>
    <span class="st">${Math.round(c.ms)} ms</span><span class="st">${fmtBytes(c.bytes)}</span>
    <span class="st" title="${esc(c.at.toString())}">${c.at.toLocaleTimeString()}</span>`;
}

/* ============================================================ output dispatcher */
function renderOut(){
  document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("on",t.dataset.t===state.tab));
  const o=$("#out"), c=state.current;
  if(state.tab==="code"){ renderCode(o); return; }
  if(state.tab==="compare"){ renderCompare(o); return; }
  if(!c){ o.innerHTML='<div class="empty"><b>No response yet for this endpoint</b>Pick a sample or set filters, then press Send.</div>'; return; }
  if(c.err){ o.innerHTML=`<div class="empty"><b>Request failed</b>${esc(c.err)}<br><br>The browser couldn't reach the API (offline, CORS, blocked network, or rate limited). Try “Open ↗” to load the URL directly.</div>`; return; }
  if(!c.ok && state.tab!=="raw"){
    const nores=c.status===404||/no results/i.test(String(c.detail||""));
    o.innerHTML=`<div class="empty"><b>${nores?"No results":"HTTP "+c.status}</b>${esc(c.detail||"")||"(no details)"}<br><br>${nores?"Nothing matches these filters — loosen or disable one and resend.":c.status===401||c.status===403?"This data may need an OpenF1 subscription token (e.g. live sessions). Add it in the Token field.":c.status===429?"Rate limited — wait a moment and resend.":c.status===422?"The API rejected the query — often too much data requested. Add more filters.":"See the JSON tab for the raw body."}</div>`;
    return;
  }
  if(state.tab==="table") renderTable(o);
  else if(state.tab==="chart") renderChart(o);
  else if(state.tab==="raw") renderRaw(o);
  else if(state.tab==="fields") renderFields(o);
}

/* ---------------- table */
function columns(rows, ep){
  const seen=new Set(); const order=[];
  const pref=EP[ep]?Object.keys(EP[ep].fields):[];
  // put interesting keys first
  const first=["date","date_start","position","driver_number","name_acronym","full_name","lap_number","meeting_name","session_name"];
  for(let i=0;i<Math.min(rows.length,300);i++) for(const k in rows[i]) seen.add(k);
  for(const k of first) if(seen.has(k)) order.push(k);
  for(const k of pref) if(seen.has(k)&&!order.includes(k)) order.push(k);
  for(const k of seen) if(!order.includes(k)) order.push(k);
  // move keys to end
  for(const k of ["meeting_key","session_key"]) if(order.includes(k)){order.splice(order.indexOf(k),1);order.push(k)}
  return order;
}
function cell(k,v,row){
  if(v===null||v===undefined) return '<td><span class="null">null</span></td>';
  if(Array.isArray(v)){
    if(/^segments_sector/.test(k)) return `<td><span class="segs">${v.map(s=>`<i style="background:${SEG[s]||"#555"}" title="${s}"></i>`).join("")}</span></td>`;
    return `<td><span class="arr">[${v.map(x=>x===null?"null":esc(typeof x==="number"?fmtN(x):x)).join(", ")}]</span></td>`;
  }
  if(typeof v==="boolean") return `<td><span class="pill ${v?"t":"f"}">${v}</span></td>`;
  if(k==="team_colour"&&/^[0-9a-f]{6}$/i.test(v)) return `<td><span class="sw" style="background:#${v}"></span><code>${esc(v)}</code></td>`;
  if((k==="headshot_url"||k==="country_flag"||k==="circuit_image")&&isUrl(v)) return `<td><a href="${esc(v)}" target="_blank" rel="noopener"><img class="thumb" src="${esc(v)}" loading="lazy" alt="" onerror="this.replaceWith(document.createTextNode('—'))"></a></td>`;
  if(k==="recording_url"&&isUrl(v)) return `<td><audio controls preload="none" src="${esc(v)}"></audio></td>`;
  if(isUrl(v)) return `<td><a class="lnk" href="${esc(v)}" target="_blank" rel="noopener" title="${esc(v)}">${esc(v.replace(/^https?:\/\//,""))}</a></td>`;
  if(/driver_number$/.test(k)&&typeof v==="number"){ const d=drvInfo(v,row.session_key); return `<td><span class="drv"><i style="background:${d&&d.col||"#3a3f4b"}"></i>${v}${d&&d.ac?` <em>${esc(d.ac)}</em>`:""}</span></td>`; }
  if(k==="compound"){ const c=TYRES[v]||"#777"; return `<td><span class="tyre"><i style="border-color:${c}"></i>${esc(v)}</span></td>`; }
  if(k==="flag"){ const f=FLAGS[v]||["#2a2e37","#cfd3db"]; return `<td><span class="flag" style="background:${f[0]};color:${f[1]}">${esc(v)}</span></td>`; }
  if(k==="drs"&&typeof v==="number"){ const d=drsInfo(v); return `<td><span class="drs" style="color:${d[1]};background:${d[2]}">${v} · ${d[0]}</span></td>`; }
  if((k==="throttle"||k==="brake")&&typeof v==="number") return `<td class="n"><span class="bar"><i style="width:${Math.max(0,Math.min(100,v))}%;background:${k==="brake"?"var(--red)":"var(--green)"}"></i></span>${v}</td>`;
  if(typeof v==="number") return `<td class="n">${k==="lap_duration"||/duration/.test(k)?v.toFixed(3):esc(v)}</td>`;
  if(typeof v==="string"&&ISO.test(v)){ const t=toNum(v); return `<td><span class="mono" title="${t?esc(new Date(t).toLocaleString()):""} (your local time)">${esc(v)}</span></td>`; }
  if(typeof v==="object") return `<td><span class="arr">${esc(JSON.stringify(v))}</span></td>`;
  return `<td>${esc(v)}</td>`;
}
function viewRows(){
  const c=state.current; let rows=c.rows;
  const f=state.filter.trim().toLowerCase();
  if(f) rows=rows.filter(r=>Object.values(r).some(v=>v!=null&&String(v).toLowerCase().includes(f)));
  const {k,dir}=state.sort;
  if(k){ rows=rows.slice().sort((a,b)=>{ const x=a[k],y=b[k]; if(x==null&&y==null) return 0; if(x==null) return 1; if(y==null) return -1; const nx=toNum(x),ny=toNum(y); if(nx!=null&&ny!=null) return (nx-ny)*dir; return String(x).localeCompare(String(y))*dir; }); }
  return rows;
}
function renderTable(o){
  const c=state.current;
  if(!c.rows.length){ o.innerHTML='<div class="empty"><b>Empty array</b>The request succeeded but returned no records.</div>'; return; }
  const cols=columns(c.rows,c.ep), rows=viewRows();
  const pages=Math.max(1,Math.ceil(rows.length/state.pageSize)); state.page=Math.min(state.page,pages-1);
  const slice=rows.slice(state.page*state.pageSize,(state.page+1)*state.pageSize);
  const start=rows.length?state.page*state.pageSize+1:0,end=Math.min(rows.length,(state.page+1)*state.pageSize);
  let h=`<div class="tbar"><input class="inp" id="tfilter" placeholder="Search in results…" value="${esc(state.filter)}"><span style="color:var(--dim);font-size:12px">${rows.length!==c.rows.length?rows.length.toLocaleString()+" of ":""}${c.rows.length.toLocaleString()} rows · ${cols.length} columns · click a header to sort</span><span class="sp"></span>
    <div class="pg"><span class="pg-count">${start.toLocaleString()}–${end.toLocaleString()} / ${rows.length.toLocaleString()}</span><select class="inp" id="psize" aria-label="Rows per page" style="width:auto;padding:4px 6px">${[25,50,100,250,500].map(n=>`<option ${n===state.pageSize?"selected":""}>${n}</option>`).join("")}</select>
    <button class="btn sm" data-pg="first" aria-label="First page" ${state.page===0?"disabled":""}>«</button><button class="btn sm" data-pg="prev" aria-label="Previous page" ${state.page===0?"disabled":""}>‹</button><span class="pg-label">${state.page+1} / ${pages}</span><button class="btn sm" data-pg="next" aria-label="Next page" ${state.page>=pages-1?"disabled":""}>›</button><button class="btn sm" data-pg="last" aria-label="Last page" ${state.page>=pages-1?"disabled":""}>»</button>
    <button class="btn sm" id="dlcsv" title="Download the current (filtered) rows as CSV">⬇ CSV</button><button class="btn sm" id="dljson">⬇ JSON</button></div></div>`;
  h+=`<div class="tw"><table class="d"><thead><tr><th style="cursor:default">#</th>${cols.map(k=>`<th data-k="${esc(k)}" title="${esc(EP[c.ep]&&EP[c.ep].fields[k]?EP[c.ep].fields[k][1]:"")}">${esc(k)}${state.sort.k===k?`<span class="ar">${state.sort.dir>0?"▲":"▼"}</span>`:""}</th>`).join("")}</tr></thead><tbody>`;
  slice.forEach((r,i)=>{ h+=`<tr><td class="ix">${state.page*state.pageSize+i+1}</td>${cols.map(k=>cell(k,r[k],r)).join("")}</tr>`; });
  h+="</tbody></table></div>";
  o.innerHTML=h;
  const tf=$("#tfilter"); tf.oninput=()=>{ state.filter=tf.value; state.page=0; const pos=tf.selectionStart; renderTable(o); const n=$("#tfilter"); n.focus(); n.setSelectionRange(pos,pos); };
  $("#psize").onchange=e=>{state.pageSize=+e.target.value;state.page=0;renderTable(o)};
  o.querySelectorAll("[data-pg]").forEach(b=>b.onclick=()=>{ const action=b.dataset.pg; state.page=action==="first"?0:action==="last"?pages-1:state.page+(action==="prev"?-1:1); state.page=Math.max(0,Math.min(pages-1,state.page)); renderTable(o); });
  o.querySelectorAll("th[data-k]").forEach(th=>th.onclick=()=>{ const k=th.dataset.k; state.sort = state.sort.k===k? {k,dir:-state.sort.dir} : {k,dir:1}; state.page=0; renderTable(o); });
  $("#dlcsv").onclick=()=>download(`${c.ep}.csv`, toCSV(rows,cols), "text/csv");
  $("#dljson").onclick=()=>download(`${c.ep}.json`, JSON.stringify(rows,null,2), "application/json");
}
function toCSV(rows,cols){ const q=v=>v==null?"":(/[",\n]/.test(s=typeof v==="object"?JSON.stringify(v):String(v))?'"'+s.replace(/"/g,'""')+'"':s); let s; return [cols.join(","),...rows.map(r=>cols.map(k=>q(r[k])).join(","))].join("\n"); }
function download(name,text,type){ const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([text],{type})); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); }

/* ---------------- raw */
function hl(json){
  return json.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/("(\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,m=>{
    let c="jn"; if(m[0]==='"') c=/:$/.test(m)?"jk":"js"; else if(m==="true"||m==="false") c="jb"; else if(m==="null") c="jz";
    return `<span class="${c}">${m}</span>`; });
}
function renderRaw(o){
  const c=state.current;
  let body;
  if(c.text==null){ body=JSON.stringify(c.rows,null,2); }
  else if(c.csv && c.ok){ body=c.text; }
  else { try{ body=JSON.stringify(JSON.parse(c.text),null,2) }catch(e){ body=c.text } }
  const LIM=1500000, cut=body.length>LIM;
  const shown=cut?body.slice(0,LIM):body;
  o.innerHTML=`<div class="tbar"><span style="color:var(--dim);font-size:12px">${c.csv?"CSV":"JSON"} · ${fmtBytes(c.bytes)}${cut?" · showing first 1.5 MB":""}</span><span class="sp"></span><button class="btn sm" id="cpraw">Copy</button></div><pre class="raw">${!c.csv&&shown.length<400000?hl(shown):esc(shown)}</pre>`;
  $("#cpraw").onclick=()=>copy(body);
}

/* ---------------- field stats */
function fieldStats(rows,k){
  let n=0,nulls=0,min=Infinity,max=-Infinity,sum=0,cnt=0,isDate=false,types=new Set(); const dist=new Map();
  for(const r of rows){ const v=r[k];
    if(v==null){nulls++;continue} n++; types.add(Array.isArray(v)?"array":typeof v);
    const key=Array.isArray(v)?JSON.stringify(v):String(v); dist.set(key,(dist.get(key)||0)+1);
    let x=null; if(typeof v==="number") x=v; else if(typeof v==="string"&&ISO.test(v)){x=toNum(v);isDate=true} else if(typeof v==="boolean") x=v?1:0;
    if(x!=null){ cnt++; sum+=x; if(x<min)min=x; if(x>max)max=x; }
  }
  const top=[...dist.entries()].sort((a,b)=>b[1]-a[1]).slice(0,6);
  return {n,nulls,distinct:dist.size,dist,min:cnt?min:null,max:cnt?max:null,avg:cnt&&!isDate?sum/cnt:null,isDate,types:[...types],top,numeric:cnt>0&&!isDate&&types.has("number")};
}
const fmtStat=(v,isDate)=> v==null?"—": isDate? new Date(v).toISOString().replace("T"," ").replace(/\.\d+Z$/,"").replace("Z","") : fmtN(v);
function renderFields(o){
  const c=state.current, e=EP[c.ep], rows=c.rows;
  const keys=Array.from(new Set([...Object.keys(e.fields),...columns(rows,c.ep)]));
  let h=`<div style="color:var(--dim);font-size:12.5px;margin-bottom:10px">Every documented field for <code>/${c.ep}</code>, with live statistics computed from the ${rows.length.toLocaleString()} records just returned. Click <b>filter</b> to add a parameter for that field.</div>
  <div class="tw" style="max-height:none"><table class="f"><thead><tr><th>Field</th><th>Type</th><th>Description</th><th>Present</th><th>Distinct</th><th>Min</th><th>Max</th><th>Avg</th><th>Most common values</th><th></th></tr></thead><tbody>`;
  for(const k of keys){
    const fd=e.fields[k], s=fieldStats(rows,k);
    const tname=fd?{i:"integer",n:"number",s:"string",b:"boolean",d:"datetime",u:"url",a:"array",k:"int | latest"}[fd[0]]:(s.types.join("|")||"?");
    h+=`<tr><td class="k">${esc(k)}${fd?"":' <span class="note" style="font-size:10px;padding:0 6px">undocumented</span>'}</td><td class="t">${tname}</td><td class="d">${fd?esc(fd[1]):""}</td>
      <td class="s">${rows.length?`${s.n.toLocaleString()}${s.nulls?` <span style="color:var(--dim)">(+${s.nulls} null)</span>`:""}`:"—"}</td><td class="s">${rows.length?s.distinct.toLocaleString():"—"}</td>
      <td class="s">${fmtStat(s.min,s.isDate)}</td><td class="s">${fmtStat(s.max,s.isDate)}</td><td class="s">${s.avg!=null?fmtN(s.avg):"—"}</td>
      <td><div class="top5">${s.isDate||!s.n?"":s.top.map(([v,n])=>`<span>${esc(v.length>28?v.slice(0,27)+"…":v)}<em>×${n}</em></span>`).join("")}</div></td>
      <td>${fd&&fd[0]!=="a"?`<button class="btn sm" data-addf="${esc(k)}">filter</button>`:""}</td></tr>`;
  }
  h+="</tbody></table></div>";
  o.innerHTML=h;
  o.querySelectorAll("[data-addf]").forEach(b=>b.onclick=()=>{ const k=b.dataset.addf, s=fieldStats(rows,k); let v=""; if(s.top.length&&!s.isDate) v=s.top[0][0]; curRows().push({on:true,f:k,op:"=",v}); changed(true); toast(`Added ${k} filter`); document.querySelector(".main").scrollTo({top:0,behavior:"smooth"}); });
}

/* ---------------- chart */
function defaultChart(ep, rows){
  const e=EP[ep]; let d=e&&e.chart?{...e.chart}:null;
  const cols=columns(rows,ep);
  const numeric=cols.filter(k=>rows.slice(0,200).some(r=>typeof r[k]==="number"));
  if(!d) d={type:"bar",x:cols.find(k=>/name|acronym/.test(k))||cols[0],y:numeric.find(k=>!/key/.test(k))||numeric[0]||"",g:""};
  if(d.x && !cols.includes(d.x) && d.x!=="__index") d.x=cols.includes("date")?"date":"__index";
  if(d.y && !cols.includes(d.y)) d.y=numeric.find(k=>!/key|driver_number/.test(k))||numeric[0]||"";
  if(d.g && !cols.includes(d.g)) d.g="";
  return d;
}
function seriesColor(gKey,g,idx,sk,used){
  let col=null;
  if(/driver_number$/.test(gKey)){ const d=drvInfo(+g,sk); if(d&&d.col) col=d.col; }
  else if(gKey==="compound") col=TYRES[g];
  else if(gKey==="flag"&&FLAGS[g]) col=FLAGS[g][1];
  if(!col) col=PALETTE[idx%PALETTE.length];
  const dash = used.has(col); used.add(col);
  return {col,dash};
}
function seriesLabel(gKey,g,sk){ if(/driver_number$/.test(gKey)){ const d=drvInfo(+g,sk); return d&&d.ac?`${d.ac} ${g}`:`#${g}`; } return g; }
function niceTicks(min,max,n=6){
  if(!(isFinite(min)&&isFinite(max))) return [];
  if(min===max){min-=1;max+=1}
  const span=max-min, s0=span/n, mag=10**Math.floor(Math.log10(s0)), e=s0/mag;
  const step=(e>=7.5?10:e>=3.5?5:e>=1.5?2:1)*mag; const out=[];
  for(let v=Math.ceil(min/step)*step; v<=max+step*1e-9; v+=step) out.push(+v.toPrecision(12));
  return out;
}
function timeTicks(min,max){
  const span=max-min, steps=[1e3,2e3,5e3,1e4,15e3,3e4,6e4,12e4,3e5,6e5,9e5,18e5,36e5,72e5,216e5,432e5,864e5,1728e5,6048e5,2592e6,7776e6,31536e6];
  const step=steps.find(s=>span/s<=7)||steps[steps.length-1]; const out=[];
  for(let v=Math.ceil(min/step)*step; v<=max; v+=step) out.push(v);
  return {ticks:out,fmt:v=>{const d=new Date(v).toISOString(); return span>2*864e5? d.slice(0,10) : step<6e4? d.slice(11,19) : d.slice(11,16);}};
}
function renderChart(o){
  const c=state.current, rows=c.rows;
  if(!rows.length){ o.innerHTML='<div class="empty"><b>Nothing to plot</b>The response is empty.</div>'; return; }
  const key=c.ep; const cfg=state.chartCfg[key]=state.chartCfg[key]||defaultChart(key,rows);
  const cols=columns(rows,key);
  const sample=rows.slice(0,300);
  const numCols=cols.filter(k=>sample.some(r=>toNum(r[k])!=null));
  const grpCols=cols.filter(k=>{ const s=new Set(); for(const r of sample){ const v=r[k]; if(v==null||typeof v==="object") continue; s.add(v); if(s.size>40) return false;} return s.size>=1 && !/date|^x$|^y$|^z$/.test(k); });
  const opt=(list,sel,extra="")=>extra+list.map(k=>`<option ${k===sel?"selected":""}>${esc(k)}</option>`).join("");
  const isG=cfg.type==="gantt", isBar=cfg.type==="bar";
  o.innerHTML=`<div class="cctl">
    <label>Type <select data-c="type">${["line","scatter","bar","gantt"].map(t=>`<option ${t===cfg.type?"selected":""}>${t}</option>`).join("")}</select></label>
    <label>${isG?"Start":"X"} <select data-c="x">${opt(isBar?cols:numCols,cfg.x,isBar||isG?"":`<option value="__index" ${cfg.x==="__index"?"selected":""}>(row index)</option>`)}</select></label>
    <label>${isG?"End":"Y"} <select data-c="y">${opt(numCols,cfg.y)}</select></label>
    <label>${isG?"Rows":"Series"} <select data-c="g"><option value="">(none)</option>${opt(grpCols,cfg.g)}</select></label>
    ${isG?"":`<label><input type="checkbox" data-c="inv" ${cfg.inv?"checked":""}> invert Y</label>`}
    ${cfg.type==="line"?`<label><input type="checkbox" data-c="step" ${cfg.step?"checked":""}> step</label>`:""}
    ${cfg.type==="scatter"?`<label><input type="checkbox" data-c="eq" ${cfg.eq?"checked":""}> equal axes</label>`:""}
    <span style="flex:1"></span><button class="btn sm" id="creset">Reset</button></div>
    <div class="chart" id="chart"></div><div class="legend" id="legend"></div>`;
  o.querySelectorAll("[data-c]").forEach(el=>el.onchange=()=>{ const k=el.dataset.c; cfg[k]=el.type==="checkbox"?(el.checked?1:0):el.value; if(k==="type"&&el.value==="bar"&&!cols.includes(cfg.x)) cfg.x=cols[0]; state.hidden=new Set(); renderChart(o); });
  $("#creset").onclick=()=>{ delete state.chartCfg[key]; state.hidden=new Set(); renderChart(o); };
  drawChart($("#chart"),$("#legend"),rows,cfg);
}
function drawChart(host,legend,rows,cfg){
  const W=Math.max(320,host.clientWidth||900), H=cfg.type==="gantt"?Math.max(220,0)+0:440;
  const m={l:62,r:18,t:16,b:40};
  const gKey=cfg.g, xKey=cfg.x, yKey=cfg.y;
  const used=new Set(); const pts=[]; // for hover
  const tip=$("#tip");
  const xIsTime = xKey!=="__index" && rows.slice(0,50).some(r=>typeof r[xKey]==="string"&&ISO.test(r[xKey]));
  const xFmt0 = v=>xIsTime? new Date(v).toISOString().replace("T"," ").slice(0,23) : fmtN(v);

  /* ---- gantt ---- */
  if(cfg.type==="gantt"){
    const groups=new Map();
    for(const r of rows){ const g=gKey?String(r[gKey]??"—"):"all"; const s=toNum(r[xKey]), e=toNum(r[yKey]); if(s==null||e==null) continue; if(!groups.has(g)) groups.set(g,[]); groups.get(g).push({s,e,r}); }
    if(!groups.size){ host.innerHTML='<div class="empty">Choose numeric Start/End fields.</div>'; legend.innerHTML=""; return; }
    const keys=[...groups.keys()]; const band=26, h=m.t+m.b+keys.length*band;
    let lo=Infinity,hi=-Infinity; groups.forEach(a=>a.forEach(p=>{lo=Math.min(lo,p.s);hi=Math.max(hi,p.e+1)}));
    const iw=W-m.l-m.r, X=v=>m.l+(v-lo)/(hi-lo||1)*iw;
    let s=`<svg viewBox="0 0 ${W} ${h}" height="${h}"><g class="grid">`;
    const tk=niceTicks(lo,hi,10); tk.forEach(t=>s+=`<line x1="${X(t)}" x2="${X(t)}" y1="${m.t}" y2="${h-m.b}"/>`); s+="</g><g class=\"axis\">";
    tk.forEach(t=>s+=`<text x="${X(t)}" y="${h-m.b+16}" text-anchor="middle">${fmtN(t)}</text>`);
    s+=`<text x="${m.l+iw/2}" y="${h-6}" text-anchor="middle">${esc(xKey)} → ${esc(yKey)}</text>`;
    keys.forEach((g,i)=>{ const sk=groups.get(g)[0].r.session_key; s+=`<text x="${m.l-8}" y="${m.t+i*band+band/2+4}" text-anchor="end">${esc(seriesLabel(gKey,g,sk))}</text>`; });
    s+="</g>";
    keys.forEach((g,i)=>{ groups.get(g).forEach(p=>{ const comp=p.r.compound; const col=TYRES[comp]||PALETTE[i%PALETTE.length]; const x1=X(p.s), x2=X(p.e+1), y=m.t+i*band+4;
      s+=`<rect x="${x1}" y="${y}" width="${Math.max(2,x2-x1-2)}" height="${band-8}" rx="4" fill="${col}" fill-opacity=".85"/>`;
      if(x2-x1>28&&comp) s+=`<text x="${x1+6}" y="${y+band/2}" fill="#111" style="font:700 10px var(--mono)">${esc(comp[0])}${p.r.tyre_age_at_start?"+"+p.r.tyre_age_at_start:""}</text>`;
      pts.push({sx:(x1+x2)/2,sy:y+(band-8)/2,html:`<b>${esc(seriesLabel(gKey,g,p.r.session_key))}</b><br>${esc(xKey)} ${p.s} → ${esc(yKey)} ${p.e}${comp?"<br>"+esc(comp)+(p.r.tyre_age_at_start!=null?" · age "+p.r.tyre_age_at_start:""):""}`,box:[x1,y,x2,y+band-8]}); }); });
    s+="</svg>"; host.innerHTML=s;
    legend.innerHTML=Object.entries(TYRES).filter(([k])=>rows.some(r=>r.compound===k)).map(([k,c])=>`<span class="lg"><i style="background:${c}"></i>${k}</span>`).join("");
    hover(host,pts,null); return;
  }

  /* ---- bar ---- */
  if(cfg.type==="bar"){
    const cats=new Map();
    rows.forEach(r=>{ const k=r[xKey]; if(k==null) return; const v=toNum(r[yKey]); if(v==null) return; cats.set(String(k),{v,r}); });
    if(!cats.size){ host.innerHTML='<div class="empty">No numeric values for this Y field.</div>'; legend.innerHTML=""; return; }
    let ent=[...cats.entries()].slice(0,80);
    const vals=ent.map(e=>e[1].v); let lo=Math.min(0,...vals), hi=Math.max(0,...vals);
    if(cfg.inv){ ent.sort((a,b)=>a[1].v-b[1].v); }
    const iw=W-m.l-m.r, ih=H-m.t-m.b, bw=iw/ent.length;
    const yt=niceTicks(lo,hi,6); lo=Math.min(lo,yt[0]); hi=Math.max(hi,yt[yt.length-1]);
    const Y=v=>m.t+ih-(v-lo)/(hi-lo||1)*ih;
    let s=`<svg viewBox="0 0 ${W} ${H}" height="${H}"><g class="grid">${yt.map(t=>`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(t)}" y2="${Y(t)}"/>`).join("")}</g><g class="axis">${yt.map(t=>`<text x="${m.l-8}" y="${Y(t)+4}" text-anchor="end">${fmtN(t)}</text>`).join("")}`;
    ent.forEach(([k,o],i)=>{ const lbl=/driver_number$/.test(xKey)?seriesLabel(xKey,k,o.r.session_key):k; const x=m.l+i*bw+bw/2; s+=`<text x="${x}" y="${H-m.b+14}" text-anchor="${ent.length>14?"end":"middle"}" ${ent.length>14?`transform="rotate(-40 ${x} ${H-m.b+14})"`:""}>${esc(lbl.length>14?lbl.slice(0,13)+"…":lbl)}</text>`; });
    s+="</g>";
    ent.forEach(([k,o],i)=>{ let col=PALETTE[0]; if(/driver_number$/.test(xKey)){const d=drvInfo(+k,o.r.session_key); if(d&&d.col) col=d.col;} else if(o.r.team_colour&&/^[0-9a-f]{6}$/i.test(o.r.team_colour)) col="#"+o.r.team_colour;
      const x=m.l+i*bw+bw*.15, w=Math.max(1,bw*.7), y0=Y(0), y1=Y(o.v);
      s+=`<rect x="${x}" y="${Math.min(y0,y1)}" width="${w}" height="${Math.max(1,Math.abs(y1-y0))}" rx="3" fill="${col}" fill-opacity=".9"/>`;
      if(bw>34) s+=`<text x="${x+w/2}" y="${Math.min(y0,y1)-5}" text-anchor="middle" style="fill:#cfd3db;font:10.5px var(--mono)">${fmtN(o.v)}</text>`;
      pts.push({sx:x+w/2,sy:y1,html:`<b>${esc(xKey)}: ${esc(k)}</b><br>${esc(yKey)}: ${fmtN(o.v)}`,box:[x,Math.min(y0,y1),x+w,Math.max(y0,y1)]}); });
    s+="</svg>"; host.innerHTML=s;
    legend.innerHTML=`<span style="color:var(--dim);font-size:12px">${ent.length} bars${cats.size>80?" (first 80)":""} · one bar per <code>${esc(xKey)}</code> value (last value wins) · tick “invert Y” to sort</span>`;
    hover(host,pts,null); return;
  }

  /* ---- line / scatter ---- */
  const groups=new Map();
  rows.forEach((r,i)=>{ const g=gKey?String(r[gKey]??"—"):"all"; const xv=xKey==="__index"?i:toNum(r[xKey]); const yv=toNum(r[yKey]); if(xv==null||yv==null) return; if(!groups.has(g)) groups.set(g,{pts:[],sk:r.session_key}); groups.get(g).pts.push([xv,yv,r]); });
  if(!groups.size){ host.innerHTML='<div class="empty">No plottable numeric values for these fields.</div>'; legend.innerHTML=""; return; }
  const keys=[...groups.keys()].sort((a,b)=>{const na=+a,nb=+b; return isNaN(na)||isNaN(nb)?a.localeCompare(b):na-nb;});
  const sty={}; keys.forEach((g,i)=>{ sty[g]=seriesColor(gKey,g,i,groups.get(g).sk,used); });
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  keys.forEach(g=>{ if(state.hidden.has(g)) return; for(const p of groups.get(g).pts){ if(p[0]<x0)x0=p[0]; if(p[0]>x1)x1=p[0]; if(p[1]<y0)y0=p[1]; if(p[1]>y1)y1=p[1]; } });
  if(!isFinite(x0)){x0=0;x1=1;y0=0;y1=1}
  if(x0===x1){x0-=1;x1+=1} if(y0===y1){y0-=1;y1+=1}
  const padY=(y1-y0)*.05; y0-=padY; y1+=padY;
  let iw=W-m.l-m.r, ih=H-m.t-m.b, ox=m.l, oy=m.t;
  if(cfg.eq && cfg.type==="scatter"){ const sx=iw/(x1-x0), sy=ih/(y1-y0), s=Math.min(sx,sy); const nw=(x1-x0)*s, nh=(y1-y0)*s; ox+=(iw-nw)/2; oy+=(ih-nh)/2; iw=nw; ih=nh; }
  const X=v=>ox+(v-x0)/(x1-x0)*iw;
  const Y=v=>cfg.inv? oy+(v-y0)/(y1-y0)*ih : oy+ih-(v-y0)/(y1-y0)*ih;
  const allInt=(idx)=>keys.every(g=>groups.get(g).pts.every(q=>Number.isInteger(q[idx])));
  let yt=niceTicks(y0,y1,6); if(allInt(1)&&yt.some(t=>!Number.isInteger(t))) yt=yt.filter(Number.isInteger);
  const xt= xIsTime? timeTicks(x0,x1) : {ticks:niceTicks(x0,x1,8),fmt:fmtN};
  if(!xIsTime&&allInt(0)&&xt.ticks.some(t=>!Number.isInteger(t))) xt.ticks=xt.ticks.filter(Number.isInteger);
  let s=`<svg viewBox="0 0 ${W} ${H}" height="${H}"><g class="grid">${yt.map(t=>`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(t)}" y2="${Y(t)}"/>`).join("")}${xt.ticks.map(t=>`<line y1="${m.t}" y2="${H-m.b}" x1="${X(t)}" x2="${X(t)}"/>`).join("")}</g>
    <g class="axis">${yt.map(t=>`<text x="${m.l-8}" y="${Y(t)+4}" text-anchor="end">${fmtN(t)}</text>`).join("")}${xt.ticks.map(t=>`<text x="${X(t)}" y="${H-m.b+16}" text-anchor="middle">${xt.fmt(t)}</text>`).join("")}
    <text x="${W-m.r}" y="${H-6}" text-anchor="end">${esc(xKey==="__index"?"row index":xKey)}${xIsTime?" (UTC)":""}</text><text x="14" y="${m.t+ih/2}" transform="rotate(-90 14 ${m.t+ih/2})" text-anchor="middle">${esc(yKey)}${cfg.inv?" (inverted)":""}</text></g>`;
  let total=0; keys.forEach(g=>total+=groups.get(g).pts.length);
  const MAXPTS=6000; // per series after downsampling
  for(const g of keys){
    if(state.hidden.has(g)) continue;
    let p=groups.get(g).pts; if(cfg.type==="line") p=p.slice().sort((a,b)=>a[0]-b[0]);
    const stride=Math.max(1,Math.ceil(p.length/MAXPTS));
    const {col,dash}=sty[g]; const lab=seriesLabel(gKey,g,groups.get(g).sk);
    if(cfg.type==="line"){
      let d=""; let prev=null;
      for(let i=0;i<p.length;i+=stride){ const sx=X(p[i][0]).toFixed(1), sy=Y(p[i][1]).toFixed(1); if(!d) d=`M${sx},${sy}`; else d+= cfg.step? `H${sx}V${sy}` : `L${sx},${sy}`; prev=p[i]; }
      s+=`<path d="${d}" fill="none" stroke="${col}" stroke-width="1.8" stroke-linejoin="round" ${dash?'stroke-dasharray="6 4"':""} opacity=".95"/>`;
      if(p.length<=60) for(const q of p) s+=`<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="2.6" fill="${col}"/>`;
    } else {
      const r=total>3000?1.6:total>600?2.4:3.6;
      for(let i=0;i<p.length;i+=stride) s+=`<circle cx="${X(p[i][0]).toFixed(1)}" cy="${Y(p[i][1]).toFixed(1)}" r="${r}" fill="${col}" fill-opacity="${dash?.45:.85}"/>`;
    }
    const hs=Math.max(1,Math.ceil(p.length/4000));
    for(let i=0;i<p.length;i+=hs){ const q=p[i]; const extra=q[2].message?`<br><span style="color:#aab0bd">${esc(String(q[2].message).slice(0,80))}</span>`:""; pts.push({sx:X(q[0]),sy:Y(q[1]),col,html:`<span style="color:${col}">■</span> <b>${esc(lab)}</b><br>${esc(xKey==="__index"?"index":xKey)}: ${esc(xFmt0(q[0]))}<br>${esc(yKey)}: ${fmtN(q[1])}${extra}`}); }
  }
  s+=`<line id="xh" y1="${m.t}" y2="${H-m.b}" stroke="#555" stroke-dasharray="3 3" style="display:none"/><circle id="hp" r="5" fill="none" stroke="#fff" stroke-width="2" style="display:none"/></svg>`;
  host.innerHTML=s;
  legend.innerHTML= gKey? keys.map(g=>{const {col,dash}=sty[g]; return `<span class="lg ${state.hidden.has(g)?"off":""}" data-g="${esc(g)}" title="Click to toggle, double-click to solo"><i style="background:${col};${dash?"outline:1px dashed #fff;outline-offset:1px":""}"></i>${esc(seriesLabel(gKey,g,groups.get(g).sk))} <span style="color:var(--dim)">${groups.get(g).pts.length}</span></span>`}).join("") : `<span style="color:var(--dim);font-size:12px">${total.toLocaleString()} points</span>`;
  legend.querySelectorAll("[data-g]").forEach(el=>{ el.onclick=()=>{ const g=el.dataset.g; state.hidden.has(g)?state.hidden.delete(g):state.hidden.add(g); drawChart(host,legend,rows,cfg); }; el.ondblclick=()=>{ state.hidden=new Set(keys.filter(k=>k!==el.dataset.g)); drawChart(host,legend,rows,cfg); }; });
  hover(host,pts,cfg.type==="line"?{m,H}:null);
}
function hover(host,pts,line){
  const tip=$("#tip"), svg=host.querySelector("svg"); if(!svg) return;
  svg.onmousemove=ev=>{
    const rc=svg.getBoundingClientRect(), vb=svg.viewBox.baseVal, k=vb.width/rc.width;
    const mx=(ev.clientX-rc.left)*k, my=(ev.clientY-rc.top)*k;
    let best=null,bd=Infinity;
    for(const p of pts){ let d; if(p.box){ const b=p.box; d=(mx>=b[0]&&mx<=b[2]&&my>=b[1]-4&&my<=b[3]+4)?0:Infinity; } else d= line? Math.abs(p.sx-mx)*3+Math.abs(p.sy-my) : Math.hypot(p.sx-mx,p.sy-my); if(d<bd){bd=d;best=p} }
    const lim=line?120:28;
    const hp=svg.querySelector("#hp"), xh=svg.querySelector("#xh");
    if(!best||bd>lim){ tip.style.display="none"; if(hp)hp.style.display="none"; if(xh)xh.style.display="none"; return; }
    tip.innerHTML=best.html; tip.style.display="block";
    const tx=ev.clientX+14, ty=ev.clientY+14; tip.style.left=Math.min(tx,window.innerWidth-tip.offsetWidth-10)+"px"; tip.style.top=Math.min(ty,window.innerHeight-tip.offsetHeight-10)+"px";
    if(hp&&!best.box){ hp.setAttribute("cx",best.sx); hp.setAttribute("cy",best.sy); hp.style.display=""; }
    if(xh&&line){ xh.setAttribute("x1",best.sx); xh.setAttribute("x2",best.sx); xh.style.display=""; }
  };
  svg.onmouseleave=()=>{ tip.style.display="none"; };
}

/* ---------------- compare & sweep */
function paramMap(params){ const m=new Map(); for(const p of params){ const k=p.f+p.op; m.set(k,(m.has(k)?m.get(k)+" | ":"")+p.v); } return m; }
function renderCompare(o){
  const hist=state.history;
  const e=EP[state.ep];
  let h="";
  if(hist.length<1){ h+=`<div class="empty" style="padding:30px"><b>Nothing to compare yet</b>Every request you send is kept here. Send one request, change a parameter, send again — then compare the two responses side by side.</div>`; }
  else {
    const A=hist.find(x=>x.id===state.cmpA)||hist.find(x=>x.ep===state.ep&&x.id!==state.cmpB)||hist[1]||hist[0];
    const B=hist.find(x=>x.id===state.cmpB)||hist[0];
    state.cmpA=A.id; state.cmpB=B.id;
    const optsH=sel=>hist.map(x=>`<option value="${x.id}" ${x.id===sel?"selected":""}>#${x.id} /${x.ep} · ${x.ok?x.rows.length+" rows":"HTTP "+(x.status||"ERR")} · ${x.at.toLocaleTimeString()}</option>`).join("");
    h+=`<div class="cmpgrid"><div class="cmpbox"><h3><b>A</b> baseline</h3><select id="cmpA">${optsH(A.id)}</select><div class="u">${esc(A.url)}</div></div>
        <div class="cmpbox b"><h3><b>B</b> compared</h3><select id="cmpB">${optsH(B.id)}</select><div class="u">${esc(B.url)}</div></div></div>`;
    // param diff
    const pa=paramMap(A.params), pb=paramMap(B.params); const all=new Set([...pa.keys(),...pb.keys()]);
    let chips="";
    if(A.ep!==B.ep) chips+=`<span class="pc chg">endpoint /${A.ep} → /${B.ep}</span>`;
    for(const k of all){ if(pa.has(k)&&!pb.has(k)) chips+=`<span class="pc rem">${esc(k+pa.get(k))}</span>`; else if(!pa.has(k)) chips+=`<span class="pc add">+ ${esc(k+pb.get(k))}</span>`; else if(pa.get(k)!==pb.get(k)) chips+=`<span class="pc chg">${esc(k)}${esc(pa.get(k))} → ${esc(pb.get(k))}</span>`; else chips+=`<span class="pc same">${esc(k+pa.get(k))}</span>`; }
    h+=`<h4 class="sec" style="margin-top:0">Parameter changes A → B</h4><div class="pchips">${chips||'<span class="pc same">identical parameters</span>'}</div>`;
    const dl=(a,b,inv)=>{ if(a==null||b==null) return ""; const d=b-a; if(Math.abs(d)<1e-12) return '<small class="dz">±0</small>'; const pct=a!==0?` (${d>0?"+":""}${(d/Math.abs(a)*100).toFixed(1)}%)`:""; return `<small class="${(d>0)!==!!inv?"dpos":"dneg"}">${d>0?"+":""}${fmtN(d)}${pct}</small>`; };
    h+=`<div class="kpis"><div class="kpi"><div class="l">Records</div><div class="v">${A.rows.length.toLocaleString()} → ${B.rows.length.toLocaleString()} ${dl(A.rows.length,B.rows.length)}</div></div>
      <div class="kpi"><div class="l">Response size</div><div class="v">${fmtBytes(A.bytes)} → ${fmtBytes(B.bytes)}</div></div>
      <div class="kpi"><div class="l">Latency</div><div class="v">${Math.round(A.ms)} → ${Math.round(B.ms)} ms ${dl(Math.round(A.ms),Math.round(B.ms),1)}</div></div>
      <div class="kpi"><div class="l">Status</div><div class="v">${A.status||"ERR"} → ${B.status||"ERR"}</div></div></div>`;
    // field diff
    const keys=[...new Set([...columns(A.rows,A.ep),...columns(B.rows,B.ep)])];
    h+=`<h4 class="sec">How each field changed</h4><div class="tw" style="max-height:520px"><table class="f"><thead><tr><th>Field</th><th>A present</th><th>B present</th><th>A range</th><th>B range</th><th>A avg</th><th>B avg</th><th>Δ avg</th><th>Values only in A / only in B</th></tr></thead><tbody>`;
    for(const k of keys){
      const sa=fieldStats(A.rows,k), sb=fieldStats(B.rows,k);
      let only="";
      if(!sa.isDate && !sa.numeric || /driver_number$|position|compound|category|flag|lap_number|team_name|session_key|meeting_key/.test(k)){
        if(sa.distinct<400&&sb.distinct<400){ const oa=[...sa.dist.keys()].filter(v=>!sb.dist.has(v)), ob=[...sb.dist.keys()].filter(v=>!sa.dist.has(v));
          const f=(arr,cls)=>arr.slice(0,10).map(v=>`<span class="pc ${cls}" style="padding:0 6px">${esc(v.length>20?v.slice(0,19)+"…":v)}</span>`).join(" ")+(arr.length>10?` <span style="color:var(--dim)">+${arr.length-10}</span>`:"");
          only=(oa.length?f(oa,"rem"):"")+(oa.length&&ob.length?" ":"")+(ob.length?f(ob,"add"):""); if(!oa.length&&!ob.length&&sa.n&&sb.n) only='<span style="color:var(--dim)">same set</span>'; }
      }
      const rng=s=> s.min==null?"—": s.isDate? `${fmtStat(s.min,1).slice(5)} → ${fmtStat(s.max,1).slice(5)}` : `${fmtN(s.min)} – ${fmtN(s.max)}`;
      h+=`<tr><td class="k">${esc(k)}</td><td class="s">${sa.n.toLocaleString()}</td><td class="s">${sb.n.toLocaleString()} ${dl(sa.n,sb.n)}</td><td class="s">${rng(sa)}</td><td class="s">${rng(sb)}</td><td class="s">${sa.avg!=null?fmtN(sa.avg):"—"}</td><td class="s">${sb.avg!=null?fmtN(sb.avg):"—"}</td><td class="s">${sa.avg!=null&&sb.avg!=null?dl(sa.avg,sb.avg):""}</td><td>${only}</td></tr>`;
    }
    h+="</tbody></table></div>";
  }
  // sweep
  const sw=state.sweep&&state.sweep.ep===state.ep?state.sweep:null;
  const numF=Object.keys(e.fields).filter(k=>"in".includes(e.fields[k][0]));
  h+=`<h4 class="sec">Parameter sweep</h4><div style="color:var(--dim);font-size:12.5px;margin-bottom:8px">Run the current request once per value of one parameter (other filters stay as they are) and see how the response changes. Requests run one by one with a short pause to respect rate limits.</div>
    <div class="sweep"><select class="inp" id="swf">${Object.keys(e.fields).filter(k=>e.fields[k][0]!=="a").map(k=>`<option ${(sw?sw.f===k:k===(e.fields.driver_number?"driver_number":"session_key"))?"selected":""}>${k}</option>`).join("")}</select>
      <select class="inp" id="swo">${OPS.map(x=>`<option ${sw&&sw.op===x?"selected":""}>${x}</option>`).join("")}</select>
      <input class="inp" id="swv" placeholder="values, comma-separated — e.g. 1,4,16,44,63,81" value="${esc(sw?sw.vals.join(","):"")}">
      <select class="inp" id="swm" title="Metric to average per run"><option value="">(count only)</option>${numF.map(k=>`<option ${sw&&sw.metric===k?"selected":""}>${k}</option>`).join("")}</select>
      <button class="btn pri" id="swgo">${sw&&sw.running?"Running…":"Run sweep"}</button></div>`;
  if(sw){
    const max=Math.max(1,...sw.res.map(r=>r.count||0)); const mmax=Math.max(...sw.res.map(r=>r.avg??-Infinity));
    h+=`<div class="tw" style="margin-top:10px;max-height:none"><table class="f"><thead><tr><th>${esc(sw.f)} ${esc(sw.op)}</th><th>Status</th><th>Records</th><th style="width:40%"></th>${sw.metric?`<th>avg ${esc(sw.metric)}</th><th style="width:20%"></th>`:""}<th>ms</th><th></th></tr></thead><tbody>`;
    for(const r of sw.res){
      h+=`<tr><td class="k">${esc(r.v)}</td><td class="s">${r.pending?'<span class="spin" style="width:11px;height:11px"></span>':(r.status||"ERR")}</td><td class="s">${r.count!=null?r.count.toLocaleString():"—"}</td><td><div class="hbar" style="width:${(r.count||0)/max*100}%"></div></td>
        ${sw.metric?`<td class="s">${r.avg!=null?fmtN(r.avg):"—"}</td><td><div class="hbar" style="background:var(--blue);width:${r.avg!=null&&mmax>0?r.avg/mmax*100:0}%"></div></td>`:""}<td class="s">${r.ms?Math.round(r.ms):""}</td><td>${r.id?`<button class="btn sm" data-open="${r.id}">open</button>`:""}</td></tr>`;
    }
    h+="</tbody></table></div>";
  }
  // history
  if(hist.length){
    h+=`<h4 class="sec">Request history</h4><div class="hist">${hist.map(x=>`<div class="hi" data-open="${x.id}" title="${esc(x.url)}"><span style="color:var(--dim)">#${x.id}</span><span>/${x.ep}</span><span class="q">${esc(decodeURIComponentSafe(x.qs)||"(no params)")}</span><span class="${x.ok?"dpos":"dneg"}">${x.status||"ERR"}</span><span>${x.ok?x.rows.length.toLocaleString():"—"}</span><span style="color:var(--dim)">${Math.round(x.ms)}ms</span></div>`).join("")}</div>`;
  }
  o.innerHTML=h;
  const a=$("#cmpA"), b=$("#cmpB"); if(a){ a.onchange=()=>{state.cmpA=+a.value;renderCompare(o)}; b.onchange=()=>{state.cmpB=+b.value;renderCompare(o)}; }
  o.querySelectorAll("[data-open]").forEach(el=>el.onclick=()=>openHistory(+el.dataset.open));
  $("#swgo").onclick=()=>runSweep($("#swf").value,$("#swo").value,$("#swv").value,$("#swm").value);
}
function decodeURIComponentSafe(s){ try{return decodeURIComponent(s)}catch(e){return s} }
function openHistory(id){
  const x=state.history.find(h=>h.id===id); if(!x) return;
  if(x.ep!==state.ep) selectEndpoint(x.ep);
  state.params[x.ep]=x.params.map(p=>({...p})); state.csv[x.ep]=x.csv; $("#csv").checked=x.csv;
  state.current=x; state.page=0; state.tab="table"; renderParams(); renderStatus(); renderOut();
}
async function runSweep(f,op,valsStr,metric){
  const vals=valsStr.split(",").map(s=>s.trim()).filter(Boolean).slice(0,20);
  if(!vals.length){ toast("Enter at least one value"); return; }
  if(state.sweep&&state.sweep.running) return;
  const ep=state.ep;
  const base=curRows().filter(r=>!(r.f===f&&r.op===op));
  const sw=state.sweep={ep,f,op,vals,metric,running:true,res:vals.map(v=>({v,pending:true}))};
  const o=$("#out"); if(state.tab==="compare") renderCompare(o);
  await Promise.all(vals.map(async (v,i)=>{
    const rows=[...base.map(r=>({...r})),{on:true,f,op,v}];
    const q=buildQuery(rows,false); const url=BASE+ep+(q?"?"+q:"");
    const en=await send(url,{silent:true,ep});
    if(state.sweep!==sw) return;
    const r=sw.res[i]; r.pending=false;
    if(en){ r.status=en.status; r.ms=en.ms; r.id=en.id; r.count=en.ok?en.rows.length:0; if(metric&&en.ok){ const s=fieldStats(en.rows,metric); r.avg=s.avg; } }
    if(state.tab==="compare"&&state.ep===ep) renderCompare($("#out"));
    renderSidebar();
  }));
  sw.running=false; if(state.tab==="compare"&&state.ep===ep) renderCompare($("#out"));
}

/* ---------------- code */
function renderCode(o){
  const url=curUrl(), tok=state.token?"YOUR_TOKEN":null;
  const S={
    curl:`curl -s "${url}"${tok?` \\\n  -H "Authorization: Bearer ${tok}"`:""}`,
    js:`const res = await fetch("${url}"${tok?`, {\n  headers: { Authorization: "Bearer ${tok}" }\n}`:""});\nconst data = await res.${state.csv[state.ep]?"text":"json"}();\nconsole.log(data);`,
    python:`from urllib.request import urlopen${tok?", Request":""}\nimport json\n\n${tok?`req = Request("${url}", headers={"Authorization": "Bearer ${tok}"})\nresponse = urlopen(req)`:`response = urlopen("${url}")`}\ndata = ${state.csv[state.ep]?"response.read().decode()":"json.loads(response.read().decode('utf-8'))"}\nprint(data)`,
    pandas:`import pandas as pd\n\n${state.csv[state.ep]?`df = pd.read_csv("${url}")`:`df = pd.read_json("${url}")`}\nprint(df.head())`,
  };
  o.innerHTML=`<div class="code-tabs">${Object.keys(S).map(k=>`<button class="chip ${k===state.codeLang?"":"x"}" data-l="${k}" style="${k===state.codeLang?"border-color:var(--red);color:#fff":""}">${k}</button>`).join("")}<span style="flex:1"></span><button class="btn sm" id="cpc">Copy</button></div><pre class="raw">${esc(S[state.codeLang])}</pre>`;
  o.querySelectorAll("[data-l]").forEach(b=>b.onclick=()=>{state.codeLang=b.dataset.l;renderCode(o)});
  $("#cpc").onclick=()=>copy(S[state.codeLang]);
}

/* ============================================================ events */
document.querySelector(".quick-starts").addEventListener("click",e=>{const b=e.target.closest("[data-start]");if(!b)return;const [ep,i]=b.dataset.start.split(":");selectEndpoint(ep);const sample=EP[ep].samples[+i];const p=parseQuery(sample.q);state.params[ep]=p.rows;state.csv[ep]=!!p.csv;$("#csv").checked=!!p.csv;renderParams();send();});
$("#epList").onclick=e=>{ const el=e.target.closest(".ep"); if(el) selectEndpoint(el.dataset.ep); };
$("#epSearch").oninput=renderSidebar;
$("#samples").onclick=e=>{ const b=e.target.closest("[data-s]"); if(!b) return; const s=EP[state.ep].samples[+b.dataset.s]; const p=parseQuery(s.q); state.params[state.ep]=p.rows; state.csv[state.ep]=!!p.csv; $("#csv").checked=!!p.csv; renderParams(); send(); };
$("#params").addEventListener("input",e=>{ const row=e.target.closest(".prow"); if(!row) return; const i=+row.dataset.i, r=curRows()[i], a=e.target.dataset.a;
  if(a==="v"){ r.v=e.target.value; changed(false); } });
$("#params").addEventListener("change",e=>{ const row=e.target.closest(".prow"); if(!row) return; const i=+row.dataset.i, r=curRows()[i], a=e.target.dataset.a;
  if(a==="on"){ r.on=e.target.checked; changed(true); } else if(a==="f"){ r.f=e.target.value; changed(true); } else if(a==="op"){ r.op=e.target.value; changed(false); } });
$("#params").addEventListener("click",e=>{ const b=e.target.closest("[data-a=del]"); if(!b) return; curRows().splice(+b.closest(".prow").dataset.i,1); changed(true); });
$("#params").addEventListener("keydown",e=>{ if(e.key==="Enter"&&e.target.tagName==="INPUT"){ e.preventDefault(); send(); } });
$("#addParam").onclick=()=>{ const e=EP[state.ep]; const used=new Set(curRows().map(r=>r.f)); const f=["session_key","driver_number","meeting_key"].find(k=>e.fields[k]&&!used.has(k))||""; curRows().push({on:true,f,op:"=",v:""}); renderParams(); const ins=document.querySelectorAll('#params input[data-a=v]'); if(ins.length) ins[ins.length-1].focus(); };
$("#clearParams").onclick=()=>{ state.params[state.ep]=[]; changed(true); };
$("#csv").onchange=e=>{ state.csv[state.ep]=e.target.checked; changed(false); };
$("#auto").onchange=e=>{ state.auto=e.target.checked; if(state.auto) send(); };
$("#token").oninput=e=>{ state.token=e.target.value.trim(); };
$("#send").onclick=()=>send();
$("#copyUrl").onclick=()=>copy($("#url").value);
$("#openUrl").onclick=()=>window.open($("#url").value,"_blank","noopener");
$("#url").addEventListener("keydown",e=>{ if(e.key!=="Enter") return; e.preventDefault();
  const v=$("#url").value.trim(); const m=v.match(/\/v1\/([a-z_]+)\/?(?:\?(.*))?$/);
  if(!m||!EP[m[1]]){ toast("Unrecognised OpenF1 URL"); return; }
  const p=parseQuery(m[2]||""); if(m[1]!==state.ep) selectEndpoint(m[1]); state.params[m[1]]=p.rows; state.csv[m[1]]=!!p.csv; $("#csv").checked=!!p.csv; renderParams(); send(); });
document.addEventListener("keydown",e=>{ if((e.ctrlKey||e.metaKey)&&e.key==="Enter"){ e.preventDefault(); send(); } });
$("#tabs").onclick=e=>{ const t=e.target.closest(".tab"); if(!t) return; state.tab=t.dataset.t; renderOut(); };
let rzT; window.addEventListener("resize",()=>{ clearTimeout(rzT); rzT=setTimeout(()=>{ if(state.tab==="chart") renderOut(); },150); });

/* boot */
const startEp=(location.hash||"").slice(1);
selectEndpoint(EP[startEp]?startEp:"sessions");
