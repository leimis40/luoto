/* Luoto · FMI WFS. Times are Unix seconds. Missing data stays null. */
"use strict";
const Marine = (() => {
  const H = 3600, week = 168 * H, now = () => Math.floor(Date.now()/1000);
  const lightningRadius=20, lightningWindow=15*60;
  const fields = {
    weather: ["ws_10min", "wg_10min", "wd_10min", "t2m", "p_sea", "rh", "n_man", "vis", "wawa", "ri_10min"],
    lightning: ["cloud_indicator"],
    wave: ["TWATER", "WaveHs", "ModalWDi", "WTP"],
    level: ["WATLEV"],
    wind: ["WindSpeedMS", "HourlyMaximumGust", "WindDirection", "Temperature", "TotalCloudCover",
      "PoP", "ProbabilityThunderstorm", "FogIntensity", "SmartSymbol", "Precipitation1h"],
    wam: ["SigWaveHeight", "WaveDirection", "WavePeriod"]
  };
  const bounds = {
    // Cloud cover 9 means sky obscured, not nine eighths. Fog index 3 means missing.
    weather:[[0,120],[0,160],[0,360],[-90,65],[800,1150],[0,100],[0,8],[0,150000],[0,99],[0,1000]],
    wave:[[-4,45],[0,40],[0,360],[0,60]], level:[[-4500,4500]],
    wind:[[0,120],[0,160],[0,360],[-90,65],[0,100],[0,100],[0,100],[0,2],[1,177],[0,500]],
    wam:[[0,40],[0,360],[0,60]]
  };
  const kinds = {weather:"observations::weather",lightning:"observations::lightning",wave:"observations::wave",
    level:"observations::mareograph::instant",wind:"forecast::edited::weather::scandinavia::point",
    wam:"forecast::wam::point"};
  const model = k => k==="wind" || k==="wam";
  const coord = (s,k) => k==="wam" && s.wavePos || s.pos;
  const step = k => model(k) ? H : k==="wave" ? 1800 : 600;
  function distance(a,b) {
    const [lat,lon,p,q] = a.concat(b).map(n=>n*Math.PI/180);
    const h=Math.sin((lat-p)/2)**2+Math.cos(lat)*Math.cos(p)*Math.sin((lon-q)/2)**2;
    return Math.round(127420*Math.asin(Math.sqrt(h)))/10;
  }
  function url(k,start,end,sites) {
    const stamp=t=>new Date(t*1000).toISOString().replace(".000Z","Z");
    const q=new URLSearchParams({service:"WFS",version:"2.0.0",request:"getFeature",
      storedquery_id:"fmi::"+kinds[k]+"::multipointcoverage",
      starttime:stamp(start),endtime:stamp(end),timestep:String(step(k)/60),
      parameters:fields[k].join(",")});
    if(k==="weather") q.append("fmisid",sites.map(s=>s.id).join(","));
    if(k==="lightning"){q.delete("timestep");q.append("bbox","18,59,28.5,66")}
    if(model(k)) sites.forEach(s=>q.append("latlon",coord(s,k).map(x=>x.toFixed(5)).join(",")));
    return "https://opendata.fmi.fi/wfs?"+q.toString().replace(/%3A/g,":").replace(/%2C/g,",");
  }
  const elements=(root,n)=>Array.from(root.getElementsByTagNameNS("*",n));
  const content=(root,n)=>{const a=elements(root,n);return a.length?a[0].textContent.trim():""};
  const pair=(x,y)=>(+x).toFixed(5)+","+(+y).toFixed(5);
  // Lightning positions are events, not station readings. Keep only the latest
  // nearby event per station. An empty FeatureCollection is a normal result.
  function flashes(root,sites,t){
    const rows={};
    for(const node of elements(root,"positions")){
      const points=node.textContent.trim().split(/\s+/).map(Number);
      for(let i=0;i<points.length;i+=3){
        const sec=points[i+2],pos=[points[i],points[i+1]];
        if(!Number.isFinite(sec)||sec<t-lightningWindow||sec>t)continue;
        for(const s of sites){
          if(Math.abs(s.pos[0]-pos[0])>.2||sec<=(rows[s.id]||0))continue;
          if(distance(s.pos,pos)<=lightningRadius)rows[s.id]=sec;
        }
      }
    }
    return {rows,origin:t};
  }
  function parse(xml,k,sites,t) {
    const root=new DOMParser().parseFromString(xml,"application/xml");
    if (root.documentElement.localName!=="FeatureCollection") throw Error("FMI WFS");
    if(k==="lightning")return flashes(root,sites,t);
    const ids=k==="weather"?sites:k==="level"?catalog.gauges:catalog.buoys;
    const valid=new Set(ids.map(s=>s.id)), result={};
    const param=elements(root,"parameter")[0];
    const origin=param ? Date.parse(content(param,"timePosition"))/1000 : 0;
    // FMI also nests target:member records for individual station names.
    for(const member of Array.from(root.getElementsByTagNameNS("http://www.opengis.net/wfs/2.0","member"))) {
      const byPos=new Map();
      if(model(k)) sites.forEach(s=>byPos.set(pair(...coord(s,k)),s.id));
      else for(const p of elements(member,"Point")){
        const id=(p.getAttributeNS("http://www.opengis.net/gml/3.2","id")||"").split("-").pop();
        if(valid.has(id)) byPos.set(pair(...content(p,"pos").split(/\s+/)),id);
      }
      const cols=elements(member,"field").map(n=>n.getAttribute("name").toLowerCase());
      const indices=fields[k].map(f=>cols.indexOf(f.toLowerCase()));
      const times=content(member,"positions").split(/\s+/);
      const data=content(member,"doubleOrNilReasonTupleList").split(/\s+/);
      if(!cols.length || data.length*3!==times.length*cols.length) throw Error("WFS structure");
      for(let i=0;i<times.length;i+=3) {
        const id=byPos.get(pair(times[i],times[i+1])), sec=+times[i+2];
        if(!id || !Number.isFinite(sec) || (model(k)?sec<t-H||sec>t+52*H:sec<t-week||sec>t)) continue;
        const values=indices.map((j,c)=>{
          const v=j<0?NaN:+data[i/3*cols.length+j],b=bounds[k][c];
          return Number.isFinite(v) && v>=b[0] && v<=b[1] ? k==="level"?v/10:v : null;
        });
        if(values.some(Number.isFinite)) (result[id]||(result[id]=[])).push([sec,...values]);
      }
    }
    if(!Object.keys(result).length && !model(k)) throw Error("Ei havaintoja");
    return {rows:result,origin:origin||t};
  }
  function load(key,def) {
    try {const v=localStorage.getItem("luoto3:"+key);return v?JSON.parse(v):def} catch(_){return def}
  }
  function save(key,v) {
    try {localStorage.setItem("luoto3:"+key,JSON.stringify(v));return true} catch(_){return false}
  }
  // Update the most recent three hours to catch delayed observations.
  const data={}, stamps=load("stamps",{}), pending=new Map(), errors={};
  for(const k of Object.keys(fields)) data[k]=load(k,{});
  data.outlook=load("outlook",{});
  // Refresh older wind-only caches without dropping usable offline readings.
  if(!stamps.weatherFields){
    delete stamps.recent;
    for(const id of Object.keys(data.wind))delete stamps["wind:"+id];
    stamps.weatherFields=1;
  }
  function latestFlash(id,t=now()){
    const sec=data.lightning[id];
    return sec<=t&&t-sec<=lightningWindow?sec:null;
  }
  function series(k,id) { const a=data[k][id] || [];return a.filter(r=>r[0]>=now()-week && r[0]<=now()) }
  function merge(k,fresh,t){
    const store=data[k];
    for(const id of Object.keys(fresh)) {
      const rows=new Map();
      for(const row of (store[id]||[]).concat(fresh[id])) if(row[0]>=t-week) rows.set(row[0],row);
      store[id]=Array.from(rows.values()).sort((a,b)=>a[0]-b[0]);
    }
  }
  function query(k,sites,mode,force=false) {
    // One short all-station forecast for the dashboard and station list.
    // Keep it separate from the 48 h forecast of an individual station.
    const outlook=mode==="outlook",store=outlook?"outlook":k;
    const scoped=model(k)&&!outlook||mode==="history";
    const name=mode+(scoped?":"+sites[0].id:"");
    if(pending.has(name)) return pending.get(name);
    const t=now(),last=stamps[name]||0,interval=model(k)?1800:300;
    if(last<=t && t-last<(force?30:interval) && (!scoped || data[k][sites[0].id])) return Promise.resolve();
    let end=Math.floor(t/step(k))*step(k),start=end-week+step(k);
    if(k==="lightning"){end=t;start=t-lightningWindow}
    else if(mode==="recent") start=end-2*H;
    else if(model(k)){ start=end+H; end=start+(outlook?1:48)*H }
    else if(last>start && last<=t && Object.keys(data[k]).length)
      start=Math.max(start,Math.floor((last-3*H)/step(k))*step(k));
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
    const task=fetch(url(k,start,end,sites),{signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer"})
      .then(resp=>{if(!resp.ok)throw Error(String(resp.status));return resp.text()})
      .then(xml=>{
        const result=parse(xml,k,sites,t);
        if(outlook)data.outlook=result;
        else if(model(k)){
          const id=sites[0].id;
          data[k][id]={rows:result.rows[id]||[],origin:result.origin};
        }else if(k==="lightning")data[k]=result.rows;
        else merge(k,result.rows,t);
        stamps[name]=t;
        if(!save(store,data[store])) delete stamps[name];
        save("stamps",stamps);
        delete errors[name];
      }).catch(err=>{console.warn("Luoto",name,err.message);errors[name]=true})
      .finally(()=>{clearTimeout(timer);pending.delete(name)});
    pending.set(name,task);
    return task;
  }
  const fresh=(origin,t)=>origin<=t&&t-origin<=12*H;
  function conditions([,,,temp=null,cloud=null,rain=null,thunder=null,fog=null,symbol=null,amount=null]){
    return {temp,cloud,rain,thunder,fog,symbol,amount};
  }
  function nextWeather(id,t=now()){
    const time=Math.floor(t/H)*H+H;
    const brief=data.outlook,full=data.wind[id]||{};
    const shortRow=fresh(brief.origin,t)&&brief.rows[id]?.find(r=>r[0]===time);
    const longRow=fresh(full.origin,t)&&full.rows.find(r=>r[0]===time);
    const row=longRow&&(!shortRow||full.origin>brief.origin)?longRow:shortRow;
    return {time,...conditions(row?row.slice(1):[])};
  }
  function forecast(site,t=now(),wavePoint=site){
    const origin={}, cols={};
    for(const k of ["wind","wam"]){
      const point=k==="wam"?wavePoint:site;
      const o=data[k][point.id]||{};
      origin[k]=o.origin||0;
      cols[k]=new Map((fresh(origin[k],t)?o.rows:[]).map(r=>[r[0],r.slice(1)]));
    }
    const empty=[null,null,null],first=Math.floor(t/H)*H+H;
    const rows=Array.from({length:48},(_,i)=>{
      const sec=first+i*H,wind=cols.wind.get(sec)||empty;
      return [sec,...wind.slice(0,3),...(cols.wam.get(sec)||empty),conditions(wind)];
    });
    const pos=coord(wavePoint,"wam");
    return {origin,rows,pos,km:distance(site.pos,pos)};
  }
  function change(rows,hours,maxGap){
    if(!rows.length) return null;
    const [time,temp]=rows[rows.length-1],start=time-hours*H;
    let prev=time;
    for(let i=rows.length-1;i>=0;i--){
      const r=rows[i];
      if(prev-r[0]>maxGap||r[0]<start) return null;
      if(r[0]===start) return Math.round((temp-r[1])*10)/10;
      prev=r[0];
    }
    return null;
  }
  function signal(rows,t=now()){
    const seq=rows.filter(r=>Number.isFinite(r[1])&&r[0]>=t-98*H&&r[0]<=t);
    const values=new Map(seq.map(r=>[r[0],r[1]]));
    const out={time:0,d6:null,d24:null,event:null,recent:null};
    let previous={},first=0;
    for(const [time,value] of seq){
      if(time-out.time>5400){first=time;previous={}}
      out.time=time;
      let event=null;
      for(const [hours,threshold] of [[6,2],[24,3]]){
        const start=time-hours*H, initial=values.get(start);
        const delta=start>=first&&Number.isFinite(initial)?Math.round((value-initial)*10)/10:null;
        out["d"+hours]=delta;
        const prev=previous[hours];
        if(Math.abs(delta)>=threshold && Math.abs(prev)>=threshold && prev*delta>0 &&
          (!event||Math.abs(delta/threshold)>Math.abs(event.delta/event.threshold)))
          event={start,end:time,hours,delta,initial,final:value,threshold};
        previous[hours]=delta;
      }
      if(event && event.delta<0 && time>=t-72*H) out.recent=event;
      out.event=time>=t-3*H?event:null;
    }
    return out;
  }
  function windContext(src,t) {
    return Array.from({length:4},(_,i)=>{
      const end=t-(3-i)*12*H;
      const rows=src.filter(r=>r[0]>end-12*H&&r[0]<=end&&Number.isFinite(r[1])&&Number.isFinite(r[3]));
      let total=0,x=0,y=0;
      rows.forEach(r=>{let rad=r[3]*Math.PI/180;total+=r[1];x+=r[1]*Math.cos(rad);y+=r[1]*Math.sin(rad)});
      return {end,speed:rows.length>=54?total/rows.length:null,
        direction:rows.length>=54 && total && Math.hypot(x,y)/total>=.6?(Math.round(Math.atan2(y,x)*180/Math.PI)+360)%360:null};
    });
  }
  return {H,now,series,errors,stamps,pending,load,save,query,forecast,nextWeather,distance,change,signal,windContext,url,parse,latestFlash,lightningRadius};
})();
