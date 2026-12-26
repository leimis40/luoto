"use strict";
const WaterData = (function(){
  const {distance,now,H}=Marine, D=24*H, num=Number.isFinite;
  const iso=t=>new Date(t*1000).toISOString().slice(0,10);
  const localDay=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Helsinki"}).format(new Date());
  const VESLA="https://rajapinnat.ymparisto.fi/api/vesla/2.0/odata/";
  const WMS="https://geoserver2.ymparisto.fi/geoserver/eo/wms?";
  const WMTS="https://wmts.marine.copernicus.eu/teroWmts/?";
  const layers={sat:"EO_HR_WQ_S2_TURB",algae:"EO_MR_OLCI_ALGAE"};
  const phy="BALTICSEA_ANALYSISFORECAST_PHY_003_006/cmems_mod_bal_phy_anfc_";
  const bgc="BALTICSEA_ANALYSISFORECAST_BGC_003_007/cmems_mod_bal_bgc_anfc_P1D-m_202611";
  const Z=[.5016462206840515,2.548084020614624,4.684081077575684,9.449085235595703,15.59900951385498,19.69594383239746];
  const fields={SDT:"zsd",TEMP:"thetao",O2D:"o2",SAL:"so",CP:"chl"};
  const units={zsd:"m",mlotst:"m",thetao:"degree_Celsius",so:"1e-3",sea_water_velocity:"m s-1",o2:"mmol m-3",chl:"mg m-3"};
  const bounds={O2D:[0,40],TEMP:[-3,40],CP:[0,1000],SAL:[0,35],TURB:[0,2000],SDT:[.01,26]};
  function numeric(x,[lo,hi]){
    if(x===null||x===undefined||typeof x==="boolean"||String(x).trim()==="")return null;
    const n=Number(x);
    return num(n)&&n>=lo&&n<=hi?n:null;
  }
  function quantile(a,p){
    const sorted=a.slice().sort((x,y)=>x-y),i=(a.length-1)*p,k=Math.floor(i);
    return sorted[k]+(i-k)*(sorted[Math.ceil(i)]-sorted[k]);
  }
  const median=a=>a?quantile(a,.5):null;
  function compare(dates){
    const day=Object.keys(dates).sort().pop(),season=d=>Date.parse("2000"+d.slice(4))/86400000;
    const ref=Object.keys(dates).filter(d=>{
      const diff=+day.slice(0,4)-Number(d.slice(0,4)), gap=Math.abs(season(d)-season(day));
      return diff>=1&&diff<=10&&Math.min(gap,366-gap)<=45;
    });
    const years=new Set(ref.map(d=>d.slice(0,4))).size,values=ref.map(d=>dates[d]);
    const r={day,value:dates[day],n:ref.length,years};
    if(years>=3&&ref.length>=8){r.low=quantile(values,.1);r.high=quantile(values,.9)}
    return r;
  }
  function compile(rows,secchi,today){
    const groups=new Map(), visits=new Map(), history={};
    for(const r of rows){
      const code=secchi?"SDT":r.AnalyteCode,d=String(r.Time).slice(0,10);
      if(!Object.prototype.hasOwnProperty.call(bounds,code)||r.Flag||r.Unit!==WaterInfo.units[code]||
         !/^\d{4}-\d\d-\d\d$/.test(d)||d>today||+d.slice(0,4)<+today.slice(0,4)-10)continue;
      const value=numeric(r.Value,bounds[code]),z=secchi?0:numeric(r.SampleDepthUpper_m,[0,500]);
      const end=secchi||r.SampleDepthLower_m==null?z:numeric(r.SampleDepthLower_m,[z,500]);
      if(!num(z)||!num(end)||!num(value))continue;
      const k=[code,z,end].join("/");
      if(!groups.has(k))groups.set(k,{code,z,end,days:{}});
      const daily=groups.get(k).days;
      (daily[d]||(daily[d]=[])).push(value);
      if(!secchi&&z===end){
        if(!visits.has(r.Time))visits.set(r.Time,{});
        const entry=visits.get(r.Time),row=entry[z]||(entry[z]={z});
        (row[code]||(row[code]=[])).push(value);
      }
    }
    for(const {code,z,end,days} of groups.values()){
      const dates={};
      for(const d of Object.keys(days).sort())dates[d]=median(days[d]);
      const item={code,z,end,...compare(dates),dates:Object.fromEntries(Object.entries(dates).slice(-32))};
      (history[code]||(history[code]=[])).push(item);
    }
    const newest=(a,b)=>b.day.localeCompare(a.day)||a.z-b.z||a.end-b.end;
    for(const items of Object.values(history))items.sort(newest);
    const profiles=[];
    for(const [t,depths] of visits){
      const values=Object.values(depths).filter(v=>v.TEMP).sort((a,b)=>a.z-b.z)
        .map(v=>({z:v.z,temp:median(v.TEMP),sal:median(v.SAL),oxygen:median(v.O2D)}));
      if(values.length)profiles.push({time:t,day:t.slice(0,10),rows:values});
    }
    profiles.sort((a,b)=>Number(b.rows.length>1)-Number(a.rows.length>1)||b.time.localeCompare(a.time));
    return {history,profiles:profiles.slice(0,5)};
  }
  function surface(book,code){
    return book?.history[code]?.find(r=>r.z<=2&&r.end<=10);
  }
  // Small per-point caches. Never let a cached forecast become a retrospective analysis.
  const ram=new Map();
  function read(k,def=null){return ram.get(k)??Marine.load("sea141:"+k,def)}
  function write(k,v){
    if(ram.size>150)ram.delete(ram.keys().next().value);
    ram.set(k,v);
    return Marine.save("sea141:"+k,v);
  }
  const fresh=(t,age)=>now()>=t&&now()-t<age;
  function session(point,force=false){
    const start=now(),today=localDay(),utc=iso(start),midnight=Math.floor(start/D)*D;
    const waiting=[],active=new Set();
    let stopped=false,scenesPromise;
    function next(){
      if(stopped||!waiting.length||active.size>=4)return;
      const job=waiting.shift(),ctrl=new AbortController();
      active.add(ctrl);
      const timeout=setTimeout(()=>ctrl.abort(),14000);
      fetch(job.url,{signal:ctrl.signal,credentials:"omit",cache:force?"reload":"default"})
        .then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return job.xml?r.text():r.json()})
        .then(job.ok,job.no).finally(()=>{clearTimeout(timeout);active.delete(ctrl);next()});
    }
    function get(url,xml=false){
      return new Promise((ok,no)=>{
        if(stopped){no(Error("cancelled"));return}
        waiting.push({url,xml,ok,no});next();
      });
    }
    function cancel(){
      stopped=true;
      for(const ctrl of active)ctrl.abort();
      for(const job of waiting.splice(0))job.no(Error("cancelled"));
    }
    async function book(secchi){
      const key="samples:"+point.id+":"+Number(secchi),saved=read(key);
      if(!force&&saved&&fresh(saved.saved,12*H))return saved;
      try{
        const rows=[];
        const filter=`Site_Id eq ${point.id} and Time ge datetimeoffset'${+today.slice(0,4)-10}-01-01T00:00:00Z' and `+
          (secchi?"ParameterCode eq 'SDT'":"("+["TEMP","SAL","O2D","CP","TURB"].map(k=>`AnalyteCode eq '${k}'`).join(" or ")+")");
        let truncated=false;
        for(let i=0;i<3;i++){
          const query=new URLSearchParams({"$filter":filter,
            "$select":secchi?"Time,Value,Unit":"Time,AnalyteCode,SampleDepthUpper_m,SampleDepthLower_m,Value,Flag,Unit",
            "$orderby":secchi?"Time desc":"Time desc,Sample_Id desc,Determination_Id asc","$skip":rows.length});
          const data=await get(VESLA+(secchi?"Sampling":"Result_Wide")+"?"+query.toString().replace(/\+/g,"%20"));
          rows.push(...data.value);
          truncated=!!(data["odata.nextLink"]||data["@odata.nextLink"]);
          if(!truncated)break;
        }
        const cutoff=truncated&&rows.length?rows[rows.length-1].Time.slice(0,10):"";
        const b={...compile(cutoff?rows.filter(r=>!r.Time.startsWith(cutoff)):rows,secchi,today),saved:now()};
        if(!stopped)write(key,b);
        return b;
      }catch(e){if(saved)return {...saved,failed:true};throw e}
    }
    function scenes(){
      if(!scenesPromise)scenesPromise=(async()=>{
        const saved=read("scenes");
        if(!force&&saved&&fresh(saved.saved,4*H))return saved.data;
        const xml=await get(WMS+"service=WMS&request=GetCapabilities&version=1.3.0",true);
        const doc=new DOMParser().parseFromString(xml,"application/xml"),data={};
        for(const node of doc.getElementsByTagNameNS("*","Layer")){
          const name=Array.from(node.children).find(c=>c.localName==="Name")?.textContent.split(":").pop();
          const type=Object.keys(layers).find(k=>layers[k]===name);
          if(!type)continue;
          const dim=Array.from(node.children).find(c=>c.localName==="Dimension"&&c.getAttribute("name")==="time");
          if(dim)data[type]=[...new Set(dim.textContent.match(/\d{4}-\d\d-\d\d/g)||[])].sort().reverse();
        }
        if(!data.sat||!data.algae)throw Error("WMS");
        if(!stopped)write("scenes",{data,saved:now()});
        return data;
      })();
      return scenesPromise;
    }
    async function pixel(type,day){
      const [lat,lon]=point.pos,layer="eo:"+layers[type];
      const q=new URLSearchParams({service:"WMS",request:"GetFeatureInfo",version:"1.1.1",layers:layer,query_layers:layer,
        srs:"EPSG:4326",bbox:[lon-.005,lat-.005,lon+.005,lat+.005].map(n=>n.toFixed(6)).join(","),
        width:31,height:31,x:15,y:15,styles:"",format:"image/png",info_format:"application/json",time:day});
      const data=await get(WMS+q);
      for(const f of data.features){
        const p=f.properties;
        if(type==="sat"){
          const v=numeric(p.Turbidity,[0,60]);if(v>0)return v;
        }else if([1,2,3,4].includes(+p.algae_index))return +p.algae_index;
      }
      return null;
    }
    async function satellite(type,requested=null){
      const key="sat:"+point.id+":"+type,cached=read(key,{values:{},empty:{}});
      const values={...cached.values},empty={...cached.empty};
      let more=false,failed=false,count=0;
      try{
        const dates=(await scenes())[type];
        for(const d of dates){
          if(d>today||requested&&!requested.includes(d))continue;
          if(num(values[d])){if(requested)continue;break}
          if(empty[d]&&(WaterInfo.dayAge(d,today)>7||fresh(empty[d],4*H)))continue;
          if(count>=16){more=true;break}
          count++;
          const v=await pixel(type,d);
          if(num(v)){values[d]=v;if(!requested)break}
          else empty[d]=now();
        }
      }catch(e){failed=true}
      if(!stopped)write(key,{values,empty});
      const day=Object.keys(values).filter(d=>d<=today).sort().pop();
      return {day,value:values[day],values,failed,more};
    }
    async function model(field,depth,t,daily){
      const [lat,lon]=point.pos,N=256*4096;
      const x=Math.floor((lon+180)/360*N),y=Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*N/2);
      const dataset=["o2","chl","zsd"].includes(field)?bgc:phy+(field==="so"||daily?"P1D-m":"PT1H-i")+"_202611";
      const q=new URLSearchParams({service:"WMTS",request:"GetFeatureInfo",layer:dataset+"/"+field,
        tilematrixset:"EPSG:3857",tilematrix:12,tilerow:Math.floor(y/256),tilecol:Math.floor(x/256),i:x%256,j:y%256,
        INFOFORMAT:"application/json",time:new Date(t*1000).toISOString().replace(".000Z","Z")});
      if(!["mlotst","zsd"].includes(field))q.set("elevation",-depth);
      const url=WMTS+q.toString().replace(/%3A/g,":").replace(/%2F/g,"/");
      const p=(await get(url)).features[0].properties,loc=[+p.lat,+p.lon];
      if(p.datasetId!==dataset||p.variableId!==field||p.units!==units[field]||!loc.every(num)||distance(loc,point.pos)>3)throw Error("CMEMS");
      let value=null;
      if(p.value!=null){
        if(field==="sea_water_velocity"){
          if(p.component1VariableId!=="uo"||p.component2VariableId!=="vo")throw Error("velocity");
          const east=numeric(p.component1Value,[-10,10]),north=numeric(p.component2Value,[-10,10]);
          if(num(east)&&num(north)){
            const speed=Math.hypot(east,north)*100;
            value={speed,deg:speed>=.5?(Math.atan2(east,north)*180/Math.PI+360)%360:null};
          }
        }else{
          const range=field==="mlotst"?[0,600]:field==="zsd"?[.01,80]:bounds[Object.keys(fields).find(k=>fields[k]===field)];
          value=numeric(field==="o2"?p.value*.032:p.value,range);
        }
      }
      return {loc,value};
    }
    async function profile(chem,lead){
      const stamp=chem?midnight+lead*D:Math.floor(start/H)*H+lead*H;
      const key=["profile",point.id,chem,lead].join(":"),cached=read(key);
      if(!force&&cached?.stamp===stamp&&fresh(cached.saved,chem?H:H/2))return cached;
      const rows=Z.map(z=>({z})),cols=chem?["so","o2","chl"]:["thetao","sea_water_velocity"];
      const data={stamp,rows,failed:0,saved:start};
      async function fill(row,field){
        try{
          const {loc,value}=await model(field,row.z,stamp,chem);
          if(data.loc&&distance(data.loc,loc)>.1)throw Error("grid");
          data.loc=loc;row[field]=value;
        }catch(e){data.failed++}
      }
      const jobs=rows.flatMap(row=>cols.map(k=>fill(row,k)));
      if(!chem)jobs.push(fill(data,"mlotst"));
      await Promise.all(jobs);
      if(!data.loc&&cached?.stamp===stamp)return {...cached,failed:1};
      if(!data.failed&&!stopped)write(key,data);
      return data;
    }
    const upcoming=Array.from({length:5},(_,i)=>iso(midnight+i*D));
    async function grid(field,z,days){
      const key=["daily",point.id,field,z].join(":"),prev=read(key,{});
      const records={...prev.records},archive={...prev.archive};
      let failed=0,loc=prev.loc;
      const rows=await Promise.all(days.map(async day=>{
        const row={day},past=day<utc,t=Date.parse(day)/1000;
        if(past&&archive[day]){row.archived=archive[day].value;row.saved=archive[day].saved}
        if(day<"2024-11-02")return row;
        let rec=records[day];
        if(rec&&(past?rec.saved<t+D:rec.saved<midnight))rec=null;
        if(!rec||force||!fresh(rec.saved,t<midnight-3*D?30*D:H)){
          try{
            const r=await model(field,z,t,true);
            if(loc&&distance(loc,r.loc)>.1)throw Error("grid");
            loc=r.loc;
            records[day]=rec={value:r.value,saved:start};
            if(day>utc&&num(r.value))archive[day]=rec;
          }catch(e){failed++;if(rec&&!fresh(rec.saved,4*H))rec=null}
        }
        row[past?"model":"forecast"]=rec?.value;
        return row;
      }));
      const trim=o=>Object.fromEntries(Object.keys(o).sort().slice(-400).map(d=>[d,o[d]]));
      const stored=!stopped&&write(key,{records:trim(records),archive:trim(archive),loc});
      return {rows,loc,failed,stored};
    }
    async function history(code,index){
      const data=await book(code==="SDT").catch(()=>({history:{},failed:true}));
      if(stopped)throw Error("cancelled");
      let levels=(data.history[code]||[]).filter(r=>code!=="TEMP"||r.z===r.end);
      levels=levels.slice().sort((a,b)=>a.z-b.z||a.end-b.end);
      const first=code==="TEMP"?data.history[code]?.find(r=>r.z===r.end):surface(data,code);
      if(first)levels=[first,...levels.filter(r=>r!==first)];
      const sample=levels[index]||levels[0]||{z:0,end:0,dates:{}},center=(sample.z+sample.end)/2;
      const depth=code==="SDT"?0:Z.reduce((a,b)=>Math.abs(a-center)<=Math.abs(b-center)?a:b);
      const field=(code==="SDT"||Math.abs(center-depth)<=3.5)?fields[code]:null;
      const past=Object.keys(sample.dates).sort().slice(-12);
      const recent=Array.from({length:11},(_,i)=>iso(midnight+(i-6)*D));
      const sat=code==="TURB"&&sample.z<=2?await satellite("sat",past):{values:{}};
      const chosen=[...new Set([...past,...(field?upcoming:Object.keys(sat.values).sort().slice(-7))])].sort();
      const days=[...new Set([...chosen,...recent])].sort();
      const modelData=field?await grid(field,depth,days):{rows:days.map(day=>({day}))};
      const rows=modelData.rows.map(r=>({...r,observed:sample.dates[r.day],sat:sat.values[r.day]}));
      return {levels,sample,field,depth,rows:rows.filter(r=>chosen.includes(r.day)),recent:rows.filter(r=>recent.includes(r.day)),
        loc:modelData.loc,failed:data.failed||sat.failed||modelData.failed,stored:modelData.stored};
    }
    return {start,utc,today,book,profile,satellite,history,secchi:()=>grid("zsd",0,upcoming),cancel};
  }
  return {session,localDay,iso,compile,compare,surface};
})();
